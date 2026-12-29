const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ic=(n,s='')=>`<svg class="i"${s?` style="${s}"`:''}><use href="#${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const brl=v=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const guarda=(k,v)=>{try{localStorage[k]=v}catch{}};
const PC=matchMedia('(min-width:1000px)');
PC.addEventListener('change',()=>aberto()&&$('#cb').dataset.k!=='ok'&&draw());
let lang='pt';

/* ---------- pedido ---------- */
const NOVO={step:0,max:0,tour:'',priv:false,n:2,exp:null,medo:null,alvo:null,carro:'nao',local:'',drone:false,fotos:false,day:'',hour:CONFIG.horarios[0],name:'',tel:'',opt:false};
const S={...NOVO};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const horas=()=>[...(TOURS[S.tour]?.horas||[]),...CONFIG.horarios]; // cada passeio pode ter saídas só dele
const HOJE=iso(new Date());
const save=()=>guarda('reserva',JSON.stringify(S));
try{
  localStorage.removeItem('pedido'); // formato antigo
  const g=JSON.parse(localStorage.reserva||'{}');
  for(const k in NOVO)if(k in g)S[k]=g[k];
  if(!TOURS[S.tour])S.tour='',S.step=S.max=0;
  if(!horas().includes(S.hour))S.hour=NOVO.hour;
  if(!CARRO[S.carro])S.carro='nao';
  if(S.day<=HOJE||CONFIG.bloqueados.includes(S.day))S.day='';
  const teto=!S.tour?0:S.day?2:1;S.step=Math.min(S.step,teto);S.max=Math.min(S.max,teto);
}catch{}

const unit=(id=S.tour,n=S.n)=>{const t=TOURS[id];return S.priv&&t.priv?t.priv:t.tiers[Math.min(n,t.tiers.length)-1]};
const cars=()=>Math.ceil(S.n/TRANSPORTE.lugares);
const carroV=(k=S.carro)=>CARRO[k].x*TRANSPORTE.valor*cars();
const items=()=>[
  S.tour&&{i:'peak',t:TOURS[S.tour].t,d:`${S.n} × ${brl(unit())}`,v:unit()*S.n,go:'passeio'},
  S.carro!=='nao'&&{i:'car',t:'Transporte',d:CARRO[S.carro].t,v:carroV(),go:'reserva'},
  ...Object.keys(EXTRAS).filter(k=>S[k]).map(k=>({i:EXTRAS[k].i,t:EXTRAS[k].t,v:EXTRAS[k].v,go:'reserva'}))].filter(Boolean);
const total=()=>items().reduce((a,x)=>a+x.v,0);
const sinal=()=>Math.round(total()*CONFIG.sinal*100)/100;
const resto=()=>Math.round((total()-sinal())*100)/100;

/* ---------- traqueamento e lead ---------- */
const utm=Object.fromEntries([...new URLSearchParams(location.search)].filter(([k])=>k.startsWith('utm_')||k==='q'));
window.dataLayer=window.dataLayer||[];
/* visita: sem cookie e sem dado pessoal. O código some quando a pessoa fecha a aba */
const VISITA=(()=>{try{return sessionStorage.visita||=Math.random().toString(36).slice(2)+Date.now().toString(36)}catch{return Math.random().toString(36).slice(2)}})();
let lugar='inicio';
function avisa(e,d){
  if(!CONFIG.eventos)return;
  const b=JSON.stringify({v:VISITA,e,d,s:lugar,l:lang,u:utm,k:[...new URLSearchParams(location.search).keys()].slice(0,20),r:document.referrer});
  navigator.sendBeacon?.(CONFIG.eventos,b)||fetch(CONFIG.eventos,{method:'POST',keepalive:true,body:b}).catch(()=>{});
}
setInterval(()=>document.hidden||avisa('pulso'),15000);
document.addEventListener('visibilitychange',()=>avisa(document.hidden?'saiu':'pulso'));
const track=(event,data={})=>{dataLayer.push({event,...utm,...data});avisa(event,data.passo||data.passeio||data.origem)};
const contatoOk=()=>S.name.trim().length>1&&S.tel.replace(/\D/g,'').length>=10;
function lead(fase){
  if(!contatoOk())return;
  track('lead',{fase});
  // text/plain evita a checagem extra do navegador entre domínios
  if(CONFIG.leads)fetch(CONFIG.leads,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},body:JSON.stringify({fase,visita:VISITA,itens:items().map(x=>({t:x.t,d:x.d,v:x.v})),sinal:sinal(),quando:new Date().toISOString(),idioma:lang,...utm,...S,total:total()})}).catch(()=>{});
}

/* ---------- ajuda para escolher: muda a ordem da lista, nunca esconde passeio ---------- */
const PERG=[
 {k:'exp',q:'Já fez trilha antes?',o:['Nunca','Algumas vezes','Sempre'],i:['boot','leafi','peak']},
 {k:'medo',q:'Tem medo de altura?',o:['Não','Um pouco','Tenho']},
 {k:'alvo',q:'O que você procura?',o:['Foto incrível','Desafio','Mata e bichos','Dia leve']},
];
const respostas=()=>PERG.filter(p=>S[p.k]!==null);
function pontos(t){
  let p=0;
  if(S.exp!==null)p+=[t.esf<2,t.esf>0,t.esf>1][S.exp];
  if(S.medo!==null)p+=[true,t.alt<4,t.alt<2][S.medo];
  if(S.alvo!==null)p+=t.bom.includes(['foto','desafio','mata','leve'][S.alvo]);
  return p;
}
function ordem(){
  const l=Object.keys(TOURS).sort((a,b)=>pontos(TOURS[b])-pontos(TOURS[a]));
  if(!respostas().length)return [[],l];
  const topo=pontos(TOURS[l[0]]), n=Math.min(3,Math.max(2,l.filter(id=>pontos(TOURS[id])===topo).length));
  return [l.slice(0,n),l.slice(n)];
}

/* ---------- idiomas (textos.js: chave = texto em português) ---------- */
const TX=typeof D==='undefined'?{}:D; // sem o arquivo de traduções, o site segue em português
const PT=window.PT_NOVO||{};            // textos trocados no painel: original -> novo
function translate(root=document.body){
  const i=lang==='en'?0:1, w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;(n=w.nextNode());){
    n._pt??=n.nodeValue; const k=n._pt.trim(), t=TX[k];
    const v=lang!=='pt'&&t ? n._pt.replace(k,()=>t[i]) : PT[k] ? n._pt.replace(k,()=>PT[k]) : n._pt;
    if(n.nodeValue!==v)n.nodeValue=v;
  }
  root.querySelectorAll?.('[placeholder]').forEach(e=>{e.dataset.pt??=e.placeholder;e.placeholder=lang==='pt'?e.dataset.pt:TX[e.dataset.pt]?.[i]??e.dataset.pt});
  document.documentElement.lang={pt:'pt-BR',en:'en',es:'es'}[lang];
}
function idioma(l){lang=l;$$('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.lang===l));translate()}
$$('[data-lang]').forEach(b=>b.onclick=()=>{idioma(b.dataset.lang);guarda('idioma',lang)});

/* ---------- tema, faixa, bordas ---------- */
const icTema=()=>$('#theme use').setAttribute('href',document.documentElement.dataset.theme==='dark'?'#sun':'#moon');
$('#theme').onclick=()=>{const h=document.documentElement,d=h.dataset.theme!=='dark';d?h.dataset.theme='dark':delete h.dataset.theme;guarda('tema',d?'dark':'');icTema()};icTema();
$('#tape').innerHTML=[['shield','Guia bombeiro civil'],['helmet','Capacete'],['carab','Cadeirinha'],['rope','Corda na escalada'],['peak','130 subidas em 2026'],['rain','Choveu, não sobe']].map(([i,t])=>`<span>${ic(i)}<span>${t}</span></span>`).join('').repeat(6);
const ritmo=()=>$('#tape').style.animationDuration=$('#tape').scrollWidth/2/32+'s'; // 32 px por segundo: dá para ler
$$('.edge').forEach((s,n)=>{ // copa das árvores, desenhada por código
  let d='M0 64V40',x=0,k=n+3;
  while(x<2600){k=(k*37+11)%97;const r=16+k%22,y=26+k%18;d+=` Q${x+r/2} ${y-22} ${x+r} ${y}`;x+=r}
  s.setAttribute('viewBox','0 0 2600 64');s.setAttribute('preserveAspectRatio','xMidYMax slice');
  s.innerHTML=`<path d="${d} L2600 64Z" style="fill:${s.dataset.fill}"/>`;
});

/* ---------- abertura: a tela verde sai quando a foto do hero já chegou; o vídeo entra por cima da foto, que é o primeiro quadro dele ---------- */
const raiz=document.documentElement, hv=$('.hero video'), LARGO=matchMedia('(min-width:700px)');
const roda=()=>hv.src&&hv.play().catch(()=>{});
hv.onplaying=()=>hv.classList.add('on');
const filme=()=>{hv.classList.remove('on');const v=CONFIG.hero[+LARGO.matches];if(v){hv.src=v;roda()}else hv.removeAttribute('src')};
LARGO.addEventListener('change',filme);
document.addEventListener('visibilitychange',()=>document.hidden||roda());
addEventListener('pointerdown',()=>hv.paused&&roda(),{passive:true}); // iPhone em modo de pouca energia só libera vídeo depois de um toque
(async()=>{
  if(raiz.classList.contains('intro')){
    await Promise.race([Promise.all([$('.hero img').decode(),document.fonts?.ready,wait(1250)]).catch(()=>{}),wait(4000)]);
    raiz.classList.add('sai');setTimeout(()=>raiz.classList.remove('intro','sai'),460);
  }
  ritmo();filme();
})();
addEventListener('load',ritmo);

/* ---------- blocos da página ---------- */
$('#catalog').innerHTML=Object.entries(TOURS).map(([id,t])=>`<article class="pc${t.main?' main':''} rv"><button class="ph" data-ver="${id}"><img src="${t.capa}" alt="${t.t}" loading="lazy">${t.main||t.selo?`<span class="badge">${t.main?'O mais pedido':t.selo}</span>`:''}<span class="vf">${ic('cam')}<span>Ver fotos</span></span></button><button class="bd" data-book="${id}"><b>${t.t}</b><span class="d">${t.d}</span><span class="pe2"><strong>${t.tiers.length>1?'<small>a partir de</small> ':''}${brl(t.tiers.at(-1))}</strong><em>Reservar</em></span></button></article>`).join('');
$('#pepasseios').innerHTML=Object.entries(TOURS).map(([id,t])=>`<button data-ver="${id}">${t.t}</button>`).join('');
$('#creditos').innerHTML=CREDITOS.map(([o,a,l,u])=>`<a href="${u}" target="_blank" rel="noopener">${o}: ${a}</a> (${l})`).join(' · ')+'. <span>Outras fotos de apoio: Pexels. Imagens recortadas. Nascer do sol nos Dois Irmãos, vídeos e fotos da Pedra da Gávea: Tonny da Gávea.</span>';
$('#teaser').innerHTML=PERG[0].o.map((t,v)=>`<button class="tile" data-quiz="exp:${v}">${ic(PERG[0].i[v])}<span>${t}</span></button>`).join('');
$('#acao').innerHTML=ACAO.map(a=>`<div class="clip">${a.v?`<video src="${a.v}" data-poster="${a.img}" preload="none" muted loop playsinline></video>`:`<img src="${a.img}" alt="Tonny com um cliente" loading="lazy">`}<p>${a.t}</p></div>`).join('');
/* cartões de extra: os mesmos na página e na reserva */
function cartoesExtra(){
  const x=(id,i,t,d,v,on,img)=>`<button class="x" data-x="${id}" aria-pressed="${on}"><span class="th">${img?`<img src="${img}" alt="" loading="lazy">`:ic(i)}</span><div class="xt"><b>${t}</b><span>${d}</span></div><em>+${v}</em></button>`;
  return Object.entries(EXTRAS).map(([k,e])=>x(k,e.i,e.t,e.d,brl(e.v),S[k],e.img)).join('')
   +x('carro','car','Transporte',S.carro==='ida'?'Um carro busca você e leva até o passeio':'Um carro busca você e traz de volta',brl(carroV(S.carro==='nao'?'volta':S.carro)),S.carro!=='nao');
}
function liga(k){if(k==='carro')S.carro=S.carro==='nao'?'volta':'nao';else S[k]=!S[k];save();track('extra',{extra:k})}
function extras(){
  pinta($('#extras'),cartoesExtra());
  $$('#extras [data-x]').forEach(b=>b.onclick=()=>{liga(b.dataset.x);extras()});
  translate($('#extras'));
}
/* troca só o que mudou na tela: sem piscar foto, sem perder foco nem digitação */
function pinta(el,html){const t=document.createElement('div');t.innerHTML=html;filhos(el,t)}
function filhos(a,b){
  const x=[...a.childNodes],y=[...b.childNodes];
  y.forEach((n,i)=>x[i]?iguala(x[i],n):a.append(n));
  x.slice(y.length).forEach(n=>n.remove());
}
function iguala(a,b){
  if(a.nodeName!==b.nodeName||a.dataset?.id!==b.dataset?.id)return a.replaceWith(b);
  if(a.nodeType===3){if((a._pt??a.nodeValue)!==b.nodeValue){a.nodeValue=b.nodeValue;delete a._pt}return}
  for(const {name,value} of b.attributes)if(name!=='placeholder'&&a.getAttribute(name)!==value)a.setAttribute(name,value);
  for(const {name} of [...a.attributes])if(!b.hasAttribute(name)&&name!=='data-pt')a.removeAttribute(name);
  filhos(a,b);
}

/* ---------- rolagem ---------- */
function countUp(el){const to=+el.dataset.count,t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/1200);el.textContent=Math.round(to*(1-(1-p)**3)).toLocaleString('pt-BR');p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)}
const olha=(alvos,fn,op)=>{const o=new IntersectionObserver(es=>es.forEach(e=>fn(e,o)),op);alvos.forEach(e=>o.observe(e))};
olha($$('.rv,#stage'),(e,o)=>{if(!e.isIntersecting)return;e.target.classList.add('in');o.unobserve(e.target);if(e.target.id==='stage')e.target.querySelectorAll('[data-count]').forEach(countUp)},{threshold:.1});
olha($$('video[data-poster]'),(e,o)=>{if(e.isIntersecting){e.target.poster=e.target.dataset.poster;o.unobserve(e.target)}},{rootMargin:'700px'});
olha($$('video').filter(v=>v!==hv),e=>e.isIntersecting?e.target.play().catch(()=>{}):e.target.pause(),{threshold:.25});
olha([hv],e=>{if(hv.src)e.isIntersecting?roda():hv.pause()});
olha([$('.tape')],e=>$('#tape').style.animationPlayState=e.isIntersecting?'running':'paused');
function setTab(n){$('#ind').style.transform=`translateX(${n*100}%)`;$$('.tabs button').forEach((b,i)=>b.setAttribute('aria-current',i===n))}
const secoes=$$('#app>section,#app>footer');let tl;
olha(secoes,e=>{ // a seção que cruza o meio da tela manda no menu
  if(!e.isIntersecting)return;
  const s=e.target;
  if(!aberto()){lugar=s.id||s.className.split(' ').at(-1);clearTimeout(tl);tl=setTimeout(()=>avisa('secao'),1200)} // só conta se a pessoa parou ali
  if(s.dataset.tab)setTab(+s.dataset.tab);
  const n=$(`.nav [data-go="#${s.id}"]`);
  if(n||s.id==='inicio')$$('.nav button').forEach(b=>b.setAttribute('aria-current',b===n));
  if(secoes.indexOf(s)>1)dica();
},{rootMargin:'-49% 0px -50%'});
/* paralaxe da cena do guia: cada camada segue a rolagem num ritmo, com atraso suave.
   Com "Reduzir movimento" ligado, anda só um terço */
const cena=$('#stage'), camadas=$$('#stage [data-p]').map(e=>[e,e.dataset.p*(calm?.34:1)]);
let cenaOn=false, cenaQ=0, cenaY=null;
function flutua(){
  cenaQ=0;
  const b=cena.getBoundingClientRect(), alvo=Math.max(-1,Math.min(1,(b.top+b.height/2-innerHeight/2)/(innerHeight/2+b.height/2)));
  cenaY=cenaY===null?alvo:cenaY+(alvo-cenaY)*.14;
  camadas.forEach(([e,p])=>e.style.transform=`translate3d(0,${(-cenaY*p).toFixed(2)}px,0)`);
  if(cenaOn&&Math.abs(alvo-cenaY)>.001)passoCena();
}
const passoCena=()=>{if(cenaOn&&!cenaQ)cenaQ=requestAnimationFrame(flutua)};
olha([cena],e=>{cenaOn=e.isIntersecting;passoCena()});
addEventListener('scroll',passoCena,{passive:true});addEventListener('resize',passoCena);
/* a botinha anda em cima da trilha */
const rota=$('#rota'), pts=Array.from({length:201},(_,i)=>rota.getPointAtLength(rota.getTotalLength()*i/200));
let naTrilha=false, quadro=0;
function anda(){
  quadro=0;
  const p=$('#path').getBoundingClientRect(), sv=rota.closest('svg').getBoundingClientRect();
  const pt=pts[Math.round(200*Math.min(1,Math.max(0,(innerHeight*.55-p.top)/p.height)))];
  $('#walker').style.transform=`translate(${sv.left-p.left+pt.x/32*sv.width}px,${pt.y/1000*p.height}px)`;
  $('#feito').style.clipPath=`inset(-20px -40px ${100-pt.y/10}% -40px)`;
}
const passoTrilha=()=>{if(naTrilha&&!quadro)quadro=requestAnimationFrame(anda)};
olha([$('#path')],e=>{naTrilha=e.isIntersecting;passoTrilha()});
addEventListener('scroll',passoTrilha,{passive:true});addEventListener('resize',passoTrilha);
$$('[data-go]').forEach(b=>b.onclick=()=>$(b.dataset.go).scrollIntoView());

/* ---------- aviso e WhatsApp ---------- */
let tt;
function toast(msg,action){
  const t=$('#toast');t.innerHTML=`<span class="ava"></span><span><span>${msg}</span>${action?'<u>Continuar</u>':''}</span>`;
  t.onclick=()=>{t.classList.remove('on');action&&action()};translate(t);t.classList.add('on');
  clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),action?9000:2800);
}
function zap(txt,origem){
  track('whatsapp',{origem});
  if(!CONFIG.whatsapp)return toast('O WhatsApp do Tonny entra aqui em breve.');
  open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(txt)}`,'_blank','noopener');
}
$$('[data-zap]').forEach(b=>b.onclick=()=>zap(b.dataset.zap==='parceiro'?'Oi, Tonny! Sou guia e quero ser parceiro.':'Oi, Tonny! Vim pelo site e tenho uma dúvida.',b.dataset.zap||'geral'));
/* sempre em português: quem lê é o Tonny */
function mensagem(abre){
  return [abre,'',
   ...items().map(x=>`• ${x.t}${x.d?` (${x.d})`:''}: ${brl(x.v)}`),
   TOURS[S.tour].priv&&(S.priv?'• Privativo':'• Em grupo'),
   `Data: ${S.day.split('-').reverse().join('/')}${/^\d/.test(S.hour)?' às ':' · '}${S.hour}`,
   S.carro!=='nao'&&`Buscar em: ${S.local||'a combinar'}`,
   `Total: ${brl(total())} · Reserva: ${brl(sinal())}`,
   respostas().length&&'\nSobre mim\n'+respostas().map(p=>`${p.q} ${p.o[S[p.k]]}`).join('\n'),
   `\nNome: ${S.name.trim()} · WhatsApp: ${S.tel}`,lang!=='pt'&&`Idioma: ${lang.toUpperCase()}`].filter((x,i)=>x||i===1).join('\n');
}

/* ---------- mochila e ajuda ---------- */
$$('#pack .tile').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');$('#bar').style.width=$$('#pack [aria-pressed=true]').length/6*100+'%'});
const QA=$$('#duvidas details').map(d=>[d.querySelector('summary span'),d.querySelector('p')]);
function sheet(on){$('#sheet').classList.toggle('on',on);$('#shade').classList.toggle('on',on);if(on){
  $('#asks').innerHTML=QA.map(([q],i)=>`<button data-q="${i}">${q.firstChild._pt??q.textContent}</button>`).join('');translate($('#sheet'));
  $$('[data-q]').forEach(b=>b.onclick=()=>{const [q,a]=QA[b.dataset.q];
    $('#chat').insertAdjacentHTML('beforeend',`<div class="msg me">${q.textContent}</div>`);
    setTimeout(()=>{$('#chat').insertAdjacentHTML('beforeend',`<div class="msg">${a.textContent}</div>`);$('#chat').scrollTop=1e5},300);$('#chat').scrollTop=1e5});
}}
$$('[data-help]').forEach(b=>b.onclick=()=>{escondeDica();sheet(true)});
$('#shade').onclick=()=>sheet(false);$('[data-close]').onclick=()=>sheet(false);
/* aviso que sobe da aba Dúvidas uma vez por visita e some quando a barrinha enche */
let dicaFoi=false;
const escondeDica=()=>{const d=$('#dica');d.classList.remove('on');d.inert=true};
function dica(){
  if(dicaFoi||aberto()||$('#ver').open||$('#sheet').classList.contains('on'))return;
  dicaFoi=true;const d=$('#dica');d.inert=false;d.classList.add('on');
  d.querySelector('i').onanimationend=escondeDica;
}

/* ---------- prévia do passeio: fotos e vídeos em carrossel; só baixa o vídeo que está na tela ---------- */
const ver=$('#ver'), foto=f=>f.includes('/')?f:`img/g_${f}.webp`;
function previa(id){
  const t=TOURS[id], n=t.fotos.length;
  ver.innerHTML=`<div class="vf2"><div class="vr">${t.fotos.map(([f,l,v],i)=>`<figure>${v?`<video src="${v}" ${i?'data-':''}poster="${foto(f)}" preload="none" muted loop playsinline></video>`:`<img src="${foto(f)}" alt="" width="900" height="1125" loading="${i?'lazy':'eager'}">`}<figcaption>${l}</figcaption></figure>`).join('')}</div>
    <button class="seta" data-p="-1" aria-label="Foto anterior">${ic('back')}</button><button class="seta" data-p="1" aria-label="Próxima foto">${ic('back')}</button>
    <div class="pts">${t.fotos.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div></div>
   <div class="vt"><h3>${t.t}</h3><p>${t.d}</p><p class="nivel">${ic(t.mar?'boat':'boot')}<span>${t.lvl}</span></p>
    <div class="vb"><div class="price">${t.tiers.length>1?'<small>a partir de</small>':'<small>por pessoa</small>'}${brl(t.tiers.at(-1))}</div><button class="btn" id="vreserva"><span>Reservar</span></button></div></div>
   <button class="round vx" aria-label="Fechar">${ic('x')}</button>`;
  translate(ver);
  const tr=ver.querySelector('.vr'), pts=[...ver.querySelectorAll('.pts i')], filmes=[...tr.children].map(f=>f.querySelector('video')), set=[...ver.querySelectorAll('.seta')];
  const onde=()=>Math.round(tr.scrollLeft/tr.clientWidth);
  const marca=()=>{const k=onde();filmes.forEach((v,i)=>{if(!v)return;if(Math.abs(i-k)<2&&v.dataset.poster){v.poster=v.dataset.poster;delete v.dataset.poster}i===k?v.play().catch(()=>{}):v.pause()});pts.forEach((p,i)=>p.classList.toggle('on',i===k));set[0].disabled=!k;set[1].disabled=k===n-1};
  tr.onscroll=marca;set.forEach(b=>b.onclick=()=>tr.scrollTo({left:(onde()+ +b.dataset.p)*tr.clientWidth,behavior:calm?'auto':'smooth'}));
  ver.onkeydown=e=>{const p={ArrowLeft:-1,ArrowRight:1}[e.key];if(p){e.preventDefault();set[p<0?0:1].click()}};
  ver.querySelector('.vx').onclick=fechaVer;
  ver.querySelector('#vreserva').onclick=()=>{ver.close();escolhe(id);aberto()?ir('dia'):abrir('dia')};
  escondeDica();ver.showModal();marca();track('ver_fotos',{passeio:id});
  if(!hist&&!saindo){history.pushState({montador:1},'');hist=true}
}
function fechaVer(){ver.close();if(hist&&!aberto()){hist=false;saindo=true;history.back()}}
ver.onclose=()=>ver.querySelectorAll('video').forEach(v=>v.pause());
ver.oncancel=e=>{e.preventDefault();fechaVer()};
ver.onclick=e=>e.target===ver&&fechaVer();

/* ---------- montador ---------- */
const PASSOS=[['passeio','Passeio'],['dia','Dia'],['reserva','Reserva']];
const passo=()=>PASSOS[S.step][0];
const aberto=()=>$('#cfg').classList.contains('on');
const LOC={pt:'pt-BR',en:'en-US',es:'es-ES'};
const dataTxt=(f={weekday:'short',day:'2-digit',month:'short'})=>new Date(S.day+'T12:00').toLocaleDateString(LOC[lang],f);
let mes=0, pix=false, ajuda=false, trocouContato=false;
const head=(h,help)=>`<h2>${h}</h2>${help?`<p class="help">${help}</p>`:''}`;
const pr=on=>`aria-pressed="${!!on}"`;
const pess=()=>`${S.n} <span>${S.n>1?'pessoas':'pessoa'}</span>`;
/* um só tipo de cartão de escolha no montador inteiro */
const op=(attr,on,{img,i,t,d='',v='',sel='',id=''})=>`<button class="op${img?' foto':''}" ${id?`data-id="${id}"`:''} ${attr} ${pr(on)}>${img?`<img src="${img}" alt="">`:ic(i)}<span class="tx">${sel?`<em>${sel}</em>`:''}<b>${t}</b>${d?`<small>${d}</small>`:''}${v?`<strong>${v}</strong>`:''}</span><i class="ck">${ic('ok')}</i></button>`;
const contato=()=>`<div class="duo"><div class="field" id="fn">${ic('one')}<input data-in="name" autocomplete="given-name" placeholder="Seu nome" aria-label="Seu nome"></div>
  <div class="field" id="ft">${ic('zap','color:#1FA855;--duo:#25D366')}<input data-in="tel" type="tel" autocomplete="tel" placeholder="WhatsApp com DDD" aria-label="WhatsApp com DDD"></div></div><p class="err" id="err" role="alert"></p>`;
/* o que já entrou no pacote; cada linha leva de volta para a etapa dela */
const linhas=()=>{
  const it=items(), l=(i,t,d,v,go)=>`<button data-ir="${go}">${ic(i)}<span class="tx"><span>${t}</span>${d?`<span class="d">${d}</span>`:''}</span>${v?`<strong>${brl(v)}</strong>`:''}<u>trocar</u></button>`;
  const [t,...mais]=it;
  return !t?'':l(t.i,t.t,t.d,t.v,t.go)
   +(S.max>0?l('many',pess(),TOURS[S.tour].priv?(S.priv?'Privativo':'Em grupo'):'',0,'dia'):'')
   +(S.day?l('cal',`${dataTxt()} · <span>${S.hour}</span>`,'',0,'dia'):'')
   +mais.map(x=>l(x.i,x.t,x.d,x.v,x.go)).join('')
   +`<div class="tt"><span>Total</span><strong>${brl(total())}</strong></div>`;
};

const TELA={
passeio(){
  const cartao=id=>{const t=TOURS[id];return `<div class="opw" data-id="${id}">${op(`data-tour="${id}"`,S.tour===id,{img:t.capa,t:t.t,d:t.d,v:`${t.tiers.length>1?'<span>a partir de</span> ':''}${brl(t.tiers.at(-1))}`})}<button class="mini" data-ver="${id}" aria-label="Ver fotos: ${t.t}">${ic('cam')}</button></div>`};
  const [sim,outros]=ordem();
  return head('Escolha o passeio')
   +`<div class="ajuda ${ajuda?'on':''}"><button id="ajuda" aria-expanded="${ajuda}"><span class="ava"></span><span class="tx"><b>Não sabe qual escolher?</b><small>Responda 3 perguntas rápidas</small></span>${ic('back')}</button>
     <div class="abre" ${ajuda?'':'inert'}><div class="pergs">${PERG.map(p=>`<fieldset><legend>${p.q}</legend><div class="chips">${p.o.map((o,v)=>`<button data-r="${p.k}:${v}" ${pr(S[p.k]===v)}>${o}</button>`).join('')}</div></fieldset>`).join('')}${sim.length?`<button id="ver3"><span>Ver o que combina comigo</span>${ic('back')}</button>`:''}</div></div></div>
    <div class="lista">${sim.length?`<h3 data-id="h1">Combina com você</h3>${sim.map(cartao).join('')}<h3 data-id="h2">Todos os outros</h3>`:''}${outros.map(cartao).join('')}</div>`;
},
dia(){
  const t=TOURS[S.tour], cada=v=>`${brl(v)} <span>por pessoa</span>`, h=new Date(), m=new Date(h.getFullYear(),h.getMonth()+mes,1), fim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  let c=['D','S','T','Q','Q','S','S'].map(d=>`<s>${d}</s>`).join('')+'<span></span>'.repeat(m.getDay());
  for(let d=1;d<=fim;d++){const k=iso(new Date(m.getFullYear(),m.getMonth(),d));c+=`<button data-day="${k}" ${pr(S.day===k)} ${k<=HOJE||CONFIG.bloqueados.includes(k)?'disabled':''}>${d}</button>`}
  const jeito=(priv,nome,v)=>`<button data-priv="${priv}" ${pr(S.priv===priv)}><b>${nome}</b><small>${cada(v)}</small></button>`;
  return head('Quantos vão e quando?')
   +`<div class="cols"><div class="gente"><div class="stepper"><button data-n="-1" aria-label="Menos uma pessoa" ${S.n<2?'disabled':''}>−</button><b>${pess()}</b><button data-n="1" aria-label="Mais uma pessoa" ${S.n>11?'disabled':''}>+</button></div>`
   +(t.priv?`<div class="jeito">${jeito(false,'Em grupo',t.tiers[Math.min(S.n,t.tiers.length)-1])}${jeito(true,'Só a minha turma',t.priv)}</div>`:`<p class="fine">${cada(unit())}</p>`)
   +(S.tour==='gavea'&&(S.exp===0||S.medo===2)?`<div class="aviso">${ic('heart')}<p><span>A Gávea é puxada e tem escalada. Se bater a dúvida, fale com o Tonny ou veja uma mais leve.</span> <button data-ir="passeio">Ver outros passeios</button></p></div>`:'')
   +`</div><div class="quando"><div class="calh"><button data-mes="-1" aria-label="Mês anterior" ${mes?'':'disabled'}>${ic('back')}</button><h3>${m.toLocaleDateString(LOC[lang],{month:'long',year:'numeric'})}</h3><button data-mes="1" aria-label="Próximo mês" ${mes>4?'disabled':''}>${ic('back')}</button></div><div class="cal">${c}</div></div>`
   +`<div class="hora"><h3>Horário de início</h3><div class="hrs">${horas().map(x=>`<button data-hour="${x}" ${pr(S.hour===x)}${/^\d/.test(x)?'':' class="larga"'}>${/^\d/.test(x)?'':ic('sun')}<span>${x}</span></button>`).join('')}</div>${/^\d/.test(S.hour)?'':'<p class="fine">A saída é de madrugada. O Tonny combina a hora com você no WhatsApp.</p>'}</div></div>`;
},
reserva(){
  if(pix){const cod=codigoPix();return head('Pague e garanta a sua data',`${TOURS[S.tour].t} · ${pess()} · ${dataTxt()} · <span>${S.hour}</span>`)
    +`<div class="cols pagar"><div class="pixv"><small>Valor da reserva</small><b>${brl(sinal())}</b>${CONFIG.pix.chave?'':qrSimulado()+'<small>Demonstração. Este código não cobra nada.</small>'}</div>
      <div><button class="btn verde" id="copy"><span>Copiar código Pix</span></button><p class="cod">${esc(cod)}</p>
      <ol class="ol"><li><span>Abra o app do seu banco e escolha Pix.</span></li><li><span>${CONFIG.pix.chave?'Cole o código e confirme o pagamento.':'Cole o código ou leia o QR Code.'}</span></li><li><span>Volte aqui e toque em Já paguei.</span></li></ol></div></div>`}
  const vai=S.carro!=='nao';
  return head('Para quem é a reserva?')
   +(contatoOk()&&!trocouContato?`<div class="resumo"><button id="mudar">${ic('one')}<span class="tx"><span>${esc(S.name)}</span><span class="d">${esc(S.tel)}</span></span><u>trocar</u></button></div><p class="err" id="err" role="alert"></p>`:contato())
   +`<h3>Quer somar algo? <small>É opcional</small></h3><div class="xs">${cartoesExtra()}</div>
    <div class="abre ${vai?'on':''}" ${vai?'':'inert'}><div class="onde"><div class="chips">${['volta','ida'].map(k=>`<button data-carro="${k}" ${pr(S.carro===k)}>${CARRO[k].t}</button>`).join('')}</div><div class="field">${ic('pin')}<input id="local" data-in="local" autocomplete="street-address" placeholder="Onde o carro busca você?" aria-label="Onde o carro busca você?"></div>${cars()>1?`<p class="fine">${cars()} <span>carros para o seu grupo.</span></p>`:''}</div></div>`
   +`<div class="paga"><div><span>Você paga agora, no Pix</span><b>${brl(sinal())}</b></div><div><span>No dia do passeio</span><b>${brl(resto())}</b></div></div>
    <label class="check"><input type="checkbox" id="optin" ${S.opt?'checked':''}><span>Quero receber novas datas e ofertas no WhatsApp.</span></label>
    <button class="alt" id="antes">${ic('zap','color:#1FA855;--duo:#25D366')}<span>Prefiro falar com o Tonny antes</span></button><p class="fine">Valores para referência. O Tonny confirma tudo no WhatsApp.</p>`;
}};
/* shortcut: QR só de desenho, para apresentar a tela; trocar pelo QR da API de pagamento quando ela entrar */
function qrSimulado(){
  let r='',k=7;
  for(let y=0;y<29;y++)for(let x=0;x<29;x++){k=(k*73+41)%251;const canto=(x<8&&y<8)||(x>20&&y<8)||(x<8&&y>20),meio=x>9&&x<19&&y>9&&y<19;if(!canto&&!meio&&k%2)r+=`M${x} ${y}h1v1h-1z`}
  const c=(x,y)=>`M${x} ${y}h7v7h-7zM${x+1} ${y+1}v5h5v-5zM${x+2} ${y+2}h3v3h-3z`;
  return `<div class="qr" role="img" aria-label="QR Code simulado"><svg viewBox="0 0 29 29" shape-rendering="crispEdges"><path fill="#15140F" fill-rule="evenodd" d="${r}${c(0,0)}${c(22,0)}${c(0,22)}"/></svg><img src="img/selo.webp" alt=""></div>`;
}
/* Pix copia e cola (BR Code do Banco Central) */
function crc(s){let c=0xFFFF;for(const h of s){c^=h.charCodeAt()<<8;for(let i=0;i<8;i++)c=(c&0x8000?c<<1^0x1021:c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
function codigoPix(p=CONFIG.pix,v=sinal()){
  if(!p.chave)return 'DEMONSTRACAO-SEM-VALOR';
  const f=(id,x)=>id+String(x.length).padStart(2,'0')+x;
  const s=f('00','01')+f('26',f('00','br.gov.bcb.pix')+f('01',p.chave))+f('52','0000')+f('53','986')+f('54',v.toFixed(2))+f('58','BR')+f('59',p.nome)+f('60',p.cidade)+f('62',f('05','***'))+'6304';
  return s+crc(s);
}

function draw(back){
  S.max=Math.max(S.max,S.step);
  const p=passo(), t=TOURS[S.tour], cb=$('#cb'), key=p+(pix?'pix':'');
  pinta($('#prog'),PASSOS.map(([k,nome],n)=>`<button data-ir="${k}" class="${n<S.step?'done':n===S.step?'now':''}" ${n>S.max||!t&&n?'disabled':''} ${n===S.step?'aria-current="step"':''}><i>${n<S.step?ic('ok'):n+1}</i><span>${nome}</span></button>`).join(''));
  pinta($('#faixa'),t?`<img src="${t.capa}" alt=""><span class="tx"><b>${t.t}</b><small>${[pess(),S.day&&`${dataTxt({day:'numeric',month:'short'})} · <span>${S.hour}</span>`].filter(Boolean).join(' · ')}</small></span><u>ver pacote</u>`:`${ic('peak')}<span class="tx"><b>Seu pacote</b><small><span>O que você escolher aparece aqui</span></small></span>`);
  $('#faixa').disabled=!t;
  pinta($('#nota'),`<h3><span>Seu pacote</span><button class="fx" id="nfecha" aria-label="Fechar">${ic('x')}</button></h3>${linhas()||'<p>O que você escolher aparece aqui</p>'}`);
  const src=t?(t.fotos[0]?foto(t.fotos[0][0]):t.capa):$('.hero img').getAttribute('src'), im=$('#pvimg');
  if(PC.matches&&im.getAttribute('src')!==src){im.src=src;im.classList.remove('sw');im.offsetWidth;im.classList.add('sw')}
  $('#cfg').classList.toggle('vazio',!t);$('#cfg').classList.toggle('pagando',pix);
  if(cb.dataset.k===key)pinta(cb,TELA[p]());
  else{cb.dataset.k=key;cb.classList.toggle('back',!!back);cb.innerHTML=TELA[p]();cb.scrollTop=0;track('etapa',{passo:key,passeio:S.tour})}

  const on=(sel,fn)=>$$('#cfg '+sel).forEach(b=>b.onclick=()=>fn(b.dataset,b));
  $$('#cb [data-in]').forEach(e=>{if(e!==document.activeElement)e.value=S[e.dataset.in];e.oninput=()=>{S[e.dataset.in]=e.value;save()};if(e.tagName==='INPUT')e.onkeydown=k=>k.key==='Enter'&&next()});
  on('[data-ir]',d=>ir(d.ir));
  on('#nfecha',()=>pacote(false));
  on('[data-tour]',d=>{escolhe(d.tour);ir('dia')}); // escolheu, já segue
  on('[data-ver]',d=>previa(d.ver));
  on('[data-x]',d=>{liga(d.x);draw()});
  on('#ajuda',()=>{ajuda=!ajuda;draw()});
  on('[data-r]',d=>{const [k,v]=d.r.split(':');S[k]=S[k]===+v?null:+v;track('preferencia',{[k]:S[k]});draw()});
  on('#ver3',()=>rolaAte($('#cb .lista'),10));
  on('[data-n]',d=>{S.n=Math.min(12,Math.max(1,S.n+ +d.n));draw()});
  on('[data-priv]',d=>{S.priv=d.priv==='true';draw()});
  on('[data-carro]',d=>{S.carro=d.carro;track('extra',{extra:'transporte_'+d.carro});draw()});
  on('[data-mes]',d=>{mes+=+d.mes;draw()});
  on('[data-day]',d=>{S.day=d.day;draw()});
  on('[data-hour]',d=>{S.hour=d.hour;draw()});
  on('#mudar',()=>{trocouContato=true;draw()});
  on('#antes',()=>{if(valida()){lead('conversa');zap(mensagem('Oi, Tonny! Montei este passeio no site e quero falar com você antes de reservar.'),'antes_de_pagar')}});
  on('#copy',(d,b)=>{const diz=x=>{b.innerHTML=`<span>${x}</span>`;translate(b)};
    navigator.clipboard?.writeText(codigoPix()).then(()=>{diz('Código copiado');setTimeout(()=>diz('Copiar código Pix'),2200)},()=>toast('Segure o código para copiar.'))});
  if($('#optin'))$('#optin').onchange=e=>{S.opt=e.target.checked;save()};

  const fim=p==='reserva';
  pinta($('#clabel'),`<span>${fim?'Você paga agora':'Total'}</span>`);
  $('#total').textContent=t?brl(fim?sinal():total()):'R$ –';
  $('#cnext').innerHTML=`<span>${pix?'Já paguei':fim?'Reservar':'Continuar'}</span>`;
  $('#cnext').setAttribute('aria-disabled',p==='passeio'&&!t||p==='dia'&&!S.day);
  $('#cback').style.visibility=S.step||pix?'':'hidden';
  translate($('#cfg'));save();
}
// o calendário abre no mês do dia escolhido; sem dia, pula para o próximo mês quando este está no fim
const mesInicial=()=>{const h=new Date(),d=S.day?new Date(S.day+'T12:00'):new Date(h.getFullYear(),h.getMonth(),h.getDate()+4);return (d.getFullYear()-h.getFullYear())*12+d.getMonth()-h.getMonth()};
function ir(nome){if(nome==='dia')mes=mesInicial();const i=PASSOS.findIndex(x=>x[0]===nome),volta=i<S.step||pix;S.step=i;pix=false;pacote(false);draw(volta)}
/* resumo que sobe no celular; no computador ele já fica ao lado */
function pacote(on){$('#nota').classList.toggle('on',on);$('#veu').classList.toggle('on',on)}
$('#faixa').onclick=()=>pacote(true);$('#veu').onclick=()=>pacote(false);

/* rola só o miolo; scrollIntoView moveria o montador inteiro */
const rolaAte=(e,folga)=>{const cb=$('#cb');if(e)cb.scrollTo({top:cb.scrollTop+e.getBoundingClientRect().top-cb.getBoundingClientRect().top-folga,behavior:calm?'auto':'smooth'})};
const treme=s=>$(s)?.animate([{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'none'}],260);
function valida(){
  if(contatoOk())return true;
  const okN=S.name.trim().length>1, e=$('#err');
  $('#fn')?.classList.toggle('bad',!okN);$('#ft')?.classList.toggle('bad',S.tel.replace(/\D/g,'').length<10);
  e.textContent=okN?'Digite o número com DDD.':'Escreva o seu nome.';translate(e);
  rolaAte($('#fn'),90);$(okN?'[data-in=tel]':'[data-in=name]')?.focus({preventScroll:true});return false;
}
function next(){
  const p=passo();
  if(!S.tour)return treme('#cb .lista');
  if(p==='dia'&&!S.day)return rolaAte($('.calh'),10),treme('.cal');
  if(p!=='reserva')return ir(PASSOS[S.step+1][0]);
  if(!pix){if(!valida())return;trocouContato=false;lead('pedido');pix=true;track('pix_gerado',{total:total(),sinal:sinal()});return draw()}
  pronto();$('#env').click(); // já abre o WhatsApp com o pacote escrito
}
function pronto(){
  track('pix_informado',{sinal:sinal()});lead('pago');
  $('#cfg').classList.add('acabou');$('#cback').style.visibility='hidden';
  $('#cb').dataset.k='ok';$('#cb').scrollTop=0;
  $('#cb').innerHTML=`<div class="pronto"><div class="seal">${ic('ok')}</div><h2>Quase lá!</h2><p class="lead">Envie a mensagem que abriu no WhatsApp, com o comprovante. O Tonny confirma a data por lá.</p><p class="quando">${dataTxt()} · <span>${S.hour}</span></p><button class="btn" id="env">${ic('zap')}<span>Abrir o WhatsApp de novo</span></button><button class="alt" id="fim"><span>Voltar ao início</span></button></div>`;
  translate($('#cb'));
  $('#env').onclick=()=>zap(mensagem('Oi, Tonny! Fiz a minha reserva pelo site. Segue o comprovante.'),'pedido');
  $('#fim').onclick=fechar;
}
let foco, hist=false, saindo=false;
const fundo=on=>['#app','.tabs'].forEach(s=>$(s).inert=on);
/* passo: nome da etapa em que abre; sem ele, volta para onde parou */
function abrir(onde){
  foco=document.activeElement;track('abrir_reserva',{passeio:S.tour});sheet(false);$('#toast').classList.remove('on');
  escondeDica();
  $('#cfg').classList.remove('acabou');$('#cb').dataset.k='';ir(onde||passo());
  $('#cfg').classList.add('on');document.body.style.overflow='hidden';fundo(true);$('#cb').focus({preventScroll:true});
  if(!hist&&!saindo){history.pushState({montador:1},'');hist=true}
}
function fechar(){
  if(!aberto())return;
  if($('#cb').dataset.k==='ok'){const {name,tel,exp,medo,alvo}=S;Object.assign(S,NOVO,{name,tel,exp,medo,alvo});save()}
  else if(S.tour)toast('O seu pacote ficou salvo.',()=>abrir());
  pix=false;pacote(false);$('#cfg').classList.remove('on');document.body.style.overflow='';fundo(false);extras();foco?.focus?.({preventScroll:true});
  if(hist){hist=false;saindo=true;history.back()}
}
/* volta uma tela; devolve false quando saiu do montador */
function voltar(){
  if($('#nota').classList.contains('on')){pacote(false);return true}
  if($('#cb').dataset.k==='ok'||!S.step){fechar();return false}
  if(pix){pix=false;draw(true)}else ir(PASSOS[S.step-1][0]);
  return true;
}
/* o botão "voltar" do celular volta uma etapa, em vez de sair do site */
addEventListener('popstate',()=>{
  // reabriu antes de o navegador terminar a volta: refaz a entrada do histórico
  if(saindo){saindo=false;if((aberto()||ver.open)&&!hist){history.pushState({montador:1},'');hist=true}return}
  if(!hist||!aberto()&&!ver.open)return;hist=false;if(ver.open){ver.close();if(!aberto())return;history.pushState({montador:1},'');hist=true}else if(voltar()){history.pushState({montador:1},'');hist=true}});
function escolhe(id){if(S.tour===id)return;S.tour=id;S.priv=false;if(!horas().includes(S.hour))S.hour=NOVO.hour;track('escolher_passeio',{passeio:id})}
$$('[data-book]').forEach(b=>b.onclick=()=>{
  const t=b.dataset.book;
  if(!t)return abrir(S.tour?'':'passeio');
  escolhe(t);if(horas().includes(b.dataset.hora))S.hour=b.dataset.hora;abrir('dia');
});
$$('[data-ver]').forEach(b=>b.onclick=()=>previa(b.dataset.ver));
$$('[data-quiz]').forEach(b=>b.onclick=()=>{const [k,v]=b.dataset.quiz.split(':');S[k]=+v;ajuda=true;abrir('passeio')});
$('#cexit').onclick=fechar;$('#cnext').onclick=next;$('#cback').onclick=voltar;
addEventListener('keydown',e=>{if(e.key!=='Escape'||ver.open)return;$('#sheet').classList.contains('on')?sheet(false):$('#nota').classList.contains('on')?pacote(false):fechar()});

extras();
try{
  const l=localStorage.idioma||(navigator.language||'pt').slice(0,2);
  if(l!=='pt')idioma(l==='es'?'es':'en'); // turista já abre no idioma dele
}catch{}
if(lang==='pt'&&window.PT_NOVO)translate();
track('ver_pagina');

/* autoteste: ?teste na URL */
if(location.search.includes('teste')){
  const bk={...S}, ok=(c,m)=>console.assert(c,m);
  Object.assign(S,NOVO,{tour:'gavea',n:3,carro:'volta',drone:true});ok(total()===1020&&sinal()===306&&resto()===714,'grupo+transporte+drone');
  S.n=5;ok(carroV()===360&&carroV('ida')===180,'dois carros');
  Object.assign(S,NOVO,{tour:'gavea',n:1});ok(total()===350&&sinal()===105,'sozinho');
  S.priv=true;S.n=4;ok(total()===1520,'privativo');
  Object.assign(S,NOVO,{tour:'tijuca',priv:true,n:1,fotos:true});ok(total()===240,'privativo só vale onde existe');
  const T=Object.keys(TOURS).length;let certo=true;
  for(const exp of [null,0,1,2])for(const medo of [null,0,1,2])for(const alvo of [null,0,1,2,3]){Object.assign(S,{exp,medo,alvo});const [a,b]=ordem();if(new Set([...a,...b]).size!==T||respostas().length&&(a.length<2||a.length>3))certo=false}
  ok(certo,'a ajuda nunca esconde passeio e sempre sugere de 2 a 3');
  Object.assign(S,{exp:0,medo:2,alvo:null});ok(!ordem()[0].includes('gavea'),'iniciante com medo não recebe a Gávea como sugestão');
  Object.assign(S,{exp:2,medo:0,alvo:1});ok(ordem()[0][0]==='gavea','quem quer desafio vê a Gávea primeiro');
  Object.assign(S,NOVO,{hour:'Nascer do sol'});S.tour='irmaos';ok(horas().includes(S.hour),'nascer do sol nos Dois Irmãos');escolhe('gavea');ok(S.hour===CONFIG.horarios[0],'nascer do sol não vai para outro passeio');
  ok(crc('123456789')==='29B1','crc do Pix');
  Object.assign(S,NOVO,bk);console.log('autoteste ok');
}
