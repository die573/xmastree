import * as T from 'three'
import {mesh,random,tau,geometry} from './util.js'
import {presents,topper} from './decorations.js'

const V=T.Vector3
const up=new V(0,1,0)
const radius=y=>1.11*Math.pow(Math.max(.01,(1.33-y)/2.34),.83)

function batch(parent,geo,mat,items){
  const instances=new T.InstancedMesh(geo,mat,items.length)
  const obj=new T.Object3D()
  items.forEach(({p,s,q,c},i)=>{
    obj.position.copy(p);obj.scale.copy(s)
    if(q)obj.quaternion.copy(q)
    obj.updateMatrix()
    instances.setMatrixAt(i,obj.matrix)
    if(c)instances.setColorAt(i,c)
  })
  parent.add(instances)
}

function fir(parent,mobile,bulbs){
  // Bake nearby bulbs' indirect light into the needle tips. A height
  // index keeps startup linear without hundreds of runtime point lights.
  const bins=new Map()
  for(const light of bulbs){
    const row=Math.floor(light.y*6)
    for(let i=row-1;i<=row+1;i++){
      if(!bins.has(i))bins.set(i,[])
      bins.get(i).push(light)
    }
  }
  const rng=random(9145),points=[],colors=[],frost=[],ornaments=[],caps=[],stems=[]
  mesh(parent,new T.CylinderGeometry(.015,.095,2.65,14),new T.MeshStandardMaterial({color:0x492c21}),0,.01)
  function stem(a,b,r){
    const dir=b.clone().sub(a)
    stems.push({p:a.clone().lerp(b,.5),s:new V(r,dir.length(),r),
      q:new T.Quaternion().setFromUnitVectors(up,dir.normalize())})
  }
  // Opposing lateral sprays follow a sagging branch with a lifted tip.
  for(let layer=0;layer<18;layer++){
    const y=-.92+layer*.128
    const count=Math.round(16-layer*.59)
    for(let b=0;b<count;b++){
      const angle=(b+rng()*.39)*tau/count+layer*2.39
      const length=radius(y)*(.83+.22*rng())
      const f=new V(Math.cos(angle),0,Math.sin(angle)),side=new V(-f.z,0,f.x)
      const origin=new V(0,y+.045*rng(),0)
      function spine(t){
        const p=origin.clone().addScaledVector(f,length*t)
        p.y+=length*(-.235*t+.17*t**5)
        return p
      }
      stem(origin,spine(.74),.014)
      stem(spine(.74),spine(1),.009)
      const sprays=Math.ceil(4+length*7)
      const snowy=rng()<.67
      for(let j=0;j<sprays;j++)for(const sign of [-1,1]){
        const t=.1+.89*(j+rng()*.6)/sprays
        const base=spine(t)
        const dir=f.clone().multiplyScalar(.7).addScaledVector(side,sign*(1-t*.58))
        dir.y=.05+.38*rng()+t**5*.45
        dir.normalize()
        const len=(.09+.23*length*(1-t))*(.8+.4*rng())
        const tip=base.clone().addScaledVector(dir,len)
        const ortho=new V().crossVectors(dir,up).normalize()
        const normal=new V().crossVectors(ortho,dir)
        const light=(.2+.8*t)*(.68+.55*rng())
        const iced=snowy&&rng()<.54&&t>.33
        const needles=mobile?18:32
        for(let k=0;k<needles;k++){
          const u=k/needles
          const a=k*2.4+rng()*.33
          const start=base.clone().lerp(tip,u)
          const axis=normal.clone().multiplyScalar(Math.sin(a)).addScaledVector(ortho,Math.cos(a))
          const end=start.clone().addScaledVector(axis,(.026+rng()*.05)*(1-.55*u))
            .addScaledVector(dir,.04+rng()*.048)
          end.y+=.014
          const w=new V().crossVectors(axis,dir).multiplyScalar((mobile?.009:.0055)*(1-.34*u))
          const brightness=light*(.54+.7*rng())*(.85+.27*axis.y)
          const tint=iced&&axis.y>.43?[.51,.7,.81]:[.012+.022*rng(),.115+.09*rng(),.064+.073*rng()]
          points.push(start.x-w.x,start.y-w.y,start.z-w.z,start.x+w.x,start.y+w.y,start.z+w.z,end.x,end.y,end.z)
          let glow=0
          if(t>.46){
            const nearby=bins.get(Math.floor(end.y*6))
            if(nearby)for(const bulb of nearby){
              const d=end.distanceToSquared(bulb)
              if(d<.024)glow+=.14*(1-d/.024)**3
            }
          }
          for(const k of [.45,.65,1.35])colors.push(
            (tint[0]*brightness+glow)*k,
            (tint[1]*brightness+.49*glow)*k,
            (tint[2]*brightness+.085*glow)*k
          )
        }
        if(iced){
          const q=new T.Quaternion().setFromUnitVectors(up,dir)
          for(let k=0;k<3;k++){
            const p=base.clone().lerp(tip,.3+.27*k)
            p.y+=.038+.013*rng()
            const r=(.024+rng()*.023)*(1-.12*k)
            frost.push({p,s:new V(r*1.35,len*.36,r*.76),q,c:new T.Color(.55,.69,.83).multiplyScalar(light*.72)})
          }
        }
      }
      if((layer%2===0&&b%2===0||layer%2===1&&b%4===1)&&layer<16){
        const p=spine(.99).addScaledVector(f,.132)
        const r=(.046+rng()*.042)*(1-layer*.019)
        p.y-=r*.82
        const color=[0xbe0922,0xecac36,0xb2192c,0xe3e9f1,0xffcb60][Math.floor(rng()*5)]
        ornaments.push({p,s:new V(r,r,r),c:new T.Color(color)})
        caps.push({p:p.clone().addScaledVector(up,r),s:new V(r*.34,r*.34,r*.34)})
      }
    }
  }
  batch(parent,new T.CylinderGeometry(.35,1,1,5),new T.MeshStandardMaterial({color:0x193529}),stems)
  mesh(parent,geometry(points,colors),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  batch(parent,new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.95}),frost)
  batch(parent,new T.SphereGeometry(1,22,14),new T.MeshPhysicalMaterial({
    metalness:.7,roughness:.155,clearcoat:1,clearcoatRoughness:.085,envMapIntensity:1.55
  }),ornaments)
  batch(parent,new T.CylinderGeometry(.75,1,1,10),new T.MeshStandardMaterial({color:0xf9bd57,metalness:.8,roughness:.24}),caps)
}

function garland(parent,wire){
  const rng=random(864),p=[],data=[]
  for(let i=0;i<228;i++){
    const u=i/228,t=tau*7.75*(u*.72+.28*u*u)
    const y=-1.015+2.31*u+.068*Math.cos(4*t)*(1-u*.58)
    const r=radius(y)*.955+.085+rng()*.043
    const point=new V(r*Math.cos(t),y,r*Math.sin(t))
    p.push(...point.toArray());wire.push(point)
    data.push(rng()*tau,.9+rng()*1.7,.76+rng()*.59)
  }
  mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(wire),480,.004,4,false),
    new T.MeshStandardMaterial({color:0x78572b,roughness:.48,metalness:.72}))
  const geo=geometry(p)
  geo.setAttribute('seed',new T.Float32BufferAttribute(data,3))
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0},unit:{value:1},power:{value:1}},
    vertexShader:`attribute vec3 seed;
      uniform float time,unit,power;varying float light;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        light=(.65+.35*sin(time*seed.y+seed.x))*power*seed.z;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=max(8.,unit*1.84*seed.z/(-mv.z));
      }`,
    fragmentShader:`varying float light;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        vec3 halo=vec3(1.,.345,.045)*exp(-4.9*d)*1.62;
        vec3 core=vec3(6.,3.8,1.38)*(1.-smoothstep(.078,.202,d));
        gl_FragColor=vec4((halo+core)*light*(1.-smoothstep(.7,1.,d)),1.);
      }`
  })
  const lights=new T.Points(geo,mat)
  lights.renderOrder=2;parent.add(lights)
  return (time,seq,unit)=>{
    mat.uniforms.time.value=time
    mat.uniforms.unit.value=unit
    mat.uniforms.power.value=(1+.92*seq.swirl)*(1-.87*seq.veil)
  }
}

export function tree(parent,mobile){
  const firGroup=new T.Group()
  parent.add(firGroup)
  const bulbs=[]
  const lights=garland(firGroup,bulbs)
  fir(firGroup,mobile,bulbs)
  const star=topper(parent)
  presents(parent)
  return (time,seq,unit)=>{
    firGroup.rotation.y=time*.095
    lights(time,seq,unit)
    star(time,seq)
  }
}