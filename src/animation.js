export const clamp=x=>Math.min(1,Math.max(0,x))
export function smooth(a,b,t){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export class Sequence {
  age=10
  power=0
  zoom=0
  swirl=0
  veil=0
  burst=0
  ready=true
  serial=0
  start(power){
    this.power=power
    this.age=0
    this.ready=false
    return ++this.serial
  }
  step(dt){
    this.age=Math.min(this.ready?10:2.45,this.age+dt)
    const t=this.age
    const follow=(v,target,k)=>v+(target-v)*(1-Math.exp(-dt*k))
    this.swirl=follow(this.swirl,this.power*(1-smooth(2,4,t))+.42*smooth(7,7.6,t)*(1-smooth(7.6,9,t)),6)
    this.zoom=follow(this.zoom,smooth(.65,2.7,t)*(1-smooth(7,8.8,t)),4)
    this.veil=follow(this.veil,smooth(2.2,3.2,t)*(1-smooth(7,8,t)),6)
    this.burst=follow(this.burst,Math.exp(-((t-1.82)**2)*13),12)
  }
}
