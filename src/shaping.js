import {loadFont} from './fonts.js'

const cache=new Map()
export const inkWidth=1024,inkHeight=120

// Draw complete strings so the platform shaper handles joining, reordering
// and combining marks. Crop actual ink, including marks above the ascent.
async function shape([lang,text,family='Noto Serif']){
  const font='600 128px "'+family+'", "Noto Serif", Georgia, serif'
  await Promise.all([loadFont('Noto Serif'),loadFont(family)])
  await document.fonts.load(font,text).catch(()=>[])
  const canvas=document.createElement('canvas')
  canvas.lang=lang
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.font=font
  canvas.width=Math.ceil(ctx.measureText(text).width)+256
  canvas.height=384
  ctx.direction=lang==='ar'?'rtl':'ltr'
  ctx.textAlign='center'
  ctx.font=font
  ctx.fillStyle='#ffdd91'
  ctx.fillText(text,canvas.width*.5,218)
  const {width:w,height:h}=canvas
  const pixels=ctx.getImageData(0,0,w,h).data
  // Scan inwards from each side and stop at the first ink.
  let l=w,r=0,b=0,t=h
  for(let y=0;y<h;y++){
    const row=y*w
    let x=0
    while(x<w&&pixels[(row+x)*4+3]<25)x++
    if(x===w)continue
    if(x<l)l=x
    if(y<t)t=y
    b=y
    x=w-1
    while(x>r&&pixels[(row+x)*4+3]<25)x--
    if(x>r)r=x
  }
  const image=document.createElement('canvas')
  const scale=Math.min(inkWidth/(r-l+1),inkHeight/(b-t+1),1)
  image.width=Math.min(inkWidth,Math.ceil((r-l+1)*scale))
  image.height=Math.min(inkHeight,Math.ceil((b-t+1)*scale))
  const paint=image.getContext('2d',{willReadFrequently:true})
  paint.imageSmoothingQuality='high'
  paint.drawImage(canvas,l,t,r-l+1,b-t+1,0,0,image.width,image.height)
  // Safari keeps detached canvas memory for a while unless it is released.
  canvas.width=canvas.height=0
  return image
}
export function shapeRows(rows){
  return Promise.all(rows.map(row=>{
    if(!cache.has(row[1]))cache.set(row[1],shape(row))
    return cache.get(row[1])
  }))
}

export function layout(images){
  return images.map((image,index)=>{
    const ratio=Math.min(2.62/image.width,.274/image.height)
    return {image,ratio,y:.11+((images.length-1)*.5-index)*(images.length===3?.401:.49)}
  })
}
