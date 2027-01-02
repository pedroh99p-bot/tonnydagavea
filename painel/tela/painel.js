/* global telaSubidas,telaDia,ligaCena,ACOES_SUBIDA,CONFIG,TOURS,CREDITOS,EXTRAS,ACAO,TRANSPORTE,D */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
/* tudo que entra no HTML passa por aqui e sai sem poder virar código: nome de cliente vem de fora */
class Html{constructor(s){this.s=s}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const val=v=>v===null||v===undefined||v===false||v===true?'':v instanceof Html?v.s:Array.isArray(v)?v.map(val).join(''):esc(v);
const h=(p,...v)=>new Html(p.reduce((a,s,i)=>a+s+(i<v.length?val(v[i]):''),''));
const ic=(n,c='')=>h`<svg class="i ${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const brl=v=>'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const nf=v=>Number(v||0).toLocaleString('pt-BR'), s1=(n,a,b)=>`${nf(n)} ${n===1?a:b}`;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dia=(d,f={weekday:'short',day:'numeric',month:'short'})=>d?new Date(d+'T12:00').toLocaleDateString('pt-BR',f).replaceAll('.',''):'';
function quando(t){
  const m=Math.round((Date.now()-t)/6e4), d=new Date(t), hora=d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}), ontem=new Date();ontem.setDate(ontem.getDate()-1);
  return m<1?'agora':m<60?`há ${m} min`:iso(d)===iso(new Date())?`hoje, ${hora}`:iso(d)===iso(ontem)?`ontem, ${hora}`:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+`, ${hora}`;
}
const guarda=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage[k]=v}catch{}};
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3400)};

async function api(rota,corpo,metodo){
  let r;
  try{r=await fetch('/api/'+rota,{method:metodo||(corpo?'POST':'GET'),headers:corpo?{'Content-Type':'application/json'}:{},body:corpo&&JSON.stringify(corpo)})}catch{throw Error('Sem internet. Confira a conexão e tente de novo.')}
  const j=await r.json().catch(()=>({}));
  if(r.status===401&&rota!=='entrar'){telaEntrar();throw Error('Entre com a senha para continuar.')}
  if(!r.ok)throw Error(j.erro||'Algo deu errado. Tente de novo.');
  return j;
}

/* ---------- rascunho: cada troca fica guardada no aparelho até publicar ---------- */
let pub=null, atual=null, original=null, mud={};
try{mud=JSON.parse(localStorage.rascunho||'{}')}catch{}
const igual=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const pega=(o,p)=>p.reduce((a,k)=>a?.[k],o);
function refaz(){
  atual=structuredClone(pub);
  for(const [k,v] of Object.entries(mud)){const p=JSON.parse(k);let o=atual;for(const x of p.slice(0,-1))o=o[x]&&typeof o[x]==='object'?o[x]:o[x]={};if(v===null)delete o[p.at(-1)];else o[p.at(-1)]=structuredClone(v)}
}
function poe(p,v){const k=JSON.stringify(p);if(igual(pega(pub,p),v))delete mud[k];else mud[k]=v;guarda('rascunho',JSON.stringify(mud));refaz();barra()}
const lista=()=>Object.entries(mud).map(([k,v])=>[JSON.parse(k),v]);
const url=p=>p&&(/^(img|midia)\//.test(p)?'/'+p:`/img/g_${p}.webp`);
const M=p=>{const c=/\//.test(p)?p:`img/g_${p}.webp`;return url(atual.midia[c]??c)};
const N=t=>atual.textos[t]?.pt||t;                                  // texto novo, se houver
const passeio=id=>({fotos:[],bom:[],...TOURS[id],...atual.passeios[id]});
const passeios=()=>[...new Set([...Object.keys(TOURS),...Object.keys(atual.passeios)])];
const nomeP=id=>{const t=passeio(id);return t.t?N(t.t):id};
const conf=k=>atual[k]??CONFIG[k];

/* ---------- peças de formulário ---------- */
let uid=0;const slots=new Map();
const P=(...p)=>JSON.stringify(p);
function campo(rot,p,v,{tipo='txt',dica='',extra='',i=''}={}){
  const id='c'+ ++uid, num=tipo==='num'||tipo==='tier';
  const inp=h`<input id="${id}" data-p="${p}" data-t="${tipo}" data-i="${i}" value="${v??''}" ${num?h`inputmode="decimal"`:''} ${extra} autocomplete="off">`;
  return h`<div class="campo"><label for="${id}">${rot}</label>${num&&!extra?h`<div class="dinheiro">${inp}</div>`:inp}${dica&&h`<small>${dica}</small>`}</div>`;
}
function campoTexto(o,rot='Texto'){
  const n=atual.textos[o]||{}, tr=D[o], a='c'+ ++uid;
  const um=(l,nome,v)=>h`<div class="campo"><label for="${a+l}">${nome}</label><textarea id="${a+l}" rows="1" data-o="${o}" data-l="${l}">${v}</textarea></div>`;
  return h`<div class="pilha" style="gap:4px" data-bloco>${um('pt',rot,n.pt||o)}
    <details class="mais"><summary>${ic('back')}Inglês e espanhol</summary><div class="pilha">${um('en','Em inglês',n.en||tr?.[0]||'')}${um('es','Em espanhol',n.es||tr?.[1]||'')}</div></details>
    <p class="aviso" data-velho ${n.pt&&!(n.en&&n.es)?'':h`hidden`}>O inglês e o espanhol ainda estão com o texto antigo. Toque acima para atualizar.</p></div>`;
}
/* espaço de foto ou vídeo. feito recebe {url,capa} */
function espaco({img,video,razao='4/3',so='foto',rot='',feito}){
  const id='s'+ ++uid;slots.set(id,{so,feito});
  return h`<div class="campo">${rot&&h`<span class="rotulo">${rot}</span>`}<div class="mid" id="${id}" style="aspect-ratio:${razao}">${video?h`<video src="${video}" ${img?h`poster="${img}"`:''} muted loop playsinline autoplay preload="metadata"></video>`:img?h`<img src="${img}" alt="" loading="lazy">`:''}
    <button class="troca" data-a="troca" data-s="${id}">${ic('cam')}${so==='foto'?'Trocar foto':so==='video'?'Trocar vídeo':'Trocar foto ou vídeo'}</button></div></div>`;
}
/* troca um arquivo do site por outro, em todo lugar onde ele aparece */
const daPagina=(rot,img,video,razao,so=video?'ambos':'foto')=>espaco({rot,razao,so,img:img&&M(img),video:video&&atual.midia[video]!==''&&M(video),feito:r=>{
  if(video)poe(['midia',video],r.capa?r.url:'');
  if(img)poe(['midia',img],r.capa||r.url);
}});
const blob=(c,t,k)=>new Promise(ok=>c.toBlob(ok,t,k));
async function encolhe(f){ // a foto do celular tem 5 MB; o site precisa de 200 KB
  const im=new Image(), u=URL.createObjectURL(f);im.src=u;
  try{await im.decode()}catch{throw Error(/\.hei[cf]$/i.test(f.name)?'Foto HEIC do iPhone não abre aqui. Envie pelo próprio iPhone ou salve como JPG.':'Não consegui abrir essa foto. Tente outra.')}finally{setTimeout(()=>URL.revokeObjectURL(u),2000)}
  const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement('canvas');
  c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  let b=await blob(c,'image/webp',.82);if(b?.type!=='image/webp')b=await blob(c,f.type==='image/png'?'image/png':'image/jpeg',.85); // o Safari não grava webp
  if(!b)throw Error('Não consegui preparar essa foto. Tente outra.');return b;
}
const envia=(b,anda)=>new Promise((ok,ruim)=>{
  const x=new XMLHttpRequest();x.open('POST','/api/midia');x.setRequestHeader('Content-Type',/^(image|video)\//.test(b.type)?b.type:'video/mp4');
  x.upload.onprogress=e=>e.lengthComputable&&anda(e.loaded/e.total);
  x.onload=()=>{let j={};try{j=JSON.parse(x.responseText)}catch{}if(x.status===401)telaEntrar();x.status===200?ok(j):ruim(Error(j.erro||'Não consegui enviar. Tente de novo.'))};
  x.onerror=()=>ruim(Error('A internet caiu no meio do envio. Tente de novo.'));x.send(b);
});
function troca(id){
  const s=slots.get(id), cx=document.getElementById(id), inp=document.createElement('input');
  inp.type='file';inp.accept={foto:'image/*',video:'video/*',ambos:'image/*,video/*'}[s.so];
  inp.onchange=async()=>{
    const f=inp.files[0];if(!f)return;const video=/^video\//.test(f.type)||/\.(mov|mp4|m4v)$/i.test(f.name); // o Windows às vezes não diz o tipo do .mov
    if(!video&&s.so==='video'||video&&s.so==='foto')return toast(video?'Aqui entra só foto.':'Aqui entra só vídeo.');
    if(f.size>95e6)return toast('Vídeo grande demais. Corte para menos de 1 minuto e tente de novo.'); // a Cloudflare recusa acima de 100 MB
    const v=document.createElement('div');v.className='sobe';v.setAttribute('role','status');v.innerHTML='<span>Enviando…</span><i></i>';cx.append(v);
    const rota=location.hash;
    try{
      let r=await envia(video?f:await encolhe(f),p=>v.lastChild.style.setProperty('--v',p*100+'%'));
      if(r.obra){
        v.firstChild.textContent='Preparando o vídeo. Pode levar um minuto.';
        for(const o=r.obra;;){await new Promise(k=>setTimeout(k,1500));r=await api('midia/'+o);if(r.estado==='pronto')break;if(r.estado==='erro')throw Error('Esse vídeo não abriu. Tente outro.')}
      }
      s.feito(r);toast('Pronto. Confira e publique.');if(location.hash===rota)desenha(true);
    }catch(e){v.remove();toast(e.message)}
  };
  inp.click();
}

/* ---------- textos e mídia lidos da própria página do site ---------- */
const ROT=[['summary','Pergunta'],['details p','Resposta'],['h1,h2','Título'],['h3','Subtítulo'],['.eyebrow','Linha pequena de cima'],['.num','Etiqueta'],['dd','Legenda do número'],['button','Botão'],['li','Item'],['p','Texto']];
function textosDe(sel){
  const e=$(sel,original), v=new Map(), w=original.createTreeWalker(e,NodeFilter.SHOW_TEXT);
  for(let n;(n=w.nextNode());){const t=n.nodeValue.trim();if(/\p{L}{2}/u.test(t)&&!v.has(t)&&!n.parentElement.closest('script,style,svg,#creditos,.viela'))v.set(t,ROT.find(([s])=>n.parentElement.closest(s))?.[1]||'Texto')}
  return [...v];
}
const blocoTextos=(sel,tit='Textos')=>h`<section class="sec"><h2>${tit}</h2><div class="card pilha" style="gap:18px">${textosDe(sel).map(([t,r])=>campoTexto(t,r))}</div></section>`;

/* ---------- telas do site ---------- */
const NIVEL=[['Sem trilha',0],['Trilha fácil',1],['Trilha leve',1],['Trilha média',2],['Trilha puxada, com escalada',4]];
const minP=t=>Math.min(...(t.tiers||[0]));
const BLOCOS={
  passeios:['peak','Passeios e preços','Preço, fotos e textos'],
  agenda:['cal','Agenda','Dias sem vaga e horários'],
  abertura:['home','Abertura','Vídeo e título do começo do site'],
  extras:['drone','Extras e transporte','Drone, fotos e carro'],
  reserva:['zap','WhatsApp e reserva','Número e parte paga na hora'],
  guia:['shield','O guia','Foto do Tonny e números'],
  trilha:['leafi','A trilha','Vídeos e textos do caminho'],
  sol:['sun','Nascer do sol','Vídeos e textos dos Dois Irmãos'],
  acao:['carab','Tonny em ação','Vídeos e fotos com clientes'],
  duvidas:['ask','Dúvidas','Perguntas e respostas'],
  textos:['pencil','Outros textos','Mochila, parceiros e rodapé'],
  google:['link','Google e WhatsApp','O que aparece quando mandam o link'],
  versoes:['clock','Versões anteriores','Voltar atrás numa publicação'],
};
const item=(href,icone,t,d,img)=>h`<a class="item" href="${href}">${img?h`<img src="${img}" alt="" loading="lazy">`:ic(icone)}<span class="cresce"><b>${t}</b><small>${d}</small></span>${ic('back','vai')}</a>`;
let mesAg=0;
const SITE={
  _(){const k=Object.keys(BLOCOS), g=l=>h`<div class="lista g">${l.map(b=>item('#site/'+b,...BLOCOS[b]))}</div>`;
    return h`<p class="muda">Toque no que você quer mudar. Nada vai para o site antes de você publicar.</p><section class="sec" style="margin-top:18px"><h2>Mais usados</h2>${g(k.slice(0,5))}</section><section class="sec"><h2>Partes da página</h2>${g(k.slice(5))}</section><p style="margin-top:22px"><a class="txtb" href="/" target="_blank" rel="noopener">${ic('eye')}Abrir o site</a></p>`},
  abertura:()=>h`<div class="dois">${daPagina('No celular','img/p_hero.webp','img/hero.mp4','4/5')}${daPagina('No computador','img/p_hero_pc.webp','img/hero_pc.mp4','4/5')}</div><p class="mini" style="margin-top:10px">Use vídeo de até 40 segundos, sem texto escrito por cima. O som não toca.</p>${blocoTextos('.hero')}`,
  guia:()=>h`<div class="inteira">${daPagina('Foto do Tonny','img/tonny_recorte.webp',null,'4/5')}</div><p class="aviso" style="margin-top:10px">Aqui a foto precisa estar recortada, sem fundo (PNG). Com fundo, ela cobre a pedra.</p>
    <section class="sec"><h2>Números</h2><div class="card dois">${campo('Subidas em 2026',P('numeros','ano'),atual.numeros?.ano??130,{tipo:'int',extra:h`inputmode="numeric"`})}${campo('Subidas na vida',P('numeros','total'),atual.numeros?.total??1500,{tipo:'int',extra:h`inputmode="numeric"`})}</div><p class="mini" style="margin-top:10px">Coloque só as que vieram antes do painel. As que você marca na aba Subidas somam sozinhas no site.</p></section>${blocoTextos('#guia')}`,
  trilha:()=>h`<div class="fotos">${$$('#trilha .stop',original).map(e=>{const v=$('video',e);return daPagina(N($('.num',e).textContent.trim()),v.dataset.poster,v.getAttribute('src'),'4/5')})}</div>${blocoTextos('#trilha')}`,
  sol:()=>h`<div class="fotos">${$$('#sol .clip',original).map(e=>{const v=$('video',e);return daPagina(N($('.num',e).textContent.trim()),v.dataset.poster,v.getAttribute('src'),'4/5')})}</div>${blocoTextos('#sol')}`,
  duvidas:()=>blocoTextos('.faq','Perguntas'),
  textos:()=>h`${[['.quiz','Ajuda para escolher'],['.bag','Mochila'],['.partner','Guias parceiros'],['.end','Final da página'],['.pe','Rodapé'],['.top .nav','Menu']].map(([s,t])=>h`<details class="mais card" style="margin-bottom:12px;padding:8px 18px"><summary style="font-size:17px;min-height:56px;color:inherit;font-weight:700">${ic('back')}${t}</summary><div class="pilha" style="gap:18px;padding-bottom:12px">${s==='.end'?daPagina('Vídeo no celular',null,'img/trilha.mp4','16/9','video'):''}${s==='.end'?daPagina('Vídeo no computador',null,'img/fim_pc.mp4','16/9','video'):''}${textosDe(s).map(([t,r])=>campoTexto(t,r))}</div></details>`)}
    <details class="mais card" style="padding:8px 18px"><summary style="font-size:17px;min-height:56px;color:inherit;font-weight:700">${ic('back')}Faixa vermelha</summary><div class="pilha" style="gap:18px;padding-bottom:12px">${['Guia bombeiro civil','Capacete','Cadeirinha','Corda na escalada','130 subidas em 2026','Choveu, não sobe'].map(t=>campoTexto(t,'Item'))}</div></details>`,
  google(){const c=(s,a)=>original.querySelector(s)?.[a]||'';
    return h`${daPagina('Imagem do link','img/card-whatsapp.jpg',null,'1200/630')}<p class="mini" style="margin-top:8px">Aparece quando alguém manda o site no WhatsApp. Tamanho ideal: 1200 por 630. O WhatsApp pode levar alguns dias para trocar.</p><section class="sec"><h2>Textos</h2><div class="card pilha" style="gap:18px">${[[c('title','textContent'),'Título no Google'],[c('meta[name=description]','content'),'Descrição no Google'],[c('meta[property="og:title"]','content'),'Título no WhatsApp'],[c('meta[property="og:description"]','content'),'Texto no WhatsApp']].map(([t,r])=>campoTexto(t,r))}</div></section>`},
  passeios:()=>h`<div class="lista g">${passeios().map(id=>{const t=passeio(id);return item('#site/passeio/'+id,'',nomeP(id),[t.oculto?'Escondido do site':t.tiers?.length>1?'a partir de '+brl(minP(t)):brl(minP(t))],M(t.capa))})}</div><button class="btn leve" data-a="novoPasseio" style="margin-top:14px">${ic('plus')}Novo passeio</button>${blocoTextos('#passeios','Textos desta parte')}`,
  passeio(id){
    const t=passeio(id);if(!t.t)return h`<p>Passeio não encontrado.</p>`;
    const p=(...x)=>P('passeios',id,...x), grupo=t.tiers.length>1, seu=!TOURS[id];
    return h`<div class="estreito"><div class="card pilha"><h2>Preço por pessoa</h2>
      ${grupo?h`<div class="tres">${['1 pessoa','2 pessoas','3 ou mais'].map((r,i)=>campo(r,p('tiers'),t.tiers[i]??t.tiers.at(-1),{tipo:'tier',i}))}</div>`:campo('Valor',p('tiers'),t.tiers[0],{tipo:'tier',i:0})}
      <label class="liga"><span>Preço muda com o tamanho do grupo</span><input type="checkbox" data-a2="grupo" data-id="${id}" ${grupo?h`checked`:''}></label>
      <label class="liga"><span>Vende só para a turma<small>Passeio privativo</small></span><input type="checkbox" data-a2="priv" data-id="${id}" ${t.priv?h`checked`:''}></label>
      ${t.priv?campo('Privativo, por pessoa',p('priv'),t.priv,{tipo:'num'}):''}</div>
     <section class="sec"><h2>Fotos e vídeos</h2><p>A primeira é a que aparece ao abrir. Até 12.</p><div class="fotos">${t.fotos.map(([f,l,v],i)=>h`<div>${espaco({img:M(f),video:v&&M(v),razao:'4/5',so:'ambos',feito:r=>fotos(id,a=>{a[i]=r.capa?[r.capa,a[i][1],r.url]:[r.url,a[i][1]]})})}<textarea rows="1" aria-label="Legenda da foto ${i+1}" placeholder="Legenda" data-leg="${i}" data-id="${id}" maxlength="80">${N(l)}</textarea><div class="acoes"><button class="rd" data-a="fotoPos" data-id="${id}" data-n="${i}" data-d="-1" aria-label="Mover para trás" ${i?'':h`disabled`}>${ic('back')}</button><button class="rd" data-a="fotoTira" data-id="${id}" data-n="${i}" aria-label="Tirar foto">${ic('trash')}</button><button class="rd dir" data-a="fotoPos" data-id="${id}" data-n="${i}" data-d="1" aria-label="Mover para frente" ${i<t.fotos.length-1?'':h`disabled`}>${ic('back')}</button></div></div>`)}
       ${t.fotos.length<12?h`<button class="novo-ft" data-a="fotoNova" data-id="${id}">${ic('plus')}Nova foto</button>`:''}</div></section>
     <section class="sec"><h2>Foto do cartão</h2><div style="max-width:320px">${espaco({img:M(t.capa),razao:'4/3',feito:r=>poe(['passeios',id,'capa'],r.url)})}</div></section>
     <section class="sec"><h2>Textos</h2><div class="card pilha" style="gap:18px">${campoTexto(t.t,'Nome do passeio')}${t.d?campoTexto(t.d,'Frase curta'):campo('Frase curta',p('d'),'')}<div class="campo"><label for="nv">Dificuldade</label><select id="nv" data-a2="nivel" data-id="${id}">${NIVEL.map(([n])=>h`<option ${n===t.lvl?h`selected`:''}>${n}</option>`)}</select></div></div></section>
     <section class="sec card"><label class="liga"><span>Mostrar no site<small>Desligue para esconder sem apagar</small></span><input type="checkbox" data-a2="mostra" data-id="${id}" ${t.oculto?'':h`checked`}></label></section>
     ${seu?'':h`<p class="mini" style="margin-top:14px">Trocou uma foto que não era sua? O crédito do autor continua no rodapé.</p>`}</div>`},
  extras(){const e=(id)=>{const x={...EXTRAS[id],...atual.extras[id]};return h`<section class="card pilha"><div class="lin"><div style="width:120px">${daPagina('',x.img,null,'1/1')}</div><div class="cresce">${campo(N(x.t),P('extras',id,'v'),x.v,{tipo:'num'})}</div></div>${campoTexto(x.t,'Nome')}${campoTexto(x.d,'Frase curta')}<label class="liga"><span>Mostrar no site</span><input type="checkbox" data-a2="extra" data-id="${id}" ${x.oculto?'':h`checked`}></label></section>`}, tr={...TRANSPORTE,...atual.transporte};
    return h`<div class="pilha meio">${e('drone')}${e('fotos')}<section class="card pilha"><h2>Transporte</h2>${campo('Preço por carro, cada trecho',P('transporte','valor'),tr.valor,{tipo:'num',dica:'Ida e volta conta dois trechos.'})}${campo('Pessoas por carro',P('transporte','lugares'),tr.lugares,{tipo:'int',extra:h`inputmode="numeric"`})}</section></div>${blocoTextos('.more','Textos desta parte')}`},
  reserva:()=>h`<div class="estreito pilha"><div class="card pilha">${campo('WhatsApp que recebe os pedidos',P('whatsapp'),fone(conf('whatsapp')),{tipo:'zap',extra:h`type="tel" inputmode="tel"`,dica:'Com DDD.'})}</div>
    <div class="card pilha"><span class="rotulo">Quanto a pessoa paga para reservar</span><div class="fichas" style="flex-wrap:wrap;margin:0;padding:0">${[.1,.2,.3,.4,.5,1].map(v=>h`<button class="ficha" data-a="sinal" data-v="${v}" aria-pressed="${String(Math.abs(conf('sinal')-v)<.001)}">${v===1?'Tudo':v*100+'%'}</button>`)}</div><p class="aviso">Mudou a porcentagem? Mude também a resposta abaixo, que aparece em Dúvidas.</p>${campoTexto('Você reserva com 30% no Pix e paga o restante no dia do passeio.','Resposta de "Como eu pago?"')}</div>
    <p class="aviso">O Pix do site ainda é demonstração e não cobra ninguém.</p></div>`,
  agenda(){
    const b=new Set(conf('bloqueados')), hs=conf('horarios'), n=new Date(), m=new Date(n.getFullYear(),n.getMonth()+mesAg,1), fim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(), hj=iso(n), res=new Set(contatos.filter(c=>c.status==='reservado').map(c=>c.dia));
    const padrao=[5,6,7,8,9,10,11,12,13,14,15,16].map(x=>x+'h'), todosH=[...new Set([...padrao,...hs])].sort((a,b)=>parseFloat(a)-parseFloat(b));
    return h`<div class="meio"><section class="card"><h2>Dias sem vaga</h2><p class="muda" style="margin:6px 0 12px">Toque no dia para fechar. Toque de novo para abrir.</p><div class="lin" style="justify-content:space-between"><button class="rd" data-a="mes" data-d="-1" aria-label="Mês anterior" ${mesAg?'':h`disabled style="opacity:.3"`}>${ic('back')}</button><h3>${m.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h3><button class="rd" data-a="mes" data-d="1" aria-label="Próximo mês" ${mesAg>10?h`disabled style="opacity:.3"`:''}><span style="display:grid;transform:rotate(180deg)">${ic('back')}</span></button></div>
      <div class="cal">${['D','S','T','Q','Q','S','S'].map(d=>h`<s>${d}</s>`)}${Array.from({length:m.getDay()},()=>h`<span></span>`)}${Array.from({length:fim},(_,i)=>{const k=iso(new Date(m.getFullYear(),m.getMonth(),i+1));return h`<button data-a="fecha" data-d="${k}" class="${res.has(k)?'tem':''}" aria-pressed="${String(b.has(k))}" aria-label="${dia(k,{day:'numeric',month:'long'})}${b.has(k)?', sem vaga':''}${res.has(k)?', com reserva':''}" ${k<=hj?h`disabled`:''}>${i+1}</button>`})}</div><p class="mini" style="margin-top:12px">Vermelho: sem vaga. Contorno verde: já tem reserva.</p></section>
     <section class="card sec"><h2>Horários de saída</h2><p class="muda" style="margin:6px 0 12px">Marque os que a pessoa pode escolher.</p><div style="display:flex;flex-wrap:wrap;gap:8px">${todosH.map(x=>h`<button class="ficha" data-a="hora" data-v="${x}" aria-pressed="${String(hs.includes(x))}">${x}</button>`)}</div><div style="margin-top:16px">${campoTexto('Você escolhe na reserva: 8h, 9h ou 10h. Nos Dois Irmãos, também dá para ir no nascer do sol.','Resposta de "Que horas começa?"')}</div></section></div>`},
  acao(){const l=listaAcao();return h`<div class="fotos">${l.map((a,i)=>h`<div>${espaco({img:M(a.img),video:a.v&&M(a.v),razao:'4/5',so:'ambos',feito:r=>clipes(c=>{c[i].img=r.capa||r.url;if(r.capa)c[i].v=r.url;else delete c[i].v})})}<textarea rows="1" aria-label="Legenda ${i+1}" data-clip="${i}" maxlength="90">${N(a.t)}</textarea><div class="acoes"><button class="rd" data-a="clipPos" data-n="${i}" data-d="-1" aria-label="Mover para trás" ${i?'':h`disabled`}>${ic('back')}</button><button class="rd" data-a="clipTira" data-n="${i}" aria-label="Tirar">${ic('trash')}</button><button class="rd dir" data-a="clipPos" data-n="${i}" data-d="1" aria-label="Mover para frente" ${i<l.length-1?'':h`disabled`}>${ic('back')}</button></div></div>`)}${l.length<12?h`<button class="novo-ft" data-a="clipNovo">${ic('plus')}Novo vídeo ou foto</button>`:''}</div>${blocoTextos('.act','Textos desta parte')}`},
  async versoes(){const v=await api('versoes');return h`<div class="estreito"><p class="muda" style="margin-bottom:14px">Escolha uma versão para o site voltar a ser como era. A de agora também fica guardada aqui.</p>${v.length?h`<div class="lista">${v.map((x,i)=>h`<div class="item"><span class="cresce"><b>${i===v.length-1&&v.length<60?'Site original':quando(x.quando)}</b><small>${i?'':'No ar agora'}</small></span>${i?h`<button class="btn leve curto" data-a="volta" data-id="${x.id}">Voltar para esta</button>`:''}</div>`)}</div>`:h`<div class="vazio">${ic('clock')}Quando você publicar, as versões aparecem aqui.</div>`}</div>`},
};
const listaAcao=()=>structuredClone(atual.acao||ACAO);
const clipes=f=>{const l=listaAcao();const r=f(l)||l;poe(['acao'],r)};
const fotos=(id,f)=>{const l=structuredClone(passeio(id).fotos);f(l);poe(['passeios',id,'fotos'],l)};
const fone=t=>{const d=String(t).replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');return d.length===11?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:d.length===10?`(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`:t};
const digitos=t=>{const d=String(t).replace(/\D/g,'');return !String(t).trim().startsWith('+')&&(d.length===10||d.length===11)?'55'+d:d};

/* ---------- clientes ---------- */
const STATUS={novo:'Novo',conversando:'Conversando',reservado:'Reservado',feito:'Já foi',perdido:'Não fechou'};
const FASE={conversa:'Quis conversar antes de pagar',pedido:'Parou na tela do Pix',pago:'Disse que pagou. Confira no banco.'};
let contatos=[], filtro='', busca='';
const linkZap=c=>{const p=c.passeio&&` Vi o seu pedido para ${c.passeio}${c.dia?`, ${dia(c.dia,{day:'2-digit',month:'2-digit'})}${c.hora?` às ${c.hora}`:''}`:''}.`;return `https://wa.me/${digitos(c.tel)}?text=${encodeURIComponent({en:`Hi, ${c.nome}! This is Tonny da Gávea.`,es:`¡Hola, ${c.nome}! Soy Tonny da Gávea.`}[c.idioma]||`Oi, ${c.nome}! Aqui é o Tonny da Gávea.${p||''}`)}`};
const resumo=c=>[c.passeio,c.pessoas?s1(c.pessoas,'pessoa','pessoas'):'',c.dia&&dia(c.dia)+(c.hora?`, ${c.hora}`:'')].filter(Boolean).join(' · ')||'Sem passeio escolhido';
const cartao=c=>h`<a class="item" href="#clientes/${c.id}"><span class="cresce"><b>${c.nome}</b><small>${resumo(c)}</small><small>${quando(c.criado)} · ${c.origem}</small></span><span style="text-align:right"><span class="selo ${c.status}">${STATUS[c.status]}</span>${c.total?h`<small style="margin-top:5px;font-weight:700;color:var(--text)">${brl(c.total)}</small>`:''}</span></a>`;
function listaClientes(){
  const n=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(), b=n(busca), l=contatos.filter(c=>(!filtro||c.status===filtro)&&(!b||n(c.nome+' '+c.passeio).includes(b)||/\d/.test(b)&&c.tel.replace(/\D/g,'').includes(b.replace(/\D/g,''))));
  return l.length?h`<div class="lista g">${l.map(cartao)}</div>`:h`<div class="vazio">${ic('users')}${contatos.length?'Ninguém aqui com esse filtro.':'Quem reservar pelo site aparece aqui, com nome, WhatsApp e passeio.'}</div>`;
}
const CLIENTES={
  _:()=>h`<div class="pilha"><div class="lin"><input type="search" id="busca" placeholder="Buscar nome ou número" aria-label="Buscar cliente" value="${busca}" enterkeyhint="search"><a class="btn curto" href="#clientes/novo" aria-label="Anotar cliente">${ic('plus')}</a></div>
    <div class="fichas">${[['','Todos'],...Object.entries(STATUS)].map(([k,t])=>h`<button class="ficha" data-a="filtro" data-k="${k}" aria-pressed="${String(filtro===k)}">${t} ${contatos.filter(c=>!k||c.status===k).length||''}</button>`)}</div><div id="lc">${listaClientes()}</div></div>`,
  novo:()=>h`<form class="card pilha estreito" data-form="cliente">${livre('nome','Nome','autocapitalize="words" required')}${livre('tel','WhatsApp com DDD','type="tel" inputmode="tel" required')}<div class="campo"><label for="f-passeio">Passeio</label><select id="f-passeio" name="passeio"><option value="">Ainda não sabe</option>${passeios().map(id=>h`<option>${nomeP(id)}</option>`)}</select></div><div class="dois">${livre('dia','Dia','type="date"')}${livre('hora','Hora','placeholder="8h"')}</div><div class="dois">${livre('pessoas','Pessoas','inputmode="numeric"')}${livre('total','Valor total','inputmode="decimal" placeholder="R$"')}</div><p class="erro" role="alert"></p><button class="btn">Salvar cliente</button></form>`,
  ficha(c){return h`<div class="meio"><div class="pilha"><div class="card pilha"><div class="lin"><h2 class="cresce" style="overflow-wrap:anywhere">${c.nome}</h2><span class="selo ${c.status}">${STATUS[c.status]}</span></div><p class="muda">${fone(c.tel)}${c.idioma!=='pt'?` · fala ${c.idioma==='en'?'inglês':'espanhol'}`:''}</p>${FASE[c.fase]&&h`<p class="aviso"><b>${FASE[c.fase]}</b></p>`}<a class="btn zap" href="${linkZap(c)}" target="_blank" rel="noopener" data-a="chamou" data-id="${c.id}">${ic('zap')}Chamar no WhatsApp</a></div>
      <div class="card"><span class="rotulo">Como está?</span><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${Object.entries(STATUS).map(([k,t])=>h`<button class="ficha" data-a="status" data-id="${c.id}" data-k="${k}" aria-pressed="${String(c.status===k)}">${t}</button>`)}</div></div></div>
     <div class="pilha sec" style="margin-top:0"><div class="card"><h3>Pedido</h3><ul style="margin-top:8px">${c.itens.length?c.itens.map(i=>h`<li class="lin" style="padding:7px 0;align-items:start"><span class="cresce">${i.t}<small style="display:block">${i.d}</small></span><b>${brl(i.v)}</b></li>`):h`<li style="padding:7px 0">${resumo(c)}</li>`}</ul>${c.total?h`<div class="lin" style="border-top:1px solid var(--line);padding-top:10px;margin-top:6px"><span class="cresce"><b>Total</b>${c.sinal?h`<small style="display:block">Reserva: ${brl(c.sinal)}</small>`:''}</span><b style="font:800 26px var(--f)">${brl(c.total)}</b></div>`:''}
       <p style="margin-top:10px">${c.dia?h`<b>${dia(c.dia,{weekday:'long',day:'numeric',month:'long'})}${c.hora?`, ${c.hora}`:''}</b><br>`:''}${c.pessoas?s1(c.pessoas,'pessoa','pessoas'):''}${c.buscar?h`<br>Buscar em: ${c.buscar}`:''}</p>${c.sobre?h`<p class="muda" style="white-space:pre-line;margin-top:10px">${c.sobre}</p>`:''}<p class="mini" style="margin-top:12px">Chegou ${quando(c.criado)} · Veio de: ${c.origem}${c.ofertas?' · Quer receber ofertas':''}</p></div>
      <div class="card campo"><label for="nota">Anotação</label><textarea id="nota" rows="3" data-id="${c.id}" placeholder="Só você vê">${c.nota}</textarea></div>
      <button class="txtb" data-a="apaga" data-id="${c.id}">${ic('trash')}Apagar cliente</button></div></div>`},
};
const livre=(n,r,x)=>h`<div class="campo"><label for="f-${n}">${r}</label><input id="f-${n}" name="${n}" autocomplete="off" ${new Html(x)}></div>`;
async function mudaContato(id,d){const c=await api('contatos/'+id,d,'PATCH');contatos=contatos.map(x=>x.id===c.id?c:x);return c}

/* ---------- visitas ---------- */
const LUGAR={inicio:'na abertura',guia:'vendo o guia',passeios:'vendo os passeios',quiz:'na ajuda para escolher',trilha:'vendo a trilha',sol:'vendo o nascer do sol',act:'vendo Tonny em ação',more:'vendo os extras',duvidas:'lendo as dúvidas',bag:'na mochila',partner:'em parceiros',end:'no fim da página',pe:'no rodapé',reserva:'fazendo a reserva'};
const LER={inicio:'Abertura',guia:'O guia',passeios:'Passeios',trilha:'A trilha',sol:'Nascer do sol',act:'Tonny em ação',more:'Extras',duvidas:'Dúvidas',end:'Fim da página'};
const FUNIL=['Entrou no site','Abriu a reserva','Escolheu o passeio','Escolheu o dia','Deixou o contato','Disse que pagou'];
let dias=7, colSel=-1;
const agora=l=>h`<div class="num"><span class="ponto"></span><b>${l.length}</b><p>${l.length===1?'pessoa no site agora':'pessoas no site agora'}</p></div>${l.length?h`<ul>${l.slice(0,6).map(o=>h`<li><span>${o.origem} · ${o.aparelho}</span><span>${LUGAR[o.lugar]||''}</span></li>`)}</ul>`:''}`;
const pct=(a,b)=>b?Math.round(a/b*100):0;
function barras(l,tot,{nota}={}){const mx=Math.max(1,...l.map(x=>x.n));return l.length?h`<ul class="barras">${l.map((x,i)=>h`<li class="${x.n?'':'zero'}"><div class="l"><span>${x.nome}</span><b>${nf(x.n)} ${tot?h`<small>${pct(x.n,tot)}%</small>`:''}</b></div><i style="--v:${x.n/mx*100}%"></i>${nota?.(i)}</li>`)}</ul>`:h`<p class="muda">Ainda sem dados neste período.</p>`}
const quadro=(t,d,c)=>h`<section class="sec card"><h2>${t}</h2>${d&&h`<p class="muda" style="margin:5px 0 16px">${d}</p>`}${c}</section>`;
async function telaVisitas(){
  const v=await api('visitas?dias='+dias), f=v.funil.map((n,i)=>({nome:FUNIL[i],n}));
  let pior=0,perda=0;for(let i=2;i<6;i++){const p=v.funil[i-1]-v.funil[i];if(p>perda){perda=p;pior=i}} // a primeira queda é normal: quem só olha
  const cols=dias>31?Array.from({length:Math.ceil(v.dias.length/7)},(_,i)=>{const s=v.dias.slice(i*7,i*7+7);return {d:s[0].d,n:s.reduce((a,x)=>a+x.n,0)}}):v.dias, mx=Math.max(1,...cols.map(x=>x.n));
  if(colSel<0||colSel>=cols.length)colSel=cols.length-1;const cs=cols[colSel], dt=d=>dia(d,{day:'numeric',month:'short'});
  return h`<div class="fichas" style="margin-bottom:14px">${[[1,'Hoje'],[7,'7 dias'],[30,'30 dias'],[90,'90 dias']].map(([d,t])=>h`<button class="ficha" data-a="dias" data-d="${d}" aria-pressed="${String(dias===d)}">${t}</button>`)}</div>
   <div class="card agora" id="agora">${agora(v.online)}</div>
   <div class="placar" style="margin-top:14px">${[[v.visitas,'visitas'],[v.abriu,'abriram a reserva'],[v.zap,'tocaram no WhatsApp'],[v.contatos,'deixaram contato']].map(([n,t])=>h`<div class="card"><b>${nf(n)}</b><small>${t}</small></div>`)}</div>
   ${dias>1?h`<section class="sec card"><h2>${dias>31?'Visitas por semana':'Visitas por dia'}</h2><p style="margin:5px 0 14px" aria-live="polite"><b>${s1(cs.n,'visita','visitas')}</b> <span class="muda">${dias>31?'na semana de ':''}${dt(cs.d)}</span></p><div class="colunas">${cols.map((x,i)=>h`<button data-a="col" data-n="${i}" aria-pressed="${String(i===colSel)}" aria-label="${dt(x.d)}: ${s1(x.n,'visita','visitas')}"><i style="--v:${x.n/mx*100}%"></i></button>`)}</div><div class="eixo"><span>${dt(cols[0].d)}</span><span>${dt(cols.at(-1).d)}</span></div></section>`:''}
   <div class="meio">${quadro('De onde vieram','Rede social ou site que trouxe a pessoa.',h`${barras(v.origens,v.visitas)}<a class="txtb" href="#links" style="margin-top:12px">${ic('link')}Criar links para divulgar</a>`)}
   ${quadro('Onde pararam na reserva','Quantas pessoas chegaram em cada etapa.',barras(f,v.visitas,{nota:i=>i===pior&&v.funil[1]>=10&&h`<p class="cai">Aqui para mais gente: ${s1(perda,'pessoa','pessoas')} não ${perda===1?'chegou':'chegaram'} nesta etapa.</p>`}))}
   ${quadro('Até onde leram a página','De todas as visitas.',barras(v.leitura.filter(x=>LER[x.p]).map(x=>({nome:LER[x.p],n:x.n})),v.visitas))}
   ${quadro('Passeios mais procurados','Quem viu as fotos ou escolheu.',barras(v.passeios.map(x=>({nome:nomeP(x.nome),n:x.n}))))}
   ${quadro('Aparelho','',h`<div style="margin-top:14px">${barras(v.aparelhos,v.visitas)}</div>`)}
   ${quadro('Navegador','',h`<div style="margin-top:14px">${barras(v.navegadores,v.visitas)}</div>`)}
   ${quadro('Idioma','',h`<div style="margin-top:14px">${barras(v.idiomas.map(x=>({...x,nome:{pt:'Português',en:'Inglês',es:'Espanhol'}[x.nome]||x.nome})),v.visitas)}</div>`)}
   ${v.campanhas.length?quadro('Links de divulgação','Os links que você criou.',barras(v.campanhas)):''}</div>
   <p class="mini" style="margin-top:20px">O painel não guarda nome nem endereço de quem só visita. As suas próprias visitas não contam.</p>`;
}
const LINKS=[['Bio do Instagram','instagram','bio'],['Stories do Instagram','instagram','stories'],['Bio do TikTok','tiktok','bio'],['Facebook','facebook','post'],['Status do WhatsApp','whatsapp','status'],['Google (ficha da empresa)','google','ficha'],['YouTube','youtube','descricao']];
const doLink=(s,m)=>`${location.origin}/?utm_source=${s}&utm_medium=${m}`;
const linhaLink=(t,u)=>h`<div class="item"><span class="cresce"><b>${t}</b><small style="overflow-wrap:anywhere">${u}</small></span><button class="btn leve curto" data-a="copia" data-u="${u}">Copiar</button></div>`;
const telaLinks=()=>h`<div class="estreito"><p class="muda" style="margin-bottom:14px">Use um link para cada lugar. Assim o painel sabe com certeza de onde a pessoa veio.</p><div class="lista">${LINKS.map(([t,s,m])=>linhaLink(t,doLink(s,m)))}</div>
  <section class="sec card pilha"><h2>Pousada ou parceiro</h2><div class="campo"><label for="parc">Nome do lugar</label><input id="parc" placeholder="Pousada do Zé" autocomplete="off"></div><div id="lp"></div></section></div>`;

/* ---------- hoje e ajustes ---------- */
let instala=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instala=e});
const miolo=v=>h`${v.gavea==='feito'?'':h`<a class="chama" href="#subidas"><img src="/img/mascote.webp" alt=""><span class="cresce"><b>${v.gavea==='vai'?'E aí, conseguiu subir?':'Tonny, já subiu a Gávea hoje?'}</b><small>Toque para responder</small></span>${ic('back','vai')}</a>`}<div class="placar" style="margin-top:14px">${[[nf(v.visitas),'visitas hoje'],[nf(v.contatos),'contatos hoje'],[nf(v.vendido.n),'reservas no mês'],[brl(v.vendido.v),'vendidos no mês']].map(([n,t])=>h`<div class="card"><b>${n}</b><small>${t}</small></div>`)}</div>
  <div class="meio"><section class="sec"><h2>Para responder</h2>${v.responder.length?h`<div class="lista">${v.responder.map(cartao)}</div>${v.aguardam>v.responder.length?h`<a class="txtb" href="#clientes" data-a="novos">Ver os ${v.aguardam}</a>`:''}`:h`<div class="card vazio">${ic('ok')}Tudo respondido.</div>`}</section>
  <section class="sec"><h2>Próximos passeios</h2>${v.agenda.length?h`<div class="lista">${v.agenda.map(c=>h`<a class="item" href="#clientes/${c.id}">${ic('cal')}<span class="cresce"><b>${dia(c.dia)}${c.hora?`, ${c.hora}`:''}</b><small>${c.nome} · ${c.passeio}${c.pessoas?` · ${s1(c.pessoas,'pessoa','pessoas')}`:''}</small></span>${ic('back','vai')}</a>`)}</div>`:h`<div class="card vazio">${ic('cal')}Nenhuma reserva marcada.<br>Mude um cliente para "Reservado" e ele aparece aqui.</div>`}</section></div>`;
async function telaHoje(){const v=await api('hoje');selo(v.aguardam);return h`<div class="card agora" id="agora">${agora(v.online)}</div><div id="miolo">${miolo(v)}</div>`}
const solto=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone;
const telaAjustes=()=>h`<div class="estreito pilha">${solto()?'':h`<section class="card pilha"><h2>Deixe na tela do celular</h2>${instala?h`<button class="btn" data-a="instala">${ic('phone')}Instalar o painel</button>`:/iPhone|iPad/.test(navigator.userAgent)?h`<p>No Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</p>`:h`<p>No Chrome, toque nos <b>três pontinhos</b> e depois em <b>Adicionar à tela inicial</b>.</p>`}</section>`}
  <section class="card pilha"><h2>Guardar os contatos</h2><p class="muda">Baixa uma planilha com todos os clientes. Vale fazer uma vez por mês.</p><a class="btn leve" href="/api/contatos.csv" download>${ic('down')}Baixar planilha</a></section>
  <form class="card pilha" data-form="senha"><h2>Trocar a senha</h2><input type="text" name="u" autocomplete="username" value="painel" hidden>${livre('atual','Senha de agora','type="password" autocomplete="current-password" required')}${livre('nova','Senha nova','type="password" autocomplete="new-password" minlength="8" required')}<small>Pelo menos 8 letras ou números. Os outros aparelhos vão precisar entrar de novo.</small><p class="erro" role="alert"></p><button class="btn leve">Trocar senha</button></form>
  <button class="btn leve" data-a="sair">Sair do painel</button></div>`;

/* ---------- casca e caminhos ---------- */
const ABAS=[['hoje','home','Hoje'],['subidas','peak','Subidas'],['clientes','users','Clientes'],['visitas','chart','Visitas'],['site','pencil','Site']];
let novos=0;const selo=n=>{novos=n;const b=$('.nav b');if(b){b.textContent=n;b.hidden=!n}};
function casca(){
  $('#raiz').innerHTML=val(h`<header class="topo"><div><span id="esq"></span><h1 id="tit"></h1><span id="dir"></span></div></header><main id="main" tabindex="-1"></main><div id="barra"></div>
   <nav class="nav" aria-label="Principal"><div class="casa"><img src="/img/selo.webp" alt="">Tonny<br>da Gávea</div>${ABAS.map(([k,i,t])=>h`<a href="#${k}" data-aba="${k}"><span>${ic(i)}${k==='clientes'?h`<b hidden></b>`:''}</span>${t}</a>`)}</nav>`);
}
function rota(){
  const [a='hoje',b='',c='']=location.hash.slice(1).split('/');
  if(a==='clientes'){const t=contatos.find(x=>x.id===+b);return b==='novo'?['clientes','Anotar cliente','clientes',CLIENTES.novo]:b?['clientes',t?'Cliente':'Clientes','clientes',()=>t?CLIENTES.ficha(t):h`<p>Este cliente não existe mais.</p>`]:['clientes','Clientes','',CLIENTES._]}
  if(a==='subidas')return /^\d{4}-\d\d-\d\d$/.test(b)?['subidas',dia(b,{day:'numeric',month:'long'}),'subidas',()=>telaDia(b)]:['subidas','Minhas subidas','',()=>telaSubidas(b==='subir')];
  if(a==='visitas')return ['visitas','Visitas','',telaVisitas];
  if(a==='links')return ['visitas','Links para divulgar','visitas',telaLinks];
  if(a==='ajustes')return ['','Ajustes','hoje',telaAjustes];
  if(a==='site')return b==='passeio'?['site',atual.passeios[c]||TOURS[c]?nomeP(c):'Passeio','site/passeios',()=>SITE.passeio(c)]:BLOCOS[b]?['site',BLOCOS[b][1],'site',SITE[b]]:['site','Editar o site','',SITE._];
  return ['hoje','Oi! Como está hoje','',telaHoje];
}
let vez=0;
async function desenha(fica){
  const n=++vez, [aba,tit,pai,tela]=rota(), y=scrollY;
  if(!$('#main'))casca();
  $('#tit').textContent=tit;document.title=tit+' · Painel Tonny';
  $('#esq').innerHTML=val(pai?h`<a class="rd" href="#${pai}" aria-label="Voltar">${ic('back')}</a>`:h`<img src="/img/selo.webp" alt="">`);
  $('#dir').innerHTML=val(pai?'':h`<a class="rd" href="#ajustes" aria-label="Ajustes">${ic('gear')}</a>`);
  $$('.nav a').forEach(x=>x.dataset.aba===aba?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
  selo(novos);barra();slots.clear();
  let html;const r=()=>{$('#main').innerHTML=val(html);$$('textarea').forEach(cresce);if($('#cena'))ligaCena();if(!fica){scrollTo(0,0);$('#main').focus({preventScroll:true})}else scrollTo(0,y)};
  try{
    html=tela();
    if(html instanceof Promise){if(!fica)$('#main').innerHTML='<div class="pilha"><div class="espera"></div><div class="espera"></div><div class="espera"></div></div>';html=await html}
  }catch(e){html=h`<div class="card vazio"><p>${e.message}</p><button class="btn leve curto" data-a="denovo" style="margin:16px auto 0">Tentar de novo</button></div>`}
  if(n===vez&&$('#main'))r();
}
const cresce=t=>{if(CSS.supports('field-sizing','content'))return;t.style.height='auto';t.style.height=t.scrollHeight+3+'px'};
function barra(){
  const n=Object.keys(mud).length, b=$('#barra'), on=n&&/^#site/.test(location.hash);if(!b)return;
  $('#raiz').classList.toggle('com-barra',!!on);
  if(!on)return b.innerHTML='';
  if(!b.firstChild)b.innerHTML=val(h`<div class="barra"><b></b><button class="btn leve" data-a="previa">${ic('eye')}Ver</button><button class="btn" data-a="publica">Publicar</button></div>`);
  $('b',b).textContent=n===1?'1 mudança':n+' mudanças';
}
function pergunta(t,d,sim,perigo){return new Promise(ok=>{
  const g=document.createElement('dialog');g.innerHTML=val(h`<h2>${t}</h2><p>${d}</p><div class="pilha"><button class="btn" value="1">${sim}</button><button class="btn leve" value="">${perigo||'Cancelar'}</button></div>`);
  document.body.append(g);g.onclose=()=>{g.remove();ok(g.returnValue==='1')};g.onclick=e=>{const b=e.target.closest('button');if(b)g.close(b.value);else if(e.target===g)g.close('')};g.returnValue='';g.showModal();
})}
async function publicar(b){
  b.disabled=true;
  const foi=JSON.stringify(mud);
  try{const r=await api('conteudo',{mudancas:lista()});pub=r.c;
    const antes=JSON.parse(foi);for(const k in antes)if(igual(mud[k],antes[k]))delete mud[k]; // o que mudou durante o envio continua no rascunho
    guarda('rascunho',JSON.stringify(mud));refaz();fechaPrevia();toast('Publicado. Já está no site.');desenha(true)}
  catch(e){toast(e.message)}finally{b.disabled=false}
}
async function verPrevia(){
  try{await api('previa',{mudancas:lista()})}catch(e){return toast(e.message)}
  const v=document.createElement('div');v.className='previa';v.id='previa';v.setAttribute('role','dialog');v.setAttribute('aria-label','Como vai ficar');
  v.innerHTML=val(h`<header><button class="rd" data-a="fechaPrevia" aria-label="Fechar">${ic('x')}</button><b>Como vai ficar</b><div class="tam"><button class="ficha" data-a="tam" data-k="1" aria-pressed="false">Celular</button><button class="ficha" data-a="tam" data-k="" aria-pressed="true">Computador</button></div><button class="btn" data-a="publica">Publicar</button></header><iframe title="Site com as suas mudanças" src="/?previa=${Date.now()}"></iframe>`);
  document.body.append(v);$('#raiz').inert=true;document.body.style.overflow='hidden';$('button',v).focus();
}
function fechaPrevia(){const v=$('#previa');if(!v)return;v.remove();$('#raiz').inert=false;document.body.style.overflow=''}
addEventListener('keydown',e=>e.key==='Escape'&&fechaPrevia());

/* ---------- toques ---------- */
const nova=(so,feito)=>{const id='s'+ ++uid;slots.set(id,{so,feito});return id};
const A={...ACOES_SUBIDA,
  troca:d=>troca(d.s), denovo:()=>location.reload(), previa:verPrevia, fechaPrevia, publica:(d,b)=>publicar(b),
  tam:(d,b)=>{$('#previa iframe').classList.toggle('cel',!!d.k);$$('#previa .tam button').forEach(x=>x.setAttribute('aria-pressed',x===b))},
  filtro:d=>{filtro=d.k;desenha(true)}, novos:()=>{filtro='novo'}, dias:d=>{dias=+d.d;colSel=-1;desenha(true)}, col:d=>{colSel=+d.n;desenha(true)},
  mes:d=>{mesAg+=+d.d;desenha(true)},
  fecha:d=>{const b=new Set(conf('bloqueados'));b.has(d.d)?b.delete(d.d):b.add(d.d);poe(['bloqueados'],[...b].sort());desenha(true)},
  hora:d=>{const l=conf('horarios'), n=l.includes(d.v)?l.filter(x=>x!==d.v):[...l,d.v].sort((a,b)=>parseFloat(a)-parseFloat(b));if(!n.length)return toast('Deixe pelo menos um horário.');poe(['horarios'],n);desenha(true)},
  sinal:d=>{poe(['sinal'],+d.v);desenha(true)},
  fotoTira:d=>{if(passeio(d.id).fotos.length<2)return toast('Deixe pelo menos uma foto.');fotos(d.id,l=>{l.splice(+d.n,1)});desenha(true)},
  fotoPos:d=>{fotos(d.id,l=>{const [x]=l.splice(+d.n,1);l.splice(+d.n+ +d.d,0,x)});desenha(true)},
  fotoNova(d,b){const id=nova('foto',r=>fotos(d.id,l=>{l.push([r.url,''])}));b.style.position='relative';b.id=id;troca(id)},
  clipTira:d=>{if(listaAcao().length<2)return toast('Deixe pelo menos um.');clipes(l=>{l.splice(+d.n,1)});desenha(true)},
  clipPos:d=>{clipes(l=>{const [x]=l.splice(+d.n,1);l.splice(+d.n+ +d.d,0,x)});desenha(true)},
  clipNovo(d,b){const id=nova('ambos',r=>clipes(l=>{l.push({img:r.capa||r.url,...(r.capa&&{v:r.url}),t:'Escreva a legenda'})}));b.style.position='relative';b.id=id;troca(id)},
  novoPasseio(){
    const g=document.createElement('dialog');g.innerHTML=val(h`<form class="pilha" data-form="passeio"><h2>Novo passeio</h2>${livre('t','Nome','required maxlength="60"')}${livre('d','Frase curta','maxlength="160" placeholder="O que tem de especial?"')}${livre('v','Preço por pessoa','inputmode="decimal" placeholder="R$" required')}<p class="erro" role="alert"></p><button class="btn">Escolher a foto</button><button type="button" class="btn leve" data-a="fechaD">Cancelar</button></form>`);
    document.body.append(g);g.onclose=()=>g.remove();g.showModal()},
  fechaD:(d,b)=>b.closest('dialog').close(),
  async volta(d){if(!await pergunta('Voltar para esta versão?','O site muda na hora. A versão de agora continua guardada.','Voltar para esta'))return;const r=await api('versoes/'+d.id,{});pub=r.c;refaz();toast('Pronto. O site voltou.');desenha(true)},
  async status(d){await mudaContato(+d.id,{status:d.k});selo(contatos.filter(c=>c.status==='novo').length);toast('Salvo: '+STATUS[d.k]);desenha(true)},
  chamou(d){const c=contatos.find(x=>x.id===+d.id);if(c?.status==='novo')mudaContato(c.id,{status:'conversando'}).then(()=>{selo(contatos.filter(x=>x.status==='novo').length);desenha(true)}).catch(()=>{})},
  async apaga(d){if(!await pergunta('Apagar este cliente?','O nome, o número e a anotação somem de vez. Não dá para desfazer.','Apagar'))return;await api('contatos/'+d.id,null,'DELETE');contatos=contatos.filter(c=>c.id!==+d.id);selo(contatos.filter(c=>c.status==='novo').length);location.hash='clientes';toast('Cliente apagado.')},
  async copia(d,b){try{await navigator.clipboard.writeText(d.u);b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar',2000)}catch{prompt('Copie o link:',d.u)}},
  async instala(){await instala.prompt();instala=null;desenha(true)},
  async sair(){await api('sair',{});telaEntrar()},
  olho(d,b){const i=b.previousElementSibling;i.type=i.type==='password'?'text':'password';b.setAttribute('aria-label',i.type==='password'?'Mostrar senha':'Esconder senha')},
};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;try{await A[b.dataset.a](b.dataset,b)}catch(x){toast(x.message)}});
const nn=v=>{const s=String(v).replace(/[^\d.,]/g,'');const n=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s.replace(/\.(?=\d{3}(\D|$))/g,''));return s&&Number.isFinite(n)?n:null}; // aceita 1.200 e 89,90
document.addEventListener('input',e=>{
  const t=e.target, d=t.dataset;if(t.tagName==='TEXTAREA')cresce(t);
  if(t.id==='busca'){busca=t.value;$('#lc').innerHTML=val(listaClientes());return}
  if(t.id==='parc'){const s=t.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');$('#lp').innerHTML=s?val(linhaLink(t.value,doLink('parceiro',s))):'';return}
  if(d.o!==undefined){
    const o=d.o, tr=D[o], base=d.l==='pt'?o:tr?.[d.l==='en'?0:1]||'', v=t.value.trim();poe(['textos',o,d.l],!v||v===base?null:v);
    const n=atual.textos[o]||{};$('[data-velho]',t.closest('[data-bloco]')).hidden=!(n.pt&&!(n.en&&n.es));return}
  if(d.leg!==undefined)return fotos(d.id,l=>{l[+d.leg][1]=t.value.trim()});
  if(d.clip!==undefined)return clipes(l=>{l[+d.clip].t=t.value.trim()});
  if(!d.p)return;
  const p=JSON.parse(d.p);let v=t.value;
  if(d.t==='num'||d.t==='int'){v=nn(v);if(v===null)return}
  if(d.t==='zap'){v=digitos(v);if(v.length<12)return}
  if(d.t==='tier'){v=nn(v);if(v===null)return;const l=[...passeio(p[1]).tiers];l[+d.i]=v;v=l}
  poe(p,v);
});
document.addEventListener('change',e=>{
  const t=e.target,id=t.dataset.id;
  ({grupo(){const l=passeio(id).tiers;poe(['passeios',id,'tiers'],t.checked?[l[0],l[0],l[0]]:[l.at(-1)]);desenha(true)},
    priv(){poe(['passeios',id,'priv'],t.checked?TOURS[id]?.priv||Math.round(passeio(id).tiers[0]*1.1):null);desenha(true)},
    mostra(){poe(['passeios',id,'oculto'],!t.checked)},
    extra(){poe(['extras',id,'oculto'],!t.checked)},
    nivel(){const n=NIVEL.find(x=>x[0]===t.value);poe(['passeios',id,'lvl'],n[0]);poe(['passeios',id,'esf'],n[1])}})[t.dataset.a2]?.();
  if(t.id==='nota')mudaContato(+id,{nota:t.value}).then(()=>toast('Anotação salva.'),x=>toast(x.message));
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target, d=Object.fromEntries(new FormData(f)), er=$('.erro',f), b=$('button:not([type=button])',f);er.textContent='';b.disabled=true;
  try{
    if(f.dataset.form==='entrar'){await api('entrar',{senha:d.senha});await inicia()}
    if(f.dataset.form==='senha'){await api('senha',d);f.reset();toast('Senha trocada.')}
    if(f.dataset.form==='cliente'){const c=await api('contatos',{...d,tel:d.tel,total:nn(d.total)||0,status:'conversando'});contatos.unshift(c);location.hash='clientes/'+c.id;toast('Cliente salvo.')}
    if(f.dataset.form==='passeio'){
      const v=nn(d.v);if(!v)throw Error('Digite o preço.');
      const g=f.closest('dialog'), s=nova('foto',r=>{const id='p'+Date.now().toString(36);poe(['passeios',id],{t:d.t.trim(),d:d.d.trim(),lvl:'Trilha leve',tiers:[v],priv:null,capa:r.url,fotos:[[r.url,'']],esf:1,alt:1,bom:[],oculto:false});g.close();location.hash='site/passeio/'+id});
      b.id=s;b.style.position='relative';troca(s);
    }
  }catch(x){er.textContent=x.message}finally{b.disabled=false}
});
addEventListener('hashchange',()=>{fechaPrevia();$$('dialog').forEach(d=>d.close());if(pub)desenha()});

/* ---------- entrada ---------- */
function telaEntrar(){
  if($('.entra'))return;vez++;fechaPrevia();
  $('#raiz').innerHTML=val(h`<div class="entra"><img src="/img/selo.webp" alt="Tonny da Gávea"><h1>Painel do Tonny</h1><form data-form="entrar"><input type="text" name="u" autocomplete="username" value="painel" hidden><div class="campo"><label for="senha">Senha</label><div class="olho"><input id="senha" name="senha" type="password" autocomplete="current-password" required><button type="button" class="rd" data-a="olho" aria-label="Mostrar senha">${ic('eye')}</button></div></div><p class="erro" role="alert"></p><button class="btn">Entrar</button></form></div>`);
}
async function inicia(){
  const [c,html,l]=await Promise.all([api('conteudo'),fetch('/api/original').then(r=>r.text()),api('contatos')]);
  pub=c.c;original=new DOMParser().parseFromString(html,'text/html');contatos=l;refaz();$('#raiz').innerHTML='';selo(l.filter(x=>x.status==='novo').length);await desenha();
}
/* números ao vivo: só atualiza com a tela aberta */
async function vivo(){
  if(document.hidden||!pub||!$('#agora')||$('#previa'))return;
  const hj=!!$('#miolo');
  try{const v=await api('hoje');if(!$('#agora'))return;$('#agora').innerHTML=val(agora(v.online));if(hj&&$('#miolo')&&!$('#miolo').contains(document.activeElement))$('#miolo').innerHTML=val(miolo(v));if(v.aguardam!==novos)contatos=await api('contatos');selo(v.aguardam)}catch{}
}
setInterval(vivo,10000);document.addEventListener('visibilitychange',vivo);
inicia().catch(e=>{if(!$('.entra')){casca();$('#main').innerHTML=val(h`<div class="card vazio"><p>${e.message}</p><button class="btn leve curto" data-a="denovo" style="margin:16px auto 0">Tentar de novo</button></div>`)}});
