export class Spring {
  x=0
  v=0
  target=0
  kick(strength,direction){
    this.v=Math.max(-4,Math.min(4,this.v+direction*strength*2.85))
  }
  step(dt){
    // Integrate in small steps even when a frame is missed.
    const n=Math.ceil(dt*120)
    for(let i=0;i<n;i++){
      this.v+=((this.target-this.x)*265-this.v*7.8)*dt/n
      this.x+=this.v*dt/n
    }
  }
}

export function confine(p,v,i){
  if(p[i+1]<-1.27){
    p[i+1]=-1.27
    v[i+1]=Math.abs(v[i+1])*.08
  }
  const x=p[i],y=p[i+1],z=p[i+2]
  const r2=x*x+y*y+z*z
  if(r2<1.935**2)return
  const k=1.934/Math.sqrt(r2)
  const impact=1.35*Math.max(0,(x*v[i]+y*v[i+1]+z*v[i+2])/r2)
  for(let j=i;j<i+3;j++){
    v[j]-=impact*p[j]
    p[j]*=k
  }
}
