const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const ctx=vm.createContext({console,module:{exports:{}},TextEncoder,TextDecoder,btoa,atob,URL});
vm.runInContext(['data.js','core.js','share.js','pair-codec.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n')+'\nglobalThis.C=AppCore;globalThis.P=PairCodec;',ctx);
const {C,P}=ctx;
function profile(seed=1,mode='quick',relationship=true){let s=seed;return {id:'test-'+seed,name:'虚构测试昵称不得出现在配对链接',mode,relationship,answers:Object.fromEntries(C.list(mode,relationship).map(q=>{s=(s*1664525+1013904223)>>>0;return [q.id,s%7+1]}))};}
const plain=x=>JSON.parse(JSON.stringify(x));
for(const mode of ['quick','standard','deep']){
 for(let i=1;i<=20;i++){
  const a=C.report(profile(i,mode)),b=C.report(profile(i+100,mode)),as=P.summary(a),bs=P.summary(b);
  assert.deepEqual(plain(P.decode(P.encode('invite',as),'invite')),plain(as));
  const duo=P.decode(P.encode('duo',[as,bs]),'duo'),rows=C.compare(P.report(duo[0],'A'),P.report(duo[1],'B'));
  assert.deepEqual(plain(rows.map(x=>[x.def[0],x.a,x.b,x.gap])),plain(C.compare(a,b).map(x=>[x.def[0],x.a,x.b,x.gap])));
  assert.equal(C.type(P.report(as,'A')),C.type(a));
  const raw=JSON.stringify(as);assert(!/name|answers|phone|contact|昵称/.test(raw));
 }
}
const sample=P.summary(C.report(profile(8))),code=P.encode('invite',sample);
assert.throws(()=>P.decode(code.slice(0,-1)+(code.endsWith('0')?'1':'0'),'invite'),/校验/);
for(const bad of ['',null,'%%%',code+'x','9.'+code.slice(2),'1.'+'x'.repeat(2100)+'.12345678'])assert.throws(()=>P.decode(bad,'invite'));
assert.throws(()=>P.decode(code,'duo'));
for(const bad of [{...sample,p:[101,20,30,40]},{...sample,r:[]},{...sample,q:[0,3]},{...sample,m:3},{...sample,name:'intruder'}])assert.throws(()=>P.validate(bad));
const html=fs.readFileSync(__dirname+'/dist/index.html','utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|https:\/\/manman-mbti/.test(html));
assert(html.includes("connect-src 'none'"));assert(html.includes('no-referrer'));assert(!/src=["']https?:/.test(html));
function browser(href='https://example.test/sub/index.html',initial=null,blocked=false){
 const listeners={},nodes={},storage={};if(initial)storage['everyday-mbti-static-v1']=JSON.stringify(initial);
 const blank=()=>({innerHTML:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},focus(){},select(){},setSelectionRange(){},scrollIntoView(){},setAttribute(){},addEventListener(){}});
 const node=id=>nodes[id]||(nodes[id]=blank());node('app');
 const loc={};function setUrl(url){const u=new URL(url,loc.href);Object.assign(loc,{href:u.href,pathname:u.pathname,hash:u.hash,search:u.search});}setUrl(href);
 const context=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,URL,AbortController,crypto:crypto.webcrypto,setTimeout:()=>0,clearTimeout(){},fetch(){throw Error('Static site must never fetch');},localStorage:{getItem(k){if(blocked)throw Error('blocked');return storage[k]||null},setItem(k,v){if(blocked)throw Error('blocked');storage[k]=v}},location:loc,history:{replaceState(a,b,u){setUrl(u)}},navigator:{},window:{scrollTo(){},addEventListener(n,f){(listeners[n]??=[]).push(f)}},document:{hidden:false,querySelector(s){return node(s.slice(1))},querySelectorAll(){return []},addEventListener(n,f){(listeners[n]??=[]).push(f)},execCommand(){return false}},confirm:()=>false});
 vm.runInContext(script,context);
 const click=async(action,data={})=>{const el={dataset:{action,...data},setAttribute(){},parentElement:{querySelectorAll(){return []}},closest(){return {classList:{remove(){}}}}};for(const fn of listeners.click||[])await fn({target:{closest(){return el}}});};
 const submit=async(form)=>{for(const fn of listeners.submit||[])await fn({target:form,preventDefault(){}});};
 return {loc,nodes,context,click,submit,html:()=>nodes.app.innerHTML,saved:()=>JSON.parse(storage['everyday-mbti-static-v1']||'null'),url:setUrl};
}
async function finishTest(b,offset=0){
 await b.click('pair-start');const form={id:'setup-form',elements:{mode:{value:'quick'},relationship:{checked:true},nickname:{value:'虚构参与者'}}};
 await b.submit(form);assert(b.html().includes('/ 132'));
 for(let page=0;page<22;page++){
  const ids=[...b.html().matchAll(/data-q="([^"]+)" data-value="1"/g)].map(m=>m[1]);assert.equal(ids.length,6);
  for(let j=0;j<ids.length;j++)await b.click('answer',{q:ids[j],value:String((page+j+offset)%7+1)});
  await b.click('next');
 }
 assert(b.html().includes('生成邀请链接')||b.html().includes('生成我们的双人报告'));
 return C.report(b.saved().profiles.slice(-1)[0]);
}
(async()=>{
 // A creates invite using a complete questionnaire through the real event handlers.
 const previewBase='https://fixture.edgeone.dev/sub/index.html?eo_token=TEST_ONLY&eo_time=1234567890&private=remove';
 const previewA=browser(previewBase,{profiles:[profile(501)],imports:[]});await previewA.click('static-invite');
 const previewInvite=previewA.html().split('readonly>')[1].split('</textarea>')[0].replace(/&amp;/g,'&');
 const assertPreview=url=>{const u=new URL(url);assert.equal(u.searchParams.get('eo_token'),'TEST_ONLY');assert.equal(u.searchParams.get('eo_time'),'1234567890');assert(!u.searchParams.has('private'));return u;};
 assertPreview(previewInvite);assert(new URL(previewInvite).searchParams.has('invite'));
 const previewB=browser(previewInvite,{profiles:[profile(502)],imports:[]});await previewB.click('static-finish');
 assert(previewB.html().includes('pair-result'));assertPreview(previewB.loc.href);assert(new URL(previewB.loc.href).searchParams.has('duo'));
 assert(!new URL(previewB.loc.href).searchParams.has('invite'));assert(browser(previewB.loc.href).html().includes('pair-result'));
 await previewB.click('static-reset');assertPreview(previewB.loc.href);assert(!new URL(previewB.loc.href).searchParams.has('duo'));
 const imported=browser(undefined,{profiles:[],imports:[C.report(profile(71))]});await imported.click('static-invite');assert(imported.html().includes('第一步：把邀请链接发给 B'));
 const a=browser();const ar=await finishTest(a);await a.click('static-invite',{report:ar.id});
 const invite=a.html().match(/<textarea[^>]*>([^<]+)<\/textarea>/)[1].replace(/&amp;/g,'&');assert(new URL(invite).searchParams.has('invite'));
 // Independent B, no shared storage, completes all 132 questions.
 const b=browser(invite);assert(b.html().includes('已收到 A 的匿名结果'));const br=await finishTest(b,2);
 const resumed=browser(invite,b.saved());assert(resumed.html().includes('生成我们的双人报告'));await resumed.click('static-finish',{report:br.id});
 assert(resumed.html().includes('pair-result'));assert(new URL(resumed.loc.href).searchParams.has('duo'));
 const returned=browser(resumed.loc.href);assert(returned.html().includes('pair-result'));assert(returned.html().includes('发起者 A'));assert(returned.html().includes('参与者 B'));
 const refreshed=browser(resumed.loc.href);assert.equal(refreshed.html(),returned.html());
 const decoded=P.decode(new URL(resumed.loc.href).searchParams.get('duo'),'duo');assert.deepEqual(plain(decoded[0]),plain(P.summary(ar)));assert.deepEqual(plain(decoded[1]),plain(P.summary(br)));
 // Tampering, duplicated/conflicting parameters, old server code and storage denial.
 for(const bad of ['?invite=bad','?invite='+code+'&duo=x','?invite='+code+'&invite='+code,'#pair=ABCDE23456','?invite='+code+'#result=x']){
  const invalid=browser('https://example.test/'+bad);assert(invalid.html().includes('这个链接暂时不能使用'));
 }
 const denied=browser(invite,null,true);assert(denied.html().includes('已收到 A 的匿名结果'));const deniedReport=await finishTest(denied).catch(()=>null);
 // Above cannot read saved storage by design; nevertheless finish handler must render result.
 assert(denied.html().includes('生成我们的双人报告'));await denied.click('static-finish');assert(denied.html().includes('pair-result'));
 console.log('PASS: 60 codec/report equivalence cases; strict invalid/version/checksum validation; anonymous payloads; zero fetches; A complete 132-question test -> invite -> independent B complete test -> return report -> refresh; invite persistence, duplicate/conflicting inputs, legacy code rejection, storage-denied pairing.');
})().catch(e=>{console.error(e);process.exitCode=1});
