/* Result links contain a compact result snapshot in the URL fragment, never raw answers. */
const AppShare=(()=>{
 const modes=['quick','standard','deep'];
 function encode(report,{showName=false,relationship=false}={}){
  const r=AppCore.validateReport(report),rel=relationship&&r.relationship;
  const payload={v:1,m:modes.indexOf(r.mode),n:showName?r.name:'匿名测试者',d:r.date,p:r.axes.map(x=>[x.value,...(x.facets||[]).map(f=>f.value)]),q:[r.quality.neutral,r.quality.same?1:0]};
  if(rel){payload.r=r.relation.map(x=>x.value);payload.s=r.skills.map(x=>x.value);payload.f=r.flags;}
  const bytes=new TextEncoder().encode(JSON.stringify(payload));
  return btoa(Array.from(bytes,x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 }
 function decode(fragment){
  const code=fragment.replace(/^#?result=/,'');
  if(code.length>8000||!/^[A-Za-z0-9_-]+$/.test(code))throw Error('结果链接不完整或格式不正确。');
  const json=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
  const p=JSON.parse(json);
  if(p.v!==1||!Number.isInteger(p.m)||!modes[p.m]||!Array.isArray(p.p)||p.p.length!==4||p.p.some(x=>!Array.isArray(x)||x.length>7)||typeof p.n!=='string'||p.n.length>30)throw Error('这份分享结果无法读取。');
  const rel=Object.hasOwn(p,'r')||Object.hasOwn(p,'s');
  if(rel&&(!Array.isArray(p.r)||p.r.length!==10||!Array.isArray(p.s)||p.s.length!==6))throw Error('分享的关系结果不完整。');
  const r={kind:'everyday-mbti-report',version:AppCore.VERSION,name:p.n,date:p.d,mode:modes[p.m],relationship:rel,count:AppCore.list(modes[p.m],rel).length,axes:AppCore.axes.map((a,i)=>({id:a.id,value:p.p[i][0],facets:a.groups.map(([name],j)=>({name,value:p.p[i][j+1]??null}))})),relation:rel?AppCore.rel.map((d,i)=>({id:d[0],value:p.r[i]})):[],skills:rel?AppCore.skills.map((d,i)=>({id:d[0],value:p.s[i]})):[],flags:rel?p.f:[],quality:{neutral:p.q?.[0],same:p.q?.[1]===1}};
  return AppCore.validateReport(r);
 }
 function cleanURL(base=location.href){
  const u=new URL(base),p=u.searchParams;
  const preview=/\.(edgeone\.dev|edgeone\.site)$/i.test(u.hostname)&&['eo_token','eo_time'].every(k=>p.getAll(k).length===1&&p.get(k));
  const keep=preview?['eo_token','eo_time'].map(k=>[k,p.get(k)]):[];
  u.search='';u.hash='';keep.forEach(([k,v])=>u.searchParams.set(k,v));return u;
 }
 function link(report,options={},base=location.href){const u=cleanURL(base);u.hash='result='+encode(report,options);return u.href;}
 function testLink(base=location.href){return cleanURL(base).href;}
 return {encode,decode,link,testLink,cleanURL};
})();
if(typeof module!=='undefined')module.exports=AppShare;
