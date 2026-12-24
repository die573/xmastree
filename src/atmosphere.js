import * as T from 'three'
import {random,texture,radial,geometry} from './util.js'

function backdrop(aspect,span){
  const rng=random(847),h=Math.round(1500/Math.max(1,aspect*.6))
  return texture(Math.round(h*aspect),h,(c,w,h)=>{
    const unit=h/span
    c.translate(w*.5,h*.5)
    c.scale(unit,unit)
    c.fillStyle='#040b16'
    c.fillRect(-w/unit,-span,2*w/unit,2*span)
    radial(c,0,.4,4.9,[[0,'#36618a'],[.47,'#193550'],[1,'#040b1600']])
    radial(c,-1.7,-1.6,3.2,[[0,'#193850a8'],[1,'#07101f00']])
    c.globalCompositeOperation='lighter'
    // Soft pools behind the defocused lights give the two sides slightly
    // different color temperatures without lifting the black level globally.
    radial(c,-3.04,.64,1.95,[[0,'#bc57193d'],[1,'#8a350000']])
    radial(c,2.4,-.78,2.48,[[0,'#356dab57'],[1,'#12447c00']])
    // Out-of-focus strings of amber lights with a soft aperture edge.
    for(let i=0;i<128;i++){
      const side=rng()<.5?1:-1
      const x=side*(1.55+rng()*4.6)
      const y=1.48-rng()**1.45*5.2
      const r=.014+.14*rng()**2
      c.globalAlpha=(.07+.52*rng()**2)*Math.min(1,Math.hypot(x,y)*.44)
      radial(c,x,y,r*3.6,[[0,'#ffb554aa'],[.26,'#ff911c45'],[1,'#ff8b1500']])
      radial(c,x,y,r,[[0,'#ffce83'],[.64,'#ffd181dd'],[.78,'#ffc360ca'],[1,'#ff951300']])
    }
    c.globalAlpha=1
    c.globalCompositeOperation='source-over'
    const floor=c.createLinearGradient(0,1.36,0,3.1)
    ;[[0,'#10244200'],[.2,'#192e48'],[.55,'#0c1828'],[1,'#020611']].forEach(([p,col])=>floor.addColorStop(p,col))
    c.fillStyle=floor;c.fillRect(-w/unit,1.36,w/unit*2,span)
    c.translate(0,1.88)
    c.scale(1,.208)
    radial(c,0,0,3.8,[[0,'#507aa7aa'],[1,'#366ba000']])
    for(const x of [-1.6,1.6])radial(c,x,.02,.94,[[0,'#eb963a55'],[1,'#e7953500']])
    radial(c,0,0,2.29,[[0,'#010308'],[.61,'#010308'],[.76,'#02040bbe'],[1,'#02040b00']])
  })
}
export function atmosphere(scene){
  const p=[],rng=random(45)
  for(let i=0;i<600;i++)p.push(rng()*17-8.5,rng()*10-5,-3-rng()*3)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},pixel:{value:1}},
    vertexShader:`uniform float time,pixel; varying float glow;
    void main(){
      vec3 p=position;
      p.x+=.12*sin(time*.27+p.z+p.y);
      p.y=mod(p.y+5.+time*(.014+.01*sin(p.x*3.)),10.)-5.;
      glow=.055+.32*pow(.5+.5*cos(position.x*73.+time*.6),3.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=(1.8+3.*sin(p.z*54.)*sin(p.z*54.))*pixel;
    }`,
    fragmentShader:`varying float glow;
    void main(){gl_FragColor=vec4(1.,.71,.36,glow*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`
  })
  const dust=new T.Points(geometry(p),material)
  scene.add(dust)
  let last,timer
  function paint({aspect,span}){
    scene.background?.dispose()
    scene.background=backdrop(aspect,span)
  }
  return {
    resize(frame,ratio){
      if(frame.aspect!==last){
        last=frame.aspect
        // Painting is slow. Stretch the old backdrop until the size settles.
        clearTimeout(timer)
        if(scene.background)timer=setTimeout(paint,140,frame)
        else paint(frame)
      }
      material.uniforms.pixel.value=ratio
    },
    update(t){material.uniforms.time.value=t}
  }
}
