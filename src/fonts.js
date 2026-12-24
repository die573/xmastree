// Each stylesheet is fetched the first time a greeting needs it. Together they
// hold several hundred unicode-range rules, too many to block the first frame.
const families={
  'Noto Serif':()=>import('@fontsource/noto-serif/600.css'),
  'Noto Serif SC':()=>import('@fontsource/noto-serif-sc/600.css'),
  'Noto Serif JP':()=>import('@fontsource/noto-serif-jp/600.css'),
  'Noto Serif KR':()=>import('@fontsource/noto-serif-kr/600.css'),
  'Noto Serif Devanagari':()=>import('@fontsource/noto-serif-devanagari/600.css'),
  'Noto Serif Bengali':()=>import('@fontsource/noto-serif-bengali/600.css'),
  'Noto Serif Tamil':()=>import('@fontsource/noto-serif-tamil/600.css'),
  'Noto Serif Thai':()=>import('@fontsource/noto-serif-thai/600.css'),
  'Noto Naskh Arabic':()=>import('@fontsource/noto-naskh-arabic/600.css')
}
// A missing stylesheet falls back to a system font instead of failing the greeting.
export const loadFont=async family=>{
  try{await families[family]?.()}catch{ /* Use the fallback font. */ }
}
