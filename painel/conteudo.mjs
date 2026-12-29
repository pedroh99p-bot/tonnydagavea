/* O que pode ser trocado no site: confere o que chega do painel e aplica na página. */
const CAMINHO=/^(img|midia)\/[\w-]+\.(webp|jpg|jpeg|png|mp4)$/, MIDIA=/^midia\/[\w-]+\.(webp|jpg|png|mp4)$/;
const txt=(v,n=600)=>typeof v==='string'?v.replace(/[<>\u0000-\u0008]/g,'').trim().slice(0,n):'';
const num=(v,min,max)=>{const n=Number(v);return v!==''&&v!==null&&Number.isFinite(n)?Math.min(max,Math.max(min,n)):undefined};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const lista=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
const sem=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined)); // tira o que não veio
const caminho=v=>CAMINHO.test(v)||/^[a-z]+\d$/.test(v)?v:undefined;

export function limpa(c){
  c=obj(c);const s={textos:{},midia:{},passeios:{},extras:{}};
  for(const [k,v] of Object.entries(obj(c.textos)).slice(0,600)){
    const t=sem(Object.fromEntries(['pt','en','es'].map(i=>[i,txt(obj(v)[i])||undefined])));
    if(k&&k.length<=600&&Object.keys(t).length)s.textos[k]=t;
  }
  for(const [k,v] of Object.entries(obj(c.midia)).slice(0,200))if(CAMINHO.test(k)&&(v===''||MIDIA.test(v)))s.midia[k]=v;
  for(const [id,v] of Object.entries(obj(c.passeios)).slice(0,40)){
    if(!/^[a-z][a-z0-9]{1,19}$/.test(id))continue;
    const t=obj(v), tiers=lista(t.tiers,3).map(x=>num(x,0,1e5)).filter(x=>x!==undefined);
    s.passeios[id]=sem({t:txt(t.t,60)||undefined,d:txt(t.d,160)||undefined,lvl:txt(t.lvl,60)||undefined,tiers:tiers.length?tiers:undefined,
      priv:t.priv===null?null:num(t.priv,0,1e5),capa:caminho(t.capa),esf:num(t.esf,0,4),alt:num(t.alt,0,4),oculto:t.oculto===undefined?undefined:!!t.oculto,
      bom:t.bom&&lista(t.bom,4).filter(x=>['foto','desafio','mata','leve'].includes(x)),
      fotos:t.fotos&&lista(t.fotos,12).map(f=>[caminho(f?.[0]),txt(f?.[1],80),...[caminho(f?.[2])].filter(Boolean)]).filter(f=>f[0])});
  }
  for(const id of ['drone','fotos']){const e=c.extras?.[id];if(e)s.extras[id]=sem({v:num(e.v,0,1e5),oculto:e.oculto===undefined?undefined:!!e.oculto})}
  if(c.transporte)s.transporte=sem({valor:num(c.transporte.valor,0,1e5),lugares:num(c.transporte.lugares,1,20)});
  if(c.numeros)s.numeros=sem({ano:num(c.numeros.ano,0,1e6),total:num(c.numeros.total,0,1e6)});
  const z=String(c.whatsapp??'').replace(/\D/g,'');if(z.length>=10&&z.length<=15)s.whatsapp=z;
  const si=num(c.sinal,.05,1);if(si)s.sinal=si;
  if(c.horarios){const h=lista(c.horarios,12).map(x=>txt(x,8)).filter(Boolean);if(h.length)s.horarios=h}
  if(c.bloqueados)s.bloqueados=[...new Set(lista(c.bloqueados,1000).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)))].sort();
  if(c.acao)s.acao=lista(c.acao,12).map(a=>sem({v:caminho(a?.v),img:caminho(a?.img),t:txt(a?.t,90)})).filter(a=>a.img);
  return s;
}

/* mudancas = [[['passeios','gavea','tiers'],[400,300,250]], …]. Junta por campo: duas pessoas podem mexer em coisas diferentes */
export function junta(base,mudancas){
  const c=structuredClone(base);
  for(const [onde,valor] of lista(mudancas,2000)){
    if(!Array.isArray(onde)||!onde.length||onde.length>4||onde.some(k=>typeof k!=='string'||['__proto__','constructor','prototype'].includes(k)))continue;
    let o=c;for(const k of onde.slice(0,-1)){if(!Object.hasOwn(o,k)||typeof o[k]!=='object'||!o[k])o[k]={};o=o[k]}
    if(valor===null&&onde[0]!=='passeios')delete o[onde.at(-1)];else o[onde.at(-1)]=valor;
  }
  return limpa(c);
}

const dec=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
export const enc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* a página já sai do servidor com o conteúdo novo: nada pisca trocando de texto */
export function pagina(html,c,{origem='',js='conteudo.js'}={}){
  const novo=t=>{const k=dec(t.trim()),n=Object.hasOwn(c.textos,k)&&c.textos[k].pt;return n?t.replace(t.trim(),()=>enc(n)):null};
  html=html.replace(/>([^<>]+)(?=<)/g,(m,t)=>{const n=novo(t);return n===null?m:'>'+n}).replace(/content="([^"]*)"/g,(m,t)=>{const n=novo(t);return n===null?m:`content="${n}"`});
  const {ano,total}=c.numeros||{};
  if(ano!==undefined)html=html.replace('data-count="130">130<',()=>`data-count="${ano}">${ano.toLocaleString('pt-BR')}<`);
  if(total!==undefined)html=html.replace('data-count="1500">1.500<',()=>`data-count="${total}">${total.toLocaleString('pt-BR')}<`);
  for(const [de,para] of Object.entries(c.midia))html=para?html.replaceAll(`"${de}"`,()=>`"${para}"`):html.replaceAll(` src="${de}"`,'');
  html=html.replace(/(property="og:image" content=")[^"]*"/,(m,a)=>`${a}${enc(origem)}/${c.midia['img/card-whatsapp.jpg']||'img/card-whatsapp.jpg'}"`);
  return html.replace('<script src="app.js"',()=>`<script src="${js}" defer></script>\n<script src="app.js"`);
}

/* roda no navegador, depois de config.js e textos.js e antes de app.js */
/* global CONFIG,TOURS,EXTRAS,ACAO,TRANSPORTE,D */
function aplica(c,mede){
  const M=p=>c.midia[p]??p, P=window.PT_NOVO={}, T=s=>P[s]||s;
  if(mede){CONFIG.eventos='api/evento';CONFIG.leads='api/lead'}
  for(const [k,n] of Object.entries(c.textos)){
    const a=D[k]||[], novo=n.pt||k;P[k]=novo;
    if(n.en||n.es||a[0])D[k]=D[novo]=[n.en||a[0]||novo,n.es||a[1]||novo];
  }
  const f='130 subidas em 2026';if(c.numeros&&!c.textos[f]){const n=c.numeros.ano+f.slice(3);P[f]=n;D[n]=D[f].map(x=>x.replace('130',c.numeros.ano))} // a faixa vermelha repete o número do ano
  CONFIG.hero=CONFIG.hero.map(M);
  for(const k of ['whatsapp','sinal','horarios','bloqueados'])if(c[k]!==undefined)CONFIG[k]=c[k];
  Object.assign(TRANSPORTE,c.transporte);
  for(const [id,t] of Object.entries(c.passeios)){
    const v=TOURS[id]={fotos:[],bom:[],esf:1,alt:1,lvl:'Trilha leve',d:'',...TOURS[id],...t};
    if(t.oculto||!v.t||!v.tiers||!v.capa)delete TOURS[id];
  }
  for(const v of Object.values(TOURS)){v.t=T(v.t);v.d=T(v.d);v.capa=M(v.capa);v.fotos=v.fotos.map(([f,l,x])=>[M(f.includes('/')?f:`img/g_${f}.webp`),T(l),x&&M(x)]);if(v.selo)v.selo=T(v.selo)}
  for(const [id,e] of Object.entries(EXTRAS)){Object.assign(e,c.extras[id]);e.t=T(e.t);e.d=T(e.d);e.img=M(e.img);if(e.oculto)delete EXTRAS[id]}
  if(c.acao)ACAO.splice(0,ACAO.length,...c.acao);
  for(const a of ACAO){a.t=T(a.t);a.img=M(a.img);if(a.v)a.v=M(a.v)}
}
export const script=(c,mede)=>`(${aplica})(${JSON.stringify(c).replace(/</g,'\\u003c')},${!!mede});`;
