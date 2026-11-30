const AppCore = (() => {
 const VERSION='1.0';
 const modes={quick:{name:'快速版',take:2},standard:{name:'标准版',take:4},deep:{name:'详细版',take:10}};
 const questions=[];
 const parse=(s)=>({text:s.slice(1),sign:s[0]==='+'?1:-1});
 AXES.forEach((axis,ai)=>axis.groups.forEach(([facet,items],gi)=>items.forEach((s,qi)=>questions.push({id:`p-${ai}-${gi}-${qi}`,kind:'p',dim:axis.id,facet,gi,qi,...parse(s)}))));
 REL.forEach((r,gi)=>r[5].forEach((s,qi)=>questions.push({id:`r-${gi}-${qi}`,kind:'r',dim:r[0],facet:r[1],gi,qi,...parse(s)})));
 SKILLS.forEach((r,gi)=>r[3].forEach((s,qi)=>questions.push({id:`s-${gi}-${qi}`,kind:'s',dim:r[0],facet:r[1],gi,qi,...parse(s)})));
 function list(mode='deep',relationship=false){
  const take=modes[mode]?.take;if(!take)throw Error('未知问卷版本');
  const p=questions.filter(q=>q.kind==='p'&&q.qi<take).sort((a,b)=>a.gi-b.gi||a.qi-b.qi||AXES.findIndex(x=>x.id===a.dim)-AXES.findIndex(x=>x.id===b.dim));
  return relationship?p.concat(questions.filter(q=>q.kind==='r').sort((a,b)=>a.qi-b.qi||a.gi-b.gi),questions.filter(q=>q.kind==='s').sort((a,b)=>a.qi-b.qi||a.gi-b.gi)):p;
 }
 const valid=v=>Number.isInteger(v)&&v>=1&&v<=7;
 function calc(qs,answers){
  const a=qs.map(q=>(answers[q.id]-4)*q.sign);return Math.round(50+a.reduce((x,y)=>x+y,0)/(a.length*3)*50);
 }
 function report(profile){
  const qs=list(profile.mode,profile.relationship);
  if(qs.some(q=>!valid(profile.answers[q.id])))throw Error('还有题目没回答，先补完再看结果。');
  const axes=AXES.map(a=>({id:a.id,value:calc(qs.filter(q=>q.dim===a.id),profile.answers),facets:a.groups.map(([name])=>({name,value:calc(qs.filter(q=>q.dim===a.id&&q.facet===name),profile.answers)}))}));
  const relation=profile.relationship?REL.map(r=>({id:r[0],value:calc(qs.filter(q=>q.kind==='r'&&q.dim===r[0]),profile.answers)})):[];
  const skills=profile.relationship?SKILLS.map(r=>({id:r[0],value:calc(qs.filter(q=>q.kind==='s'&&q.dim===r[0]),profile.answers)})):[];
  const vals=qs.map(q=>profile.answers[q.id]);
  const flags=[];
  if(profile.answers['s-3-1']>=6)flags.push('你比较认同“应该随时能查对象手机”，本次回答呈现出较强的确认需求，与保留个人隐私的期待可能产生分歧。');
  if(profile.answers['s-3-3']>=6)flags.push('你比较认同用“爱我就应该……”说服对方，本次回答呈现出以关系承诺推动对方接受要求的倾向。');
  if(profile.answers['s-2-3']>=6)flags.push('你比较认同“故意不理对方，让对方着急”，本次回答呈现出通过中断联系来表达不满的倾向。');
  return {kind:'everyday-mbti-report',version:VERSION,id:profile.id,name:profile.name||'我',date:profile.completedAt||new Date().toISOString(),mode:profile.mode,relationship:profile.relationship,count:qs.length,axes,relation,skills,flags,quality:{neutral:Math.round(vals.filter(v=>v===4).length/vals.length*100),same:Math.max(...Array.from({length:7},(_,i)=>vals.filter(v=>v===i+1).length))/vals.length>=.9}};
 }
 function type(r){return r.axes.map((x,i)=>Math.abs(x.value-50)<=10?'X':x.value>50?AXES[i].left:AXES[i].right).join('');}
 function validateReport(r){
  if(!r||r.kind!=='everyday-mbti-report'||r.version!==VERSION||!modes[r.mode]||typeof r.relationship!=='boolean')throw Error('这不是当前版本的结果文件，请导入本工具导出的 JSON 文件。');
  const check=(arr,defs)=>Array.isArray(arr)&&arr.length===defs.length&&defs.every((d,i)=>arr[i]?.id===(Array.isArray(d)?d[0]:d.id)&&Number.isInteger(arr[i].value)&&arr[i].value>=0&&arr[i].value<=100);
  if(!check(r.axes,AXES)||!check(r.relation,r.relationship?REL:[])||!check(r.skills,r.relationship?SKILLS:[]))throw Error('结果数据不完整，或数值超出了允许范围。');
  const count=list(r.mode,r.relationship).length;if(r.count!==count)throw Error('题目数量与版本不符。');
  return {kind:r.kind,version:VERSION,id:`import-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,name:typeof r.name==='string'?r.name.slice(0,30):'导入的结果',date:typeof r.date==='string'&&!isNaN(Date.parse(r.date))?r.date:new Date().toISOString(),mode:r.mode,relationship:r.relationship,count,axes:r.axes.map((x,i)=>({id:x.id,value:x.value,facets:Array.isArray(x.facets)?AXES[i].groups.map(([name],j)=>({name,value:Number.isInteger(x.facets[j]?.value)&&x.facets[j].value>=0&&x.facets[j].value<=100?x.facets[j].value:null})):[]})),relation:r.relation.map(x=>({id:x.id,value:x.value})),skills:r.skills.map(x=>({id:x.id,value:x.value})),flags:Array.isArray(r.flags)?r.flags.filter(x=>typeof x==='string').map(x=>x.slice(0,300)).slice(0,3):[],quality:{neutral:Number.isInteger(r.quality?.neutral)&&r.quality.neutral>=0&&r.quality.neutral<=100?r.quality.neutral:0,same:r.quality?.same===true},imported:true};
 }
 function compare(a,b){if(!a.relationship||!b.relationship)throw Error('两个人都需要完成关系部分，才能对照日常相处偏好。');return REL.map((d,i)=>({def:d,a:a.relation[i].value,b:b.relation[i].value,gap:Math.abs(a.relation[i].value-b.relation[i].value)})).sort((x,y)=>y.gap-x.gap);}
 return {VERSION,modes,questions,list,valid,report,type,validateReport,compare,axes:AXES,rel:REL,skills:SKILLS,sources:SOURCES};
})();
if(typeof module!=='undefined')module.exports=AppCore;
