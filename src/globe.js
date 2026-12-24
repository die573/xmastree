import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mesh,texture,random,radial,tau} from './util.js'

function walnut(){
  const rng=random(273)
  const map=texture(1536,256,(c,w,h)=>{
    const image=c.createImageData(w,h),out=image.data
    // Expand the waves with angle identities. Column terms are computed once and
    // each pixel needs three trigonometric calls instead of eight.
    const column=f=>Float64Array.from({length:w},(_,i)=>f(i*tau/w))
    const s5=column(x=>Math.sin(x*5)),c5=column(x=>Math.cos(x*5))
    const s13=column(x=>Math.sin(x*13)),c13=column(x=>Math.cos(x*13))
    const wave=column(x=>.6*Math.sin(x*11)),bend=column(x=>.6*Math.sin(x*16))
    const sinBend=bend.map(Math.sin),cosBend=bend.map(Math.cos)
    for(let y=0,o=0;y<h;y++){
      const s1=Math.sin(y*.013),c1=Math.cos(y*.013),s3=Math.sin(y*.03),c3=Math.cos(y*.03)
      for(let i=0;i<w;i++,o+=4){
        const curl=s5[i]*c1+c5[i]*s1+.35*(c13[i]*c3-s13[i]*s3)
        const band=y*.45+3*curl+wave[i]
        const s=Math.sin(band),sin2=2*s*Math.cos(band),cos2=1-2*s*s
        const grain=1+.22*s+.18*sin2*cos2+.09*Math.sin(y*.12+curl)
          +.15*(sin2*cosBend[i]+cos2*sinBend[i])+.18*(rng()-.5)
        out[o]=82*grain;out[o+1]=39*grain;out[o+2]=24*grain;out[o+3]=255
      }
    }
    c.putImageData(image,0,0)
  })
  map.anisotropy=4
  return new T.MeshPhysicalMaterial({map,roughness:.36,clearcoat:.39,clearcoatRoughness:.22})
}

function pedestal(parent){
  const brass=new T.MeshStandardMaterial({color:0xffca70,metalness:.91,roughness:.22})
  const wood=walnut()
  const profile=[[0,-2.015],[1.45,-2.015],[1.53,-2.005],[1.58,-1.98],[1.605,-1.94],
    [1.606,-1.9],[1.584,-1.865],[1.51,-1.845],[1.49,-1.81],[1.485,-1.755],
    [1.46,-1.73],[1.456,-1.57],[1.476,-1.54],[1.487,-1.515],[1.54,-1.50],
    [1.57,-1.47],[1.57,-1.416],[1.55,-1.39],[1.51,-1.37],[0,-1.37]]
  mesh(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),160),wood)
  const rings=[]
  for(const [r,y,t] of [[1.575,-1.975,.014],[1.595,-1.895,.019],[1.49,-1.813,.009],
      [1.48,-1.76,.013],[1.465,-1.54,.012],[1.56,-1.407,.019],[1.507,-1.367,.026]]){
    rings.push(new T.TorusGeometry(r,t,10,160).rotateX(Math.PI/2).translate(0,y,0))
  }
  mesh(parent,mergeGeometries(rings),brass)
  // Fine gold snowflake marquetry on the recessed walnut band.
  const relief=texture(1024,128,(c,w,h)=>{
    c.strokeStyle='#fff';c.lineWidth=3.1
    for(let i=0;i<8;i++){
      c.save();c.translate(64+i*128,64);c.beginPath()
      if(i%2===0){
        for(let a=0;a<6;a++){
          c.moveTo(0,0);c.lineTo(0,43)
          c.moveTo(-11,31);c.lineTo(0,21);c.lineTo(11,31)
          c.rotate(tau/6)
        }
      }else{
        c.moveTo(-80,0);c.lineTo(-14,0);c.lineTo(0,-10);c.lineTo(14,0)
        c.lineTo(0,10);c.lineTo(-14,0);c.moveTo(14,0);c.lineTo(80,0)
      }
      c.stroke();c.restore()
    }
  })
  relief.wrapS=T.RepeatWrapping;relief.repeat.x=7
  mesh(parent,new T.CylinderGeometry(1.462,1.462,.16,160,1,true),
    new T.MeshStandardMaterial({color:0xffcf85,map:relief,transparent:true,metalness:.72,roughness:.31}),0,-1.65)
}

function terrain(parent){
  const snow=new T.CircleGeometry(1.475,144,0,tau)
  const geo=new T.PlaneGeometry(2.94,2.94,100,100)
  const pos=geo.attributes.position,rng=random(222)
  const colors=[]
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i)/1.47,z=pos.getY(i)/1.47
    const px=x*Math.sqrt(1-z*z*.5)*1.47,pz=z*Math.sqrt(1-x*x*.5)*1.47
    const r=Math.hypot(px,pz)
    const y=.023*Math.sin(px*6+pz)*Math.cos(pz*5)+.011*rng()+.04-.105*(r/1.47)**8
    pos.setXYZ(i,px,pz,y)
    const shade=.34+.58*Math.min(1,r**2)+.07*rng()
    // Pool a little warm light across the ridges around the presents.
    const bounce=Math.max(0,1-Math.abs(r-1.08)*3)*(.5+.5*Math.cos(px*11+pz*6))
    colors.push(shade*.76+bounce*.22,shade*.88+bounce*.064,shade)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
  mesh(parent,geo,mat,0,-1.295).rotation.x=-Math.PI/2
  mesh(parent,snow,new T.MeshStandardMaterial({color:0xc2d6ee}),0,-1.364).rotation.x=-Math.PI/2
  const shade=texture(128,128,c=>radial(c,64,64,64,[[0,'#142234f0'],[.53,'#2235419e'],[1,'#21334000']]))
  mesh(parent,new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,-1.211).rotation.x=-Math.PI/2
}

// Thin clear glass. Three's transmission would draw every opaque object a second
// time into a multisampled, mipmapped target just to refract it by a fraction of
// a pixel. The glass is drawn before all other blended layers, so the same tint
// and Fresnel loss can be applied to the framebuffer with ordinary blending.
function clearGlass(opacity){
  const material=new T.MeshPhysicalMaterial({
    color:0xf2fbff,roughness:.043,ior:1.47,transparent:true,opacity,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor
  })
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 passed=material.diffuseColor*(1.-EnvironmentBRDF(normal,normalize(vViewPosition),
        material.specularColor,material.specularF90,material.roughness));
      gl_FragColor=vec4(totalSpecular*opacity,opacity*(1.-dot(passed,vec3(1./3.))));`)
  }
  return material
}

export function globe(parent,mobile){
  pedestal(parent)
  terrain(parent)
  const shell=new T.SphereGeometry(2,mobile?80:144,mobile?56:96,0,tau,0,Math.acos(-.69))
  mesh(parent,shell,clearGlass(mobile?.31:.52)).renderOrder=-1
  const rim=mesh(parent,shell,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 n,v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 n,v;
      float spot(vec2 p,vec2 c,vec2 w){vec2 d=(p-c)/w;return exp(-dot(d,d));}
      void main(){
        vec3 N=normalize(n);
        float f=clamp(dot(N,normalize(v)),0.,1.);
        float a=atan(N.y,N.x);
        vec2 p=vec2(a,f);
        float edge=pow(1.-f,4.);
        vec3 light=vec3(.39,.66,1.)*edge*(.23+.6*pow(abs(sin(a*2.-.5)),2.));
        light+=vec3(.48,.73,1.)*spot(p,vec2(2.33,.36),vec2(.33,.041))*.86;
        light+=vec3(.58,.8,1.)*spot(p,vec2(2.38,.43),vec2(.23,.095))*.32;
        light+=vec3(.55,.78,1.)*spot(p,vec2(.53,.235),vec2(.38,.022))*.75;
        light+=vec3(1.,.61,.25)*spot(p,vec2(-.37,.28),vec2(.22,.038))*.5;
        light+=vec3(.36,.6,1.)*spot(p,vec2(-2.66,.25),vec2(.23,.037))*.29;
        light+=vec3(.32,.54,.79)*exp(-pow(abs((f-.13)/.018),2.))*.3;
        // Fine second-surface reflection just inside the key light.
        light+=vec3(.49,.74,1.)*spot(p,vec2(2.31,.27),vec2(.17,.013))*.47;
        light+=vec3(1.,.63,.24)*spot(p,vec2(-2.87,.155),vec2(.16,.021))*.42;
        gl_FragColor=vec4(light,1.);
      }`
  }))
  rim.renderOrder=12
}
