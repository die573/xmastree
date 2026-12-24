import {readFileSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

// Standalone GLSL ES check for the raw ShaderMaterial programs.
// Supply the WebGL2 aliases and attributes injected by Three.js.
const shared=`#version 300 es
precision highp float;
precision highp int;
#define texture2D texture
`
const vert=`#define varying out
#define attribute in
uniform mat4 projectionMatrix, modelViewMatrix;
uniform mat3 normalMatrix;
in vec3 position,normal;
in vec2 uv;
`
const frag=`#define varying in
out vec4 outColor;
#define gl_FragColor outColor
`
let checks=0
for(const file of readdirSync('src').filter(name=>name.endsWith('.js'))){
  const source=readFileSync('src/'+file,'utf8')
  for(const [,type,body] of source.matchAll(/(vertex|fragment)Shader:\s*`([^`]+)`/g)){
    const vertex=type==='vertex'
    for(const gold of file==='particles.js'?[0,1]:[0]){
      const input=shared+(vertex?vert:frag)+'#define GOLD '+gold+'\n'+
        body.replace(/#include <\w+>/g,'') // Resolved by Three.js.
      const result=spawnSync('glslangValidator',['--stdin','-S',vertex?'vert':'frag'],{input,encoding:'utf8'})
      if(result.error)throw result.error
      assert.equal(result.status,0,file+' '+type+'\n'+result.stdout+result.stderr)
      checks++
    }
  }
}
assert.ok(checks>=14)
console.log(checks+' GLSL ES stages compiled.')