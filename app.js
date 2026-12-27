const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ic=(n,s='')=>`<svg class="i" style="${s}"><use href="#${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const brl=v=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const guarda=(k,v)=>{try{localStorage[k]=v}catch{}};
const PC=matchMedia('(min-width:1000px)');
PC.addEventListener('change',()=>$('#cfg').classList.contains('on')&&$('#cb').dataset.k!=='ok'&&draw());
let lang='pt';

/* ---------- pedido ---------- */
const NOVO={step:0,tour:'',priv:false,n:2,exp:null,corpo:null,medo:null,alvo:null,transfer:'nao',legs:2,local:'',drone:false,fotos:false,day:'',hour:CONFIG.horarios[0],name:'',tel:'',nota:'',opt:false};
const S={...NOVO};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const HOJE=iso(new Date());
const save=()=>{try{localStorage.pedido=JSON.stringify(S)}catch{}};
try{
  const g=JSON.parse(localStorage.pedido||'{}');
  for(const k in NOVO)if(k in g)S[k]=g[k];
  if(S.tour&&!TOURS[S.tour])S.tour='';
  if(S.day<=HOJE)S.day='';
}catch{}

const unit=(id=S.tour,n=S.n)=>{const t=TOURS[id];return S.priv&&t.priv?t.priv:t.tiers[Math.min(n,t.tiers.length)-1]};
const cars=()=>Math.ceil(S.n/4);
const transferV=(k=S.transfer)=>TRANSFER[k].v*cars()*S.legs;
const items=()=>[
  S.tour&&{i:'peak',t:TOURS[S.tour].t,d:`${S.n} × ${brl(unit())}`,v:unit()*S.n,go:'grupo'},
  S.transfer!=='nao'&&{i:'car',t:'Transfer',d:TRANSFER[S.transfer].t,v:transferV(),go:'extras'},
  ...Object.keys(EXTRAS).filter(k=>S[k]).map(k=>({i:EXTRAS[k].i,t:EXTRAS[k].t,v:EXTRAS[k].v,go:'extras'}))].filter(Boolean);
const total=()=>items().reduce((a,x)=>a+x.v,0);
const sinal=()=>Math.round(total()*CONFIG.sinal*100)/100;

/* ---------- traqueamento e lead ---------- */
const utm=Object.fromEntries([...new URLSearchParams(location.search)].filter(([k])=>k.startsWith('utm_')||k==='q'));
window.dataLayer=window.dataLayer||[];
const track=(event,data={})=>dataLayer.push({event,...utm,...data});
const contatoOk=()=>S.name.trim().length>1&&S.tel.replace(/\D/g,'').length>=10;
function lead(fase){
  if(!contatoOk())return;
  track('lead',{fase});
  // text/plain evita a checagem extra do navegador entre domínios
  if(CONFIG.leads)fetch(CONFIG.leads,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},body:JSON.stringify({fase,quando:new Date().toISOString(),idioma:lang,...utm,...S,total:total()})}).catch(()=>{});
}

/* ---------- perfil de trilha ---------- */
const QUIZ=[
 {k:'exp',q:'Você já fez trilha?',o:[['boot','Nunca fiz','Boa! Todo mundo começa um dia.'],['leafi','Já fiz algumas','Já tem uma noção. Isso ajuda.'],['peak','Faço sempre','Então você já conhece o caminho.']]},
 {k:'corpo',q:'Como está o seu fôlego?',o:[['clock','Estou parado','Sem pressa. Vamos no seu ritmo.'],['boot','Caminho às vezes','Dá para aproveitar bem.'],['rope','Treino sempre','Aí a subida rende.']]},
 {k:'medo',q:'E com altura?',o:[['ok','Tranquilo','Vai curtir a vista.'],['rain','Dá um frio na barriga','Normal. A vista compensa.'],['heart','Tenho medo','Obrigado por contar. Eu fico do seu lado.']]},
 {k:'alvo',q:'O que você mais quer?',o:[['cam','A foto no topo',''],['carab','Um desafio',''],['leafi','Mata e bichos',''],['star','Comemorar algo','']]},
];
const TITULO=['Primeiros passos','Pé na trilha','Trilha no sangue'];
const PREPARO={exp:['Explicação do equipamento antes de subir','Dicas para os trechos de pedra','Ritmo mais solto'],
 corpo:['Pausas no seu ritmo','Paradas nos melhores pontos','Subida mais direta'],
 medo:['','Apoio de perto nos trechos altos','Apoio de perto nos trechos altos'],
 alvo:['Tempo para a foto no topo','Atenção aos trechos de escalada','Olho aberto para os bichos da mata','Um momento para comemorar lá em cima']};
const quizOk=()=>QUIZ.every(x=>S[x.k]!==null);
const nivel=()=>{const p=S.exp+S.corpo;return p<2?0:p<4?1:2};
function indicado(){
  if(nivel()===0)return S.alvo===0?'telegrafo':'bonita';
  if(nivel()===1&&S.alvo===2)return 'tijuca';
  return 'gavea';
}

/* ---------- idiomas (textos.js: chave = texto em português) ---------- */
const TX=typeof D==='undefined'?{}:D; // sem o arquivo de traduções, o site segue em português
function translate(root=document.body){
  const i=lang==='en'?0:1, w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;(n=w.nextNode());){
    n._pt??=n.nodeValue; const k=n._pt.trim(), t=TX[k];
    n.nodeValue = lang!=='pt'&&t ? n._pt.replace(k,t[i]) : n._pt;
  }
  root.querySelectorAll?.('[placeholder]').forEach(e=>{e.dataset.pt??=e.placeholder;e.placeholder=lang==='pt'?e.dataset.pt:TX[e.dataset.pt]?.[i]??e.dataset.pt});
  document.documentElement.lang={pt:'pt-BR',en:'en',es:'es'}[lang];
}
function idioma(l){lang=l;$$('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.lang===l));translate()}
$$('[data-lang]').forEach(b=>b.onclick=()=>{idioma(b.dataset.lang);guarda('idioma',lang)});

/* ---------- tema, vídeo, faixa, bordas ---------- */
const icTema=()=>$('#theme use').setAttribute('href',document.documentElement.dataset.theme==='dark'?'#sun':'#moon');
$('#theme').onclick=()=>{const h=document.documentElement,d=h.dataset.theme!=='dark';d?h.dataset.theme='dark':delete h.dataset.theme;guarda('tema',d?'dark':'');icTema()};icTema();
$('#cur').addEventListener('animationend',e=>['abre','some'].includes(e.animationName)&&document.documentElement.classList.remove('intro'));
const hv=$('.hero video');
matchMedia('(min-width:700px)').addEventListener('change',e=>{hv.poster=e.matches?'img/p_hero_pc.jpg':'img/p_hero.jpg';[hv,$('.bgv')].forEach(v=>v.load());hv.play().catch(()=>{})});
$('#pause').onclick=()=>{hv.paused?hv.play():hv.pause();$('#pause use').setAttribute('href',hv.paused?'#play':'#pause')};
$('#tape').innerHTML=[['peak','130 subidas em 2026'],['helmet','Capacete'],['carab','Cadeirinha'],['rope','Corda'],['shield','Bombeiro civil'],['leafi','Mata Atlântica']].map(([i,t])=>`<span>${ic(i)}${t}</span>`).join('').repeat(6);
$$('.edge').forEach((s,n)=>{ // copa das árvores, desenhada por código
  let d='M0 64V40',x=0,k=n+3;
  while(x<2600){k=(k*37+11)%97;const r=16+k%22,y=26+k%18;d+=` Q${x+r/2} ${y-22} ${x+r} ${y}`;x+=r}
  s.setAttribute('viewBox','0 0 2600 64');s.setAttribute('preserveAspectRatio','xMidYMax slice');
  s.innerHTML=`<path d="${d} L2600 64Z" style="fill:${s.dataset.fill}"/>`;
});

/* ---------- blocos da página ---------- */
$('#catalog').innerHTML=Object.entries(TOURS).filter(([,t])=>!t.main).map(([id,t])=>`<button class="pc" data-book="${id}"><img src="${t.img}" alt="" loading="lazy"><span class="lvl">${t.lvl}</span><div><b>${t.t}</b><span>${t.d}</span><strong>${brl(t.tiers.at(-1))}</strong></div></button>`).join('');
$('#teaser').innerHTML=QUIZ[0].o.map(([i,t],v)=>`<button class="tile" data-quiz="exp:${v}">${ic(i)}<span>${t}</span></button>`).join('');
$('#acao').innerHTML=ACAO.map(a=>`<div class="clip">${a.v?`<video src="${a.v}" poster="${a.img}" preload="none" muted loop playsinline></video>`:`<img src="${a.img}" alt="Tonny com um cliente" loading="lazy">`}<p>${a.t}</p></div>`).join('');
function extras(){
  const x=(id,i,t,d,v,on,img)=>`<button class="x" data-x="${id}" aria-pressed="${on}"><span class="th"${img?` style="background-image:url(${img})"`:''}>${img?'':ic(i)}</span><div class="xt"><b>${t}</b><span>${d}</span></div><em>+${v}</em></button>`;
  $('#extras').innerHTML=x('transfer','car','Transfer',S.legs>1?'Ida e volta, do hotel ou aeroporto':'Só ida, do hotel ou aeroporto',brl(transferV(S.transfer==='nao'?'hotel':S.transfer)),S.transfer!=='nao')
   +Object.entries(EXTRAS).map(([k,e])=>x(k,e.i,e.t,e.d,brl(e.v),S[k],e.img)).join('');
  $$('#extras [data-x]').forEach(b=>b.onclick=()=>{const k=b.dataset.x;if(k==='transfer')S.transfer=S.transfer==='nao'?'hotel':'nao';else S[k]=!S[k];save();extras();track('extra',{extra:k})});
  translate($('#extras'));
}

/* ---------- rolagem ---------- */
function countUp(el){const to=+el.dataset.count,t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/1400);el.textContent=Math.round(to*(1-(1-p)**3)).toLocaleString('pt-BR');p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)}
const rv=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in');rv.unobserve(e.target);if(e.target.id==='stage')e.target.querySelectorAll('[data-count]').forEach(countUp)}),{threshold:.12});
$$('.rv,#stage').forEach(e=>rv.observe(e));
const vio=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?e.target.play().catch(()=>{}):e.target.pause()),{threshold:.25});
$$('video').forEach(v=>v!==hv&&vio.observe(v));
let tab=0;
function setTab(n){tab=n;$('#ind').style.transform=`translateX(${n*100}%)`;$$('.tabs button').forEach((b,i)=>b.setAttribute('aria-current',i===n))}
function onScroll(){
  let t=0;$$('section[data-tab]').forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.5)t=+s.dataset.tab});
  if(t!==tab)setTab(t);
  const p=$('#path').getBoundingClientRect(), q=Math.min(1,Math.max(0,(innerHeight*.55-p.top)/p.height));
  const r=$('#rota'), pt=r.getPointAtLength(q*r.getTotalLength()), sv=r.closest('svg'); // a botinha anda em cima da trilha
  $('#walker').style.cssText=`top:${pt.y/1000*p.height}px;left:${sv.getBoundingClientRect().left-p.left+pt.x/32*sv.clientWidth}px`;
  $('#feito').style.clipPath=`inset(-20px -40px ${100-pt.y/10}% -40px)`;
  let s;$$('.nav button').forEach(b=>{if($(b.dataset.go).getBoundingClientRect().top<innerHeight*.45)s=b});
  $$('.nav button').forEach(b=>b.setAttribute('aria-current',b===s));
  const past=scrollY>innerHeight*1.55; // depois da segunda seção
  $('#buddy').classList.toggle('off',!past||t===3&&!PC.matches); // nas dúvidas do celular ele taparia as respostas
  if(past&&!$('#buddy').dataset.t)$('#buddy').dataset.t=setTimeout(()=>$('#buddy').classList.add('mini'),3500);
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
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
function mensagem(){
  const op=(k,v)=>QUIZ.find(x=>x.k===k).o[v][1];
  return ['Oi, Tonny! Montei meu pacote no site.','',
   ...items().map(x=>`• ${x.t}${x.d?` (${x.d})`:''}: ${brl(x.v)}`),
   TOURS[S.tour].priv&&(S.priv?'• Privativo':'• Em grupo'),
   `Data: ${S.day.split('-').reverse().join('/')} às ${S.hour}`,
   S.local&&`Buscar em: ${S.local}`,
   `Total: ${brl(total())} · Sinal: ${brl(sinal())}`,
   quizOk()&&`\nMeu perfil: ${TITULO[nivel()]}\nTrilha: ${op('exp',S.exp)} · Fôlego: ${op('corpo',S.corpo)}\nAltura: ${op('medo',S.medo)} · Quero: ${op('alvo',S.alvo)}`,
   S.nota&&`Recado: ${S.nota}`,
   `\nNome: ${S.name.trim()} · WhatsApp: ${S.tel}`,lang!=='pt'&&`Idioma: ${lang.toUpperCase()}`].filter(x=>x||x==='').join('\n');
}

/* ---------- mochila e guia ---------- */
$$('#pack .tile').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');$('#bar').style.width=$$('#pack [aria-pressed=true]').length/6*100+'%'});
const QA=$$('#duvidas details').map(d=>[d.querySelector('summary span'),d.querySelector('p')]);
function sheet(on){$('#sheet').classList.toggle('on',on);$('#shade').classList.toggle('on',on);if(on){
  $('#asks').innerHTML=QA.map(([q],i)=>`<button data-q="${i}">${q.firstChild._pt??q.textContent}</button>`).join('');translate($('#sheet'));
  $$('[data-q]').forEach(b=>b.onclick=()=>{const [q,a]=QA[b.dataset.q];
    $('#chat').insertAdjacentHTML('beforeend',`<div class="msg me">${q.textContent}</div>`);
    setTimeout(()=>{$('#chat').insertAdjacentHTML('beforeend',`<div class="msg">${a.textContent}</div>`);$('#chat').scrollTop=1e5},450);$('#chat').scrollTop=1e5});
}}
$$('[data-help]').forEach(b=>b.onclick=()=>sheet(true));
$('#shade').onclick=()=>sheet(false);$('[data-close]').onclick=()=>sheet(false);

/* ---------- cortina com a logo ---------- */
let visto=false;
async function cortina(e,texto,meio){
  const c=$('#cur'),b=e?.currentTarget?.getBoundingClientRect?.(),a=$('#app').getBoundingClientRect();
  c.style.setProperty('--x',(b?b.left+b.width/2-a.left:a.width/2)+'px');c.style.setProperty('--y',(b?b.top+b.height/2:innerHeight*.9)+'px');
  $('#curt').textContent=texto;translate(c);
  c.className='cur';c.offsetWidth;c.classList.add('in');
  await wait(600);meio();
  await wait(visto?450:850);visto=true;
  c.className='cur out';await wait(780);c.className='cur';
}

/* ---------- montador ---------- */
const PASSOS=[['passeio','Passeio'],['perfil','Perfil'],['grupo','Grupo'],['extras','Extras'],['data','Data'],['pedido','Pedido']];
const passo=()=>PASSOS[S.step][0];
const LOC={pt:'pt-BR',en:'en-US',es:'es-ES'};
const dataTxt=()=>new Date(S.day+'T12:00').toLocaleDateString(LOC[lang],{weekday:'short',day:'2-digit',month:'short'});
let q=0, mes=0, pix=false, trocouContato=false;
const head=(h,help)=>`<h2>${h}</h2>${help?`<p class="help">${help}</p>`:''}`;
const pr=on=>`aria-pressed="${!!on}"`;
const contato=()=>`<div class="duo"><div class="field" id="fn">${ic('one')}<input data-in="name" autocomplete="given-name" placeholder="Seu nome" aria-label="Seu nome"></div>
  <div class="field" id="ft">${ic('zap','color:#1FA855;--duo:#25D366')}<input data-in="tel" type="tel" autocomplete="tel" placeholder="WhatsApp com DDD" aria-label="WhatsApp com DDD"></div></div><p class="err" id="err" role="alert"></p>`;

const TELA={
passeio:()=>head('Para onde vamos?',PC.matches?'Escolha um. O pacote vai se montando ao lado.':'Toque em um. O pacote aparece em cima.')
  +`<div class="g3 rotas">${Object.entries(TOURS).map(([id,t])=>`<button class="tc ${S.tour===id?'on':''}" data-tour="${id}" ${pr(S.tour===id)}><img src="${t.img}" alt=""><span>${t.t}</span><small>${brl(t.tiers.at(-1))}</small></button>`).join('')}
   <button class="tc help2" id="ajuda"><span class="ava"></span><div><span>Me ajuda a escolher</span><small>4 perguntas rápidas</small></div></button></div><p class="fine">Menor valor por pessoa. O total certo aparece embaixo.</p>`,

perfil(){
  if(q<QUIZ.length){
    const x=QUIZ[q], ant=q&&QUIZ[q-1].o[S[QUIZ[q-1].k]];
    return `<div class="dots">${QUIZ.map((_,i)=>`<i class="${i<=q?'on':''} ${i===q?'now':''}"></i>`).join('')}</div>
     <div class="talk"><span class="ava"></span><div class="msg">${ant?ant[2]:'Quatro perguntas e eu preparo o dia do seu jeito.'}</div></div>${head(x.q)}
     <div class="qs">${x.o.map(([i,t],v)=>`<button data-q1="${v}" ${pr(S[x.k]===v)}>${ic(i)}<span>${t}</span></button>`).join('')}</div>`;
  }
  const bar=(t,n)=>`<div class="meter"><em>${t}</em>${[1,2,3].map(i=>`<b class="${i<=n?'f':''}" style="animation-delay:${i*.12}s"></b>`).join('')}</div>`;
  const id=indicado(), puxada=S.tour==='gavea'&&nivel()===0, troca=!S.tour||puxada, r=TOURS[troca?id:S.tour];
  return `<div class="cols"><div class="par"><small>Seu perfil</small><h2>${TITULO[nivel()]}</h2>${bar('Trilha',S.exp+1)}${bar('Fôlego',S.corpo+1)}${bar('Altura',3-S.medo)}
    <ul>${['exp','corpo','medo','alvo'].map(k=>PREPARO[k][S[k]]).filter(Boolean).map(t=>`<li>${ic('ok')}<span>${t}</span></li>`).join('')}</ul></div>
   <div><div class="rec"><img src="${r.img}" alt=""><div><small>${puxada?'A Gávea é puxada para começar. Combina mais:':'Combina com você'}</small><b>${r.t}</b>${puxada?`<button data-tour="${id}">Trocar por este</button>`:''}</div></div>
   <div class="lb">Quer deixar seu contato?</div><p class="help">O perfil vai junto com o pedido. Pode preencher no fim.</p>${contato()}
   <button class="alt" id="refazer">Refazer perguntas</button></div></div>`;
},
grupo(){
  const t=TOURS[S.tour], m=(p,i,n,d,v)=>`<button class="md ${S.priv===p?'on':''}" data-priv="${p}" ${pr(S.priv===p)}>${ic(i)}<div><b>${n}</b><small>${d}</small></div><strong>${brl(v)}</strong></button>`;
  return head('Quantas pessoas?')
   +`<div class="stepper"><button data-n="-1" aria-label="Menos uma pessoa">−</button><b>${S.n} <span>${S.n>1?'pessoas':'pessoa'}</span></b><button data-n="1" aria-label="Mais uma pessoa">+</button></div>`
   +(t.priv?`<div class="lb">Como você quer ir?</div>`+m(false,'many','Em grupo','Junto com outras pessoas',t.tiers[Math.min(S.n,t.tiers.length)-1])+m(true,'shield','Privativo','Só você e os seus',t.priv)
     +`<p class="fine">${S.priv||S.n>=t.tiers.length?'Valor por pessoa.':'Valor por pessoa. Com 3 ou mais, o grupo fica mais barato.'}</p>`
    :`<p class="fine"><strong>${brl(unit())}</strong> <span>por pessoa</span></p>`);
},
extras:()=>head('Quer algo a mais?','Tudo opcional. Toque para somar ou tirar.')
  +`<div class="lb" style="margin-top:0">Como você chega?</div><div class="g3">${Object.entries(TRANSFER).map(([k,t])=>`<button class="tr ${S.transfer===k?'on':''}" data-tr="${k}" ${pr(S.transfer===k)}>${ic(t.i)}<span>${t.t}</span><small>${t.v?'+'+brl(transferV(k)):'grátis'}</small></button>`).join('')}</div>`
  +(S.transfer==='nao'?'':`<div class="way"><div class="sw2">${[[1,'Só ida'],[2,'Ida e volta']].map(([v,t])=>`<button data-legs="${v}" ${pr(S.legs===v)}>${t}</button>`).join('')}</div><div class="field">${ic('pin')}<input data-in="local" placeholder="${S.transfer==='aero'?'Número do voo':'Nome do hotel ou hostel'}" aria-label="Local de busca"></div></div>`)
  +`<div class="lb">Para lembrar do dia</div><div class="g2">${Object.entries(EXTRAS).map(([k,x])=>`<button class="ex ${S[k]?'on':''}" data-ex="${k}" ${pr(S[k])}><img src="${x.img}" alt=""><div><b>${x.t}</b><small>${x.d}</small><strong>+${brl(x.v)}</strong></div></button>`).join('')}</div>`,

data(){
  const h=new Date(), m=new Date(h.getFullYear(),h.getMonth()+mes,1), fim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  let c=['D','S','T','Q','Q','S','S'].map(d=>`<s>${d}</s>`).join('')+'<span></span>'.repeat(m.getDay());
  for(let d=1;d<=fim;d++){const k=iso(new Date(m.getFullYear(),m.getMonth(),d));c+=`<button data-day="${k}" ${pr(S.day===k)} ${k<=HOJE||CONFIG.bloqueados.includes(k)?'disabled':''}>${d}</button>`}
  return head('Que dia?')+`<div class="cols"><div><div class="calh"><button data-mes="-1" aria-label="Mês anterior" ${mes?'':'disabled'}>${ic('back')}</button><h3>${m.toLocaleDateString(LOC[lang],{month:'long',year:'numeric'})}</h3><button data-mes="1" aria-label="Próximo mês" ${mes>4?'disabled':''}>${ic('back')}</button></div><div class="cal">${c}</div></div>`
   +`<div><div class="lb">Que horas?</div><div class="hrs">${CONFIG.horarios.map(x=>`<button data-hour="${x}" ${pr(S.hour===x)}>${x}</button>`).join('')}</div><p class="fine">O Tonny olha a agenda e o tempo antes de confirmar.</p></div></div>`;
},
pedido(){
  if(pix){const cod=codigoPix();return head('Pague o sinal no Pix')
    +`<div class="cols"><div class="pixv"><small>Sinal</small><b>${brl(sinal())}</b>${CONFIG.pix.chave?'':qrSimulado()+'<small>Simulação. Este código não cobra nada.</small>'}</div><div><div class="code"><span>${esc(cod)}</span><button id="copy">Copiar</button></div>`
    +`<ul class="ol"><li><b>1</b><span>${CONFIG.pix.chave?'Copie o código.':'Leia o QR Code ou copie o código.'}</span></li><li><b>2</b><span>Pague no app do seu banco.</span></li><li><b>3</b><span>Volte aqui e envie o comprovante ao Tonny.</span></li></ul></div></div>`}
  return head(PC.matches?'Reserve sua data':'Seu pacote',PC.matches?'Confira o pacote ao lado e deixe seus dados.':'Confira. Toque em trocar para mudar algo.')
   +`<div class="sum rev">${items().map(x=>`<div>${ic(x.i)}<span class="tx"><span>${x.t}</span>${x.d?`<span class="d">${x.d}</span>`:''}</span><strong>${brl(x.v)}</strong><button data-ir="${x.go}">trocar</button></div>`).join('')}
     <div>${ic('cal')}<span class="tx">${dataTxt()} · ${S.hour}</span><button data-ir="data">trocar</button></div>
     <div><span class="tx">Total</span><strong style="font:800 28px var(--f)">${brl(total())}</strong></div></div>`
   +`<div class="split"><div><small>Paga agora</small><b>${brl(sinal())}</b></div><div><small>Paga no dia</small><b>${brl(Math.round((total()-sinal())*100)/100)}</b></div></div>`
   +`<div class="lb">Seus dados</div>`+(contatoOk()&&!trocouContato?`<div class="sum"><div>${ic('one')}<span class="tx">${esc(S.name)}<span class="d">${esc(S.tel)}</span></span><button id="mudar">trocar</button></div></div><p class="err" id="err"></p>`:contato())
   +`<div class="field area">${ic('ask')}<textarea data-in="nota" placeholder="Quer contar algo ao Tonny? (opcional)" aria-label="Recado para o Tonny"></textarea></div>
    <label class="check"><input type="checkbox" id="optin" ${S.opt?'checked':''}><span>Quero receber datas e ofertas no WhatsApp (opcional).</span></label>
    <button class="alt" id="antes">${ic('zap','color:#1FA855;--duo:#25D366')}<span>Falar com o Tonny antes de pagar</span></button><p class="fine">Valores de referência. O Tonny confirma no WhatsApp.</p>`;
}};

/* shortcut: QR só de desenho, para apresentar a tela; trocar pelo QR da API de pagamento quando ela entrar */
function qrSimulado(){
  let r='',k=7;
  for(let y=0;y<29;y++)for(let x=0;x<29;x++){k=(k*73+41)%251;const canto=(x<8&&y<8)||(x>20&&y<8)||(x<8&&y>20),meio=x>9&&x<19&&y>9&&y<19;if(!canto&&!meio&&k%2)r+=`M${x} ${y}h1v1h-1z`}
  const c=(x,y)=>`M${x} ${y}h7v7h-7zM${x+1} ${y+1}v5h5v-5zM${x+2} ${y+2}h3v3h-3z`;
  return `<div class="qr" role="img" aria-label="QR Code simulado"><svg viewBox="0 0 29 29" shape-rendering="crispEdges"><path fill="#15140F" fill-rule="evenodd" d="${r}${c(0,0)}${c(22,0)}${c(0,22)}"/></svg><img src="img/selo.png" alt=""></div>`;
}
/* Pix copia e cola (BR Code do Banco Central) */
function crc(s){let c=0xFFFF;for(const h of s){c^=h.charCodeAt()<<8;for(let i=0;i<8;i++)c=(c&0x8000?c<<1^0x1021:c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
function codigoPix(p=CONFIG.pix,v=sinal()){
  if(!p.chave)return 'DEMONSTRACAO-SEM-VALOR';
  const f=(id,x)=>id+String(x.length).padStart(2,'0')+x;
  const s=f('00','01')+f('26',f('00','br.gov.bcb.pix')+f('01',p.chave))+f('52','0000')+f('53','986')+f('54',v.toFixed(2))+f('58','BR')+f('59',p.nome)+f('60',p.cidade)+f('62',f('05','***'))+'6304';
  return s+crc(s);
}

/* prévia: o que já entrou no pacote */
let antes=[];
function previa(){
  const t=TOURS[S.tour], src=t?t.img:'img/p_hero.jpg', im=$('#pvimg');
  if(!im.src.endsWith(src)){im.src=src;im.classList.remove('sw');im.offsetWidth;im.classList.add('sw')}
  $('#pvname').textContent=t?t.t:'Escolha o passeio';
  const f=S.max||0, c=[
    t&&f>=2&&['grupo','many',`${S.n}`,S.n>1?'pessoas':'pessoa'],
    t&&f>=2&&S.priv&&t.priv&&['grupo','shield','','Privativo'],
    quizOk()&&['perfil','boot','',TITULO[nivel()]],
    S.transfer!=='nao'&&['extras','car','','Transfer'],
    ...Object.keys(EXTRAS).map(k=>S[k]&&['extras',EXTRAS[k].i,'',EXTRAS[k].t]),
    S.day&&['data','cal',`${dataTxt()} · ${S.hour}`,'']].filter(Boolean);
  const ks=c.map(x=>x[0]+x[1]);
  $('#pvc').innerHTML=c.map(([go,i,a,b],n)=>`<button data-ir="${go}"><span class="c ${antes.includes(ks[n])?'':'new'}">${ic(i)}<span>${a}</span>${b?`<span>${b}</span>`:''}</span></button>`).join('');
  if(ks.some(k=>!antes.includes(k)))$('#pvc').scrollLeft=1e4;
  antes=ks;
  const p=passo();
  // no computador, a comanda ao lado mostra item por item
  $('#nota').innerHTML=`<h3>Seu pacote</h3>${items().map(x=>`<button data-ir="${x.go}">${ic(x.i)}<span class="tx"><span>${x.t}</span>${x.d?`<span class="d">${x.d}</span>`:''}</span><strong>${brl(x.v)}</strong><u>trocar</u></button>`).join('')||'<p>O que você escolher aparece aqui.</p>'}`
   +(quizOk()?`<button data-ir="perfil">${ic('boot')}<span class="tx">${TITULO[nivel()]}</span><u>trocar</u></button>`:'')
   +(S.day?`<button data-ir="data">${ic('cal')}<span class="tx">${dataTxt()} · ${S.hour}</span><u>trocar</u></button>`:'')
   +(t?`<div><span>Total</span><strong>${brl(total())}</strong></div>`:'');
  $('#nota').classList.toggle('conf',p==='pedido'&&!pix);
  $('#pv').className='pv'+(p==='perfil'||p==='pedido'?' no':p==='data'||p==='extras'?' sm':'');
}
const pula=i=>PASSOS[i]?.[0]==='perfil'&&TOURS[S.tour]?.mar; // barco não precisa do perfil de trilha
function ir(nome){const i=PASSOS.findIndex(x=>x[0]===nome),volta=i<S.step;S.step=i;pix=false;if(nome==='perfil')q=quizOk()?QUIZ.length:Math.max(0,QUIZ.findIndex(x=>S[x.k]===null));draw(volta)}

function draw(back){
  S.max=Math.max(S.max||0,S.step);
  $('#prog').innerHTML=PASSOS.map(([k,t],n)=>`<button data-ir="${k}" class="${n<S.step?'done':n===S.step?'now':''}" ${n>S.max||!S.tour&&n>1?'disabled':''} ${n===S.step?'aria-current="step"':''}>${t}</button>`).join('');
  previa();
  const cb=$('#cb'),y=cb.scrollTop,p=passo(),key=p+(p==='perfil'?q:'')+(pix?'pix':''),same=cb.dataset.k===key;
  // quem usa teclado não perde o lugar quando a tela é redesenhada
  const f=cb.contains(document.activeElement)&&document.activeElement, sel=f&&[...f.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-pt').map(a=>`[${a.name}="${a.value}"]`).join('');
  cb.dataset.k=key;cb.classList.toggle('back',!!back);cb.innerHTML=TELA[p]();
  if(same){[...cb.children].forEach(e=>e.style.animation='none');cb.scrollTop=y}
  else{cb.scrollTop=0;track('etapa',{passo:key,passeio:S.tour})}
  const on=(sel,fn)=>$$('#cfg '+sel).forEach(b=>b.onclick=()=>fn(b.dataset,b));
  $$('#cb [data-in]').forEach(e=>{e.value=S[e.dataset.in];e.oninput=()=>{S[e.dataset.in]=e.value;save()};if(e.tagName==='INPUT')e.onkeydown=k=>k.key==='Enter'&&next()});
  on('[data-ir]',d=>ir(d.ir));
  on('[data-tour]',d=>{if(S.tour!==d.tour)track('escolher_passeio',{passeio:d.tour});S.tour=d.tour;draw()});
  on('#ajuda',()=>{S.tour='';ir('perfil')});
  on('[data-q1]',async d=>{S[QUIZ[q].k]=+d.q1;const de=q;draw();await wait(300);if(passo()==='perfil'&&q===de){q++;if(q===QUIZ.length)track('perfil',{titulo:TITULO[nivel()]});draw()}});
  on('#refazer',()=>{QUIZ.forEach(x=>S[x.k]=null);q=0;draw(true)});
  on('[data-n]',d=>{S.n=Math.min(12,Math.max(1,S.n+ +d.n));draw()});
  on('[data-priv]',d=>{S.priv=d.priv==='true';draw()});
  on('[data-tr]',d=>{S.transfer=d.tr;track('extra',{extra:'transfer_'+d.tr});draw()});
  on('[data-legs]',d=>{S.legs=+d.legs;draw()});
  on('[data-ex]',d=>{S[d.ex]=!S[d.ex];track('extra',{extra:d.ex});draw()});
  on('[data-mes]',d=>{mes+=+d.mes;draw()});
  on('[data-day]',d=>{S.day=d.day;draw()});
  on('[data-hour]',d=>{S.hour=d.hour;draw()});
  on('#mudar',()=>{trocouContato=true;draw()});
  on('#antes',()=>{if(valida()){lead('conversa');zap(mensagem(),'antes_de_pagar')}});
  on('#copy',()=>{navigator.clipboard?.writeText(codigoPix()).then(()=>toast('Código copiado.'),()=>toast('Segure o código para copiar.'))});
  if($('#optin'))$('#optin').onchange=e=>{S.opt=e.target.checked;save()};
  if(f)(same&&sel&&cb.querySelector(sel)||cb).focus({preventScroll:true});
  const quiz=p==='perfil'&&q<QUIZ.length, fim=p==='pedido';
  $('#clabel').innerHTML=fim||!S.tour?`<span>${fim?'Sinal':'Total'}</span>`:`<span>Total</span> · ${S.n} <span>${S.n>1?'pessoas':'pessoa'}</span>`;
  $('#total').textContent=S.tour?brl(fim?sinal():total()):'R$ –';
  $('#cnext').innerHTML=`<span>${pix?'Já paguei':fim?'Pagar sinal':quiz&&S.tour?'Pular':'Continuar'}</span>`;
  $('#cnext').className='btn'+(quiz&&S.tour?' line':'');
  $('#cnext').setAttribute('aria-disabled',p==='passeio'&&!S.tour||quiz&&!S.tour||p==='data'&&!S.day);
  translate($('#cfg'));save();
}
const treme=s=>$(s)?.animate([{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'none'}],300);
function valida(){
  if(contatoOk())return true;
  const okN=S.name.trim().length>1, e=$('#err');
  $('#fn')?.classList.toggle('bad',!okN);$('#ft')?.classList.toggle('bad',S.tel.replace(/\D/g,'').length<10);
  e.textContent=okN?'Digite o número com DDD.':'Escreva seu nome.';translate(e);
  $('#fn')?.scrollIntoView({block:'center'});return false;
}
function next(e){
  const p=passo();
  if(p==='passeio'&&!S.tour)return treme('#cb .g3');
  if(p==='perfil'){
    if(!S.tour){if(!quizOk())return treme('#cb .qs');S.tour=indicado()}
    if(quizOk())lead('perfil');
  }
  if(p==='data'&&!S.day)return treme('.cal');
  if(p!=='pedido'){S.step++;if(pula(S.step))S.step++;return ir(passo())}
  if(!pix){if(!valida())return;lead('pedido');pix=true;track('pix_gerado',{total:total(),sinal:sinal()});return draw()}
  pronto();
}
function pronto(){
  track('pix_informado',{sinal:sinal()});
  $('#cf').style.display=$('#prog').style.display='none';$('#cback').style.visibility='hidden';
  $('#cb').dataset.k='ok';
  $('#cb').innerHTML=`<div class="pronto"><div class="seal">${ic('ok')}</div><h2>Falta só enviar</h2><p class="help" style="justify-content:center">${dataTxt()} · ${S.hour} · ${brl(sinal())}</p><p class="lead">Mande o pacote e o comprovante ao Tonny. Ele confirma a data no WhatsApp.</p><button class="btn" style="margin-top:24px" id="env">${ic('zap')}<span>Enviar no WhatsApp</span></button><button class="alt" id="fim"><span>Voltar ao início</span></button></div>`;
  translate($('#cb'));
  $('#env').onclick=()=>zap(mensagem(),'pedido');
  $('#fim').onclick=e=>{const {name,tel,exp,corpo,medo,alvo}=S;Object.assign(S,NOVO,{name,tel,exp,corpo,medo,alvo,max:0});pix=false;save();fechar(e)};
  if(!calm)for(let i=0;i<36;i++){const l=document.createElement('i');l.className='leaf';l.style.cssText=`left:${Math.random()*100}%;background:${['#4F7A3E','#A9D18E','#C8102E','#E9A23B'][i%4]};animation-delay:${Math.random()*.9}s`;$('#cfg').append(l);setTimeout(()=>l.remove(),3800)}
}
let foco;
const fundo=on=>['#app','.tabs','#buddy'].forEach(s=>$(s).inert=on);
/* passo: nome da tela em que abre; sem passo, volta para onde parou */
function abrir(e,onde){
  foco=document.activeElement;track('abrir_reserva',{passeio:S.tour});sheet(false);$('#toast').classList.remove('on');
  return cortina(e,'Montando o seu dia',()=>{
    $('#cf').style.display=$('#prog').style.display='';$('#cback').style.visibility='';
    $('#cb').dataset.k='';antes=[];ir(onde||passo());
    $('#cfg').classList.add('on');document.body.style.overflow='hidden';fundo(true);$('#cback').focus({preventScroll:true});
  });
}
function fechar(e){
  return cortina(e,'Até a trilha',()=>{$('#cfg').classList.remove('on');document.body.style.overflow='';fundo(false);extras();foco?.focus?.({preventScroll:true})});
}
async function sair(e){const guarda=S.tour&&S.step>0;await fechar(e);if(guarda)toast('Seu pacote ficou guardado.',()=>abrir())}
$$('[data-book]').forEach(b=>b.onclick=e=>{
  const t=b.dataset.book;
  if(!t)return abrir(e,S.tour?'':'passeio');
  S.tour=t;S.priv=!!b.dataset.priv;track('escolher_passeio',{passeio:t});abrir(e,quizOk()||TOURS[t].mar?'grupo':'perfil');
});
$$('[data-quiz]').forEach(b=>b.onclick=e=>{const [k,v]=b.dataset.quiz.split(':');QUIZ.forEach(x=>S[x.k]=null);S[k]=+v;S.tour='';abrir(e,'perfil')});
$('#cexit').onclick=sair;$('#cnext').onclick=next;
$('#cback').onclick=e=>{
  if(pix){pix=false;return draw(true)}
  if(passo()==='perfil'&&q>0&&q<QUIZ.length){q--;return draw(true)}
  if(S.step===0)return sair(e);
  let i=S.step-1;if(pula(i))i--;ir(PASSOS[i][0]);
};
addEventListener('keydown',e=>{if(e.key!=='Escape')return;$('#sheet').classList.contains('on')?sheet(false):$('#cfg').classList.contains('on')&&sair()});

extras();onScroll();
try{
  const l=localStorage.idioma||(navigator.language||'pt').slice(0,2);
  if(l!=='pt')idioma(l==='es'?'es':'en'); // turista já abre no idioma dele
}catch{}
track('ver_pagina');

/* autoteste: ?teste na URL */
if(location.search.includes('teste')){
  const bk={...S}, ok=(c,m)=>console.assert(c,m);
  Object.assign(S,NOVO,{tour:'gavea',n:3,transfer:'hotel',drone:true});ok(total()===1020&&sinal()===306,'grupo+transfer+drone');
  S.n=5;ok(transferV()===360,'dois carros');
  Object.assign(S,NOVO,{tour:'gavea',n:1});ok(total()===350&&sinal()===105,'sozinho');
  S.priv=true;S.n=4;ok(total()===1520,'privativo');
  Object.assign(S,NOVO,{tour:'tijuca',priv:true,n:1,fotos:true});ok(total()===240,'privativo só vale onde existe');
  Object.assign(S,{exp:0,corpo:0,medo:2,alvo:1});ok(indicado()==='bonita','iniciante não vai para a Gávea');
  Object.assign(S,{exp:2,corpo:2});ok(indicado()==='gavea','experiente');
  ok(crc('123456789')==='29B1','crc do Pix');
  Object.assign(S,NOVO,bk);console.log('autoteste ok');
}
