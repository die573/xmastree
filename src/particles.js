import * as T from 'three'
import {Cloud} from './simulation.js'

export function particles(parent,count,gold){
  const cloud=new Cloud(count,gold)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(cloud.p,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('seed',new T.BufferAttribute(cloud.seed,1))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:gold?T.AdditiveBlending:T.NormalBlending,
    defines:{GOLD:gold?1:0},
    uniforms:{unit:{value:1},time:{value:0},power:{value:1}},
    vertexShader:`attribute float seed;
    uniform float unit,time,power;varying float alpha,blur;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      blur=smoothstep(.35,2.,abs(-mv.z-8.8));
      float size=.009+.023*seed*seed;
      gl_PointSize=clamp(unit*size*9./(-mv.z)*(1.+blur*.65),1.25,24.);
      alpha=power*(.66+.31*sin(seed*211.+time*(1.+seed*3.)))*(1.-.41*blur);
      #if GOLD==1
        alpha*=.18+1.6*pow(abs(sin(seed*29.+time*1.8)),12.);
      #endif
    }`,
    fragmentShader:`varying float alpha,blur;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float r=length(p);
      #if GOLD==1
        float v=exp(-19.*r*r)+.65*exp(-49.*min(abs(p.x),abs(p.y)));
        gl_FragColor=vec4(3.3,1.56,.36,alpha*v*(1.-smoothstep(.32,.5,r)));
      #else
        gl_FragColor=vec4(.84,.93,1.,alpha*(1.-smoothstep(.26*(1.-blur),.5,r)));
      #endif
    }`
  })
  const points=new T.Points(geo,mat)
  points.frustumCulled=false;points.renderOrder=3;parent.add(points)
  return {
    lift:(power,dir)=>cloud.lift(power,dir),
    update(dt,t,seq,velocity,unit,quality,motion){
      cloud.active=Math.round(count*quality)
      geo.setDrawRange(0,cloud.active)
      if(motion){
        // Tolerate timer jitter so a 60 Hz frame is one step, not two.
        const steps=Math.max(1,Math.ceil(dt*60-.1))
        for(let i=0;i<steps;i++)cloud.step(dt/steps,t,seq.swirl,velocity)
        geo.attributes.position.needsUpdate=true
      }
      mat.uniforms.unit.value=unit
      mat.uniforms.time.value=t
      mat.uniforms.power.value=(gold?.38+.9*seq.swirl:.84)*(1-.84*seq.veil)
    }
  }
}