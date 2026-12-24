import * as T from 'three'
import {smooth} from './animation.js'
import {layout,inkWidth,inkHeight} from './shaping.js'
import {mesh,texture,radial} from './util.js'

export function letters(parent){
  const max=inkWidth*inkHeight*3
  const target=new Float32Array(max*3)
  const seeds=new Float32Array(max)
  for(let i=0;i<max;i++)seeds[i]=Math.random()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(target,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('seed',new T.BufferAttribute(seeds,1))
  const u={time:{value:0},unit:{value:1},shape:{value:0},opacity:{value:0},motion:{value:1}}
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`attribute float seed;
    uniform float time,unit,shape,opacity,motion;
    varying float alpha,light;
    void main(){
      float a=seed*1715.+time*(2.2+seed*1.6);
      float y=1.27*sin(seed*197.+time*1.1)+.07;
      float radius=sqrt(3.47-y*y)*(.73+.24*fract(seed*484.));
      vec3 freePoint=vec3(sin(a)*radius,y,cos(a)*radius);
      float k=smoothstep(.32*seed,.68+.32*seed,shape);
      vec3 goal=position;
      goal.y+=motion*.018*sin(time*1.7+position.y*3.);
      vec3 p=mix(freePoint,goal,mix(1.,k,motion));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(unit*(.0054+.0034*seed+.007*(1.-k))*9./(-mv.z),1.25,9.);
      light=.53+.42*seed+.19*sin(time*3.+seed*835.);
      alpha=opacity*mix(.024,.93,k);
    }`,
    fragmentShader:`varying float alpha,light;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(2.85,1.43,.34)*light,alpha*(1.-smoothstep(.19,.5,r)));
    }`
  })
  const dust=new T.Points(geo,mat)
  dust.frustumCulled=false;dust.renderOrder=8;dust.visible=false;parent.add(dust)
  const scrim=mesh(parent,new T.PlaneGeometry(3.62,2.52),new T.MeshBasicMaterial({
    map:texture(256,256,c=>radial(c,128,128,128,[[0,'#020611'],[.56,'#020611ed'],[1,'#02061100']])),
    transparent:true,depthWrite:false,opacity:0
  }),0,.09,1.14)
  scrim.renderOrder=6
  let pending=null
  const rotation=new T.Quaternion()
  function fill(images){
    let n=0
    for(const {image,ratio,y} of layout(images)){
      const {width:w,height:h}=image
      const pixels=image.getContext('2d').getImageData(0,0,w,h).data
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(pixels[(j*w+i)*4+3]<87)continue
        const s=seeds[n]
        target[n*3]=(i-w*.5+s*.65)*ratio
        target[n*3+1]=y+(h*.5-j+Math.random()*.55)*ratio
        target[n*3+2]=1.24+.01*s
        n++
      }
    }
    geo.setDrawRange(0,n)
    // Upload only the points in use, not the worst-case buffer.
    const {position}=geo.attributes
    position.clearUpdateRanges()
    position.addUpdateRange(0,n*3)
    position.needsUpdate=true
  }
  return {
    prepare(images){pending=images},
    interrupt(){pending=null},
    update(t,dt,seq,unit,motion,camera){
      // Rotate both planes about the globe center so the lettering always
      // faces the viewer, including during an interrupted shake.
      rotation.copy(parent.quaternion).invert().multiply(camera.quaternion)
      dust.quaternion.copy(rotation)
      scrim.quaternion.copy(rotation)
      scrim.position.set(0,.09,1.14).applyQuaternion(rotation)
      const age=seq.age
      // Retain the old geometry through an interrupted dissolution.
      if(age<1.6){
        u.shape.value=Math.max(0,u.shape.value-dt*1.7)
        u.opacity.value=Math.max(0,u.opacity.value-dt*1.6)
      }else{
        if(pending){fill(pending);pending=null}
        u.shape.value=smooth(2.46,3.54,age)*(1-smooth(7,8.52,age))
        u.opacity.value=smooth(2.35,2.95,age)*(1-smooth(7.46,8.92,age))
      }
      scrim.material.opacity=seq.veil*.89
      u.motion.value=motion?1:0
      u.time.value=t;u.unit.value=unit
      dust.visible=u.opacity.value>.001
    }
  }
}
