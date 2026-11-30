/* Anonymous summaries only. A checksum detects damage, not deliberate forgery. */
const PairCodec=(()=>{
 const modes=['quick','standard','deep'];
 const keys=(p,allowed)=>p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===allowed.length&&allowed.every(k=>Object.prototype.hasOwnProperty.call(p,k));
 const numbers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=100);
 function validate(s){
  if(!keys(s,['m','p','r','q'])||!Number.isInteger(s.m)||!modes[s.m]||!numbers(s.p,4)||!numbers(s.r,10)||!Array.isArray(s.q)||s.q.length!==2||!Number.isInteger(s.q[0])||s.q[0]<0||s.q[0]>100||![0,1].includes(s.q[1]))throw Error('结果数据不完整或数值超出范围。');
  return {m:s.m,p:[...s.p],r:[...s.r],q:[...s.q]};
 }
 function summary(report){
  const r=AppCore.validateReport(report);if(!r.relationship)throw Error('请先补充相处题。');
  return validate({m:modes.indexOf(r.mode),p:r.axes.map(x=>x.value),r:r.relation.map(x=>x.value),q:[r.quality.neutral,r.quality.same?1:0]});
 }
 function checksum(s){let c=0xffffffff;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i);for(let b=0;b<8;b++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');}
 function encode(kind,data){
  if(!['invite','duo'].includes(kind))throw Error('未知分享类型。');
  const d=kind==='invite'?validate(data):Array.isArray(data)&&data.length===2?data.map(validate):null;if(!d)throw Error('需要两份结果。');
  const body=btoa(JSON.stringify({k:kind,d})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return '1.'+body+'.'+checksum('1.'+body);
 }
 function decode(code,kind){
  if(typeof code!=='string'||code.length>2000||!/^1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/.test(code))throw Error(code&&/^\d+\./.test(code)&&!code.startsWith('1.')?'链接版本不受支持，请让对方重新生成。':'链接格式不正确，请复制完整链接。');
  const [v,body,check]=code.split('.');if(checksum(v+'.'+body)!==check)throw Error('链接校验失败，内容可能被截断或改动，请重新复制。');
  let p;try{p=JSON.parse(atob(body.replace(/-/g,'+').replace(/_/g,'/')));}catch{throw Error('链接内容无法读取。');}
  if(!keys(p,['k','d'])||p.k!==kind)throw Error('链接类型不正确。');
  if(kind==='invite')return validate(p.d);
  if(kind!=='duo'||!Array.isArray(p.d)||p.d.length!==2)throw Error('双人报告不完整。');
  return p.d.map(validate);
 }
 function link(kind,data,base=location.href){const u=AppShare.cleanURL(base);u.searchParams.set(kind,encode(kind,data));return u.href;}
 function report(s,name){s=validate(s);return {name,mode:modes[s.m],relationship:true,axes:AppCore.axes.map((a,i)=>({id:a.id,value:s.p[i],facets:[]})),relation:AppCore.rel.map((d,i)=>({id:d[0],value:s.r[i]})),quality:{neutral:s.q[0],same:!!s.q[1]}};}
 return {validate,summary,encode,decode,link,report};
})();
if(typeof module!=='undefined')module.exports=PairCodec;
