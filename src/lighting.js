import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

// Linear high dynamic range studio panorama. Narrow windows give the
// ornaments readable specular highlights even at phone sizes.
function studio(){
  const data=new Float32Array(512*256*4)
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
    const u=x/512,v=y/256
    const box=(cx,cy,w,h)=>Math.exp(-(((u-cx)/w)**8+((v-cy)/h)**8))
    const blue=box(.18,.62,.045,.22)*2+box(.57,.58,.008,.14)*6+box(.9,.64,.04,.05)*2
    const gold=box(.39,.54,.024,.15)*6+box(.83,.46,.016,.06)*4+box(.68,.75,.045,.045)*3
    data.set([.045+.6*blue+gold,.06+.83*blue+.72*gold,.11+blue+.35*gold,1],(y*512+x)*4)
  }
  const map=new T.DataTexture(data,512,256,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}
export function illuminate(scene,renderer,camera,mobile){
  const pmrem=new T.PMREMGenerator(renderer)
  const map=studio()
  scene.environment=pmrem.fromEquirectangular(map).texture
  map.dispose();pmrem.dispose()
  scene.environmentIntensity=.68
  scene.add(new T.HemisphereLight(0xd0e6ff,0x806454,1.08))
  function key(color,intensity,x,y,z){
    const l=new T.DirectionalLight(color,intensity)
    l.position.set(x,y,z);scene.add(l)
  }
  key(0xffeed3,2.18,-4,6,3)
  key(0x9acaFF,2.6,4,3,-4)
  const warm=new T.PointLight(0xffac43,2.4,3.8,1.7)
  warm.position.set(-.3,-.48,.65);scene.add(warm)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.05
  renderer.transmissionResolutionScale=mobile?.58:.9
  const composer=new EffectComposer(renderer)
  if(!mobile&&devicePixelRatio<1.6){
    composer.renderTarget1.samples=composer.renderTarget2.samples=Math.min(2,renderer.capabilities.maxSamples)
  }
  composer.addPass(new RenderPass(scene,camera))
  const bloom=new UnrealBloomPass(new T.Vector2(256,256),.35,.55,1.12)
  const size=bloom.setSize.bind(bloom)
  bloom.setSize=(w,h)=>size(Math.ceil(w*(mobile?.42:.7)),Math.ceil(h*(mobile?.42:.7)))
  composer.addPass(bloom)
  // Soft reflection in the lacquered tabletop, fading with distance.
  const finish=new ShaderPass({
    uniforms:{tDiffuse:{value:null},scale:{value:new T.Vector2()},baseY:{value:0}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
    uniform sampler2D tDiffuse;
    uniform vec2 scale;
    uniform float baseY;
    void main(){
      vec2 uv=coord;
      vec3 c=texture2D(tDiffuse,uv).rgb;
      float x=(uv.x-.5)*scale.x;
      float d=(baseY-uv.y)*scale.y+.23*(1.-sqrt(max(0.,1.-x*x*.41)));
      if(d>0. && abs(x)<1.76){
        vec3 refl=vec3(0.);
        for(int i=0;i<12;i++){
          float a=float(i)*2.39996;
          vec2 offset=vec2(cos(a),sin(a))*sqrt(float(i)+1.)*(.002+d*.055);
          refl+=texture2D(tDiffuse,uv+(vec2(0.,2.*d)+offset)/scale).rgb;
        }
        c+=refl*.014*exp(-4.2*d)*(1.-smoothstep(1.16,1.75,abs(x)));
      }
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      c*=1.08-.48*dot(uv-.5,uv-.5)+.034*(grain-.5);
      gl_FragColor=vec4(c,1.);
    }`
  })
  composer.addPass(finish)
  composer.addPass(new OutputPass())
  const bottom=new T.Vector3()
  return {
    resize(w,h,dpr){
      composer.setPixelRatio(dpr)
      composer.setSize(w,h)
    },
    render(seq){
      camera.updateMatrixWorld()
      const span=2*camera.position.z*Math.tan(camera.fov*Math.PI/360)
      finish.uniforms.scale.value.set(span*camera.aspect,span)
      finish.uniforms.baseY.value=.5+.5*bottom.set(0,-2.015,1.47).project(camera).y
      warm.intensity=(1.45+seq.swirl*1.35)*(1-.9*seq.veil)
      bloom.strength=.32+.08*seq.swirl-.14*seq.veil
      composer.render()
    }
  }
}