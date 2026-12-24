const cache=new Map()

// Draw complete strings so the platform shaper handles joining, reordering
// and combining marks. Crop actual ink, including marks above the ascent.
async function shape([lang,text,family='Noto Serif']){
  const font='600 128px "'+family+'", "Noto Serif", Georgia, serif'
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
  let l=w,r=0,b=0,t=h
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(pixels[(y*w+x)*4+3]<25)continue
    l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y);t=Math.min(t,y)
  }
  const image=document.createElement('canvas')
  const scale=Math.min(704/(r-l+1),82/(b-t+1),.85)
  image.width=Math.ceil((r-l+1)*scale)
  image.height=Math.ceil((b-t+1)*scale)
  const paint=image.getContext('2d',{willReadFrequently:true})
  paint.imageSmoothingQuality='high'
  paint.drawImage(canvas,l,t,r-l+1,b-t+1,0,0,image.width,image.height)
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