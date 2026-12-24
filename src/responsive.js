export function framing(width,height){
  const aspect=width/height
  const span=Math.max(5.36,4.76/aspect)
  return {aspect,span,fov:360/Math.PI*Math.atan(span/18),unit:height/span}
}

// The last pass always presents to the same drawing buffer. Only an actual
// viewport or display-density change may resize the visible canvas.
export function displayRatio(mobile,width,height,density){
  const budget=mobile?2500000:3840*2160
  return Math.min(density,2.5,Math.sqrt(budget/(width*height)),4096/Math.max(width,height))
}

// Supersample fine needles and the gold inlay on standard-density monitors.
// Quality reductions still happen exclusively in the offscreen passes.
export function sceneRatio(mobile,w,h,dpr,outputRatio){
  if(mobile||outputRatio!==1)return dpr
  return dpr*Math.max(1,Math.min(1.25,Math.sqrt(3300000/(w*h)),4096/Math.max(w,h)))
}

export function sizeCanvas(renderer){
  let width,height,ratio
  return (w,h,dpr)=>{
    if(width===w&&height===h&&ratio===dpr)return
    renderer.setDrawingBufferSize(w,h,dpr)
    width=w;height=h;ratio=dpr
  }
}

export function quality(mobile,resize){
  let factor=1,elapsed=0,frames=0
  let trial=null,capped=false,hold=0,drops=0
  const set=next=>{if(next!==factor){factor=next;resize()}}
  return {
    ratio(){return displayRatio(mobile,innerWidth,innerHeight,devicePixelRatio)*factor},
    reset(){
      trial=null;capped=false
      elapsed=frames=hold=drops=0
    },
    count(){return Math.max(.58,factor)},
    measure(dt){
      if(dt<=0||dt>.35)return
      frames++
      elapsed+=dt
      if(elapsed<2)return
      const fps=frames/elapsed
      elapsed=frames=0
      if(hold)hold--
      if(trial){
        const {from,rate}=trial
        trial=null
        // Fewer pixels did not help: the browser caps the rate (iOS low power
        // mode runs at 30 Hz) or the CPU is the limit. Restore the sharpness.
        if(rate>=27&&fps<rate*1.06){capped=true;set(from);return}
      }
      // A capped desktop (e.g. power saving or a 30 Hz display) also
      // needs to stop probing. Still respond to genuinely severe slowdowns.
      if(capped&&fps>=27&&fps<(mobile?45:46))return
      capped=false
      const slow=fps<(mobile?27:46)
      if(slow||mobile&&fps<45&&factor>.72){
        const next=Math.max(slow?.58:.72,factor-.14)
        if(next===factor)return
        trial={from:factor,rate:fps}
        // Wait longer after each drop so the resolution does not oscillate.
        hold=Math.min(64,4*2**drops++)
        set(next)
      }else if(!hold&&fps>(mobile?53:58))set(Math.min(1,factor+.055))
    }
  }
}
