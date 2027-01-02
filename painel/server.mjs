/* Site + painel num servidor só. Sem pacote de fora: Node 24 com o SQLite que já vem nele. */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';
import {randomBytes,scryptSync,scrypt as scryptCb,timingSafeEqual,createHash} from 'node:crypto';
import {spawn} from 'node:child_process';import {pipeline} from 'node:stream/promises';import {Transform} from 'node:stream';import {promisify} from 'node:util';
import {DatabaseSync} from 'node:sqlite';
import {limpa,junta,pagina,script} from './conteudo.mjs';
import {origem,campanha,aparelho,navegador,robo,passo,PARTES} from './visitas.mjs';

const SITE=path.resolve(import.meta.dirname,'..'), TELA=path.join(import.meta.dirname,'tela'), DADOS=path.resolve(process.env.DADOS||path.join(SITE,'dados')), MIDIA=path.join(DADOS,'midia');
const FFMPEG=process.env.FFMPEG||'ffmpeg', scrypt=promisify(scryptCb);
fs.mkdirSync(MIDIA,{recursive:true});

/* ---------- banco ---------- */
const db=new DatabaseSync(path.join(DADOS,'painel.db'));
db.exec(`PRAGMA journal_mode=WAL;PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS versoes(id INTEGER PRIMARY KEY,quando INTEGER,json TEXT);
CREATE TABLE IF NOT EXISTS ajustes(chave TEXT PRIMARY KEY,valor TEXT);
CREATE TABLE IF NOT EXISTS acessos(chave TEXT PRIMARY KEY,vence INTEGER);
CREATE TABLE IF NOT EXISTS contatos(id INTEGER PRIMARY KEY,criado INTEGER,mexido INTEGER,visita TEXT,nome TEXT,tel TEXT,status TEXT DEFAULT 'novo',fase TEXT,origem TEXT,idioma TEXT,
 passeio TEXT,pessoas INTEGER,dia TEXT,hora TEXT,itens TEXT,total REAL DEFAULT 0,sinal REAL DEFAULT 0,buscar TEXT,sobre TEXT,ofertas INTEGER DEFAULT 0,nota TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS visitas(id TEXT PRIMARY KEY,inicio INTEGER,visto INTEGER,saiu INTEGER DEFAULT 0,origem TEXT,campanha TEXT,aparelho TEXT,navegador TEXT,idioma TEXT,lugar TEXT,longe INTEGER DEFAULT 0,passo INTEGER DEFAULT 0,zap INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS vi ON visitas(inicio);CREATE INDEX IF NOT EXISTS vv ON visitas(visto);
CREATE TABLE IF NOT EXISTS procura(visita TEXT,passeio TEXT,quando INTEGER,PRIMARY KEY(visita,passeio));
CREATE TABLE IF NOT EXISTS subidas(id INTEGER PRIMARY KEY,chave TEXT UNIQUE,quando INTEGER,dia TEXT,pessoas INTEGER,tempo TEXT DEFAULT '',foto TEXT DEFAULT '',nota TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS dias(dia TEXT PRIMARY KEY,estado TEXT);`);
const q=Object.fromEntries(Object.entries({
  ultima:'SELECT id,quando,json FROM versoes ORDER BY id DESC LIMIT 1', nova:'INSERT INTO versoes(quando,json) VALUES(?,?)', corta:'DELETE FROM versoes WHERE id<=(SELECT max(id) FROM versoes)-60',
  le:'SELECT valor FROM ajustes WHERE chave=?', grava:'INSERT INTO ajustes VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor',
  acesso:'SELECT 1 FROM acessos WHERE chave=? AND vence>?', entra:'INSERT INTO acessos VALUES(?,?)', sai:'DELETE FROM acessos WHERE chave=?',
  visita:'INSERT OR IGNORE INTO visitas(id,inicio,visto,origem,campanha,aparelho,navegador,idioma,lugar) VALUES(?,?,?,?,?,?,?,?,?)',
  pulso:'UPDATE visitas SET visto=?,saiu=?,idioma=?,lugar=?,longe=max(longe,?),passo=max(passo,?),zap=max(zap,?) WHERE id=?',
  procura:'INSERT OR IGNORE INTO procura VALUES(?,?,?)',
}).map(([k,s])=>[k,db.prepare(s)]));
const todos=(s,...p)=>db.prepare(s).all(...p), um=(s,...p)=>db.prepare(s).get(...p);

/* ---------- senha: a primeira vem de PAINEL_SENHA; trocar a variável no servidor recupera o acesso ---------- */
const sha=s=>createHash('sha256').update(s).digest('hex');
const cifra=s=>{const sal=randomBytes(16);return sal.toString('hex')+':'+scryptSync(s,sal,64).toString('hex')};
async function confere(s){const [sal,h]=(q.le.get('senha')?.valor||':').split(':');if(!h)return false;return timingSafeEqual(await scrypt(String(s),Buffer.from(sal,'hex'),64),Buffer.from(h,'hex'))}
{ const s=process.env.PAINEL_SENHA||'', marca=s&&sha('painel:'+s);
  if(s&&s.length<8)throw Error('PAINEL_SENHA precisa de 8 letras ou mais');
  if(s&&q.le.get('semente')?.valor!==marca){q.grava.run('senha',cifra(s));q.grava.run('semente',marca);db.exec('DELETE FROM acessos')}
  if(!q.le.get('senha'))console.warn('Sem PAINEL_SENHA: ninguém entra no painel.'); }

/* ---------- conteúdo ---------- */
let atual=(()=>{const v=q.ultima.get();return v?{id:v.id,c:limpa(JSON.parse(v.json))}:{id:0,c:limpa({})}})(), rascunho=atual.c;
function publica(c){if(!q.ultima.get())q.nova.run(Date.now(),JSON.stringify(atual.c));const r=q.nova.run(Date.now(),JSON.stringify(c));q.corta.run();atual={id:Number(r.lastInsertRowid),c};return atual}

/* ---------- respostas ---------- */
class Erro extends Error{constructor(n,m){super(m);this.n=n}}
const TIPO={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json; charset=utf-8',webmanifest:'application/manifest+json',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',mp4:'video/mp4',csv:'text/csv; charset=utf-8'};
const SEGURO={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN'};
function manda(req,res,n,corpo,tipo='json',mais={}){ // private: sem isso a Cloudflare troca o no-cache por 4 horas e a mudança do painel não aparece
  let b=Buffer.from(tipo==='json'?JSON.stringify(corpo):corpo);
  const etag=`"${sha(b).slice(0,20)}"`, h={...SEGURO,'Content-Type':TIPO[tipo],'Cache-Control':'private, no-cache',ETag:etag,Vary:'Accept-Encoding',...mais};
  if(n===200&&req.headers['if-none-match']===etag){res.writeHead(304,h);return res.end()}
  if(b.length>1024&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){b=zlib.gzipSync(b);h['Content-Encoding']='gzip'}
  res.writeHead(n,{...h,'Content-Length':b.length});res.end(req.method==='HEAD'?undefined:b);
}
/* foto e vídeo; o Safari só toca vídeo se o servidor entregar por pedaços */
function arquivo(req,res,p,cache){
  let st;try{st=fs.statSync(p)}catch{throw new Erro(404,'Não encontrado')}
  if(!st.isFile())throw new Erro(404,'Não encontrado');
  const etag=`"${st.size}-${Math.round(st.mtimeMs)}"`, h={...SEGURO,'Content-Type':TIPO[path.extname(p).slice(1)]||'application/octet-stream','Cache-Control':cache,ETag:etag,'Accept-Ranges':'bytes'};
  if(req.headers['if-none-match']===etag){res.writeHead(304,h);return res.end()}
  let a=0,z=st.size-1,n=200;const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
  if(m&&(m[1]||m[2])){
    if(m[1]){a=+m[1];if(m[2])z=Math.min(z,+m[2])}else a=Math.max(0,st.size-+m[2]);
    if(a>z){res.writeHead(416,{'Content-Range':`bytes */${st.size}`});return res.end()}
    n=206;h['Content-Range']=`bytes ${a}-${z}/${st.size}`;
  }
  res.writeHead(n,{...h,'Content-Length':z-a+1});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(p,{start:a,end:z}).on('error',()=>res.destroy()).pipe(res);
}
async function corpo(req,max=65536){let n=0;const p=[];for await(const c of req){n+=c.length;if(n>max)throw new Erro(413,'Grande demais');p.push(c)}try{const v=JSON.parse(Buffer.concat(p).toString()||'{}');if(v&&typeof v==='object')return v}catch{}throw new Erro(400,'Não entendi o pedido')}

/* ---------- limites e acesso ---------- */
const ip=req=>{ // o último da lista é o que o proxy do Coolify escreveu. Pelo túnel da Cloudflare ele vê sempre um endereço da rede de casa; aí vale o que ela informa
  const p=String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket.remoteAddress;
  return /^(::ffff:)?(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/.test(p)&&req.headers['cf-connecting-ip']||p;
};
const conta=new Map();
function limite(chave,max,seg){const t=Date.now(),c=conta.get(chave);if(!c||c.ate<t){conta.set(chave,{n:1,ate:t+seg*1e3});return}if(++c.n>max)throw new Erro(429,'Muitas tentativas. Espere um pouco e tente de novo.')}
const ficha=req=>/(?:^|;\s*)painel=([\w-]+)/.exec(req.headers.cookie||'')?.[1];
const dentro=req=>{const f=ficha(req);return !!f&&!!q.acesso.get(sha(f),Date.now())};
const https=req=>req.headers['x-forwarded-proto']==='https'||/"https"/.test(req.headers['cf-visitor']||''); // pelo túnel, só o cf-visitor diz que há cadeado
const casa=req=>{const h=req.headers.host||'';return /^[\w.:-]+$/.test(h)?h:''};
const DIAS=60*864e5;
function abre(req,res){const f=randomBytes(32).toString('base64url');q.entra.run(sha(f),Date.now()+DIAS);res.setHeader('Set-Cookie',`painel=${f}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DIAS/1e3}${https(req)?'; Secure':''}`)}

/* ---------- fotos e vídeos ---------- */
const MAGIA=[['webp',b=>b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP'],['jpg',b=>b[0]===0xff&&b[1]===0xd8],['png',b=>b.toString('latin1',1,4)==='PNG']];
const obras=new Map();let fila=Promise.resolve();
const ff=args=>new Promise((ok,ruim)=>{const p=spawn(FFMPEG,['-v','error','-nostdin','-y',...args],{stdio:['ignore','ignore','pipe']});let e='';p.stderr.on('data',d=>e=(e+d).slice(-600));const t=setTimeout(()=>p.kill('SIGKILL'),6e5);p.on('error',ruim);p.on('close',c=>{clearTimeout(t);c?ruim(Error(e||'ffmpeg '+c)):ok()})});
async function recebe(req){
  const video=/^video\//.test(req.headers['content-type']||''), max=video?400e6:12e6, id=Date.now().toString(36)+randomBytes(4).toString('hex'), tmp=path.join(MIDIA,id+'.tmp');
  if(+req.headers['content-length']>max)throw new Erro(413,video?'Vídeo grande demais. O limite é 400 MB.':'Foto grande demais.');
  let n=0;
  try{await pipeline(req,new Transform({transform(c,_,ok){n+=c.length;n>max?ok(new Erro(413,'Arquivo grande demais.')):ok(null,c)}}),fs.createWriteStream(tmp))}catch(e){fs.rmSync(tmp,{force:true});throw e}
  if(!video){
    const b=Buffer.alloc(16),f=fs.openSync(tmp);fs.readSync(f,b);fs.closeSync(f);
    const ext=MAGIA.find(([,ve])=>ve(b))?.[0];
    if(!ext){fs.rmSync(tmp,{force:true});throw new Erro(415,'Este arquivo não é uma foto.')}
    fs.renameSync(tmp,path.join(MIDIA,`${id}.${ext}`));return {url:`midia/${id}.${ext}`};
  }
  /* shortcut: vídeo HDR de iPhone sai com a cor um pouco lavada; se incomodar, somar tonemap com zscale */
  obras.set(id,{estado:'fazendo'});
  fila=fila.then(async()=>{
    const v=path.join(MIDIA,id+'.mp4'),p=path.join(MIDIA,id+'.webp'),s=path.join(MIDIA,id+'.parte.mp4');
    await ff(['-t','40','-i',tmp,'-an','-vf',"scale='if(gt(iw,ih),min(1280,iw),min(720,iw))':-2,fps=30",'-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',s]);
    await ff(['-i',s,'-frames:v','1','-c:v','libwebp','-quality','78',p]);
    fs.renameSync(s,v);obras.set(id,{estado:'pronto',url:`midia/${id}.mp4`,capa:`midia/${id}.webp`});
  }).catch(e=>{console.error('vídeo',e.message);obras.set(id,{estado:'erro'});fs.rmSync(path.join(MIDIA,id+'.parte.mp4'),{force:true})}).finally(()=>fs.rmSync(tmp,{force:true}));
  return {obra:id};
}

/* ---------- visitas e contatos que chegam do site ---------- */
const s=(v,n=80)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';
const idv=v=>/^[a-z0-9]{8,40}$/.test(v)?v:'';
function evento(req,b){
  const ua=req.headers['user-agent']||'', v=idv(b.v);if(!v||robo(ua)||dentro(req))return;
  const t=Date.now(), p=passo(b.e,b.d), l=PARTES.includes(b.s)?b.s:'inicio', fase=b.e==='etapa'?'reserva':l;
  q.visita.run(v,t,t,origem(b,ua,casa(req)),campanha(b),aparelho(ua),navegador(ua),'pt',l);
  q.pulso.run(t,+(b.e==='saiu'),['en','es'].includes(b.l)?b.l:'pt',fase,b.e==='secao'?PARTES.indexOf(l):0,p,+(b.e==='whatsapp'),v);
  if((b.e==='ver_fotos'||b.e==='escolher_passeio')&&/^[a-z][a-z0-9]{1,19}$/.test(b.d))q.procura.run(v,b.d,t);
}
const FASE={conversa:'Quis conversar antes',pedido:'Parou no Pix',pago:'Disse que pagou'};
function chega(req,b){
  const nome=s(b.name,60), tel=s(b.tel,24).replace(/[^\d+() -]/g,'');if(nome.length<2||tel.replace(/\D/g,'').length<10||!FASE[b.fase])throw new Erro(400,'Faltou nome ou WhatsApp');
  const t=Date.now(), v=idv(b.visita), n=(x,max=1e6)=>Math.min(max,Math.max(0,Number(x)||0));
  const itens=(Array.isArray(b.itens)?b.itens:[]).slice(0,8).map(i=>({t:s(i?.t,60),d:s(i?.d,60),v:n(i?.v)}));
  const resp=[['exp','Já fez trilha antes?',['Nunca','Algumas vezes','Sempre']],['medo','Tem medo de altura?',['Não','Um pouco','Tenho']],['alvo','O que procura?',['Foto incrível','Desafio','Mata e bichos','Dia leve']]].filter(([k,,o])=>o[b[k]]).map(([k,p,o])=>`${p} ${o[b[k]]}`).join('\n');
  const d=[t,nome,tel,b.fase,['en','es'].includes(b.idioma)?b.idioma:'pt',itens[0]?.t||'',Math.round(n(b.n,50)),/^\d{4}-\d\d-\d\d$/.test(b.day)?b.day:'',s(b.hour,20),JSON.stringify(itens),n(b.total),n(b.sinal),b.carro!=='nao'?s(b.local,160):'',resp,+!!b.opt];
  // a mesma visita com o mesmo número é a mesma pessoa andando nas etapas
  const ja=v&&todos("SELECT id,tel,fase FROM contatos WHERE visita=? AND status IN('novo','conversando')",v).find(c=>c.tel.replace(/\D/g,'')===tel.replace(/\D/g,''));
  if(ja){if(ja.fase==='pago')d[3]='pago';db.prepare('UPDATE contatos SET mexido=?,nome=?,tel=?,fase=?,idioma=?,passeio=?,pessoas=?,dia=?,hora=?,itens=?,total=?,sinal=?,buscar=?,sobre=?,ofertas=? WHERE id=?').run(...d,ja.id);return}
  const o=um('SELECT origem,campanha FROM visitas WHERE id=?',v)||{};
  db.prepare('INSERT INTO contatos(mexido,nome,tel,fase,idioma,passeio,pessoas,dia,hora,itens,total,sinal,buscar,sobre,ofertas,criado,visita,origem) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...d,t,v,[o.origem||'Direto',o.campanha].filter(Boolean).join(' · '));
}

/* ---------- números ---------- */
const FUSO=-3*36e5; // Brasília, sem horário de verão
const zero=t=>Math.floor((t+FUSO)/864e5)*864e5-FUSO, diaTxt=t=>new Date(t+FUSO).toISOString().slice(0,10);
const online=()=>todos('SELECT origem,aparelho,lugar,visto FROM visitas WHERE visto>? AND saiu=0 ORDER BY visto DESC LIMIT 50',Date.now()-4e4);
function numeros(dias){
  const de=zero(Date.now())-(dias-1)*864e5, por=c=>todos(`SELECT ${c} nome,count(*) n FROM visitas WHERE inicio>=? GROUP BY 1 ORDER BY n DESC LIMIT 12`,de), g=um('SELECT count(*) n,coalesce(sum(passo>0),0) abriu,coalesce(sum(zap),0) zap FROM visitas WHERE inicio>=?',de);
  const cont=um("SELECT count(*) n FROM contatos WHERE criado>=? AND fase!='mao'",de).n;
  const passos=todos('SELECT passo p,count(*) n FROM visitas WHERE inicio>=? GROUP BY 1',de), longe=todos('SELECT longe p,count(*) n FROM visitas WHERE inicio>=? GROUP BY 1',de), ate=(l,i)=>l.filter(x=>x.p>=i).reduce((a,x)=>a+x.n,0);
  const ds=Object.fromEntries(todos(`SELECT cast((inicio+${FUSO})/86400000 as integer) d,count(*) n FROM visitas WHERE inicio>=? GROUP BY 1`,de).map(x=>[x.d,x.n])), d0=Math.floor((de+FUSO)/864e5);
  return {visitas:g.n,abriu:g.abriu,zap:g.zap,contatos:cont,origens:por('origem'),campanhas:todos("SELECT origem||' · '||campanha nome,count(*) n FROM visitas WHERE inicio>=? AND campanha!='' GROUP BY 1 ORDER BY n DESC LIMIT 12",de),aparelhos:por('aparelho'),navegadores:por('navegador'),idiomas:por('idioma'),
    funil:[0,1,2,3,4,5].map(i=>ate(passos,i)),leitura:PARTES.map((p,i)=>({p,n:ate(longe,i)})),passeios:todos('SELECT passeio nome,count(*) n FROM procura WHERE quando>=? GROUP BY 1 ORDER BY n DESC LIMIT 12',de),
    dias:Array.from({length:dias},(_,i)=>({d:diaTxt(de+i*864e5),n:ds[d0+i]||0})),online:online()};
}
const STATUS=['novo','conversando','reservado','feito','perdido'];
const contato=c=>({...c,itens:JSON.parse(c.itens||'[]')});
function hoje(){
  const h=zero(Date.now()), d=diaTxt(Date.now()), m=d.slice(0,7);
  const g=um('SELECT 1 FROM subidas WHERE dia=?',d)?'feito':{vai:'vai',chuva:'feito',folga:'feito'}[um('SELECT estado FROM dias WHERE dia=?',d)?.estado]||'';
  return {gavea:g,online:online(),visitas:um('SELECT count(*) n FROM visitas WHERE inicio>=?',h).n,contatos:um('SELECT count(*) n FROM contatos WHERE criado>=?',h).n,
    vendido:um("SELECT coalesce(sum(total),0) v,count(*) n FROM contatos WHERE status IN('reservado','feito') AND substr(coalesce(nullif(dia,''),date((criado+?)/1000,'unixepoch')),1,7)=?",FUSO,m),
    responder:todos("SELECT * FROM contatos WHERE status='novo' ORDER BY criado DESC LIMIT 5").map(contato),aguardam:um("SELECT count(*) n FROM contatos WHERE status='novo'").n,
    agenda:todos("SELECT * FROM contatos WHERE status='reservado' AND dia>=? ORDER BY dia,hora LIMIT 8",d).map(contato)};
}
/* ---------- subidas: o que o Tonny marca soma no número que aparece no site ---------- */
const VISTA='id,dia,pessoas,tempo,foto,nota', DIA=/^\d{4}-\d\d-\d\d$/;
const antes=c=>({ano:c.numeros?.ano??130,total:c.numeros?.total??1500}); // contagem de antes do painel; o ano é 2026
/* shortcut: o site mostra o ano de 2026; em 2027, trocar o texto "subidas só em 2026" e este filtro */
const comSubidas=c=>{const a=antes(c), n=um("SELECT count(*) t,coalesce(sum(dia LIKE '2026-%'),0) a FROM subidas");return {...c,numeros:{ano:a.ano+n.a,total:a.total+n.t}}};
function subidas(){
  const hj=diaTxt(Date.now());if(!q.le.get('subidas_desde'))q.grava.run('subidas_desde',hj);
  return {hoje:hj,desde:q.le.get('subidas_desde').valor,base:antes(atual.c),subidas:todos(`SELECT ${VISTA} FROM subidas ORDER BY dia,id`),dias:Object.fromEntries(todos('SELECT dia,estado FROM dias').map(d=>[d.dia,d.estado]))};
}
function marcaSubida(b){
  const {hoje:hj,desde}=subidas();if(!DIA.test(b.dia)||b.dia>hj||b.dia<desde)throw new Erro(400,'Esse dia não pode ser marcado.');
  if(!/^[a-z0-9]{8,40}$/.test(b.chave))throw new Erro(400,'Não entendi o pedido');
  db.prepare('INSERT OR IGNORE INTO subidas(chave,quando,dia) VALUES(?,?,?)').run(b.chave,Date.now(),b.dia); // a mesma chave duas vezes é a internet repetindo
  return um(`SELECT ${VISTA} FROM subidas WHERE chave=?`,b.chave);
}
function mudaSubida(b,id){
  const c={};
  if('pessoas' in b)c.pessoas=b.pessoas===''?null:Math.min(200,Math.max(0,Math.round(Number(b.pessoas)||0)));
  if('tempo' in b)c.tempo=['sol','nublado','neblina','vento'].includes(b.tempo)?b.tempo:'';
  if('foto' in b)c.foto=/^midia\/[\w-]+\.(webp|jpg|png)$/.test(b.foto)?b.foto:'';
  if('nota' in b)c.nota=typeof b.nota==='string'?b.nota.slice(0,2000):'';
  const k=Object.keys(c);if(!k.length||!db.prepare(`UPDATE subidas SET ${k.map(x=>x+'=?').join(',')} WHERE id=?`).run(...Object.values(c),id).changes)throw new Erro(404,'Subida não encontrada');
  return um(`SELECT ${VISTA} FROM subidas WHERE id=?`,id);
}
function salvaContato(b,id){
  const c={};
  if('nome' in b){c.nome=s(b.nome,60);if(c.nome.length<2)throw new Erro(400,'Escreva o nome.')}
  if('tel' in b){c.tel=s(b.tel,24);if(c.tel.replace(/\D/g,'').length<10)throw new Erro(400,'Digite o WhatsApp com DDD.')}
  if('status' in b){if(!STATUS.includes(b.status))throw new Erro(400,'Situação desconhecida');c.status=b.status}
  if('nota' in b)c.nota=typeof b.nota==='string'?b.nota.slice(0,3000):'';
  if('passeio' in b)c.passeio=s(b.passeio,60);
  if('dia' in b)c.dia=/^\d{4}-\d\d-\d\d$/.test(b.dia)?b.dia:'';
  if('hora' in b)c.hora=s(b.hora,8);
  if('pessoas' in b)c.pessoas=Math.min(50,Math.max(0,Math.round(Number(b.pessoas)||0)));
  if('total' in b)c.total=Math.min(1e6,Math.max(0,Number(b.total)||0));
  c.mexido=Date.now();
  if(!id){if(!c.nome||!c.tel)throw new Erro(400,'Preencha nome e WhatsApp.');Object.assign(c,{criado:c.mexido,fase:'mao',origem:'Anotado por você',itens:'[]'})}
  const k=Object.keys(c), v=Object.values(c); // as chaves são só as escritas acima
  if(id){if(!db.prepare(`UPDATE contatos SET ${k.map(x=>x+'=?').join(',')} WHERE id=?`).run(...v,id).changes)throw new Erro(404,'Contato não encontrado')}
  else id=Number(db.prepare(`INSERT INTO contatos(${k}) VALUES(${k.map(()=>'?')})`).run(...v).lastInsertRowid);
  return contato(um('SELECT * FROM contatos WHERE id=?',id));
}
function planilha(){
  const cel=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`};
  const l=todos('SELECT * FROM contatos ORDER BY criado DESC').map(c=>[new Date(c.criado+FUSO).toISOString().slice(0,16).replace('T',' '),c.nome,c.tel,c.status,FASE[c.fase]||'',c.passeio,c.pessoas,c.dia,c.hora,c.total,c.origem,c.nota].map(cel).join(';'));
  return '\ufeff'+['Chegou;Nome;WhatsApp;Situação;Onde parou;Passeio;Pessoas;Dia;Hora;Total;Veio de;Anotação',...l].join('\r\n');
}

/* ---------- caminhos ---------- */
const PUBLICO=/^(app|config|textos)\.js$|^(estilo|montador)\.css$/;
async function api(req,res,u,rota){
  const m=req.method, ok=(v={ok:true})=>manda(req,res,200,v,'json',{'Cache-Control':'no-store'});
  if(m==='POST'&&rota==='evento'){limite('e'+ip(req),200,60);evento(req,await corpo(req,4096));res.writeHead(204);return res.end()}
  if(m==='POST'&&rota==='lead'){limite('l'+ip(req),20,600);chega(req,await corpo(req,16384));return ok()}
  // daqui para baixo é só o painel; pedido vindo de outro site não passa
  if(m!=='GET'&&req.headers.origin&&req.headers.origin.replace(/^https?:\/\//,'')!==req.headers.host)throw new Erro(403,'Pedido de outro site');
  if(m==='POST'&&rota==='entrar'){
    limite('s'+ip(req),8,900);limite('s',200,900);
    const b=await corpo(req,2048);if(!q.le.get('senha'))throw new Erro(503,'Falta configurar a senha no servidor (PAINEL_SENHA).');
    if(!await confere(s(b.senha,200)))throw new Erro(401,'Senha errada. Tente de novo.');
    conta.delete('s'+ip(req));abre(req,res);return ok();
  }
  if(!dentro(req))throw new Erro(401,'Entre com a senha.');
  if(m==='POST'&&rota==='sair'){q.sai.run(sha(ficha(req)));return ok()}
  if(m==='POST'&&rota==='senha'){
    limite('t'+ip(req),8,900);const b=await corpo(req,2048), n=s(b.nova,200);
    if(!await confere(s(b.atual,200)))throw new Erro(400,'A senha atual está errada.');
    if(n.length<8)throw new Erro(400,'A senha nova precisa de 8 letras ou números.');
    q.grava.run('senha',cifra(n));db.exec('DELETE FROM acessos');abre(req,res);return ok();
  }
  if(m==='GET'&&rota==='conteudo')return ok(atual);
  if(m==='POST'&&rota==='conteudo'){const b=await corpo(req,2e6);return ok(publica(junta(atual.c,b.mudancas)))}
  if(m==='POST'&&rota==='previa'){const b=await corpo(req,2e6);rascunho=junta(atual.c,b.mudancas);return ok()}
  if(m==='GET'&&rota==='original')return manda(req,res,200,fs.readFileSync(path.join(SITE,'index.html')),'html');
  if(m==='GET'&&rota==='versoes')return ok(todos('SELECT id,quando FROM versoes ORDER BY id DESC'));
  let r;
  if(m==='POST'&&(r=/^versoes\/(\d+)$/.exec(rota))){const v=um('SELECT json FROM versoes WHERE id=?',+r[1]);if(!v)throw new Erro(404,'Versão não encontrada');return ok(publica(limpa(JSON.parse(v.json))))}
  if(m==='POST'&&rota==='midia')return ok(await recebe(req));
  if(m==='GET'&&(r=/^midia\/(\w+)$/.exec(rota)))return ok(obras.get(r[1])||{estado:'erro'});
  if(m==='GET'&&rota==='hoje')return ok(hoje());
  if(m==='GET'&&rota==='visitas')return ok(numeros([1,7,30,90].includes(+u.searchParams.get('dias'))?+u.searchParams.get('dias'):7));
  if(m==='GET'&&rota==='contatos')return ok(todos('SELECT * FROM contatos ORDER BY criado DESC LIMIT 2000').map(contato)); // shortcut: 2000 mais novos; paginar quando passar disso
  if(m==='GET'&&rota==='contatos.csv')return manda(req,res,200,planilha(),'csv',{'Cache-Control':'no-store','Content-Disposition':'attachment; filename="contatos-tonny.csv"'});
  if(m==='POST'&&rota==='contatos')return ok(salvaContato(await corpo(req)));
  if(m==='GET'&&rota==='subidas')return ok(subidas());
  if(m==='POST'&&rota==='subidas')return ok(marcaSubida(await corpo(req)));
  if(m==='POST'&&rota==='subidas/dia'){const b=await corpo(req);if(!['chuva','folga','vai'].includes(b.estado))throw new Erro(400,'Não entendi o pedido');subidas();db.prepare('INSERT INTO dias VALUES(?,?) ON CONFLICT(dia) DO UPDATE SET estado=excluded.estado').run(diaTxt(Date.now()),b.estado);return ok()}
  if(r=/^subidas\/(\d+)$/.exec(rota)){
    if(m==='PATCH')return ok(mudaSubida(await corpo(req),+r[1]));
    if(m==='DELETE'){db.prepare('DELETE FROM subidas WHERE id=?').run(+r[1]);return ok()}
  }
  if(r=/^contatos\/(\d+)$/.exec(rota)){
    if(m==='PATCH')return ok(salvaContato(await corpo(req),+r[1]));
    if(m==='DELETE'){db.prepare('DELETE FROM contatos WHERE id=?').run(+r[1]);return ok()}
  }
  throw new Erro(404,'Não encontrado');
}
const PROTEGE="default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
async function atende(req,res){
  const u=new URL(req.url,'http://x'), p=decodeURIComponent(u.pathname).slice(1);
  if(p.startsWith('api/'))return api(req,res,u,p.slice(4));
  if(!['GET','HEAD'].includes(req.method))throw new Erro(405,'Não permitido');
  const previa=u.searchParams.has('previa')&&dentro(req), c=comSubidas(previa?rascunho:atual.c);
  if(p===''||p==='index.html')return manda(req,res,200,pagina(fs.readFileSync(path.join(SITE,'index.html'),'utf8'),c,{origem:`${https(req)?'https':'http'}://${casa(req)}`,js:previa?'conteudo.js?previa':'conteudo.js?v='+atual.id}),'html',previa?{'Cache-Control':'no-store'}:{});
  if(p==='conteudo.js')return manda(req,res,200,script(c,!previa),'js',previa?{'Cache-Control':'no-store'}:{});
  if(p==='saude')return manda(req,res,200,'ok','html');
  if(PUBLICO.test(p))return manda(req,res,200,fs.readFileSync(path.join(SITE,p)),path.extname(p).slice(1));
  if(/^img\/[\w-]+\.\w+$/.test(p))return arquivo(req,res,path.join(SITE,p),'public, max-age=86400, stale-while-revalidate=604800');
  if(/^midia\/[\w-]+\.(webp|jpg|png|mp4)$/.test(p))return arquivo(req,res,path.join(DADOS,p),'public, max-age=31536000, immutable');
  if(p==='painel/'){res.writeHead(301,{Location:'/painel'});return res.end()}
  if(p==='painel'){
    const ic=fs.readFileSync(path.join(SITE,'index.html'),'utf8').match(/<symbol[\s\S]*?<\/symbol>/g).join(''); // os mesmos ícones do site
    return manda(req,res,200,fs.readFileSync(path.join(TELA,'index.html'),'utf8').replace('<!--icones-->',()=>ic),'html',{'Content-Security-Policy':PROTEGE,'X-Robots-Tag':'noindex'});
  }
  let r;if(r=/^painel\/([\w-]+\.(js|css|webmanifest))$/.exec(p)){const a=path.join(TELA,r[1]);if(fs.existsSync(a))return manda(req,res,200,fs.readFileSync(a),r[2])}
  if(r=/^painel\/([\w-]+\.png)$/.exec(p))return arquivo(req,res,path.join(TELA,r[1]),'public, max-age=86400');
  throw new Erro(404,'Não encontrado');
}
export const servidor=http.createServer((req,res)=>{
  atende(req,res).catch(e=>{
    if(!(e instanceof Erro)&&!(e instanceof URIError))console.error(req.method,req.url.split('?')[0],e);
    if(res.headersSent)return res.destroy();
    manda(req,res,e.n||(e instanceof URIError?400:500),{erro:e.n?e.message:'Algo deu errado aqui. Tente de novo.'},'json',{'Cache-Control':'no-store','Connection':'close'});
  });
});
servidor.requestTimeout=15*60e3; // vídeo em internet de celular demora
setInterval(()=>{const t=Date.now();for(const [k,c] of conta)if(c.ate<t)conta.delete(k);db.prepare('DELETE FROM acessos WHERE vence<?').run(t);const v=t-400*864e5;db.prepare('DELETE FROM procura WHERE quando<?').run(v);db.prepare('DELETE FROM visitas WHERE inicio<?').run(v)},36e5).unref();
for(const f of fs.readdirSync(MIDIA))if(/\.(tmp|parte\.mp4)$/.test(f))fs.rmSync(path.join(MIDIA,f),{force:true}); // sobra de envio cortado
servidor.listen(+process.env.PORT||3000,()=>console.log('no ar na porta',servidor.address().port));
for(const x of ['SIGTERM','SIGINT'])process.on(x,()=>{servidor.close(()=>{db.close();process.exit(0)});servidor.closeIdleConnections();setTimeout(()=>process.exit(0),4000).unref()});
