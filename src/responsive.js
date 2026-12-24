export function framing(width,height){
  const aspect=width/height
  const span=Math.max(5.36,4.76/aspect)
  return {aspect,span,fov:360/Math.PI*Math.atan(span/18),unit:height/span}
}

export function quality(mobile,resize){
  let factor=1,elapsed=0,frames=0
  return {
    ratio(){
      const budget=mobile?1150000:2500000
      return Math.min(devicePixelRatio,mobile?1.65:2,Math.sqrt(budget/(innerWidth*innerHeight)))*factor
    },
    count(){return Math.max(.58,factor)},
    measure(dt){
      if(dt>.35)return
      frames++
      elapsed+=dt
      if(elapsed<2)return
      const fps=frames/elapsed
      elapsed=frames=0
      const next=fps<(mobile?27:46)?Math.max(.58,factor-.14):
        fps>(mobile?53:58)?Math.min(1,factor+.055):factor
      if(next!==factor){factor=next;resize()}
    }
  }
}