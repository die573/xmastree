import './style.css'
import {musicControl} from './music.js'
import {displayRatio,framing,quality} from './responsive.js'
import {controls} from './input.js'
import {Spring} from './physics.js'
import {Sequence} from './animation.js'
import {deck} from './languages.js'
import {shapeRows} from './shaping.js'
import {display} from './display.js'

musicControl(document.querySelector('#music'),document.querySelector('audio'))
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const seq=new Sequence(),spring=new Spring(),choose=deck()
const canvas=document.querySelector('canvas')
let scene,context,frame
try{
  context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  // Every target is half float, which some mobile GPUs support without full float.
  if(!context||!context.getExtension('EXT_color_buffer_float')&&
    !context.getExtension('EXT_color_buffer_half_float'))throw Error('HDR WebGL unavailable')
  const {createScene}=await import('./scene.js')
  scene=createScene(canvas,context,mobile)
}catch(error){
  console.warn('Using Canvas renderer',error)
}
const view=display(canvas,context,scene)
let stale=false,previousWidth,previousHeight,previousRatio
const invalidate=()=>{stale=true}
const performanceLevel=quality(mobile,invalidate)
function resize(){
  stale=false
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  const ratio=displayRatio(mobile,w,h,devicePixelRatio)
  if(previousWidth!==w||previousHeight!==h||previousRatio!==ratio){
    performanceLevel.reset()
    previousWidth=w;previousHeight=h;previousRatio=ratio
    frame=framing(w,h)
  }
  view.resize(w,h,performanceLevel.ratio(),frame,ratio)
}
resize()
// Browser chrome can animate through dozens of viewport heights. Let CSS
// cover those intermediate sizes and allocate GPU buffers once at the end.
let resizeTimer
function viewportChanged(){
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(invalidate,100)
}
window.addEventListener('resize',viewportChanged)
window.screen.orientation?.addEventListener('change',viewportChanged)

// Load and rasterize the next greeting while the globe rests, one phrase per
// idle period, so a shake does not wait for fonts or drop frames.
const idle=window.requestIdleCallback?
  ()=>new Promise(done=>requestIdleCallback(done,{timeout:1500})):
  ()=>new Promise(done=>setTimeout(done,120))
let upcoming=choose(),warmed=false
async function warm(rows){
  warmed=true
  for(const row of rows){
    await idle()
    if(rows!==upcoming)return
    await shapeRows([row])
  }
}

async function shake(power,sign){
  const id=seq.start(power)
  spring.kick(power,sign)
  view.kick(power,sign,!reduced.matches)
  const rows=upcoming
  upcoming=choose();warmed=false
  const images=await shapeRows(rows)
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
  if(!stale&&reduced.matches&&elapsed<.05&&last){request=requestAnimationFrame(tick);return}
  last=now
  if(stale)resize()
  const dt=Math.min(.1,elapsed)
  const motion=!reduced.matches
  if(motion)time+=dt
  seq.step(dt)
  spring.step(dt)
  view.draw(time,dt,seq,spring,motion,performanceLevel.count())
  if(!visible){document.body.classList.add('ready');visible=true}
  if(!warmed&&seq.age>=9)warm(upcoming)
  if(motion&&time>2&&view.accelerated)performanceLevel.measure(elapsed)
  request=requestAnimationFrame(tick)
}
// Shader pre-linking is optional. A failed warm-up must never prevent drawing.
if(scene){
  let timer
  try{
    await Promise.race([scene.compile(),new Promise(done=>{timer=setTimeout(done,4000)})])
  }catch(error){
    console.warn('Compiling on first draw',error)
  }finally{clearTimeout(timer)}
}
function resume(){
  cancelAnimationFrame(request)
  last=0
  if(!document.hidden){
    invalidate()
    request=requestAnimationFrame(tick)
  }
}
document.addEventListener('visibilitychange',resume)
window.addEventListener('pageshow',resume)
if(!document.hidden)request=requestAnimationFrame(tick)
