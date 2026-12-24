import * as T from 'three'
import {mesh,texture,random,radial,tau} from './util.js'

function walnut(){
  const rng=random(273)
  const map=texture(1536,256,(c,w,h)=>{
    const image=c.createImageData(w,h)
    for(let i=0;i<w*h;i++){
      const x=(i%w)*tau/w,y=i/w|0
      const curl=Math.sin(x*5+.013*y)+.35*Math.cos(x*13+y*.03)
      const band=y*.45+3*curl+.6*Math.sin(x*11)
      const grain=1+.22*Math.sin(band)+.09*Math.sin(band*4)+.09*Math.sin(y*.12+curl)
        +.15*Math.sin(2*band+.6*Math.sin(x*16))+.18*(rng()-.5)
      image.data.set([82*grain,39*grain,24*grain,255],4*i)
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
  for(const [r,y,t] of [[1.575,-1.975,.014],[1.595,-1.895,.019],[1.49,-1.813,.009],
      [1.48,-1.76,.013],[1.465,-1.54,.012],[1.56,-1.407,.019],[1.507,-1.367,.026]]){
    mesh(parent,new T.TorusGeometry(r,t,10,160),brass,0,y).rotation.x=Math.PI/2
  }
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
    colors.push(shade*.79,shade*.9,shade)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
  mesh(parent,geo,mat,0,-1.295).rotation.x=-Math.PI/2
  mesh(parent,snow,new T.MeshStandardMaterial({color:0xc2d6ee}),0,-1.364).rotation.x=-Math.PI/2
  const shade=texture(128,128,c=>radial(c,64,64,64,[[0,'#142234f0'],[.53,'#2235419e'],[1,'#21334000']]))
  mesh(parent,new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,-1.211).rotation.x=-Math.PI/2
}

export function globe(parent,mobile){
  pedestal(parent)
  terrain(parent)
  const shell=new T.SphereGeometry(2,mobile?80:144,mobile?56:96,0,tau,0,Math.acos(-.69))
  mesh(parent,shell,new T.MeshPhysicalMaterial({
    color:0xf2fbff,roughness:.043,transmission:1,ior:1.47,thickness:.045,
    transparent:true,opacity:mobile?.31:.52,depthWrite:false,envMapIntensity:.35
  }))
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
        float f=max(dot(N,normalize(v)),0.);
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
        gl_FragColor=vec4(light,1.);
      }`
  }))
  rim.renderOrder=12
}