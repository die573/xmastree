import {fallback} from './fallback.js'

// Keep the WebGL canvas as the input surface throughout. Canvas2D needs a
// separate buffer because a WebGL canvas cannot change context type.
export function display(canvas,context,scene,makeFallback=fallback){
  let standby,layer,dimensions,images,lastFrame,restoring=false,failed=false,lost=false
  function backup(){
    if(!standby){
      layer=document.createElement('canvas')
      layer.className='standby'
      layer.setAttribute('aria-hidden','true')
      canvas.before(layer)
      standby=makeFallback(layer)
      if(images)standby.prepare(images)
    }
    if(dimensions)standby.resize(...dimensions)
    canvas.style.opacity='0'
  }
  function recover(error){
    if(context?.isContextLost())lost=true
    else{
      failed=true
      console.warn('Switching to Canvas renderer',error)
    }
    backup()
  }
  if(scene){
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      lost=true
      if(!standby){
        backup()
        // The next animation callback can be delayed in a throttled tab.
        if(lastFrame)standby.draw(...lastFrame)
      }
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      lost=false
      restoring=true
    })
  }
  return {
    get accelerated(){return !!scene&&!failed&&!lost&&!restoring},
    prepare(rows){
      images=rows
      scene?.prepare(rows)
      standby?.prepare(rows)
    },
    kick(power,sign,motion){
      images=null
      scene?.kick(power,sign,motion)
      standby?.kick()
    },
    resize(w,h,dpr,frame,outputRatio){
      dimensions=[w,h,dpr,frame,outputRatio]
      if(!scene||failed||lost){backup();return}
      if(!restoring){
        try{scene.resize(...dimensions)}catch(error){recover(error)}
      }
    },
    draw(...args){
      lastFrame=args
      if(scene&&!failed&&!lost){
        try{
          if(restoring){
            scene.restore()
            scene.resize(...dimensions)
            restoring=false
          }
          scene.draw(...args)
          if(!context.isContextLost()){
            if(standby){
              canvas.style.opacity=''
              layer.remove()
              standby=layer=null
            }
            return
          }
          lost=true
          backup()
        }catch(error){recover(error)}
      }
      standby.draw(...args)
    }
  }
}
