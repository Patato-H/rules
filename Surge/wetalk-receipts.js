// WeTalk v1.2.0 · 仅统计 App 实际返回的成功结果，绝不发起请求
(function(){
  const ns='personal_checkin_wetalk_';
  const arg=typeof $argument==='string'?$argument:'';
  const part=k=>arg.split('&').find(p=>p.startsWith(k+'='))?.slice(k.length+1);
  const read=k=>$persistentStore.read(ns+k);
  const put=(k,v)=>$persistentStore.write(v,ns+k);
  try{
    if(typeof $response==='undefined'||!$response||Number($response.status)!==200)return;
    const video=arg==='receipt';
    if(!video&&!(part('capture')==='true'&&part('invite')==='AUTO'))return;
    const obj=JSON.parse($response.body||'{}');
    if(obj.retcode!==0||obj.success===false)return;
    const r=obj.result||obj;
    if(video){
      const amount=r.bonus??r.videobonus;
      if(!/^\d{1,8}(?:\.\d{1,8})?$/.test(String(amount))||Number(amount)<=0)return;
      const day=new Date().toDateString();
      let rec=JSON.parse(read('receipts12')||'null');
      if(!rec||rec.day!==day)rec={day,count:0,total:0,ids:[]};
      const id=typeof $request==='undefined'?'':String($request?.id||'');
      if(id&&rec.ids.includes(id))return;
      if(id)rec.ids=rec.ids.slice(-23).concat(id);
      rec.count+=1;
      rec.total=Number((rec.total+Number(amount)).toFixed(8));
      if(put('receipts12',JSON.stringify(rec)))console.log('[WeTalk] App 视频奖励已记录，+'+amount+' Coins');
    }else{
      const code=String(r.inviteCode||'').trim(),slot=part('slot');
      if(!/^[1-5]$/.test(slot)||!/^[a-zA-Z0-9_-]{1,48}$/.test(code))return;
      const data=JSON.stringify({code,slot});
      if(data!==read('inviter12')&&put('inviter12',data)){
        try{$notification.post('WeTalk','已保存邀请来源','自动回填仅用于其他可绑定的账号，来源为账号 '+slot+'。')}catch(_){}
      }
    }
  }catch(_){console.log('[WeTalk] 未记录本次响应，已原样放行。')}
  finally{$done({})}
})();