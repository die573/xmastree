import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mesh,geometry,texture,radial,tau} from './util.js'

export function topper(parent){
  const vertices=[],colors=[]
  function tip(i){
    const a=tau*i/10,r=i%2?.103:.238
    return [Math.sin(a)*r,Math.cos(a)*r,0]
  }
  for(let i=0;i<10;i++){
    vertices.push(0,0,.098,...tip(i),...tip(i+1))
    const b=[1.9,1.1,2.4,.75,1.35,.9,2.45,1.26,1.88,.8][i]
    colors.push(4,2.35,.74,b,b*.52,b*.07,b,b*.55,b*.09)
  }
  const star=mesh(parent,geometry(vertices,colors),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),0,1.494)
  const glow=texture(256,256,(c,w,h)=>{
    radial(c,128,128,128,[[0,'#fffed9'],[.16,'#ffb537a6'],[.42,'#ff961c4d'],[1,'#ff841200']])
    for(let i=0;i<5;i++){
      c.save();c.translate(128,128);c.rotate(i*tau/5);c.scale(.023,1)
      radial(c,0,0,111,[[0,'#fffdd1'],[1,'#ffc46000']])
      c.restore()
    }
  })
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.position.set(0,1.5,.1);parent.add(sprite)
  const lamp=new T.PointLight(0xffb743,.36,1.12)
  lamp.position.set(0,1.45,.12);parent.add(lamp)
  return (time,seq)=>{
    const pulse=.98+.14*Math.sin(time*1.93)+1.85*seq.burst
    star.material.color.setScalar(pulse)
    sprite.scale.setScalar(1.05+.12*pulse)
    sprite.material.opacity=.57*pulse
    lamp.intensity=pulse*.43
  }
}

export function presents(parent){
  const ribbon=new T.MeshStandardMaterial({color:0xffcb64,metalness:.64,roughness:.27})
  const red=new T.MeshStandardMaterial({color:0xb00b21,roughness:.32,metalness:.25})
  const shade=texture(64,64,c=>radial(c,32,32,32,[[0,'#0e101aff'],[.55,'#1c162399'],[1,'#12092100']]))
  const shadowMat=new T.MeshBasicMaterial({transparent:true,map:shade,depthWrite:false})
  const batches=new Map()
  const boxes=[
    [-1.03,.54,.32,.27,-.32,0xad0c26],[-.77,.94,.23,.19,.3,0xf6d8a1],
    [-.4,1.09,.29,.26,-.1,0x0a523d],[.12,1.19,.25,.19,.38,0xc41526],
    [.57,1.02,.37,.31,-.34,0x951127],[.93,.79,.22,.23,.27,0xdbae51],
    [1.12,.42,.29,.24,.14,0x0b5746]
  ]
  for(const [x,z,w,h,angle,color] of boxes){
    const group=new T.Group()
    group.position.set(x,-1.286,z);group.rotation.y=angle
    const wrap=new T.MeshStandardMaterial({color,roughness:.44,metalness:.14})
    const band=color===0xf6d8a1||color===0xdbae51?red:ribbon
    mesh(group,new T.PlaneGeometry(w*1.9,w*1.9),shadowMat,0,.066).rotation.x=-Math.PI/2
    mesh(group,new RoundedBoxGeometry(w,h,w*.81,2,.014),wrap,0,h*.5)
    mesh(group,new RoundedBoxGeometry(w*1.04,h*.18,w*.85,2,.009),wrap,0,h*.915)
    for(const [a,b] of [[w*1.051,w*.158],[w*.16,w*.86]]){
      mesh(group,new RoundedBoxGeometry(a,h*1.017,b,1,.005),band,0,h*.51)
    }
    for(const sign of [-1,1]){
      const bow=mesh(group,new T.TorusGeometry(w*.126,w*.027,7,24),band,sign*w*.13,h+w*.085)
      bow.scale.set(1.22,.55,1.4);bow.rotation.z=sign*.41
    }
    mesh(group,new T.SphereGeometry(w*.063,10,8),band,0,h+w*.06)
    // All gifts are static. Bake their transforms and draw shared ribbons
    // and contact shadows in one call per material.
    group.updateMatrixWorld(true)
    for(const part of group.children){
      const shape=part.geometry.index?part.geometry.toNonIndexed():part.geometry
      shape.applyMatrix4(part.matrixWorld)
      if(!batches.has(part.material))batches.set(part.material,[])
      batches.get(part.material).push(shape)
    }
  }
  for(const [material,parts] of batches)mesh(parent,mergeGeometries(parts),material)
}