// 本地模拟。只接受已经审阅的 Surge 代码，不可传入第三方原始脚本。
async function testPdd(src,diag,mod){
const tests=[];
const check=(b,label)=>{if(!b)throw Error(label);tests.push(label)};
const host="https://m.pinduoduo.net", key="pdd_checkin_v1", initial={uid:"212",token:"private-fixture",couponTag:"private-tag",couponEntry:"private-entry",couponFrom:"home"};
const signed={result:{signIn:{signBtnStatus:1},point:42}};
const can={data:{sign_in:{seven_sign_item_list:[null,{today_item:true,status:0}]},userPoint:40}};
const active=(s=20)=>({result:{light_up_module:{activity_status:s,current_num:1,target_num:3}}});
async function simulate(seq=[],arg="coupon=true",opts={}){
const db=opts.db||{[key]:JSON.stringify(opts.init===undefined?initial:opts.init)}, sent=[],notice=[],logs=[],done=[];
const call=Function('$request','$response','$argument','$trigger','$persistentStore','$notification','console','$httpClient','$done','setTimeout',opts.diag?diag:src);
await new Promise((resolve,reject)=>{
call(opts.req,opts.res,arg,opts.trigger,{read:k=>db[k],write:(v,k)=>{db[k]=v;return true}},
 {post:(...a)=>{if(opts.failNote) throw Error();notice.push(a)}},{log:s=>logs.push(s)},
 {post:(o,cb)=>{sent.push(o);if(opts.change)db[key]=JSON.stringify({...initial,uid:"213"});
 const j=seq[sent.length-1];cb(j==="timeout"?"timeout":null,{status:j?.http||200},j==="html"?"<html>":JSON.stringify(j))}},
 r=>{done.push(r);resolve()},cb=>cb())
});
if (done.length!==1 || sent.length!==seq.length || notice.length>1)throw Error("calls "+JSON.stringify([seq.length,sent.length,done,notice]));
if(sent.some(x=>!x.url.startsWith(host+"/proxy/api/api/")||x["auto-redirect"]!==false||x["auto-cookie"]!==false||/start_task|end_task/.test(x.url)))throw Error("unsafe");
if(JSON.stringify([notice,done,logs]).includes("private-"))throw Error("leak");
return {sent,notice,db,logs,content:done[0]?.content||"",ret:done[0]};
}
let x=await simulate([can,{result:{}},signed,active()]);
check(x.sent[1].url.includes("manual_sign") && x.content.includes("40 → 42（+2）") && x.content.includes("1/3") && x.notice.length===1,"打卡积分变动和进度");
check(x.sent.slice(0,3).every(o=>!o.headers.ETag&&!o.body.includes("private-"))&&x.sent[3].headers.ETag===initial.couponTag&&JSON.parse(x.sent[3].body).encrypt_access_from===initial.couponEntry,"活动参数仅限查券");
const codes={20:"可点亮",21:"点亮中",22:"今日已点亮",23:"可点亮",24:"待兑换",25:"点亮失败",26:"已兑换",27:"已兑换",28:"需解锁",29:"需解锁",30:"版本不支持",40:"待领券",41:"补券中",99:"设备限制"};
for(const [status,label] of Object.entries(codes)){
x=await simulate([active(status)],"mode=coupon");
check(x.sent[0].url.includes("special-sale-coupon/index")&&x.content.includes(label)&&x.content.includes("1/3"),"状态 "+status)
}
x=await simulate([signed,{data:{data:{lightUpModule:{activityStatus:20,currentNum:3,targetNum:3}}}}]);
check(x.content.includes("今日已打卡")&&x.content.includes("已集满"),"驼峰字段和集满");
x=await simulate([{result:{signIn:{sevenSignItemList:[{isDraw:true,todayItem:true,status:0}]}}},active(22)]);
check(x.content.includes("抽奖")&&x.content.includes("已点亮"),"抽奖日");
x=await simulate([signed],"coupon=false");check(!x.content.includes("消费券"),"开关关闭");
x=await simulate([can,{success:false,error_msg:"已签到 private-secret"},active(24)]);check(x.content.includes("今日已打卡")&&x.content.includes("待兑换"),"重复签到");
x=await simulate([signed,"timeout"]);check(x.content.includes("今日已打卡")&&x.content.includes("网络请求失败"),"查券超时");
x=await simulate(["timeout",active(20)]);check(x.content.includes("网络请求失败")&&x.content.includes("可点亮"),"签到超时");
x=await simulate([signed,{http:401}]);check(!!x.db[key]&&x.content.includes("验证失败"),"消费券401不清登录");
x=await simulate([{error_code:40001}]);check(!x.db[key]&&x.content.includes("登录已失效"),"过期");
x=await simulate([{errorCode:54001}]);check(x.content.includes("验证"),"验证");
x=await simulate([{http:429}]);check(x.content.includes("频繁"),"限流");
x=await simulate([can],"coupon=true",{change:true});check(x.content.includes("已变更"),"切换账号");
x=await simulate([],"coupon=true",{init:null});check(x.content.includes("登录信息不完整"),"未登录");
x=await simulate([signed,"html"]);check(x.content.includes("JSON"),"非JSON");
x=await simulate([signed,{}]);check(x.content.includes("未返回"),"无模块");
x=await simulate([signed,active(99)],"coupon=true",{init:{uid:"212",token:"private-fixture"}});check(x.content.includes("更新入口"),"旧数据兼容");
x=await simulate([signed,active(24)],"",{trigger:"editor",req:{},res:{},failNote:true});check(x.content.includes("待兑换"),"编辑器+通知失败");
x=await simulate([],"capture=false&coupon=true",{diag:true});check(x.content.includes("capture 已关闭")&&x.content.includes("已有活动设备标记"),"离线检查");
const guard={url:host+"/",get headers(){throw Error("no access")}};
for(const flag of ["false","{{{capture}}}","no",""]){
 x=await simulate([],"capture="+flag+"&coupon=true",{req:guard});
 check(!x.notice.length&&!x.logs.length&&Object.keys(x.db).length===1,"关闭获取 "+flag);
}
const addr=host+"/xbrand_special_sale.html?access_from=home&encrypt_access_from=private-new%2Bentry";
const req={url:addr,headers:{Cookie:"pdd_user_id=212; PDDAccessToken=private-fixture; ETag=private-tag"}};
x=await simulate([],"capture= TRUE &coupon=true",{req});check(JSON.parse(x.db[key]).couponEntry==="private-new+entry"&&x.notice[0][2].includes("入口已更新"),"入口");
x=await simulate([],"capture=true&coupon=false",{req});check(JSON.parse(x.db[key]).couponEntry===initial.couponEntry,"入口关闭");
const receipt=(path,j,flag="true")=>simulate([],"observe="+flag,{req:{url:host+"/proxy/api/api/brand-sega/light-up/"+path+"?pdduid=212"},res:{status:200,body:JSON.stringify(j)}});
x=await receipt("start_task",{data:{data:{status:0,task_duration:4.2}}});check(x.notice[0][2].includes("5 秒")&&JSON.stringify(x.ret)==="{}","开始回执");
x=await receipt("end_task",{result:{status:"0",allSuccess:true,toast:"private-value"}});check(x.notice[0][2].includes("已集满")&&JSON.stringify(x.ret)==="{}","集满回执");
x=await receipt("end_task",{data:{data:{status:1}}});check(x.notice[0][2].includes("未确认"),"失败回执");
x=await receipt("end_task",{data:{status:null}});check(x.notice[0][2].includes("未确认"),"空状态");
x=await receipt("end_task",{data:{status:0}},"false");check(!x.notice.length,"关闭回执");
const rules=mod.split("\n").filter(x=>x.includes(" = type="));
const expected = ["^https://m\\.pinduoduo\\.net/","^https://api\\.pinduoduo\\.com/api/","^https://mobile\\.yangkeduo\\.com/"];
check(rules.length===8&&rules.slice(0,3).every((l,i)=>l.includes("type=http-request,pattern="+expected[i]+",script-path="))&&
  mod.split("[MITM]")[1].split("#")[0].trim()==="hostname = %APPEND% m.pinduoduo.net, api.pinduoduo.com, mobile.yangkeduo.com","旧范围一致");
check(rules.every(l=>/script-path=https:\/\/raw\.githubusercontent\.com\/Patato-H\/rules\/main\/Surge\/pdddk(?:-status)?\.js,script-update-interval=21600,/.test(l)),"固定发布渠道与刷新间隔");
check(!/\beval\s*\(|\bFunction\s*\(/.test(src),"运行时无动态执行");
check(mod.includes('cronexp="{{{cron_time}}}"')&&mod.includes("18 8 * * *,capture:false,coupon:true"),"参数与定时");
const re=new RegExp(rules[6].split("pattern=")[1].split(",script-path=")[0]);
check(re.test(host+"/proxy/api/api/brand-sega/light-up/end_task?pdduid=212")&&!re.test(host+"/proxy/api/api/brand-sega/light-up/end_task_evil"),"回执匹配");

const view=(j,db={},arg="observe=true")=>simulate([],arg,{db,req:{url:host+"/proxy/api/api/brand-sega/special-sale-coupon/index?pdduid=212"},res:{status:200,body:JSON.stringify(j)}});
const db={};
x=await view(active(22),db);check(x.notice[0][2].includes("已点亮")&&x.notice[0][2].includes("1/3")&&JSON.stringify(x.ret)==="{}","活动页进度");
x=await view(active(22),db);check(!x.notice.length,"相同活动去重");
x=await view(active(24),db);check(x.notice[0][2].includes("待兑换"),"进度变化提醒");
x=await view(active(24),{},"observe=false");check(!x.notice.length&&!Object.keys(x.db).length,"关闭时不记录进度");
x=await view({result:{}});check(!x.notice.length,"无活动无提示");
x=await simulate([{result:{signIn:{signBtnStatus:""}}}],"coupon=false");check(x.content.includes("暂未确认"),"异常值不提交");
check(re.test(host+"/proxy/api/api/brand-sega/special-sale-coupon/index?pdduid=212"),"活动页回执规则");

const bridge=Function('$persistentStore','$notification','$httpClient','$trigger','$request','$response','$argument',
 src.slice(0,src.lastIndexOf("\nrun().catch"))+"\nreturn { $task, $prefs, $notify };");
const slots={}, output=[];
const { $task,$prefs,$notify } = bridge({read:k=>slots[k],write:(v,k)=>{slots[k]=v;return true}},
 {post:(...m)=>output.push(m)}, {post:(o,cb)=>cb(null,{status:202,headers:{test:"ok"}},"body")});
$prefs.setValueForKey("record","pdd_qx_state_v1");
check(slots[key]==="record"&&$prefs.valueForKey("pdd_qx_state_v1")==="record","旧存储键映射");
let denied=false;
try {$prefs.valueForKey("other_project")}catch(_){denied=true}
check(denied,"隔离无关键");
$notify("测试","标题","结果",{url:"https://example.invalid/"});
check(output.length===1&&output[0].length===3&&output[0][2]==="结果","通知兼容");
const url=host+"/proxy/api/api/brand-burberry/bybt_point/index?pdduid=212";
const response=await $task.fetch({method:"POST",url});
check(response.statusCode===202&&response.headers.test==="ok"&&response.body==="body","HTTP 响应兼容");
for(const bad of [{method:"GET",url},{method:"POST",url:url.replace("m.pinduoduo.net","example.invalid")},{method:"POST",url:url+"&foo=1"},{method:"POST",url:url.replace("/index?","/other?")}]){
 let denied=false;
 try {await $task.fetch(bad)}catch(_){denied=true}
 check(denied,"拒绝范围外的请求");
}
return tests
}
if (typeof module !== 'undefined') module.exports = testPdd;
