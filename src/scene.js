import * as T from 'three'
import {sizeCanvas,sceneRatio} from './responsive.js'
import {atmosphere} from './atmosphere.js'
import {illuminate} from './lighting.js'
import {globe} from './globe.js'
import {tree} from './tree.js'
import {particles} from './particles.js'
import {letters} from './letters.js'

export function createScene(canvas,context,mobile){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false,powerPreference:'high-performance'})
  // Shader logs force a synchronous GPU round trip per program.
  renderer.debug.checkShaderErrors=!import.meta.env?.PROD
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(32,1,.1,32)
  const glass=new T.Group()
  scene.add(glass)
  const sky=atmosphere(scene)
  const lighting=illuminate(scene,renderer,camera,mobile)
  globe(glass,mobile)
  const evergreen=tree(glass,mobile)
  const clouds=[particles(glass,mobile?2300:4500,false),particles(glass,mobile?1050:2200,true)]
  const words=letters(glass)
  const present=sizeCanvas(renderer)
  let pixels
  return {
    compile:lighting.compile,
    restore(){
      renderer.resetState()
      lighting.restore()
    },
    prepare:words.prepare,
    kick(power,sign,motion){
      words.interrupt()
      if(motion)clouds.forEach(c=>c.lift(power,sign))
    },
    resize(w,h,dpr,frame,outputRatio){
      dpr=sceneRatio(mobile,w,h,dpr,outputRatio)
      pixels=frame.unit*dpr
      present(w,h,outputRatio)
      camera.aspect=frame.aspect;camera.fov=frame.fov;camera.updateProjectionMatrix()
      lighting.resize(w,h,dpr)
      sky.resize(frame,dpr)
    },
    draw(t,dt,seq,spring,motion,factor){
      const shake=motion?spring.x:0
      const zoom=motion?seq.zoom:0
      glass.position.set(shake*.94,Math.abs(shake)*.84,0)
      glass.rotation.set(shake*.32,shake*.46,-shake*.72)
      camera.position.set(.085*Math.sin(t*.31),.98+.038*Math.sin(t*.42),9-.57*zoom)
      camera.lookAt(0,-.085+.054*zoom,0)
      sky.update(t)
      evergreen(t,seq,pixels)
      for(const cloud of clouds)cloud.update(dt,t,seq,spring.v,pixels,factor,motion)
      words.update(t,dt,seq,pixels,motion,camera)
      lighting.render(seq,glass.position)
    }
  }
}
