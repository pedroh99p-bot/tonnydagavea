/* node --test painel/teste.mjs — sobe o servidor numa pasta vazia e faz o caminho inteiro */
import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import vm from 'node:vm';
import {limpa,junta,pagina,script} from './conteudo.mjs';import {origem,aparelho,passo} from './visitas.mjs';
const S=path.resolve(import.meta.dirname,'..'), html=fs.readFileSync(S+'/index.html','utf8');
const IG='Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36 Instagram 400', CH='Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36';

test('origem da visita',()=>{
  assert.equal(origem({u:{utm_source:'ig'}}),'Instagram');assert.equal(origem({u:{q:'pousada'}}),'QR Code');assert.equal(origem({},IG),'Instagram');
  assert.equal(origem({r:'https://l.facebook.com/x'}),'Facebook');assert.equal(origem({r:'android-app://com.whatsapp/'}),'WhatsApp');assert.equal(origem({r:'https://www.google.com.br/'}),'Google');
  assert.equal(origem({r:'https://tonny.com/x'},CH,'www.tonny.com'),'Direto');assert.equal(origem({k:['fbclid']}),'Facebook');assert.equal(origem({u:null,k:7,r:9}),'Direto');
  assert.equal(aparelho(IG),'Android');assert.equal(passo('etapa','reservapix'),4);
});
test('conteúdo: junta, limpa e aplica na página',()=>{
  const t='Suba a Pedra da Gávea com quem conhece o caminho';
  let c=junta(limpa({}),[[['textos',t,'pt'],'Bora & <b>subir</b> $& R$ 10'],[['passeios','gavea','tiers'],[400,'300',250]],[['midia','img/hero.mp4'],''],[['midia','img/p_hero.webp'],'midia/a1.webp'],[['midia','img/p_mata.webp'],'http://mau/x.webp'],[['numeros','ano'],141],[['__proto__','x'],1],[['passeios','novo1'],{t:'Novo',tiers:[90],capa:'midia/a.webp',fotos:[['midia/a.webp','']]}],[['passeios','barco','oculto'],true]]);
  assert.deepEqual(c.passeios.gavea.tiers,[400,300,250]);assert.equal(c.midia['img/p_mata.webp'],undefined);assert.equal({}.x,undefined);
  const p=pagina(html,c,{origem:'https://t.com'});
  assert.match(p,/<h1>Bora &amp; bsubir\/b \$&amp; R\$ 10<\/h1>/);assert.ok(!p.includes('img/p_hero.webp')&&p.includes('midia/a1.webp'));assert.match(p,/data-count="141">141</);assert.match(p,/og:image" content="https:\/\/t\.com\/img\/card/);assert.ok(p.indexOf('conteudo.js')<p.indexOf('src="app.js"'));
  const x=vm.createContext({window:{}});for(const f of ['config.js','textos.js'])vm.runInContext(fs.readFileSync(`${S}/${f}`,'utf8'),x);vm.runInContext(script(c,true),x);
  const r=JSON.parse(vm.runInContext('JSON.stringify([TOURS.gavea.tiers,TOURS.novo1.t,!!TOURS.barco,CONFIG.hero[0],CONFIG.eventos,TOURS.gavea.fotos[0][0],window.PT_NOVO,D["'+t+'"][0]])',x));
  assert.deepEqual(r.slice(0,6),[[400,300,250],'Novo',false,'','api/evento','img/g_gavea1.webp']);assert.ok(r[6][t]);assert.ok(r[7].length>5);
  assert.deepEqual(limpa({passeios:{irmaos:{fotos:[['img/p_sol1.webp','a','img/sol1.mp4'],['irmaos1','b'],['irmaos2','c','http://mau/x.mp4']]}}}).passeios.irmaos.fotos,[['img/p_sol1.webp','a','img/sol1.mp4'],['irmaos1','b'],['irmaos2','c']]);
  c=junta(c,[[['textos',t,'pt'],null]]);assert.equal(c.textos[t],undefined);
  assert.equal(pagina(html,limpa({}),{}).includes(t),true);
});
test('servidor',async t=>{
  const dir=fs.mkdtempSync(os.tmpdir()+'/painel'), porta=41000+Math.floor(Math.random()*9000), U=`http://127.0.0.1:${porta}`;
  const p=spawn(process.execPath,[S+'/painel/server.mjs'],{env:{...process.env,DADOS:dir,PORT:porta,PAINEL_SENHA:'senha-de-teste'},stdio:['ignore','pipe','inherit']});
  t.after(()=>{p.kill();fs.rmSync(dir,{recursive:true,force:true})});await new Promise(r=>p.stdout.once('data',r));
  let ck='';const f=(r,o={})=>fetch(U+r,{...o,headers:{'User-Agent':CH,cookie:ck,...o.headers}}), pj=(r,b,m='POST',hd={})=>f(r,{method:m,body:JSON.stringify(b),headers:hd});
  for(const r of ['/painel/server.mjs','/painel/../painel/server.mjs','/dados/painel.db','/Dockerfile','/img/..%2fconfig.js','/midia/..%2fpainel.db','/.git/config'])assert.equal((await f(r)).status,404,r);
  assert.equal((await f('/%E0%A4%A')).status,400);
  for(const r of ['conteudo','contatos','contatos.csv','subidas','visitas','hoje','versoes','original'])assert.equal((await f('/api/'+r)).status,401,r);
  assert.equal((await pj('/api/midia',{})).status,401);
  // visita e pedido
  const ev=(e,d,s='inicio',v='visitante1')=>pj('/api/evento',{v,e,d,s,l:'pt'},'POST',{'User-Agent':IG});
  for(const x of [['ver_pagina'],['secao',0,'trilha'],['abrir_reserva'],['escolher_passeio','gavea'],['etapa','reserva'],['pix_gerado']])assert.equal((await ev(...x)).status,204);
  const ped={fase:'pedido',visita:'visitante1',name:'<img src=x onerror=alert(1)>',tel:'(21) 99999-8888',n:2,day:'2027-01-20',hour:'8h',itens:[{t:'Pedra da Gávea',d:'2 × R$ 280',v:560}],total:560,sinal:168,exp:1};
  assert.equal((await pj('/api/lead',ped)).status,200);assert.equal((await pj('/api/lead',{...ped,fase:'pago'})).status,200);assert.equal((await pj('/api/lead',{...ped,tel:'1'})).status,400);
  assert.equal((await f('/api/lead',{method:'POST',body:'x'.repeat(20000)})).status,413);
  // entrar
  assert.equal((await pj('/api/entrar',{senha:'errada'})).status,401);
  const e=await pj('/api/entrar',{senha:'senha-de-teste'});assert.equal(e.status,200);assert.match(e.headers.get('set-cookie'),/HttpOnly; SameSite=Lax/);ck=e.headers.get('set-cookie').split(';')[0];
  assert.equal((await pj('/api/conteudo',{mudancas:[]},'POST',{Origin:'https://mau.com'})).status,403);
  const cs=await (await f('/api/contatos')).json();assert.equal(cs.length,1);assert.equal(cs[0].fase,'pago');assert.equal(cs[0].origem,'Instagram');
  const v=await (await f('/api/visitas?dias=7')).json();assert.deepEqual(v.funil,[1,1,1,1,1,0]);assert.equal(v.origens[0].nome,'Instagram');assert.equal(v.online.length,1);assert.equal(v.dias.length,7);assert.equal(v.dias.at(-1).n,1);
  await ev('ver_pagina',0,'inicio','donodosite');assert.equal((await (await f('/api/visitas?dias=1')).json()).visitas,1,'quem está no painel não conta');
  await ev('saiu');
  // contato
  const m=await (await pj('/api/contatos/'+cs[0].id,{status:'reservado',nota:'ok'},'PATCH')).json();assert.equal(m.status,'reservado');assert.equal((await pj('/api/contatos/'+cs[0].id,{status:'x'},'PATCH')).status,400);
  assert.equal((await pj('/api/contatos',{nome:'=1+1',tel:'21988887777',total:300})).status,200);assert.match(await (await f('/api/contatos.csv')).text(),/"'=1\+1"/);
  assert.equal((await (await f('/api/hoje')).json()).agenda.length,1);
  // subidas: soma no site, não repete com a internet falhando, apagar desconta
  const sb=await (await f('/api/subidas')).json(), s1=await (await pj('/api/subidas',{dia:sb.hoje,chave:'chave12345'})).json();await pj('/api/subidas',{dia:sb.hoje,chave:'chave12345'});
  assert.equal((await pj('/api/subidas',{dia:'2020-01-01',chave:'chave99999'})).status,400);assert.equal((await (await f('/api/subidas')).json()).subidas.length,1);
  const site=async()=>(await fetch(U+'/')).text();assert.match(await site(),/data-count="1501">1\.501</);
  assert.equal((await (await pj('/api/subidas/'+s1.id,{pessoas:3,tempo:'sol',foto:'http://mau/x.png'},'PATCH')).json()).foto,'');assert.equal((await (await f('/api/hoje')).json()).gavea,'feito');
  await pj('/api/subidas/'+s1.id,null,'DELETE');assert.match(await site(),/data-count="1500">1\.500</);
  await pj('/api/subidas/dia',{estado:'chuva'});assert.equal((await (await f('/api/subidas')).json()).dias[sb.hoje],'chuva');
  // publicar, prévia só para quem entrou, voltar versão
  const M=v=>({mudancas:[[['whatsapp'],v]]});
  await pj('/api/previa',M('5521911112222'));assert.match(await (await f('/conteudo.js?previa')).text(),/5521911112222/);assert.doesNotMatch(await (await fetch(U+'/conteudo.js?previa')).text(),/5521911112222/);
  assert.equal((await pj('/api/conteudo',M('5521933334444'))).status,200);assert.match(await (await fetch(U+'/conteudo.js')).text(),/5521933334444/);
  for(const x of ['conteudo.js','app.js'])assert.match((await fetch(U+'/'+x)).headers.get('cache-control'),/private/); // sem private a Cloudflare segura a versão velha por 4 horas
  assert.match(await (await fetch(U+'/')).text(),/conteudo\.js\?v=\d+/);
  const vs=await (await f('/api/versoes')).json();assert.equal(vs.length,2);await pj('/api/versoes/'+vs[1].id,{});assert.doesNotMatch(await (await fetch(U+'/conteudo.js')).text(),/5521933334444/);
  // arquivos: tipo falso não entra; vídeo sai por pedaços
  assert.equal((await f('/api/midia',{method:'POST',body:'<script>',headers:{'Content-Type':'image/png'}})).status,415);
  const g=await (await f('/api/midia',{method:'POST',body:fs.readFileSync(S+'/img/icone.png'),headers:{'Content-Type':'image/png'}})).json();assert.equal((await fetch(U+'/'+g.url)).status,200);
  const r=await fetch(U+'/img/hero.mp4',{headers:{Range:'bytes=0-99'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,100);assert.equal((await fetch(U+'/img/hero.mp4',{headers:{Range:'bytes=999999999-'}})).status,416);
  // senha
  assert.equal((await pj('/api/senha',{atual:'x',nova:'outra-senha'})).status,400);assert.equal((await pj('/api/senha',{atual:'senha-de-teste',nova:'outra-senha'})).status,200);assert.equal((await f('/api/hoje')).status,401);
  // túnel da Cloudflare: cada visitante tem o seu limite, e o endereço informado de fora da rede não vale
  const cf=(i,x,senha='errada')=>pj('/api/entrar',{senha},'POST',{'cf-connecting-ip':i,'x-forwarded-for':x,'cf-visitor':'{"scheme":"https"}'});
  for(let i=0;i<9;i++)await cf('203.0.113.9','10.0.1.1');assert.equal((await cf('203.0.113.9','10.0.1.1')).status,429);
  const dono=await cf('198.51.100.7','10.0.1.1','outra-senha');assert.equal(dono.status,200);assert.match(dono.headers.get('set-cookie'),/; Secure/);
  for(let i=0;i<9;i++)await cf('198.51.100.'+i,'8.8.8.8');assert.equal((await cf('198.51.100.99','8.8.8.8')).status,429);
  for(let i=0;i<9;i++)await pj('/api/entrar',{senha:'errada'});assert.equal((await pj('/api/entrar',{senha:'outra-senha'})).status,429);
});
