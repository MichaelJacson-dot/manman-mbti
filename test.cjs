const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const ctx=vm.createContext({module:{exports:{}},console,TextEncoder,TextDecoder,btoa,atob,URL});
vm.runInContext(['data.js','core.js','share.js'].map(p=>fs.readFileSync(path.join(__dirname,p),'utf8')).join('\n')+'\nglobalThis.testCore=AppCore;',ctx);
const C=ctx.testCore,S=ctx.module.exports;
function fixture(mode='deep',relationship=true){return C.report({id:'fixture',name:'小禾🍀',mode,relationship,answers:Object.fromEntries(C.list(mode,relationship).map(q=>[q.id,4+q.sign*2]))});}
for(const mode of ['quick','standard','deep'])for(const rel of [false,true]){
 const original=fixture(mode,rel),link=S.link(original,{},'https://example.test/?old=1#ignored');
 const u=new URL(link);assert.equal(u.search,'');assert(u.hash.startsWith('#result='));
 const shared=S.decode(u.hash);assert.equal(C.type(shared),C.type(original));assert.equal(shared.name,'匿名测试者');assert.equal(shared.relationship,false);assert.equal(shared.count,C.list(mode,false).length);assert(shared.axes.every((a,i)=>a.value===original.axes[i].value));
 assert.equal(JSON.stringify(shared).includes('answers'),false);assert.equal(shared.flags.length,0);
 const opted=S.decode(S.encode(original,{showName:true,relationship:true}));assert.equal(opted.name,'小禾🍀');assert.equal(opted.relationship,rel);assert.equal(opted.count,original.count);
}
assert.throws(()=>S.decode('%%%'));assert.throws(()=>S.decode('x'.repeat(9000)));assert.throws(()=>S.decode(btoa('{"v":99}')));
assert.equal(S.testLink('https://example.test/?private=1#result=secret'),'https://example.test/');
const ui=fs.readFileSync(path.join(__dirname,'ui.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');
assert(ui.includes('showName:$(\'#share-name\')?.checked===true'));assert(ui.includes("relationship:$('#share-relation')?.checked===true"));
assert(!/<script\b[^>]*\bsrc=/i.test(html));assert(!/XMLHttpRequest|sendBeacon|WebSocket/.test(html));assert(html.includes("connect-src 'none'"));
console.log('PASS: result-link round trips for all six variants, Unicode, anonymous defaults, optional relationship sharing, no raw answers, invalid link handling, clean test URL, no answer upload code.');

const preview='https://fixture.edgeone.dev/sub/?eo_token=TEST_ONLY&eo_time=1234567890&private=remove#old';
for(const href of [S.testLink(preview),S.link(fixture(),{},preview)]){
 const u=new URL(href);assert.equal(u.searchParams.get('eo_token'),'TEST_ONLY');assert.equal(u.searchParams.get('eo_time'),'1234567890');assert(!u.searchParams.has('private'));assert.equal(u.pathname,'/sub/');
}
assert.equal(new URL(S.testLink('https://example.test/?eo_token=TEST_ONLY&eo_time=1234567890')).search,'');
assert.equal(new URL(S.testLink('https://fixture.edgeone.dev/?eo_token=a&eo_token=b&eo_time=123')).search,'');
assert.equal(new URL(S.testLink('https://fixture.edgeone.dev/?eo_token=TEST_ONLY')).search,'');
assert.equal(new URL(S.testLink('https://notedgeone.dev/?eo_token=TEST_ONLY&eo_time=123')).search,'');
console.log('PASS: EdgeOne-only preview parameter retention, personal-result sharing, clean unrelated parameters, no retention for incomplete or ambiguous preview credentials.');
