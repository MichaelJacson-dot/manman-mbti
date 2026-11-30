const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(__dirname+'/dist/index.html','utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const listeners={},nodes={app:{innerHTML:''},'setup-count':{textContent:''},'relationship-state':{textContent:''},'storage-note':{classList:{toggle(){}}},'share-panel':{classList:{add(){},remove(){}}},'import-file':{addEventListener(){}}};
let saved;
const ctx=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,URL,AbortController,crypto,setTimeout:()=>0,clearTimeout(){},localStorage:{getItem(){return null},setItem(k,v){saved=JSON.parse(v)}},location:{href:'https://test.local/',pathname:'/',search:'',hash:''},history:{replaceState(){}},navigator:{},window:{scrollTo(){},addEventListener(){}},document:{hidden:false,querySelector(s){return nodes[s.slice(1)]||null},querySelectorAll(){return []},addEventListener(name,fn){(listeners[name]??=[]).push(fn)}},confirm:()=>false});
vm.runInContext(script,ctx);
assert(nodes.app.innerHTML.includes('MBTI 人格测评'));assert(nodes.app.innerHTML.includes('关系偏好分析'));
async function click(action){const el={dataset:{action}};for(const fn of listeners.click)await fn({target:{closest(){return el}}});}
const inputMarkup=()=>nodes.app.innerHTML.match(/<input[^>]+name="relationship"[^>]*>/)[0];
const form={id:'setup-form',elements:{mode:{value:'deep'},relationship:{checked:false},nickname:{value:'虚构勾选测试'}}};nodes['setup-form']=form;
async function change(enabled,mode='deep'){form.elements.relationship.checked=enabled;form.elements.mode.value=mode;for(const fn of listeners.change)await fn({target:{id:'relationship-toggle',closest(selector){return selector==='#setup-form'?form:null}}});}
(async()=>{
 await click('setup');assert(!inputMarkup().includes('checked'));assert(!inputMarkup().includes('disabled'));
 await change(true);assert(nodes['setup-count'].textContent.includes('324 题'));assert(nodes['relationship-state'].textContent.startsWith('已加入'));
 await change(false);assert(nodes['setup-count'].textContent.includes('240 题'));assert(nodes['relationship-state'].textContent.startsWith('未加入'));
 await change(true);for(const fn of listeners.submit)await fn({target:form,preventDefault(){}});assert.equal(saved.profiles[0].relationship,true);assert(nodes.app.innerHTML.includes('/ 324'));
 await click('home');await click('pair');await click('pair-start');assert(nodes.app.innerHTML.includes('开始双人配对测试'));assert(nodes.app.innerHTML.includes('value="quick" checked'));assert(inputMarkup().includes('checked'));assert(!inputMarkup().includes('disabled'));
 await change(false,'quick');assert(nodes['setup-count'].textContent.includes('48 题'));await change(true,'quick');assert(nodes['setup-count'].textContent.includes('132 题'));
 await click('home');await click('setup');assert(!inputMarkup().includes('checked'));assert(!inputMarkup().includes('disabled'));assert(nodes.app.innerHTML.includes('value="deep" checked'));
 console.log('PASS: compiled page boot; normal and pair entry; editable opt-in; 240/324 and 48/132 counts; selected option saved on submit; normal defaults restored after pair mode.');
})().catch(e=>{console.error(e);process.exitCode=1;});
