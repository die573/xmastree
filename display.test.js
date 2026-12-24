import test from 'node:test'
import assert from 'node:assert/strict'
import {musicControl} from './src/music.js'
import {display} from './src/display.js'
import {framing,displayRatio,quality,sizeCanvas,sceneRatio} from './src/responsive.js'

test('a capped desktop stops probing without ever clearing the visible buffer',()=>{
  let changes=0,clears=0
  globalThis.innerWidth=1920
  globalThis.innerHeight=1080
  globalThis.devicePixelRatio=1
  const present=sizeCanvas({setDrawingBufferSize(){clears++}})
  function resize(){
    present(innerWidth,innerHeight,displayRatio(false,innerWidth,innerHeight,devicePixelRatio))
  }
  resize()
  const q=quality(false,()=>{changes++;resize()})
  for(let i=0;i<60*30;i++)q.measure(1/30)
  assert.equal(q.ratio(),1)
  assert.equal(changes,2)
  assert.equal(clears,1)
  for(let i=0;i<15*12;i++)q.measure(1/15)
  assert.ok(q.ratio()<.7)
  assert.equal(clears,1)
  globalThis.innerWidth=1280
  resize();resize()
  assert.equal(clears,2)
})

function fixture(){
  const calls=[]
  let lost=false
  const context={isContextLost:()=>lost}
  const canvas=new EventTarget()
  canvas.style={}
  canvas.before=()=>calls.push('insert')
  const layer={setAttribute(){},remove(){calls.push('remove')}}
  globalThis.document={createElement:()=>layer}
  const renderer=name=>({
    resize(w){calls.push([name,'resize',w])},
    prepare(images){calls.push([name,'text',images])},
    kick(){calls.push([name,'shake'])},
    restore(){calls.push([name,'restore'])},
    draw(t){calls.push([name,'draw',t])}
  })
  const gl=renderer('gl')
  const view=display(canvas,context,gl,()=>renderer('2d'))
  function changeContext(value){
    lost=value
    const event=new Event(value?'webglcontextlost':'webglcontextrestored',{cancelable:true})
    canvas.dispatchEvent(event)
    if(lost)assert.equal(event.defaultPrevented,true)
  }
  view.resize(390,844,1,framing(390,844),1)
  return {calls,canvas,gl,view,changeContext}
}

test('repeated GPU loss keeps the current greeting and draws before switching back',()=>{
  const {calls,canvas,view,changeContext}=fixture()
  view.prepare(['hello'])
  for(let i=0;i<3;i++){
    view.draw(3.9)
    changeContext(true)
    assert.deepEqual(calls.at(-1),['2d','draw',3.9])
    assert.equal(view.accelerated,false)
    view.draw(4)
    assert.equal(canvas.style.opacity,'0')
    assert.deepEqual(calls.at(-1),['2d','draw',4])
    view.resize(844,390,1,framing(844,390),1)
    changeContext(false)
    view.draw(4.5)
    assert.deepEqual(calls.slice(-4),[['gl','restore'],['gl','resize',844],['gl','draw',4.5],'remove'])
    assert.equal(canvas.style.opacity,'')
    assert.ok(view.accelerated)
  }
  assert.equal(calls.filter(c=>c[0]==='2d'&&c[1]==='text'&&c[2][0]==='hello').length,3)
})

test('a failed WebGL draw immediately renders the same frame on Canvas',t=>{
  const {calls,view,gl}=fixture()
  t.mock.method(console,'warn',()=>{})
  gl.draw=()=>{throw Error('GPU unavailable')}
  view.draw(1.25)
  assert.deepEqual(calls.at(-1),['2d','draw',1.25])
  view.kick(1,1,true)
  view.prepare(['next'])
  view.draw(1.5)
  assert.deepEqual(calls.slice(-2),[['2d','text',['next']],['2d','draw',1.5]])
  assert.equal(calls.filter(c=>c==='insert').length,1)
})


test('full-quality targets fit the desktop and phone budgets',()=>{
  assert.equal(displayRatio(false,3840,2160,1),1)
  assert.equal(displayRatio(false,1920,1080,2),2)
  assert.equal(displayRatio(true,390,844,3),2.5)
  assert.equal(sceneRatio(false,1920,1080,1,1),1.25)
  assert.equal(sceneRatio(false,1920,1080,.8,1),1)
  assert.equal(sceneRatio(true,390,844,2.5,2.5),2.5)
  for(const mobile of [false,true]){
    const ratio=displayRatio(mobile,6016,3384,2)
    assert.ok(6016*3384*ratio**2<=(mobile?2500000:8294400)+.001)
    assert.ok(6016*ratio<=4096)
  }
})

test('music starts on request, pauses in the background and respects stop',async()=>{
  const button=new EventTarget(),page=new EventTarget()
  const events=[]
  const audio={async play(){events.push('play')},pause(){events.push('pause')}}
  button.setAttribute=(key,val)=>button[key]=val
  musicControl(button,audio,page)
  const click=()=>button.dispatchEvent(new Event('click'))
  const hide=value=>{page.hidden=value;page.dispatchEvent(new Event('visibilitychange'))}
  assert.deepEqual(events,[])
  click()
  assert.equal(button['aria-pressed'],'true')
  hide(true);hide(false)
  assert.deepEqual(events,['play','pause','play'])
  click()
  hide(true);hide(false)
  assert.equal(button['aria-pressed'],'false')
  assert.equal(events.filter(a=>a==='play').length,2)
})

test('a late rejection from an interrupted play never stops a newer play',async()=>{
  const button=new EventTarget(),page=new EventTarget()
  button.setAttribute=(key,val)=>button[key]=val
  let reject
  const audio={play:()=>new Promise((resolve,fail)=>{reject=fail}),pause(){}}
  musicControl(button,audio,page)
  const click=()=>button.dispatchEvent(new Event('click'))
  click()
  click()
  audio.play=async()=>{}
  click()
  reject(Error('previous playback was interrupted'))
  await Promise.resolve()
  assert.equal(button['aria-pressed'],'true')
})
