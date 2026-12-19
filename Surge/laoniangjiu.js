// Surge iOS 6 · 个人签到适配器 v1.0.0
// 上游 TG@ZenMoFiShi · https://github.com/ZenmoFeiShi/Qx
// 不包含原作者脚本。仅从固定提交读取并验证 SHA-256，保存在本机。
// 仅用于本人账号。通知和日志不记录请求内容、登录参数或原始响应。
(function(){
const cfg={
  "id": "laoniangjiu",
  "name": "老娘舅",
  "hint": "打开老娘舅中式快餐微信小程序首页和签到页",
  "file": "laoniangjiu.js",
  "home": "https://webapi.qmai.cn/web/",
  "allowed": [
    "cmk-center/sign/userSignStatistics",
    "cmk-center/sign/takePartInSign",
    "catering/crm/points-info",
    "mall-apiserver/integral/user/points-info",
    "mall-apiserver/integral/item/goods"
  ],
  "pattern": "^https://(?:webapi|qmwebapi)\\.qmai\\.cn/web/.*",
  "urls": [
    "webapi.qmai.cn",
    "qmwebapi.qmai.cn"
  ],
  "desc": "每两小时第 10 分检查，北京时间 06:00 前仅查询。手动运行可直接签到。积分商城仅查不兑换。",
  "time": "10 */2 * * *",
  "label": "每个偶数小时的第 10 分钟",
  "hash": "4e3d3b2fa7d30052c7188e9618c4592aa71a69fdefdbf5872767b7dd3b28d796"
};
const url='https://raw.githubusercontent.com/ZenmoFeiShi/Qx/2d74749ffced46f25196dafe82f0568abadff48f/'+cfg.file;
const ns='personal_checkin_'+cfg.id+'_';
const arg=typeof $argument==='string'?$argument.trim():'';
const editor=typeof $trigger!=='undefined' && $trigger==='editor';
const hook=!editor && typeof $request!=='undefined' && !!$request;
const timed=!editor && (arg.startsWith('cron&') || (typeof $cronexp==='string' && !!$cronexp));
const log=x=>console.log('['+cfg.name+' v1.0.0] '+x);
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
  let saved=false;
  const f=upstream(src,'async function lnjTask()', 'return {load:lnjLoad,save:lnjSave,req:lnjCaptureRequest,res:lnjCaptureLogin,post:lnjPost,ok:lnjOk,auth:lnjAuthError,goods:lnjGetGoods,items:lnjRedeemable};',()=>{saved=true});
  if(hook){
    if(typeof $response!=='undefined'&&$response)f.res();else f.req();
    if(saved)return finish('老娘舅登录信息已保存，请将 capture 改回 false。');
    return finish()
  }
  const s=f.load();
  if(!s.token)return finish(need());
  const now=new Date(Date.now()+8*3600000),day=now.toISOString().slice(0,10);
  const check=async(path,body)=>{
    const r=await f.post(s,path,body);
    if(f.auth(r))bad('登录已过期，请重新获取');
    if(!f.ok(r))bad('服务未确认，业务码 '+digit(r?.code));
    return r.data||{}
  };
  step('查询签到状态');
  const info={activityId:s.activityId,appid:s.appid};
  const query=()=>check('/cmk-center/sign/userSignStatistics',info);
  let stats=await query();
  if(timed&&now.getUTCHours()<6)return finish('夜间检查完成，北京时间 06:00 后签到。',true);
  let out=[];
  if(Number(stats.signStatus)===1){
    if(timed&&s.lastNotifyDate===day)return finish('今日已签到',true);
    out.push('今日已签到')
  }else if(stats.signStatus!=null&&Number(stats.signStatus)===0){
    if(f.load().token!==s.token)bad('账号已切换');
    step('提交签到');sent=true;
    const data=await check('/cmk-center/sign/takePartInSign',{...info,storeId:String(s.storeId),timestamp:String(Date.now()),v:1,version:1});
    sent=false;
    const points=(data.rewardDetailList||[]).filter(r=>r&&(Number(r.rewardType)===2||/积分/.test(r.rewardName))).reduce((n,r)=>n+(Number(r.sendNum)||0),0);
    out.push('签到成功'+(points?'，+'+points+' 积分':''));
    try{stats=await query()}catch(_){out.push('暂未取得最新连续天数')}
  }else return finish('未返回明确的签到状态，请在小程序内查看。');
  if(stats.signDays!=null)out.push('连续签到 '+digit(stats.signDays)+' 天');
  step('查询积分和可兑换商品');
  let points=null;
  for(const path of ['/catering/crm/points-info','/mall-apiserver/integral/user/points-info']){
    try{
      const data=await check(path,{appid:s.appid});
      if(digit(data.totalPoints)!=='—'){points=Number(data.totalPoints);break}
    }catch(_){}
  }
  if(points!==null){
    out.push('当前积分 '+points);
    try{
      const rows=f.items(await f.goods(s,s.shopId),points);
      out.push('可兑换商品 '+rows.length+' 件');
      for(const row of rows.slice(0,3))out.push(String(row.goodsName||'商品').replace(/[\r\n]/g,' ').slice(0,20)+' · '+digit(row.pointsPrice)+' 分')
    }catch(_){out.push('积分商城未返回结果')}
  }else out.push('未查询到当前积分');
  const current=f.load();
  if(current.token===s.token){current.lastNotifyDate=day;f.save(current)}
  finish(out.join('\n'))
}
async function main(){
  if(hook){
    if(arg!=='capture=true')return finish();
    if(!new RegExp(cfg.pattern).test($request.url||''))return finish();
    const h=$request.headers||{}; const ref=h[Object.keys(h).find(k=>k.toLowerCase()==="referer")]; if(!String(ref||"").startsWith("https://servicewechat.com/wx6970ed1a10abf76e/"))return finish();
  } else log(editor?'编辑器运行':timed?'定时运行':'手动运行');
  const src=await source();
  step(hook?'更新本机登录信息':'读取本机登录信息');
  await run(src)
}
main().catch(e=>finish(phase+'未完成。'+describe(e)+(sent?'。请求已发出，请先核对应用内记录。':'')));
})();
