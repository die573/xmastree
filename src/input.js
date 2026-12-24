import { clamp } from './animation.js'

export function controls(canvas,spring,shake,hit){
  const button=document.querySelector('#shake')
  const motion=window.DeviceMotionEvent
  let waiting=!!motion?.requestPermission, drag, last=-Infinity, previous, peak
  function fire(strength=1,dir=1){
    const now=performance.now()
    if(now-last<260)return
    last=now
    if(!waiting)button.hidden=true
    else button.classList?.add('used')
    shake(strength,dir)
  }

  function sensor(event){
    if(document.hidden)return
    const a=event.accelerationIncludingGravity?.x!=null?event.accelerationIncludingGravity:event.acceleration
    if(a?.x==null)return
    const now=performance.now()
    const old=previous
    previous={x:a.x,y:a.y,z:a.z,time:now}
    if(!old||now-old.time>180||now-last<860)return
    const x=a.x-old.x,y=a.y-old.y,z=a.z-old.z
    const size=Math.hypot(x,y,z)
    if(size<7.5)return
    if(peak&&now-peak.time<420&&now-peak.time>36&&
      x*peak.x+y*peak.y+z*peak.z<-.38*size*peak.size){
      fire(.7+clamp((size+peak.size-15)/38)*.85,Math.sign(x)||1)
      peak=null
    }else if(!peak||now-peak.time>420||peak.size<size)peak={x,y,z,size,time:now}
  }
  if(motion&&!waiting)window.addEventListener('devicemotion',sensor)
  button.hidden=false
  if(waiting){
    button.className='motion'
    button.setAttribute('aria-label','Enable motion and shake globe')
  }
  button.onclick=async()=>{
    if(waiting){
      waiting=false
      try{
        if(await motion.requestPermission()==='granted')window.addEventListener('devicemotion',sensor)
      }catch{ /* Touch and keyboard remain enabled. */ }
    }
    button.hidden=true
    fire()
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='Space'&&e.target!==button&&e.target?.tagName!=='BUTTON'){
      e.preventDefault()
      if(!e.repeat)fire()
    }
  })
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||!hit(e))return
    canvas.setPointerCapture(e.pointerId)
    drag={start:e.clientX,y:e.clientY,x:e.clientX,t:e.timeStamp,dir:0,moved:false,fired:false}
  }
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return
    canvas.style.cursor=drag?'grabbing':hit(e)?'grab':'default'
    if(!drag)return
    const d=drag,dx=e.clientX-d.x,offset=e.clientX-d.start
    const speed=dx/Math.max(4,e.timeStamp-d.t)
    const width=Math.min(innerWidth,innerHeight)
    spring.target=Math.max(-.14,Math.min(.14,offset/width*.8))
    if(Math.hypot(offset,e.clientY-d.y)>7)d.moved=true
    if(Math.abs(speed)>.32&&d.moved){
      const sign=Math.sign(dx)
      if((d.dir&&sign!==d.dir)||(!d.fired&&Math.abs(offset)>width*.16)){
        fire(.7+.85*clamp(Math.abs(speed)/2),sign)
        d.fired=true
      }
      d.dir=sign
    }
    d.x=e.clientX
    d.t=e.timeStamp
  }
  canvas.onpointerup=e=>{
    if(!drag||!e.isPrimary)return
    if(!drag.fired)fire(drag.moved?.75:1,Math.sign(spring.target)||1)
    release()
  }
  function release(){drag=null;spring.target=0;canvas.style.cursor='grab'}
  canvas.onlostpointercapture=canvas.onpointercancel=release
}
