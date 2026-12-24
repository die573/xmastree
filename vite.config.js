import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'

// Use local dependencies by default. CDN mode only needs Vite on the build host.
export default defineConfig(({mode})=>{
  const cdn=mode==='cdn'
  const root='https://cdn.jsdelivr.net/npm/three@0.180.0/'
  const three=root+'build/three.module.js'
  // The scene chunk is imported at runtime. Preloading it saves a round trip.
  const preload={
    name:'preload-scene',
    transformIndexHtml:{
      order:'post',
      handler(html,{bundle}){
        const scene=Object.values(bundle||{}).find(chunk=>chunk.type==='chunk'&&chunk.name==='scene')
        return scene&&[{tag:'link',attrs:{rel:'modulepreload',crossorigin:true,href:'./'+scene.fileName},injectTo:'head'}]
      }
    }
  }
  return {
    base:'./',
    optimizeDeps:cdn?{noDiscovery:true}:undefined,
    plugins:[preload,...cdn?[{
      name:'external-dependencies',
      enforce:'pre',
      transform(code,id){
        if(!id.replaceAll('\\','/').includes('/src/')||!id.endsWith('.js'))return
        if(id.endsWith('/fonts.js'))return 'export const loadFont=async()=>{}'
        return code.replaceAll("'three'", "'"+three+"'")
          .replaceAll("'three/addons/", "'"+root+"examples/jsm/")
      },
      transformIndexHtml:{
        order:'pre',
        handler(html){
          const fonts=['Noto Serif','Noto Serif Bengali','Noto Serif Devanagari','Noto Serif JP','Noto Serif KR','Noto Serif SC','Noto Serif Tamil','Noto Serif Thai','Noto Naskh Arabic']
          const links=fonts.map(f=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+f.replaceAll(' ','+')+':wght@600&display=swap">').join('')
          return html.replace('<head>','<head><script type="importmap">'+JSON.stringify({imports:{three}})+'</script>'+links)
        }
      }
    }]:[{
      name:'include-licenses',
      generateBundle(){
        const pkg=JSON.parse(readFileSync('package.json','utf8'))
        for(const dependency of Object.keys(pkg.dependencies)){
          const folder='node_modules/'+dependency+'/'
          const license=readdirSync(folder).find(name=>/^(license|ofl)(\.|$)/i.test(name))
          if(!license)continue
          this.emitFile({type:'asset',fileName:'licenses/'+dependency.split('/').pop()+'.txt',
            source:readFileSync(folder+license,'utf8')})
        }
      }
    }]],
    build:{
      // Inlined font subsets would be downloaded even when unused.
      assetsInlineLimit:file=>/\.woff2?$/.test(file)?false:undefined,
      chunkSizeWarningLimit:800
    }
  }
})