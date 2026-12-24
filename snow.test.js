import test from 'node:test'
import assert from 'node:assert/strict'
import {deck,greetings} from './src/languages.js'
import {layout,shapeRows} from './src/shaping.js'
import {framing,quality} from './src/responsive.js'
import {Sequence} from './src/animation.js'
import {Spring} from './src/physics.js'
import {Cloud} from './src/simulation.js'
import {controls} from './src/input.js'

test('all 30 greetings appear once per shuffle, with no adjacent reuse',()=>{
  const draw=deck(),seen=new Set()
  assert.equal(greetings.length,30)
  let previous=[]
  for(let i=0;i<2000;i++){
    const current=draw()
    assert.ok([2,3].includes(current.length))
    for(const row of current){
      assert.ok(!previous.includes(row))
      assert.ok(!seen.has(row[0]))
      seen.add(row[0])
      assert.ok(row[1].length&&!row[1].includes('�'))
      if(seen.size===30)seen.clear()
    }
    previous=current
  }
})

test('camera framing and text extents on desktop, tablet and phone',()=>{
  for(const [w,h] of [[1920,1080],[1366,768],[1024,1366],[390,844],[320,568],[844,390]]){
    const {unit,fov}=framing(w,h)
    assert.ok(fov>0&&fov<130)
    const sphereRadius=9*2/Math.sqrt(8.43**2-4)
    assert.ok((sphereRadius+.09)*unit<Math.min(w,h)*.5)
    assert.ok(2.42*unit<h*.5)
    for(const count of [2,3]){
      const rows=layout(Array(count).fill({width:704,height:82}))
      for(const row of rows){
        const halfWidth=row.image.width*row.ratio*.5
        const halfHeight=row.image.height*row.ratio*.5
        assert.ok(Math.hypot(halfWidth,Math.abs(row.y)+halfHeight+.02,1.25)<1.94)
        assert.ok(halfHeight<.16)
      }
    }
  }
})

test('restarting through zoom and waiting for font shaping preserves continuity',()=>{
  const seq=new Sequence()
  seq.start(1)
  for(let i=0;i<200;i++)seq.step(1/60)
  assert.equal(seq.age,2.45)
  seq.ready=true
  for(let i=0;i<90;i++)seq.step(1/60)
  assert.ok(seq.veil>.97&&seq.zoom>.97)
  assert.equal(seq.start(1.3),2)
  assert.ok(seq.veil>.97&&seq.zoom>.97)
  seq.ready=true
  for(let i=0;i<300;i++)seq.step(1/30)
  assert.ok(seq.swirl<.01&&seq.zoom<.01&&seq.veil<.01)
})

test('particles stay inside the sphere under repeated maximum impulses',()=>{
  const spring=new Spring(),seq=new Sequence()
  for(const gold of [true,false]){
    const cloud=new Cloud(512,gold)
    for(let i=0;i<780;i++){
      if(i<220&&i%19===0){
        const dir=i%2?1:-1
        seq.start(1.55)
        seq.ready=true
        spring.kick(1.55,dir)
        cloud.lift(1.55,dir)
      }
      spring.step(1/60)
      seq.step(1/60)
      cloud.step(1/60,i/60,seq.swirl,spring.v)
      const p=cloud.p
      for(let j=0;j<p.length;j+=3){
        assert.ok(p[j+1]>=-1.271)
        assert.ok(p[j]**2+p[j+1]**2+p[j+2]**2<=1.936**2)
      }
    }
    assert.ok(Math.abs(spring.x)<.001)
    // Fine glitter remains suspended longer than the heavier snow.
    if(gold)for(let i=0;i<600;i++)cloud.step(1/60,i/60,0,0)
    assert.ok(cloud.p.some((y,i)=>i%3===1&&y< -1.26))
  }
})

test('tap, drag reversal, keyboard, motion filtering and permission denial',async()=>{
  let t=1000
  const events={},calls=[],button={setAttribute(){}},canvas={style:{},setPointerCapture(){}}
  globalThis.window={addEventListener:(key,handler)=>events[key]=handler,DeviceMotionEvent:{}}
  globalThis.document={querySelector:()=>button}
  globalThis.innerHeight=844;globalThis.innerWidth=390
  globalThis.performance={now:()=>t}
  const attach=()=>controls(canvas,new Spring(),(...args)=>calls.push(args),()=>true)
  attach()
  const event=x=>({clientX:x,clientY:120,timeStamp:t,isPrimary:true})
  canvas.onpointerdown(event(100));canvas.onpointerup(event(100))
  assert.equal(calls.length,1)
  t+=400
  canvas.onpointerdown(event(100));t+=20;canvas.onpointermove(event(150))
  t+=20;canvas.onpointermove(event(119));canvas.onpointerup(event(119))
  assert.equal(calls.length,2)
  assert.equal(calls[1][1],-1)
  t+=420
  events.keydown({code:'Space',preventDefault(){}})
  assert.equal(calls.length,3)
  t+=950
  events.keydown({code:'Space',target:{tagName:'BUTTON'},preventDefault(){}})
  assert.equal(calls.length,3)
  const sensor=x=>{t+=50;events.devicemotion({accelerationIncludingGravity:{x,y:9.8,z:0}})}
  sensor(0);sensor(.11);sensor(14)
  assert.equal(calls.length,3)
  sensor(-14);sensor(15);sensor(-12)
  assert.equal(calls.length,4)
  window.DeviceMotionEvent.requestPermission=async()=>'denied'
  attach()
  await button.onclick()
  assert.equal(calls.length,5)
  assert.ok(button.hidden)
})

test('vortex has depth after 3s',()=>{
  const cloud=new Cloud(1000)
  const seq=new Sequence()
  seq.start(1)
  seq.ready=true
  cloud.lift(1,1)
  for(let i=0;i<180;i++){
    seq.step(1/60)
    cloud.step(1/60,i/60,seq.swirl,0)
  }
  let inner=0,outer=0
  for(let i=0;i<cloud.p.length;i+=3){
    const r=Math.hypot(cloud.p[i],cloud.p[i+2])
    if(r<1.1)inner++
    if(r>1.45)outer++
  }
  assert.ok(inner>100&&outer>100)
})

test('shaping waits for fonts, draws whole phrases and uses RTL for Arabic',async()=>{
  const loaded=new Set(),drawn=[]
  globalThis.document={
    fonts:{async load(font,text){
      await Promise.resolve()
      loaded.add(font+text)
    }},
    createElement(){
      const canvas={}
      const ctx={
        measureText:text=>({width:text.length*10}),
        fillText(text){
          assert.ok(loaded.has(this.font+text))
          drawn.push([canvas.lang,text,this.direction,this.font])
        },
        getImageData(){
          const data=new Uint8ClampedArray(canvas.width*canvas.height*4)
          data.fill(255,0,canvas.width*4*32)
          return {data}
        },
        drawImage(){}
      }
      canvas.getContext=()=>ctx
      return canvas
    }
  }
  await shapeRows(greetings)
  assert.equal(drawn.length,30)
  for(const [code,text,font='Noto Serif'] of greetings){
    const actual=drawn.find(row=>row[0]===code)
    assert.equal(actual[1],text)
    assert.equal(actual[2],code==='ar'?'rtl':'ltr')
    assert.ok(actual[3].includes('"'+font+'"'))
  }
})

test('adaptive quality recovers resolution under a frame rate cap and backs off',()=>{
  globalThis.devicePixelRatio=1;globalThis.innerWidth=390;globalThis.innerHeight=844
  const run=(level,fps,seconds)=>{for(let i=0;i<fps*seconds+2;i++)level.measure(1/fps)}
  let resizes=0
  // A 30 Hz cap cannot be fixed with fewer pixels, so sharpness returns.
  const capped=quality(true,()=>resizes++)
  run(capped,30,20)
  assert.equal(capped.ratio(),1)
  assert.equal(resizes,2)
  // A GPU-bound phone speeds up, keeps the saving, and does not bounce back at once.
  const bound=quality(true,()=>{})
  run(bound,38,2.1);run(bound,58,4)
  assert.ok(Math.abs(bound.ratio()-.86)<1e-9)
  run(bound,60,30)
  assert.equal(bound.ratio(),1)
  // Severe slowdowns still reach the floor.
  const slow=quality(true,()=>{})
  for(const fps of [12,14,16,18,20])run(slow,fps,2.2)
  assert.ok(Math.abs(slow.ratio()-.58)<1e-9)
})
