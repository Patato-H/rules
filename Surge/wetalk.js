// Surge iOS 6 · 个人签到适配器 v1.2.0
// 上游 TG@ZenMoFiShi · https://github.com/ZenmoFeiShi/Qx
// 不包含原作者脚本。仅从固定提交读取并验证 SHA-256，保存在本机。
// 仅用于本人账号。通知和日志不记录请求内容、登录参数或原始响应。
(function(){
const cfg={
  "id": "wetalk",
  "name": "WeTalk",
  "hint": "进入 WeTalk「我的」，等待余额加载",
  "file": "wetalk.js",
  "home": "https://api.wetalkapp.com/app/",
  "allowed": [
    "queryBalanceAndBonus",
    "checkIn",
    "setInviter"
  ],
  "pattern": "^https://api\\.wetalkapp\\.com/app/(queryBalanceAndBonus|getProfile|getInviteCode|queryInviteInfo)",
  "urls": [
    "api.wetalkapp.com"
  ],
  "desc": "签到、余额和可选的邀请绑定。视频需自行观看。",
  "time": "55 8 * * *",
  "label": "每天 08:55",
  "hash": "2b7d3dd57dbe3a7fb3e1b886e4992603ff794b27a992aab0d282a29c438a2dcb"
};
const url='https://raw.githubusercontent.com/ZenmoFeiShi/Qx/2d74749ffced46f25196dafe82f0568abadff48f/'+cfg.file;
const ns='personal_checkin_'+cfg.id+'_';
const arg=typeof $argument==='string'?$argument.trim():'';
const editor=typeof $trigger!=='undefined' && $trigger==='editor';
const hook=!editor && typeof $request!=='undefined' && !!$request;
const timed=!editor && (arg.startsWith('cron&') || (typeof $cronexp==='string' && !!$cronexp));
const log=x=>console.log('['+cfg.name+' v1.2.0] '+x);
let ended=false, phase='准备', sent=false;
function finish(msg,quiet=false) {
  if(ended)return;
  ended=true;
  if(msg) {
    log(msg);
    if(!quiet)try{$notification.post(cfg.name+'签到','',msg)}catch(_){log('系统通知不可用')}
  }
  $done(hook?{}:{title:cfg.name+'签到',content:msg||'已结束'});
}
function step(text){phase=text;if(!hook)log(text)}
function bad(label){const e=new Error(label);e.safe=label;throw e}
function digit(v){return typeof v==='number'&&isFinite(v)||typeof v==='string'&&/^-?\d{1,12}(\.\d{1,8})?$/.test(v)?String(v):'—'}
function need(){return '未读取到有效登录信息。将 capture 改为 true，'+cfg.hint+'，成功后改回 false。'}
const pref={
  valueForKey:k=>$persistentStore.read(ns+k),
  setValueForKey:(value,k)=>{if(!$persistentStore.write(String(value),ns+k))bad('本机存储写入失败');return true}
};
// 诊断只记录状态码和时间，不保存网址、请求头、参数值或响应内容。
const statusKey='health_110';
const field=arg.split('&').find(s=>s.startsWith('capture='));
const toggle=field===undefined?'unknown':field==='capture=true'?'on':field==='capture=false'?'off':'invalid';
function last() {
  try { return JSON.parse(pref.valueForKey(statusKey)||'{}')||{} } catch(_){ return {} }
}
const labels={
  started:'请求已匹配，尚无处理结果',
  incomplete:'请求已匹配，登录信息不完整，未覆盖已保存记录',
  ok:'已保存登录信息',
  source:'原脚本加载失败，请检查 GitHub 连接或校验提示',
  storage:'本机保存失败',
  error:'处理未完成，请查看脚本日志',
  config:'参数未生效，请检查 capture 的值'
};
function mark(code){
  const old=last(), now=Date.now();
  const next={code,time:now,saved:code==='ok'?now:old.saved,alert:old.alert||0};
  const alert=code==='incomplete'&&now-next.alert>120000&&(!next.saved||now-next.saved>120000);
  if(alert)next.alert=now;
  try {pref.setValueForKey(JSON.stringify(next),statusKey)} catch(_){log('诊断记录写入失败')}
  return alert
}
function request(method,opt){
  return new Promise((resolve,reject)=>{
    $httpClient[method](Object.assign({},opt,{'auto-cookie':false,'auto-redirect':false}),(err,r,data)=>{
      if(err||!r){const e=new Error();e.safe='网络连接失败或请求超时';reject(e);return}
      resolve({statusCode:Number(r.status),body:typeof data==='string'?data:''})
    })
  })
}
function sha256(s) {
  const bytes = unescape(encodeURIComponent(s));
  const n=bytes.length, w=new Int32Array(64), h=[], k=[];
  for(let p=2; k.length<64; p++){
    let prime=true;
    for(let q=2;q*q<=p;q++) if(p%q===0){prime=false;break}
    if(!prime) continue;
    if(h.length<8) h.push(Math.sqrt(p)*4294967296|0);
    k.push(Math.cbrt(p)*4294967296|0);
  }
  const r=(x,n)=>(x>>>n)|(x<<(32-n));
  const size=Math.ceil((n+9)/64)*64;
  for(let i=0;i<size;i+=64){
    w.fill(0);
    for(let j=0;j<64;j++){
      const a=i+j, v=a<n?bytes.charCodeAt(a):a===n?128:0;
      w[j>>2]|=v<<(24-8*(j%4));
    }
    if(i+64===size) w[15]=n*8;
    let [a,b,c,d,e,f,g,z]=h;
    for(let j=0;j<64;j++){
      if(j>=16){
        const x=w[j-15],y=w[j-2];
        w[j]=w[j-16]+(r(x,7)^r(x,18)^(x>>>3))+w[j-7]+(r(y,17)^r(y,19)^(y>>>10));
      }
      const t=z+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+k[j]+w[j];
      const u=(r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c));
      z=g;g=f;f=e;e=d+t|0;d=c;c=b;b=a;a=t+u|0;
    }
    [a,b,c,d,e,f,g,z].forEach((x,j)=>h[j]=h[j]+x|0);
  }
  return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
}
async function source(){
  const cache='source_'+cfg.hash.slice(0,16);
  let data=pref.valueForKey(cache);
  const valid=t=>typeof t==='string'&&t.length>500&&t.length<150000&&sha256(t)===cfg.hash;
  if(valid(data))return data;
  step('首次载入原作者脚本');
  const res=await request('get',{url,timeout:hook?6:14});
  if(res.statusCode!==200)bad('原脚本下载失败，HTTP '+res.statusCode+'。请检查 GitHub 连接。');
  data=res.body.replace(/\r\n/g,'\n');
  if(!valid(data))bad('原脚本完整性校验未通过，已停止');
  pref.setValueForKey(data,cache);
  return data
}
const mutations=new Set();
let lastServiceError='';
const task={async fetch(o){
  if(hook||typeof o.url!=='string'||!o.url.startsWith(cfg.home))bad('请求范围不符');
  const action=o.url.slice(cfg.home.length).split('?')[0];
  if(!cfg.allowed.includes(action))bad('未授权操作');
  if(['cmk-center/sign/takePartInSign','setInviter','checkIn','customer.clickSignIn','sign-in'].includes(action)){
    if(mutations.has(action))bad('已提交，停止重复请求');
    mutations.add(action)
  }
  const method=String(o.method||'GET').toLowerCase();
  if(!['get','post'].includes(method))bad('不支持的请求类型');
  const headers={};
  for(const k of Object.keys(o.headers||{})){
    if(!/^(?:host|connection|content-length|transfer-encoding|proxy-authorization|accept-encoding|:.*)$/i.test(k))headers[k]=o.headers[k];
  }
  const opt={url:o.url,headers,timeout:10};
  const policy=param('policy')||'AUTO';
  if(policy!=='AUTO')opt.policy=policy;
  if(method==='post')opt.body=o.body||'';
  let r;
  try{r=await request(method,opt)}catch(e){lastServiceError='网络连接失败或请求超时';throw e}
  log('HTTP '+r.statusCode);
  if([401,403].includes(r.statusCode)){
    lastServiceError='请在应用内重新登录或完成验证，再更新登录信息';
    bad(lastServiceError)
  }
  if(r.statusCode<200||r.statusCode>=300)bad('服务响应 HTTP '+r.statusCode);
  return r
}};
function upstream(src,end,extra,notify=()=>{},complete=()=>{}){
  const cut=end?src.indexOf(end):src.length;
  if(cut<1)bad('上游脚本结构不匹配');
  const factory=Function('$prefs','$task','$notify','$done','$request','$response','console','exports','module','define',src.slice(0,cut)+'\n'+extra);
  return factory.call({},pref,task,notify,complete,hook?$request:undefined,
    hook&&typeof $response!=='undefined'?$response:undefined,{log:()=>{},warn:()=>{},error:()=>{}},undefined,undefined,undefined);
}
function describe(e){
  if(e&&e.safe)return e.safe;
  if(lastServiceError)return lastServiceError;
  if(/登录|授权|token|expired/i.test(String(e&&e.message||'')))return '请在应用内登录后重新获取登录信息';
  const code=digit(e&&e.code);
  return code==='—'?'未能确认结果，请在应用内查看':'业务码 '+code+'，请在应用内查看';
}
async function run(src){
  const f=upstream(src,'async function wtBalance(', 'return {parse:wtCapture, id:wtAccountId, request:wtRequest};');
  const key=member(slot);
  if(hook){
    const raw=f.parse($request);
    if(!raw.callpin||!raw.uniquedeviceid||!raw.email){
      const alert=mark('incomplete');
      return finish(labels.incomplete, !alert);
    }
    const old=JSON.parse(pref.valueForKey(key)||'null');
    const headers={};
    for(const [k,v] of Object.entries($request.headers||{})){
      if(!/^(?:cookie|host|content-length|connection|proxy-authorization|:.*)$/i.test(k))headers[k]=v;
    }
    const a={raw,headers};
    if(old?.raw&&f.id(old.raw)!==f.id(raw)){
      const prior=JSON.parse(pref.valueForKey('inviter12')||'null');
      if(prior?.slot===slot)pref.setValueForKey('','inviter12')
    }
    if(JSON.stringify(old)!==JSON.stringify(a))pref.setValueForKey(JSON.stringify(a),key);
    mark('ok');
    const last=Number(pref.valueForKey('notice')||0);
    if(!old?.raw||f.id(old.raw)!==f.id(raw)||Date.now()-last>60000){
      pref.setValueForKey(Date.now(),'notice');
      return finish('账号 '+slot+' 已保存，请将 capture 改回 false。')
    }
    return finish('本机登录信息已确认，重复通知已省略。',true)
  }
  return runAccounts(f)
}
const param=name=>arg.split('&').find(p=>p.startsWith(name+'='))?.slice(name.length+1);
const slot=param('slot')||'1';
const member=n=>String(n)==='1'?'member':'member_slot_'+n;
const selected=()=>param('all')==='true'?['1','2','3','4','5']:[slot];
const enabled=x=>[true,1,'1','true'].includes(x);
const negative=x=>[false,0,'0','false'].includes(x);
function why(value,fallback){
  const s=String(value||'');
  if(/已签|已完成签到|already.*check/i.test(s))return '今日已签到';
  if(/明天|明日|tomorrow/i.test(s))return '请明日再试';
  if(/上限|次数已用|limit/i.test(s))return '今日次数已达上限';
  if(/稍后|间隔|频繁|later|wait/i.test(s))return '请稍后再试';
  if(/验证|verify/i.test(s))return '请在 App 内完成验证';
  if(/登录|login/i.test(s))return '请在 App 内重新登录';
  return fallback
}
function receipts(){
  let r;
  try{r=JSON.parse(pref.valueForKey('receipts12')||'null')}catch(_){}
  return r?.day===new Date().toDateString()?'本机今日记录视频奖励 '+digit(r.count)+' 次，+'+digit(r.total)+' Coins':'本机今日暂无视频到账记录'
}
async function runAccounts(f){
  const results=[],seen=new Set();
  const submittedBy=param('invite')||'OFF';
  const route=param('policy')||'AUTO';
  for(const n of selected()){
    const key=member(n),raw=pref.valueForKey(key);
    if(!raw)continue;
    const report=[];
    try{
      const a=JSON.parse(raw);
      if(!a?.raw?.callpin)bad('登录记录不完整');
      const id=f.id(a.raw);
      if(seen.has(id)){results.push('账号 '+n+' 与前面重复，已跳过');continue}
      seen.add(id);
      if(seen.size>1)await new Promise(ok=>setTimeout(ok,3000));
      mutations.clear();lastServiceError='';sent=false;
      const same=()=>pref.valueForKey(key)===raw;
      const call=async action=>f.request(a,action);
      step('账号 '+n+' 查询余额和签到状态');
      const info=await call('queryBalanceAndBonus');
      if(!info||typeof info!=='object')bad('未返回账户状态');
      const initial=digit(info.balance);
      report.push('签到前 '+initial+' Coins');
      if(enabled(info.isallowcheckin)){
        if(!same())bad('账号已切换');
        step('账号 '+n+' 提交签到');
        try{
          const res=await call('checkIn');
          const reward=digit(res?.bonus??res?.checkinbonus??info.checkinbonus);
          report.push('签到成功'+(reward==='—'?'':'，+'+reward+' Coins'))
        }catch(e){report.push('签到未确认，'+describe(e))}
      }else report.push(why(info.notallowcheckinreason,negative(info.isallowcheckin)?'当前不可签到':'未返回签到状态'));
      let code=submittedBy;
      if(code==='AUTO'){
        const saved=JSON.parse(pref.valueForKey('inviter12')||'null');
        code='';
        if(!saved?.code)report.push('尚未保存邀请来源');
        else if(saved.slot===n)report.push('邀请来源账号，跳过自绑');
        else{
          const owner=JSON.parse(pref.valueForKey(member(saved.slot))||'null');
          if(!owner?.raw||f.id(owner.raw)===id)report.push('无法区分邀请来源，未绑定');
          else code=saved.code
        }
      }
      if(code&&code!=='OFF'){
        if(!/^[a-zA-Z0-9_-]{1,48}$/.test(code))report.push('邀请码格式无效');
        else if(!enabled(info.canSetInviter))report.push('已绑定或不可绑定');
        else if(!same())report.push('账号已切换，未绑定');
        else{
          const lock='binding_'+id;
          if(pref.valueForKey(lock))report.push('邀请已提交过，跳过重复绑定');
          else {
            pref.setValueForKey('pending',lock);
            try{
              await f.request(a,'setInviter',{inviteCode:code});
              pref.setValueForKey('ok',lock);
              report.push('邀请已绑定')
            }catch(e){
              if(digit(e?.code)!=='—')pref.setValueForKey('',lock);
              report.push('邀请绑定未确认，'+describe(e))
            }
          }
        }
      }
      let current=info;
      step('账号 '+n+' 复查余额');
      try{
        const update=await call('queryBalanceAndBonus');
        if(!update||typeof update!=='object')bad('复查无响应');
        current=update;
        const balance=digit(current.balance);
        if(balance==='—')report.push('暂未查到最新余额');
        else{
          const delta=Number(balance)-Number(initial);
          const change=Number.isFinite(delta)?'（'+(delta>=0?'+':'')+delta.toFixed(4)+'）':'';
          report.push('最新余额 '+balance+' Coins'+change);
        }
      }catch(_){report.push('余额复查失败，未计算差额')}
      if(enabled(current.isallowvideobonus)){
        const each=digit(current.videobonus);
        report.push('视频可观看'+(each==='—'?'':'，每次 '+each+' Coins'))
      }else if(negative(current.isallowvideobonus))report.push('视频 · '+why(current.notallowvideobonusreason,'暂不可领取'));
    }catch(e){report.push('未完成，'+describe(e))}
    results.push('账号 '+n+'\n'+report.join('\n'))
  }
  if(!results.length)return finish(need());
  finish(results.join('\n\n')+'\n\n'+receipts()+'\n线路设置 '+(route==='AUTO'?'跟随 Surge':'指定策略'))
}
async function main(){
  if(!/^[1-5]$/.test(slot))return finish('账号位置 slot 请填 1 到 5');
  if(hook){
    if(toggle!=='on'){
      if(toggle==='invalid')mark('config');
      return finish()
    }
    if(!new RegExp(cfg.pattern).test($request.url||''))return finish();
    mark('started');
  } else log(editor?'编辑器运行':timed?'定时运行':'手动运行');
  if(!hook&&!selected().some(n=>pref.valueForKey(member(n))))return finish('本机暂无登录记录，请在脚本列表运行「WeTalk-检查状态」。');
  const src=await source();
  step(hook?'更新本机登录信息':'读取本机登录信息');
  await run(src)
}
main().catch(e=>{
  if(hook)mark(e&&e.safe==='本机存储写入失败'?'storage':phase==='首次载入原作者脚本'?'source':'error');
  finish(phase+'未完成。'+describe(e)+(sent?'。请求已发出，请先核对应用内记录。':''))
});
})();
