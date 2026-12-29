/* De onde a pessoa veio, com que aparelho, e até onde ela foi. Sem guardar IP nem nome. */
const REDES=[['Instagram',/instagram|^ig$|^insta$/i],['Facebook',/facebook|^fb$|^fb\.|messenger|^m\.me/i],['TikTok',/tiktok/i],['WhatsApp',/whatsapp|^wa\.me|^wpp$|^zap$/i],['YouTube',/youtu/i],['Google',/google/i],['Kwai',/kwai/i],['X',/^x$|^x\.com|twitter|^t\.co$/i],['Pinterest',/pinterest/i],['Telegram',/telegram|^t\.me/i],['LinkedIn',/linkedin|^lnkd/i],['Bing',/bing/i],['ChatGPT',/chatgpt|openai/i],['QR Code',/^qr/i],['TripAdvisor',/tripadvisor/i]];
const rede=s=>REDES.find(([,r])=>r.test(s))?.[0];
const curto=(s,n=60)=>typeof s==='string'?s.replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,n):'';

export function origem({u={},k=[],r=''},ua='',casa=''){
  const s=curto(u?.utm_source);if(s)return rede(s)||s[0].toUpperCase()+s.slice(1);
  if(curto(u?.q))return 'QR Code';
  if(/Instagram/.test(ua))return 'Instagram';if(/FBAN|FBAV|FB_IAB/.test(ua))return 'Facebook';if(/musical_ly|BytedanceWebview|TikTok/i.test(ua))return 'TikTok';
  let h='';try{h=new URL(r).hostname.replace(/^(www|m|l|lm|out)\./,'')}catch{}
  if(h&&h!==casa.replace(/^www\./,'').split(':')[0])return rede(h)||curto(h);
  k=Array.isArray(k)?k:[];
  if(k.includes('ttclid'))return 'TikTok';if(k.includes('gclid'))return 'Google';if(k.includes('igshid')||k.includes('igsh'))return 'Instagram';if(k.includes('fbclid'))return 'Facebook';
  return 'Direto';
}
export const campanha=({u={}})=>curto([u?.utm_medium,u?.utm_campaign,u?.q].map(x=>curto(x)).filter(Boolean).join(' · '),90);
export const aparelho=ua=>/iPhone|iPad|iPod/.test(ua)?'iPhone':/Android/.test(ua)?'Android':'Computador';
export const navegador=ua=>/Instagram/.test(ua)?'Dentro do Instagram':/FBAN|FBAV|FB_IAB/.test(ua)?'Dentro do Facebook':/musical_ly|Bytedance/i.test(ua)?'Dentro do TikTok':/SamsungBrowser/.test(ua)?'Samsung Internet':/Edg/.test(ua)?'Edge':/OPR|Opera/.test(ua)?'Opera':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Outro';
export const robo=ua=>!ua||/bot|crawl|spider|slurp|preview|facebookexternalhit|HeadlessChrome|Lighthouse|curl|python|monitor/i.test(ua);

export const PARTES=['inicio','guia','passeios','quiz','trilha','sol','act','more','duvidas','bag','partner','end','pe'];
/* 0 entrou · 1 abriu a reserva · 2 escolheu o passeio · 3 escolheu o dia · 4 deixou o contato e viu o Pix · 5 disse que pagou */
export const passo=(e,d)=>e==='etapa'?({passeio:1,dia:2,reserva:3,reservapix:4})[d]||0:({abrir_reserva:1,escolher_passeio:2,pix_gerado:4,pix_informado:5})[e]||0;
