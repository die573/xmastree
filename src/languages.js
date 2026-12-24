export const greetings = [
  ['it','Buon Natale'], ['en','Merry Christmas'], ['fr','Joyeux Noël'],
  ['es','Feliz Navidad'], ['de','Frohe Weihnachten'], ['pt','Feliz Natal'],
  ['ru','С Рождеством!'], ['hi','क्रिसमस की शुभकामनाएँ','Noto Serif Devanagari'],
  ['id','Selamat Natal'], ['zh','圣诞快乐','Noto Serif SC'],
  ['ja','メリークリスマス','Noto Serif JP'], ['ko','메리 크리스마스','Noto Serif KR'],
  ['ar','عيد ميلاد مجيد','Noto Naskh Arabic'], ['uk','Веселого Різдва'],
  ['el','Καλά Χριστούγεννα'], ['pl','Wesołych Świąt'], ['tr','Mutlu Noeller'],
  ['vi','Giáng sinh vui vẻ'], ['ro','Crăciun fericit'], ['nl','Vrolijk kerstfeest'],
  ['sv','God Jul'], ['fi','Hyvää joulua'], ['hu','Boldog karácsonyt'],
  ['cs','Veselé Vánoce'], ['hr','Sretan Božić'], ['tl','Maligayang Pasko'],
  ['th','สุขสันต์วันคริสต์มาส','Noto Serif Thai'], ['bn','শুভ বড়দিন','Noto Serif Bengali'],
  ['sw','Krismasi Njema'], ['ta','இனிய கிறிஸ்துமஸ் வாழ்த்துகள்','Noto Serif Tamil']
]

export function deck() {
  let bag=[], previous=[]
  return () => {
    const next=[], count=Math.random()<.5?2:3
    while(next.length<count){
      if(!bag.length){
        bag=greetings.slice()
        for(let i=bag.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1))
          ;[bag[i],bag[j]]=[bag[j],bag[i]]
        }
      }
      const i=bag.findIndex(v=>!previous.includes(v)&&!next.includes(v))
      next.push(...bag.splice(i,1))
    }
    previous=next
    return next
  }
}
