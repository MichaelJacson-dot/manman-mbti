/* Static pairing replaces server rooms; included in ui.js's closure. */
 let pairIntent=false,pendingInvite=null,pairLinkError='',staticDuo=null,staticInviteUrl='';
 const currentRoom=()=>null,refreshRoom=()=>{},scheduleRoomCheck=()=>{};
 try{if(state.staticInvite)pendingInvite=PairCodec.validate(state.staticInvite);}catch{state.staticInvite=null;}
 const eligibleReports=()=>reports().filter(r=>r.relationship);
 function chosenPairReport(){const rs=eligibleReports();return rs.find(r=>r.id===state.pairReport)||rs.find(r=>r.id===selectedReport?.id)||rs[rs.length-1]||null;}
 const pairConsent=()=>'<p class="tiny">链接包含匿名人格与相处偏好摘要，任何持有链接的人都能查看和转发，无法撤回。不含昵称、联系方式或逐题答案；不上传到数据库。网址及摘要可能被托管平台、浏览器和分享平台记录。</p>';
 function linkBox(url,label){return `<section class="panel"><h3>${label}</h3><label class="field" for="pair-share-link">长按也可复制完整链接</label><textarea id="pair-share-link" class="input pair-link" rows="3" readonly>${esc(url)}</textarea><div class="actions">${btn('复制链接','static-copy')}${btn('返回配对首页','static-reset','btn secondary')}</div><p class="tiny">请把复制的链接粘贴发送给对方。微信右上角分享的是当前页面，可能与上面的链接不同。</p>${pairConsent()}</section>`;}
 function reportPairBox(r){if(sharedReport||!state.profiles.some(p=>p.id===r.id))return '';return `<section class="panel pair-start-box"><h3>${pendingInvite?'对方的结果已带上':'看看两个人的相处偏好'}</h3>${r.relationship?`<p>${pendingInvite?'你已答完，生成双人报告后，把报告链接复制发回对方。':'把你的匿名结果编码成邀请链接，让另一位独立完成测试。'}</p>${btn(pendingInvite?'生成我们的双人报告':'生成邀请链接',pendingInvite?'static-finish':'static-invite','btn',`data-report="${esc(r.id)}"`)}${pairConsent()}`:`<p>人格题已经完成，补充 84 道相处题即可配对，前面的答案会保留。</p>${btn('补充相处题','pair-supplement','btn',`data-id="${esc(r.id)}"`)}`}</section>`;}
 function pairStartContent(){const unfinished=state.profiles.filter(p=>p.forPair&&!complete(p)).slice(-1)[0],base=state.profiles.filter(p=>complete(p)&&!p.relationship).slice(-1)[0];return `<section class="panel"><h3>${pendingInvite?'对方邀请你一起测试':'先准备你自己的结果'}</h3><p>${pendingInvite?'邀请中的匿名结果已带上，完成后即可生成双人报告。':'各自在自己的设备完成测试，结果通过链接传递，无需账号。'}</p><div class="actions">${unfinished?btn('继续上次的配对测试','resume','btn',`data-id="${esc(unfinished.id)}"`):base?btn('补充相处题','pair-supplement','btn',`data-id="${esc(base.id)}"`):btn('开始配对测试','pair-start')}</div><p class="tiny">快速版共 132 题：48 道人格题 + 84 道相处题，可暂停续答。</p></section>`;}
 function onlinePairPage(){
  const r=chosenPairReport(),rs=eligibleReports();let content='';
  if(pairLinkError)content=`<section class="panel" role="alert"><h3>这个链接暂时不能使用</h3><p>${esc(pairLinkError)}</p>${btn('取消链接，重新开始','static-reset')}</section>`;
  else if(staticDuo){const a=PairCodec.report(staticDuo[0],'发起者 A'),b=PairCodec.report(staticDuo[1],'参与者 B');content=`<div class="badge-line"><span class="tag">A · ${C.type(a)}</span><span class="tag">B · ${C.type(b)}</span></div>`+pairResult(a,b,true)+linkBox(PairCodec.link('duo',staticDuo),'把这份双人报告发回 A');}
  else if(staticInviteUrl)content=linkBox(staticInviteUrl,'第一步：把邀请链接发给 B')+'<div class="note">B 完成后会得到新的双人报告链接，需要由 B 复制发回给你。这里不会自动同步，也没有进度查询。</div>';
  else if(!r)content=pairStartContent();
  else content=`<section class="panel">${rs.length>1?`<label for="pair-own-report" class="field">使用哪份自己的结果</label><select id="pair-own-report" class="input">${rs.map(x=>`<option value="${esc(x.id)}" ${x.id===r.id?'selected':''}>${esc(x.name)} · ${C.type(x)}</option>`).join('')}</select>`:`<p>使用你的结果：<strong>${esc(r.name)} · ${C.type(r)}</strong></p>`}<div class="actions">${btn(pendingInvite?'生成我们的双人报告':'生成邀请链接',pendingInvite?'static-finish':'static-invite')}</div>${pairConsent()}</section>`;
  return `<div class="narrow"><div class="eyebrow">TWO PEOPLE, TWO LINKS</div><h1 class="page-title">两个人，一份相处对照。</h1><p class="sub">A 发邀请，B 完成测试，再把双人报告链接发回 A。</p>${pendingInvite&&!staticDuo&&!pairLinkError?`<div class="note">已收到 A 的匿名结果：${esc(C.type(PairCodec.report(pendingInvite,'A')))}。${btn('取消这次邀请','static-reset','inline-link')}</div>`:''}${content}<div class="note">报告比较自报偏好，不是恋爱成功率。编码可被修改，校验只检查格式和传输完整性，不能证明结果真实。</div><div class="actions">${btn('查看原来的本机双人对照','local-pair','inline-link')}</div></div>`;
 }
 function beginPairTest(){pairIntent=true;go('setup');}
 function supplementPair(pid){const p=state.profiles.find(x=>x.id===pid);if(!p||state.profiles.length>=MAX){toast('请先整理本机档案，再开始补题。');return;}const clone={...p,id:id(),relationship:true,answers:{...p.answers},forPair:true};delete clone.completedAt;state.profiles.push(clone);pairIntent=true;save();startResume(clone.id);}
 function usePairReport(reportId){return reportId?eligibleReports().find(x=>x.id===reportId):chosenPairReport();}
 function createStaticInvite(reportId){const r=usePairReport(reportId);if(!r){go('pair');return;}pendingInvite=null;state.staticInvite=null;staticDuo=null;pairLinkError='';staticInviteUrl=PairCodec.link('invite',PairCodec.summary(r));save();go('pair');}
 function finishStaticPair(reportId){const r=usePairReport(reportId);if(!pendingInvite||!r){go('pair');return;}staticDuo=[PairCodec.validate(pendingInvite),PairCodec.summary(r)];staticInviteUrl='';pendingInvite=null;state.staticInvite=null;save();history.replaceState(null,'',PairCodec.link('duo',staticDuo));go('pair');}
 function readPairInvite(){
  const u=new URL(location.href),params=u.searchParams,kinds=['invite','duo'].filter(k=>params.has(k));
  if(!kinds.length){if(u.hash.startsWith('#pair=')){pairLinkError='这是旧版服务器配对码，静态版无法读取。请使用新版生成的完整邀请链接。';view='pair';render();}return;}
  pairIntent=true;staticInviteUrl='';staticDuo=null;pairLinkError='';pendingInvite=null;state.staticInvite=null;
  try{
   if(kinds.length!==1||params.getAll(kinds[0]).length!==1||u.hash.startsWith('#result='))throw Error('链接中有重复或冲突的参数，请让对方重新复制。');
   if(kinds[0]==='invite'){pendingInvite=PairCodec.decode(params.get('invite'),'invite');state.staticInvite=pendingInvite;save();}
   else {staticDuo=PairCodec.decode(params.get('duo'),'duo');save();}
  }catch(err){pairLinkError=err.message;save();}
  sharedReport=false;view='pair';render();
 }
 document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-action]');if(!el)return;const a=el.dataset.action;
  if(a==='pair-start'){beginPairTest();return;}
  if(a==='pair-supplement'){supplementPair(el.dataset.id);return;}
  if(a==='static-invite'){try{createStaticInvite(el.dataset.report);}catch(err){toast(err.message);}return;}
  if(a==='static-finish'){try{finishStaticPair(el.dataset.report);}catch(err){toast(err.message);}return;}
  if(a==='static-reset'){pendingInvite=null;staticDuo=null;staticInviteUrl='';pairLinkError='';pairIntent=false;state.staticInvite=null;save();history.replaceState(null,'',AppShare.testLink());go('pair');return;}
  if(a==='static-copy'){const field=$('#pair-share-link');if(!field)return;field.focus();field.select();field.setSelectionRange(0,field.value.length);try{if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(field.value);else if(!document.execCommand('copy'))throw Error();toast('链接已复制，请粘贴发给对方。');}catch{toast('请长按上方链接，全选后复制。');}}
 });
 document.addEventListener('change',e=>{if(e.target.id==='pair-own-report'){state.pairReport=e.target.value;save();}});
