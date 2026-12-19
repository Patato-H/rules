// Surge iOS 6 · 个人签到适配器 v1.0.0
// 上游 TG@ZenMoFiShi · https://github.com/ZenmoFeiShi/Qx
// 不包含原作者脚本。仅从固定提交读取并验证 SHA-256，保存在本机。
// 仅用于本人账号。通知和日志不记录请求内容、登录参数或原始响应。
(function(){
const cfg={
  "id": "lbx",
  "name": "老百姓大药房",
  "hint": "进入老百姓大药房小程序，手动签到一次",
  "file": "LKXDYF.js",
  "home": "https://mall.lbxcn.com/mall/scc-point-member/crm-api/bonus/",
  "allowed": [
    "sign-in"
  ],
  "pattern": "^https://mall\\.lbxcn\\.com/mall/scc-point-member/crm-api/bonus/sign-in",
  "urls": [
    "mall.lbxcn.com"
  ],
  "desc": "小程序签到、连续天数和积分。首次需要实际签到一次。",
  "time": "1 0 * * *",
  "label": "每天 00:01",
  "hash": "4e96ef4726016098e4af9a9a700a38ce5806b137d530d40c4390072cfd966ac9"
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
  if(hook){
    if($request.method!=='POST'||!/^https:\/\/mall\.lbxcn\.com\/mall\/scc-point-member\/crm-api\/bonus\/sign-in(?:\?|$)/.test($request.url))return finish();
  }else{
    if(!pref.valueForKey('lbx_signin_data'))return finish(need());
    step('提交签到');
    sent=true;
  }
  let message='';
  function notify(title,sub,body){
    if(hook){message='签到参数已保存，请将 capture 改回 false。';return}
    if(title==='老百姓大药房签到成功'){
      sent=false;
      message=/^已签到(?:\d+|未知)天，获得积分：(?:\d+(?:\.\d+)?|未知)$/.test(body)?'签到成功，'+body:'签到成功'
    }else if(/已签|重复签/.test(body||'')){sent=false;message='今日已签到'}
    else if(/登录|失效|过期|token/i.test(body||''))message='请在小程序中重新登录，再手动签到一次以更新参数。';
    else message='未确认签到结果，请在小程序检查登录状态和签到记录。'
  }
  await new Promise((resolve,reject)=>{
    try{upstream(src,null,'',notify,()=>{finish(message||'未收到签到结果');resolve()})}
    catch(e){reject(e)}
  })
}
async function main(){
  if(hook){
    if(arg!=='capture=true')return finish();
    if(!new RegExp(cfg.pattern).test($request.url||''))return finish();
    
  } else log(editor?'编辑器运行':timed?'定时运行':'手动运行');
  const src=await source();
  step(hook?'更新本机登录信息':'读取本机登录信息');
  await run(src)
}
main().catch(e=>finish(phase+'未完成。'+describe(e)+(sent?'。请求已发出，请先核对应用内记录。':'')));
})();
