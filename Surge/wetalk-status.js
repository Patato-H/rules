// WeTalk v1.2.0 · 独立只读诊断。不请求网络，不执行签到，不操作邀请。
(function(){
const ns='personal_checkin_wetalk_';
const pref={valueForKey:k=>$persistentStore.read(ns+k)};
const arg=typeof $argument==='string'?$argument.trim():'';
function finish(msg){
  console.log(msg);
  try{$notification.post('WeTalk 检查状态','',msg)}catch(_){}
  $done({title:'WeTalk 检查状态',content:msg})
}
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
function clock(t){
  const date=new Date(t);
  return Number.isFinite(t)&&Number.isFinite(date.getTime())?date.toLocaleString():'未知';
}
function diagnose(){
  const h=last();
  const setting={on:'已开启',off:'已关闭',invalid:'值无效',unknown:'编辑器未传入模块参数'}[toggle];
  const messages=['WeTalk v1.2.0','capture '+setting];
  let record=false;
  try{
    const slot=arg.split('&').find(x=>x.startsWith('slot='))?.slice(5)||'1';
    const saved=['1','2','3','4','5'].filter(n=>pref.valueForKey(n==='1'?'member':'member_slot_'+n));
    record=saved.includes(slot);
    messages.push('当前账号位置 '+(/^[1-5]$/.test(slot)?slot:'未知')+'，已保存位置 '+(saved.join('、')||'无'));
    const video=JSON.parse(pref.valueForKey('receipts12')||'null');
    if(video?.day===new Date().toDateString()&&Number.isFinite(video.count)&&Number.isFinite(video.total))messages.push('本机今日记录视频奖励 '+video.count+' 次，+'+video.total+' Coins');
    messages.push(record?'本机已有记录，有效性未验证':'本机暂无登录记录');
  }catch(_){messages.push('本机存储不可读')}
  if(labels[h.code]&&Object.prototype.hasOwnProperty.call(labels,h.code)){
    messages.push('上次处理 '+clock(h.time),labels[h.code]);
    if(h.saved&&h.code!=='ok')messages.push('上次保存 '+clock(h.saved))
  }else messages.push('新版尚未收到已开启获取的匹配请求');
  if(toggle==='invalid')messages.push('capture 仅填写 true 或 false');
  else if(toggle==='unknown')messages.push('请在脚本列表运行「WeTalk-检查状态」查看实际参数');
  else if(toggle==='off'&&!record)messages.push('尚未开启获取');
  if(record)messages.push('可关闭 capture。检查状态不会验证账号或执行签到。');
  return finish(messages.join('\n'))
}
diagnose();
})();
