import './style.css'
import './fonts.js'
import {framing,quality} from './responsive.js'
import {controls} from './input.js'
import {Spring} from './physics.js'
import {Sequence} from './animation.js'
import {deck} from './languages.js'
import {shapeRows} from './shaping.js'
import {fallback} from './fallback.js'

const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const seq=new Sequence(),spring=new Spring(),choose=deck()
let canvas=document.querySelector('canvas'),view,frame
try{
  const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  if(!context||!context.getExtension('EXT_color_buffer_float'))throw Error('HDR WebGL unavailable')
  const {createScene}=await import('./scene.js')
  view=createScene(canvas,context,mobile)
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
}catch(error){
  console.warn('Using Canvas renderer',error)
  const replacement=canvas.cloneNode()
  canvas.replaceWith(replacement)
  canvas=replacement
  view=fallback(canvas)
}
const performanceLevel=quality(mobile,resize)
function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  frame=framing(w,h)
  view.resize(w,h,performanceLevel.ratio(),frame)
}
resize()
window.addEventListener('resize',resize)
window.screen.orientation?.addEventListener('change',resize)

async function shake(power,sign){
  const id=seq.start(power)
  spring.kick(power,sign)
  view.kick(power,sign,!reduced.matches)
  const images=await shapeRows(choose())
  if(id===seq.serial){
    view.prepare(images)
    seq.ready=true
  }
}
controls(canvas,spring,shake,event=>{
  const x=(event.clientX-innerWidth*.5)/frame.unit
  const y=(event.clientY-innerHeight*.5)/frame.unit
  return Math.hypot(x,y)<2.13||Math.abs(x)<1.76&&y>1&&y<2.32
})

let last=0,time=0,request,visible=false
function tick(now){
  const elapsed=last?(now-last)*.001:0
  if(reduced.matches&&elapsed<.05&&last){request=requestAnimationFrame(tick);return}
  last=now
  const dt=Math.min(.1,elapsed)
  const motion=!reduced.matches
  if(motion)time+=dt
  seq.step(dt)
  spring.step(dt)
  view.draw(time,dt,seq,spring,motion,performanceLevel.count())
  if(!visible){document.body.classList.add('ready');visible=true}
  if(motion&&time>2)performanceLevel.measure(elapsed)
  request=requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(request)
  last=0
  if(!document.hidden)request=requestAnimationFrame(tick)
})
if(!document.hidden)request=requestAnimationFrame(tick)