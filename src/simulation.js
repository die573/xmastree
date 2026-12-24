import {confine} from './physics.js'

export class Cloud {
  constructor(count,gold=false){
    this.gold=gold
    this.p=new Float32Array(count*3)
    this.v=new Float32Array(count*3)
    this.seed=new Float32Array(count)
    this.active=count
    // Per-flake constants of the vortex, kept out of the inner loop.
    this.orbit=new Float32Array(count)
    this.height=new Float32Array(count)
    for(let i=0;i<count;i++){
      this.seed[i]=Math.random()
      const s=this.seed[i]
      this.orbit[i]=(.48+1.24*((s*17)%1))**2
      this.height[i]=.86*Math.cos(s*34)
      const a=Math.random()*6.283
      const y=Math.random()<.42?-1.27:Math.random()*3.16-1.27
      const r=Math.sqrt(Math.random()*(3.71-y*y))
      this.p.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3)
      this.v[i*3+1]=-.2
    }
  }
  lift(power,sign){
    const {p,v,active}=this
    for(let i=0;i<active*3;i+=3){
      const strength=power*(.35+Math.random())
      v[i]+=(sign*1.1+p[i+2])*strength
      v[i+1]+=strength*(2.5-p[i+1])*(.75+Math.random())
      v[i+2]-=p[i]*strength
    }
  }
  step(dt,t,swirl,velocity){
    const {p,v,seed,orbit,height,active,gold}=this
    const drag=1-Math.exp(-dt*(gold?2.45:1.9))
    const spin=swirl*(gold?4:3)
    const weight=gold?.31:.46,resistance=gold?2.45:1.9
    const turbulence=.11+.32*swirl,push=velocity*.78
    for(let j=0;j<active;j++){
      const i=j*3,s=seed[j],x=p[i],y=p[i+1],z=p[i+2]
      // Terminal velocity follows from linear drag and a size-dependent weight.
      const gravity=weight*(.6+s)
      const phase=t*(1+s)+s*84
      // Compensate for radial drift using the actual tangential speed.
      // Each flake has its own preferred orbit and height.
      const angular=(z*v[i]-x*v[i+2])/(.1+x*x+z*z)
      const pull=swirl*(orbit[j]-x*x-z*z)*1.48-
        Math.min(42,angular*angular)/resistance
      const tangent=spin*(.7+.39*s)
      v[i]+=drag*(z*tangent+x*pull-v[i]-push+turbulence*Math.sin(phase+y*4))
      v[i+1]+=drag*(swirl*(.38-y+height[j]+1.23*Math.sin(phase+z))-v[i+1])-dt*gravity
      v[i+2]+=drag*(-x*tangent+z*pull-v[i+2]+turbulence*Math.cos(phase+x*3))
      p[i]+=v[i]*dt;p[i+1]+=v[i+1]*dt;p[i+2]+=v[i+2]*dt
      confine(p,v,i)
      if(p[i+1]<=-1.269&&swirl<.04){
        v[i]=v[i+2]=0
        if(Math.random()<dt*.24){
          const a=Math.random()*6.283,r=1.69*Math.sqrt(Math.random())
          p[i]=r*Math.sin(a);p[i+2]=r*Math.cos(a)
          p[i+1]=Math.sqrt(3.69-r*r)
          v[i+1]=-.14
        }
      }
    }
  }
}