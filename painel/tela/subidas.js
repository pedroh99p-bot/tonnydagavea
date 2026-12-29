/* Aba Subidas: a logo ganha vida. A Pedra pergunta, o Tonny toca em Subir, o boneco vai de parada em parada até o topo e a subida fica guardada.
   Regras da tela: uma pergunta por vez, sempre na mesma ordem, "sim" sempre primeiro, sem som, sem pressa e sem castigo. */
/* global $,$$,h,val,ic,nf,s1,iso,dia,api,toast,desenha,guarda,envia,encolhe,pergunta */
let SB=null, est='pergunta', subida=null, pos=0, meta=0, gente=1, mesSub=0, trilho=null, andando=0;
const ALTURA=844, EVEREST=8849; // metros
const TEMPO=[['sol','sun','Sol'],['nublado','cloud','Nublado'],['neblina','wind','Neblina'],['vento','leafi','Vento']];
const deHoje=()=>SB.subidas.filter(s=>s.dia===SB.hoje);
const estadoHoje=()=>deHoje().length?'feito':{chuva:'chuva',folga:'folga',vai:'volta'}[SB.dias[SB.hoje]]||'pergunta';
const pontos=()=>{const a=SB.hoje.slice(0,4), n=SB.subidas.filter(s=>s.dia.startsWith(a)).length;return {ano:n+(a==='2026'?SB.base.ano:0),total:SB.subidas.length+SB.base.total}};
/* semana sem subida quebra a sequência; semana que teve chuva só não soma */
function semanas(){
  const seg=d=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()-(x.getDay()+6)%7);return iso(x)}, com=new Set(SB.subidas.map(s=>seg(s.dia))), agua=new Set(Object.entries(SB.dias).filter(([,e])=>e==='chuva').map(([d])=>seg(d)));
  let n=0;for(let w=seg(SB.hoje),i=0;i<520;i++){if(com.has(w))n++;else if(i&&!agua.has(w))break;const x=new Date(w+'T12:00');x.setDate(x.getDate()-7);w=iso(x)}
  return n;
}
const semVir=()=>{const u=SB.subidas.map(s=>s.dia).sort().at(-1);return u?Math.round((new Date(SB.hoje+'T12:00')-new Date(u+'T12:00'))/864e5):0};
const FALA={
  pergunta:()=>[semVir()>2?`Faz ${semVir()} dias, mano. Já subiu a Gávea hoje?`:'Tonny, já subiu a Gávea hoje?',[['subir','Já subi!'],['chove','Ainda não']]],
  chove:()=>['Tá chovendo aí?',[['chuva','Tá chovendo'],['seco','Não, tá seco']]],
  seco:()=>['Então bora, mano! Vai subir hoje?',[['vai','Vou subir'],['folga','Hoje não']]],
  vai:()=>['Boa! Tô te esperando lá em cima. Quando descer, me conta.',[['subir','Já subi!']]],
  volta:()=>['E aí, conseguiu subir?',[['subir','Subi!'],['folga','Não deu']]],
  chuva:()=>['Choveu, não sobe. Pedra molhada escorrega. O dia está anotado.',[['subir','A chuva passou e eu subi',1]]],
  folga:()=>['Beleza. Descansar também faz parte.',[['subir','Mudei de ideia e subi',1]]],
  subir:()=>[['Bora! São 4 toques até o topo.','Boa! Faltam 3.','Metade já foi. Faltam 2.','Só falta 1!','Chegando no topo!'][meta],h`<button class="btn degrau" data-a="sSobe" ${meta>3?h`disabled`:''}>${ic('peak')}<span>Subir<small>${meta>3?'quase lá':PARADAS[meta][0]}</small></span></button><button class="txtb" data-a="sVolta" ${meta?h`style="visibility:hidden"`:''}>Voltar</button>`],
  pessoas:()=>[`É topo! Subida ${nf(pontos().ano)} do ano. Quantas pessoas foram com você?`,h`<div class="passos"><button class="rd" data-a="sGente" data-n="-1" aria-label="Menos uma">${ic('minus')}</button><b id="gente" aria-live="polite">${gente}</b><button class="rd" data-a="sGente" data-n="1" aria-label="Mais uma">${ic('plus')}</button></div><div class="lin">${pula('tempo')}<button class="btn" data-a="sPessoas">Pronto</button></div>`],
  tempo:()=>['Como estava lá em cima?',h`<div class="tempos">${TEMPO.map(([k,i,t])=>h`<button class="btn leve" data-a="sTempo" data-k="${k}">${ic(i)}${t}</button>`)}</div>${pula('foto')}`],
  foto:()=>['Quer guardar uma foto dessa subida?',h`<button class="btn" data-a="sFoto">${ic('cam')}Escolher foto</button>${pula('feito')}`],
  feito:()=>{const n=deHoje().length+fila().length;return [n>1?`${n} subidas hoje. Tu é brabo, Tonny!`:'Subida guardada. Tu é brabo, Tonny!',[['subir','Subi de novo hoje',1]]]},
};
const pula=para=>h`<button class="txtb" data-a="sVai" data-k="${para}">Pular</button>`;
const respostas=b=>Array.isArray(b)?b.map(([k,t,leve],i)=>h`<button class="btn ${i||leve?'leve':''}" data-a="sVai" data-k="${k}">${t}</button>`):b;

/* ---------- a cena: a logo em camadas, num desenho de 400 por 400 ---------- */
const TRILHA='M300 338C250 350 150 354 116 326C88 300 150 288 206 278C262 268 292 250 284 222C276 190 146 196 132 164C122 138 186 126 206 108C222 94 218 80 216 66';
/* as paradas são os pontos de verdade da trilha, cada uma numa curva do desenho: nome, x, y */
const PARADAS=[['até a Mata',116,326],['até a Praça da Bandeira',284,222],['até a Carrasqueira',132,164],['até o topo',216,66]];
const cena=()=>h`<svg viewBox="0 0 400 400" role="img" aria-label="A Pedra da Gávea da logo, com a trilha até o topo"><defs><clipPath id="roda"><circle cx="200" cy="200" r="187"/></clipPath></defs>
 <g clip-path="url(#roda)"><rect class="ceu" width="400" height="400"/><g class="noite" fill="#F5EDE0"><circle cx="318" cy="112" r="20"/><circle class="ceu" cx="327" cy="106" r="17"/><circle cx="92" cy="92" r="2"/><circle cx="130" cy="52" r="2.500"/><circle cx="286" cy="54" r="2"/><circle cx="62" cy="142" r="1.800"/></g>
  <circle class="sol" cx="304" cy="116" r="36" fill="#C8102E"/>
  <image href="/img/l_morro.webp" x="6" y="136" width="150" height="204"/><image href="/img/l_pedra.webp" x="90" y="56" width="220" height="320"/><image href="/img/l_casas.webp" x="246" y="214" width="140" height="117"/>
  <g class="olhos"><ellipse cx="166" cy="219" rx="9" ry="7" fill="#132B1E"/><ellipse cx="225" cy="215" rx="9" ry="7" fill="#132B1E"/><g id="pup"><circle class="pup" cx="167" cy="220" r="4.800"/><circle class="pup" cx="225" cy="216" r="4.800"/></g><path class="ri" d="M158 222q8-9 16 0M217 218q8-9 16 0"/></g>
  <path d="M0 400V346C60 322 96 338 140 336S250 352 300 334S380 326 400 334V400Z" fill="#132B1E"/><path d="M0 346C60 322 96 338 140 336S250 352 300 334S380 326 400 334" fill="none" stroke="#F5EDE0" stroke-width="5"/>
  <path class="tr" d="${TRILHA}" stroke="#132B1E" stroke-width="11"/><path class="tr" d="${TRILHA}" stroke="#F5EDE0" stroke-width="5" stroke-dasharray=".1 10"/><path class="tr" id="feito" d="${TRILHA}" pathLength="1" stroke="#C8102E" stroke-width="6" stroke-dasharray="1" stroke-dashoffset="1"/>
  <g class="paradas">${PARADAS.slice(0,3).map(([,x,y])=>h`<circle class="parada" cx="${x}" cy="${y}" r="11"/>`)}<circle class="parada" cx="216" cy="66" r="11"/></g>
  <g class="band" id="band"><path d="M216 66V30" stroke="#132B1E" stroke-width="7"/><path d="M216 66V30" stroke="#F5EDE0" stroke-width="3.500"/><path d="M216 30l30 8-30 9z" fill="#C8102E" stroke="#132B1E" stroke-width="2.500" stroke-linejoin="round"/></g>
  <g id="bon"><g id="corpo"><image href="/img/mascote.webp" x="-25" y="-61" width="48" height="64"/></g></g>
  <g class="pingos">${Array.from({length:34},(_,i)=>h`<path d="M${i*17-10} -40l-9 28" style="animation-delay:-${((i*.61)%1.6).toFixed(2)}s"/>`)}</g></g>
 <circle class="aro0" cx="200" cy="200" r="192"/><circle id="aro" cx="200" cy="200" r="192" pathLength="1" stroke-dasharray="1" transform="rotate(-90 200 200)"/></svg>`;
function poeBoneco(t,anda){
  const i=Math.round(t*400), p=trilho[i], q=trilho[Math.min(400,i+3)], b=$('#bon'), z=1.55-.8*t;if(!b)return; // maior embaixo, menor lá em cima
  pos=t;b.setAttribute('transform',`translate(${p.x} ${p.y-(anda?Math.abs(Math.sin(t*70))*4:0)})`);
  if(t<.98)$('#corpo').setAttribute('transform',`scale(${q.x<p.x?-z:z} ${z})`);
  $('#feito').style.strokeDashoffset=1-t;if(est==='subir')$('#aro').style.strokeDashoffset=1-t;
  $('#pup').setAttribute('transform',`translate(${Math.max(-4,Math.min(4,(p.x-196)/22))} ${Math.max(-2,Math.min(2,(p.y-217)/40))})`); // a Pedra acompanha com os olhos
  $$('.parada').forEach((c,n)=>{c.classList.toggle('foi',t>=PARADAS[n][3]-.005);c.classList.toggle('vem',est==='subir'&&n===Math.min(meta,3)&&t<PARADAS[n][3]-.005)});
}
function pinta(foco){
  const c=$('#cena');if(!c)return;const [t,b]=FALA[est](), hr=new Date().getHours();
  c.dataset.est=est;c.classList.toggle('noite-on',hr<6||hr>=18);c.classList.toggle('chove',est==='chuva');c.classList.toggle('dorme',est==='chuva'||est==='folga');c.classList.toggle('feliz',['pessoas','tempo','foto','feito'].includes(est));
  $('#fala').textContent=t;$('#resp').innerHTML=val(respostas(b));$('#aro').style.strokeDashoffset=0;
  poeBoneco(c.classList.contains('feliz')?1:est==='subir'?pos:0);
  if(foco)$('#fala').focus({preventScroll:true});
}
function vaiPara(k){cancelAnimationFrame(andando);andando=0;est=k;if(k==='subir')pos=meta=0;pinta(true)}
function ligaCena(){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',TRILHA);const L=p.getTotalLength();trilho=Array.from({length:401},(_,i)=>p.getPointAtLength(L*i/400));
  for(const a of PARADAS){let m=0,dm=1e9;trilho.forEach((q,i)=>{const d=(q.x-a[1])**2+(q.y-a[2])**2;if(d<dm){dm=d;m=i}});a[3]=m/400}
  $('#cena').onclick=sobe; // tocar no desenho vale o mesmo que o botão
  pinta();
}
/* um toque, uma parada. Toque rápido não se perde: a meta anda na hora e o boneco vai atrás */
function sobe(){
  if(est!=='subir'||meta>3)return;
  meta++;navigator.vibrate?.(15);const [t,b]=FALA.subir();$('#fala').textContent=t;
  const r=$('#resp'), f=r.contains(document.activeElement);r.innerHTML=val(b);if(f)$('.degrau').focus({preventScroll:true});
  if(!andando){let u=performance.now();const anda=a=>{
    if(!$('#bon')||est!=='subir'){andando=0;return} // saiu da tela no meio: não conta subida
    const fim=PARADAS[meta-1][3];poeBoneco(Math.min(fim,pos+Math.min(50,Math.max(0,a-u))*.0004),true);u=a;
    if(pos<fim){andando=requestAnimationFrame(anda);return}
    andando=0;poeBoneco(pos);if(meta>3)chegou()};andando=requestAnimationFrame(anda)}
}

/* ---------- guardar: sem internet fica no celular e vai depois ---------- */
const fila=()=>{try{return JSON.parse(localStorage.subidasFila||'[]')}catch{return []}};
async function esvazia(){for(const s of fila()){await api('subidas',s);guarda('subidasFila',JSON.stringify(fila().filter(x=>x.chave!==s.chave)))}}
async function chegou(){
  if(est!=='subir')return;poeBoneco(1);est='salvando';$('#resp').inert=true; // o último toque não pode cair no botão da próxima pergunta
  setTimeout(()=>{if($('#resp'))$('#resp').inert=false},900);navigator.vibrate?.([30,50,70]);
  const s={dia:SB.hoje,chave:Math.random().toString(36).slice(2)+Date.now().toString(36)};guarda('subidasFila',JSON.stringify([...fila(),s]));
  try{subida=await api('subidas',s);guarda('subidasFila',JSON.stringify(fila().filter(x=>x.chave!==s.chave)));SB.subidas.push(subida);gente=1;est='pessoas';pinta(true);$('#numeros').innerHTML=val(numerosSub())}
  catch(e){if(!$('#cena'))return;est='feito';pinta(true);$('#fala').textContent='Sem conexão agora. A subida ficou guardada neste celular e vai sozinha depois.'}
}
addEventListener('online',()=>esvazia().catch(()=>{}));
async function mudaSubida(d,id=subida?.id){const n=await api('subidas/'+id,d,'PATCH');SB.subidas=SB.subidas.map(x=>x.id===n.id?n:x);if($('#numeros'))$('#numeros').innerHTML=val(numerosSub());return n}
const escolheFoto=feito=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{if(!i.files[0])return;toast('Enviando a foto…');try{const r=await envia(await encolhe(i.files[0]),()=>{});await feito(r.url)}catch(e){toast(e.message)}};i.click()};

/* ---------- números e diário ---------- */
function numerosSub(){
  const {ano,total}=pontos(), prox=(Math.floor(ano/10)+1)*10, sem=semanas(), foi=SB.subidas.reduce((a,s)=>a+(s.pessoas||0),0), ev=total*ALTURA/EVEREST, a=SB.hoje.slice(0,4);
  return h`<div class="placar"><div class="card"><b>${nf(ano)}</b><small>subidas em ${a}</small></div><div class="card"><b>${nf(total)}</b><small>subidas na vida</small></div><div class="card"><b>${sem}</b><small>${sem===1?'semana seguida':'semanas seguidas'}</small></div><div class="card"><b>${nf(foi)}</b><small>pessoas levadas ao topo</small></div></div>
  <div class="card" style="margin-top:12px"><div class="barras"><div class="l"><span>Próxima marca: ${nf(prox)}</span><b>${prox-ano===1?'falta 1':`faltam ${prox-ano}`}</b></div><i style="--v:${(ano%10)*10}%"></i></div></div>
  <div class="card lin everest" style="margin-top:12px">${ic('peak')}<p class="cresce"><b>${nf(Math.floor(ev))} vezes o Everest</b><small>É a altura da Pedra (844 m) somada em todas as suas subidas.</small></p></div>`;
}
function diario(){
  const [A,M]=SB.hoje.split('-').map(Number), m=new Date(A,M-1+mesSub,1), fim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(), n={};for(const s of SB.subidas)n[s.dia]=(n[s.dia]||0)+1;
  return h`<div class="lin" style="justify-content:space-between"><button class="rd" data-a="sMes" data-d="-1" aria-label="Mês anterior" ${iso(m)<=SB.desde?h`disabled style="opacity:.3"`:''}>${ic('back')}</button><h3>${m.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h3><button class="rd" data-a="sMes" data-d="1" aria-label="Próximo mês" ${mesSub<0?'':h`disabled style="opacity:.3"`}><span style="display:grid;transform:rotate(180deg)">${ic('back')}</span></button></div>
   <div class="cal diario">${['D','S','T','Q','Q','S','S'].map(d=>h`<s>${d}</s>`)}${Array.from({length:m.getDay()},()=>h`<span></span>`)}${Array.from({length:fim},(_,i)=>{const k=iso(new Date(m.getFullYear(),m.getMonth(),i+1)), e=n[k]?'subiu':SB.dias[k];return h`<button data-a="sDia" data-d="${k}" class="${e||''} ${k===SB.hoje?'hj':''}" aria-label="${dia(k,{day:'numeric',month:'long'})}${{subiu:`, ${s1(n[k],'subida','subidas')}`,chuva:', chuva',folga:', folga'}[e]||''}" ${k>SB.hoje||k<SB.desde?h`disabled`:''}>${e==='subiu'?ic('peak'):e==='chuva'?ic('rain'):''}<span>${n[k]>1?`${i+1} · ${n[k]}x`:i+1}</span></button>`})}</div><p class="mini" style="margin-top:12px">Vermelho: subiu. Gota: choveu. Toque num dia para ver ou marcar.</p>`;
}
async function telaSubidas(comeca){
  try{await esvazia()}catch{}
  SB=await api('subidas');mesSub=0;
  meta=0;est=comeca?'subir':estadoHoje();pos=0;
  if(comeca)history.replaceState(null,'','#subidas'); // recarregar não começa outra subida
  return h`<div class="subir"><div class="cena" id="cena">${cena()}</div><div class="conversa"><p class="balao" id="fala" tabindex="-1" aria-live="polite"></p><div class="pilha" id="resp"></div></div></div>
   <div class="meio" style="margin-top:28px"><div id="numeros">${numerosSub()}</div><section class="card"><h2 style="margin-bottom:8px">Diário</h2><div id="diario">${diario()}</div></section></div>`;
}
async function telaDia(d){
  if(!SB)SB=await api('subidas');const l=SB.subidas.filter(s=>s.dia===d);
  return h`<div class="estreito pilha">${l.length?l.map((s,i)=>h`<section class="card pilha"><h2>${l.length>1?`${i+1}ª subida`:'Subida'}</h2>${s.foto?h`<img src="/${s.foto}" alt="Foto da subida" style="border-radius:16px;width:100%;max-height:460px;object-fit:contain;background:var(--forest-d)">`:''}<button class="btn leve" data-a="sFotoDia" data-id="${s.id}">${ic('cam')}${s.foto?'Trocar foto':'Colocar foto'}</button>
     <div class="dois"><div class="campo"><label for="sp${s.id}">Pessoas</label><input id="sp${s.id}" inputmode="numeric" data-sub="pessoas" data-id="${s.id}" value="${s.pessoas??''}"></div><div class="campo"><label for="st${s.id}">Tempo</label><select id="st${s.id}" data-sub="tempo" data-id="${s.id}"><option value="">Escolha</option>${TEMPO.map(([k,,t])=>h`<option value="${k}" ${s.tempo===k?h`selected`:''}>${t}</option>`)}</select></div></div>
     <div class="campo"><label for="sn${s.id}">Anotação</label><textarea id="sn${s.id}" rows="2" data-sub="nota" data-id="${s.id}" placeholder="O que teve de diferente?">${s.nota}</textarea></div><button class="txtb" data-a="sApaga" data-id="${s.id}">${ic('trash')}Apagar esta subida</button></section>`):h`<div class="card vazio">${ic({chuva:'rain'}[SB.dias[d]]||'peak')}${{chuva:'Dia de chuva.',folga:'Dia de folga.'}[SB.dias[d]]||'Nenhuma subida marcada neste dia.'}</div>`}
    <button class="btn ${l.length?'leve':''}" data-a="sMarca" data-d="${d}">${ic('plus')}${l.length?'Marcar outra subida':'Marcar subida neste dia'}</button></div>`;
}
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.sub)mudaSubida({[d.sub]:e.target.value},+d.id).then(()=>toast('Salvo.'),x=>toast(x.message))});
const ACOES_SUBIDA={
  async sVai(d){if(['chuva','folga','vai'].includes(d.k)){await api('subidas/dia',{estado:d.k});SB.dias[SB.hoje]=d.k}vaiPara(d.k);if(['chuva','folga','feito'].includes(d.k))$('#diario').innerHTML=val(diario())},
  sSobe:sobe,
  sVolta(){vaiPara(estadoHoje())},
  sGente(d){gente=Math.max(0,Math.min(30,gente+ +d.n));$('#gente').textContent=gente},
  async sPessoas(){await mudaSubida({pessoas:gente});vaiPara('tempo')},
  async sTempo(d){await mudaSubida({tempo:d.k});vaiPara('foto')},
  sFoto(){escolheFoto(async u=>{await mudaSubida({foto:u});toast('Foto guardada.');vaiPara('feito');$('#diario').innerHTML=val(diario())})},
  sFotoDia(d){escolheFoto(async u=>{await mudaSubida({foto:u},+d.id);desenha(true)})},
  sMes(d){mesSub+=+d.d;$('#diario').innerHTML=val(diario())},
  sDia(d){location.hash='subidas/'+d.d},
  async sMarca(d){SB.subidas.push(await api('subidas',{dia:d.d,chave:Math.random().toString(36).slice(2)+Date.now().toString(36)}));toast('Subida marcada.');desenha(true)},
  async sApaga(d){if(!await pergunta('Apagar esta subida?','Ela sai da conta, com a foto e a anotação. Não dá para desfazer.','Apagar'))return;await api('subidas/'+d.id,null,'DELETE');SB.subidas=SB.subidas.filter(s=>s.id!==+d.id);toast('Subida apagada.');desenha(true)},
};
