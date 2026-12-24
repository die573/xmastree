import * as T from 'three'
export const tau=2*Math.PI
export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function texture(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function mesh(parent,geo,material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material)
  parent.add(m)
  m.position.set(x,y,z)
  return m
}
export function radial(ctx,x,y,r,stops){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  for(const [at,color] of stops)g.addColorStop(at,color)
  ctx.fillStyle=g
  ctx.fillRect(x-r,y-r,r*2,r*2)
}
export function geometry(positions,colors){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}