import {layout} from './shaping.js'
import {smooth} from './animation.js'

// Independent 2D renderer for devices without WebGL2 or floating-point targets.
export function fallback(canvas){
  const c=canvas.getContext('2d')
  const card=document.createElement('canvas')
  card.width=card.height=1440
  const g=card.getContext('2d')
  g.translate(720,720);g.scale(320,320)
  const circle=(x,y,r,color)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  const fade=g.createRadialGradient(0,0,.2,0,0,2)
  fade.addColorStop(0,'#1c4960');fade.addColorStop(.82,'#11273f');fade.addColorStop(.97,'#25425c');fade.addColorStop(1,'#aacbe3')
  circle(0,0,2,fade)
  g.save();g.clip()
  g.fillStyle='#cee2ef';g.fillRect(-2,1.19,4,1)
  for(let i=0;i<38;i++){
    const y=1.09-i*.064,r=(1.34+y)*.475
    for(let j=0;j<90;j++){
      const x=r*(2*Math.random()-1)
      g.strokeStyle=['#07372a','#0d5441','#12614b','#173e31','#a6c8c0'][j%5]
      g.lineWidth=.016
      g.beginPath();g.moveTo(x*.81,y-.21);g.lineTo(x,y+Math.random()*.06);g.stroke()
    }
    for(let k=0;k<6;k++){
      const x=r*(Math.random()*2-1)
      g.shadowBlur=15;g.shadowColor='#ffad22'
      circle(x,y,.019,'#fff1c4')
      g.shadowBlur=0
      if(k===1)circle(-x,y,.057,i%2?'#bb1526':'#edb445')
    }
  }
  g.restore()
  g.fillStyle='#ffdc86';g.beginPath()
  for(let i=0;i<10;i++){
    const r=i%2?.1:.224
    g.lineTo(r*Math.sin(i*Math.PI/5),-1.49-r*Math.cos(i*Math.PI/5))
  }
  g.fill()
  for(const [y,w,h,color] of [[1.38,1.54,.6,'#44241e'],[1.4,1.56,.04,'#dfad62'],[1.87,1.61,.14,'#291712'],[1.89,1.61,.026,'#e5bf74']]){
    g.fillStyle=color;g.fillRect(-w,y,2*w,h)
  }
  const flakes=Array.from({length:390},()=>[Math.random()*3.8-1.9,Math.random()*3.09])
  let rows=[],unit
  return {
    resize(w,h,dpr,frame){
      canvas.width=w*dpr;canvas.height=h*dpr;unit=frame.unit*dpr
    },
    prepare(images){rows=layout(images)},
    kick(){rows=[]},
    draw(t,dt,seq,spring,motion){
      c.setTransform(unit,0,0,unit,canvas.width*.5,canvas.height*.5)
      const bg=c.createRadialGradient(0,0,1,0,0,4)
      bg.addColorStop(0,'#193550');bg.addColorStop(1,'#040b16')
      c.fillStyle=bg;c.fillRect(-50,-50,100,100)
      if(motion)c.rotate(spring.x*.75)
      c.drawImage(card,-2.25,-2.25,4.5,4.5)
      c.fillStyle='#fff4dc'
      for(const [a,b] of flakes){
        const x=a+.05*Math.sin(t+b)+(motion?seq.swirl:0)*.62*Math.sin(t*5+b)
        const y=(b+t*.21)%3.09-1.9
        if(x*x+y*y<3.75)c.fillRect(x,y,.016,.016)
      }
      c.globalAlpha=seq.veil*.78;c.fillStyle='#020814'
      c.beginPath();c.arc(0,0,1.79,0,Math.PI*2);c.fill()
      c.globalAlpha=smooth(2.5,3.3,seq.age)*(1-smooth(7,8,seq.age))
      for(const {image,ratio,y} of rows){
        const w=image.width*ratio,h=image.height*ratio
        c.drawImage(image,-w*.5,-y-h*.5,w,h)
      }
      c.globalAlpha=1
    }
  }
}