// Only an explicit press starts playback. Keep user intent separate from
// pauses caused by tab visibility and stale play() promises.
export function musicControl(button,audio,page=document){
  let enabled=false,revision=0
  audio.volume=.32
  function reflect(){
    button.setAttribute('aria-pressed',String(enabled))
  }
  async function sync(){
    const id=++revision
    reflect()
    if(page.hidden||!enabled){
      audio.pause()
      return
    }
    try{
      await audio.play()
    }catch(error){
      if(id!==revision)return
      enabled=false
      reflect()
      console.warn('Music playback unavailable',error)
    }
  }
  button.hidden=false
  button.addEventListener('click',()=>{
    enabled=!enabled
    sync()
  })
  page.addEventListener('visibilitychange',sync)
}
