import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

// Linear high dynamic range studio panorama. Narrow windows give the
// ornaments readable specular highlights even at phone sizes.
function studio(){
  const data=new Float32Array(512*256*4)
  // Each window is separable, so evaluate its falloff once per row and column.
  const box=(cx,cy,w,h,power)=>{
    const edge=(n,c,s)=>Float64Array.from({length:n},(_,i)=>Math.exp(-(((i/n-c)/s)**8)))
    const across=edge(512,cx,w),down=edge(256,cy,h)
    return (x,y)=>across[x]*down[y]*power
  }
  const b1=box(.18,.62,.045,.22,2),b2=box(.57,.58,.008,.14,6),b3=box(.9,.64,.04,.05,2)
  const g1=box(.39,.54,.024,.15,6),g2=box(.83,.46,.016,.06,4),g3=box(.68,.75,.045,.045,3)
  for(let y=0,i=0;y<256;y++)for(let x=0;x<512;x++,i+=4){
    const blue=b1(x,y)+b2(x,y)+b3(x,y),gold=g1(x,y)+g2(x,y)+g3(x,y)
    data[i]=.045+.6*blue+gold
    data[i+1]=.06+.83*blue+.72*gold
    data[i+2]=.11+blue+.35*gold
    data[i+3]=1
  }
  const map=new T.DataTexture(data,512,256,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}
export function illuminate(scene,renderer,camera,mobile){
  // This texture lives only on the GPU. Recreate it when Three has
  // restored the context, keeping the tree, physics and timeline intact.
  let environment
  function restore(){
    environment?.dispose()
    const pmrem=new T.PMREMGenerator(renderer)
    const map=studio()
    environment=pmrem.fromEquirectangular(map)
    scene.environment=environment.texture
    map.dispose();pmrem.dispose()
  }
  restore()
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
  const composer=new EffectComposer(renderer)
  composer.setPixelRatio(1) // Sizes below are in device pixels.

  composer.addPass(new RenderPass(scene,camera))
  const bloom=new UnrealBloomPass(new T.Vector2(256,256),.35,.55,1.12)
  const size=bloom.setSize.bind(bloom)
  bloom.setSize=(w,h)=>size(Math.ceil(w*(mobile?.42:.7)),Math.ceil(h*(mobile?.42:.7)))
  composer.addPass(bloom)
  // Soft reflection in the lacquered tabletop, fading with distance. This last
  // pass also applies tone mapping and output color, saving a full-screen copy.
  const finish=new ShaderPass({
    uniforms:{tDiffuse:{value:null},scale:{value:new T.Vector2()},lens:{value:new T.Vector3()},baseY:{value:0}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
    uniform sampler2D tDiffuse;
    uniform vec2 scale;
    uniform float baseY;
    uniform vec3 lens;
    void main(){
      vec2 uv=coord;
      // Bend the outer annulus in the existing color read. Keep lettering
      // and the pedestal clear, and ease back to the silhouette at the rim.
      vec2 offsetUV=uv-lens.xy;
      vec2 local=offsetUV*scale/lens.z;
      float r2=dot(local,local);
      float bend=smoothstep(.57,.93,r2)*(1.-smoothstep(.93,.994,r2));
      bend*=smoothstep(-.64,-.51,local.y);
      vec3 c=texture2D(tDiffuse,uv-.016*bend*offsetUV).rgb;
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
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  // Nothing follows, so keep the composer on one buffer and never allocate the other.
  finish.needsSwap=false
  composer.addPass(finish)
  const bottom=new T.Vector3()
  return {
    restore,
    // Link every program in parallel instead of stalling on each one in turn
    // during the first frame. Program variants depend on the bound target.
    async compile(){
      const quads=materials=>{
        const group=new T.Group()
        for(const material of materials)group.add(new T.Mesh(finish._fsQuad._mesh.geometry,material))
        return group
      }
      renderer.setRenderTarget(composer.readBuffer)
      const jobs=[]
      try{
        jobs.push(renderer.compileAsync(scene,camera),renderer.compileAsync(quads([
          bloom.materialHighPassFilter,...bloom.separableBlurMaterials,bloom.compositeMaterial,bloom.blendMaterial
        ]),camera))
      }finally{
        renderer.setRenderTarget(null)
      }
      jobs.push(renderer.compileAsync(quads([finish.material]),camera))
      await Promise.all(jobs)
    },
    resize(w,h,dpr){
      const width=Math.max(1,Math.floor(w*dpr)),height=Math.max(1,Math.floor(h*dpr))
      // Full-sized 4K HDR buffers are already large. Avoid multiplying their
      // memory footprint by allocating multisample storage at high resolution.
      const samples=!mobile&&devicePixelRatio<1.6&&width*height<=3300000
        ?Math.min(2,renderer.capabilities.maxSamples):0
      composer.renderTarget1.samples=composer.renderTarget2.samples=samples
      composer.setSize(width,height)
    },
    render(seq,center){
      camera.updateMatrixWorld()
      const span=2*camera.position.z*Math.tan(camera.fov*Math.PI/360)
      finish.uniforms.scale.value.set(span*camera.aspect,span)
      const lens=finish.uniforms.lens.value
      lens.copy(center).project(camera).multiplyScalar(.5).addScalar(.5)
      lens.z=2*camera.position.z/Math.sqrt(camera.position.distanceToSquared(center)-4)
      finish.uniforms.baseY.value=.5+.5*bottom.set(0,-2.015,1.47).project(camera).y
      warm.intensity=(1.45+seq.swirl*1.35)*(1-.9*seq.veil)
      bloom.strength=.32+.08*seq.swirl-.14*seq.veil
      composer.render()
    }
  }
}
