// 拼多多 QX → Surge 发布辅助工具。只处理数据，不运行上游代码，不访问网络。
// 输入 current 是仓库中的 Surge/pdddk.js。
// previous、latest 为 {commit,script,snippet}，后两项是 GitHub 的 {sha,content}。
// 按 qxData.commit 读取旧版，按上游 main 的同一固定提交读取新版。
// 先检查整个差异。未识别的改动必须单独适配，不能用新版本代替 previous。
// 发布前先调用同目录 pdddk-sync.test.js，确认通过后再更新一个脚本文件。
function prepare(current, previous, latest) {
  const assert = (ok,msg) => { if (!ok) throw Error(msg); };
  const hash = /^[a-f0-9]{40}$/;
  function parse(input) {
    const {commit,script,snippet} = input;
    assert([commit,script.sha,snippet.sha].every(v=>hash.test(v)), "缺少固定提交或文件指纹");
    assert(script.content.length < 200000 && snippet.content.length < 10000, "上游文件过大");
    const data = {commit,js:script.sha,rule:snippet.sha};
    const normalize = s => s.replace(/\r\n/g,"\n").replace(/^(?:\/\/|#!update\s*=\s*)\d{4}[-/]\d{1,2}[-/]\d{1,2}\s*$/gm,"")
      .replace(/(pdddk\.js\?v=)\d+\.\d+\.\d+/g,"$1VERSION");
    let source = normalize(script.content);
    const rule = normalize(snippet.content);
    const split = (regex,fn) => {
      let count = 0;
      source = source.replace(regex, (...args) => { count++; return fn(...args); });
      assert(count === 1,"未识别或重复的上游结构");
    };
    split(/^@Version[：:]\s*(\d{1,4}\.\d{1,4}\.\d{1,4})$/gm, (_,v) => {
      data.version = v;
      return "@Version";
    });
    const globals = [...new Set(source.match(/\$\w+(?:\.\w+)?/g))].sort().join(",");
    assert(globals === "$done,$notify,$prefs.setValueForKey,$prefs.valueForKey,$request,$task.fetch","QX 接口发生变化");
    data.fields = {};
    const known = {
      module:["light_up_module","lightUpModule"],status:["activity_status","activityStatus"],
      cur:["current_num","currentNum"],target:["target_num","targetNum"]
    };
    for (const [id,defaults] of Object.entries(known)) {
      const prefix = id === "module" ? "root" : "lm";
      const pattern = new RegExp("pddVal\\("+prefix+",\\s*(\\[\\s*\""+defaults[0]+"\"[^\\]\\n]*\\])\\)","g");
      split(pattern, (_,text) => {
        const list = JSON.parse(text);
        assert(list.length <= 8 && defaults.every((v,i)=>list[i]===v) &&
          list.every(v=>typeof v==="string" && /^[a-zA-Z][a-zA-Z_0-9]{0,48}$/.test(v) &&
          !["constructor","prototype"].includes(v)), "活动字段不兼容");
        data.fields[id] = list;
        return "QX_FIELD_" + id;
      });
    }
    split(/const PDD_LIGHT_STATUS_TEXT\s*=\s*\{([^{}]+)\};/g, (_,body) => {
      const labels = {};
      for(const line of body.trim().split("\n")) {
        const m = line.match(/^\s*([1-9]\d{0,2}):\s*"([\u4e00-\u9fff，、（）\d]{1,22})",?\s*$/);
        assert(m && !labels[m[1]],"无法解析活动状态");
        labels[m[1]] = m[2];
      }
      assert([20,21,22,23,24,25,26,27,28,29,30,40,41,99].every(k=>labels[k]),"缺少原有活动状态");
      data.labels = labels;
      return "QX_STATUS_MAP";
    });
    split(/(function pddIsRisk\(json\) \{[^{}]*?return )((?:code === \d{5} \|\| )+)(?=\/)/g, (_,head,row)=>{
      data.verification = row.match(/\d{5}/g).map(Number);
      assert([54001,54002,54003,43042,10018].every(n=>data.verification.includes(n)),"验证条件变更");
      return head + "QX_VERIFICATION || ";
    });
    return {source,rule,data};
  }
  const marker = /\/\/ BEGIN QX DATA\nconst qxData = (.+);\n\/\/ END QX DATA/g;
  const matches = [...current.matchAll(marker)];
  assert(matches.length===1,"缺少唯一适配区");
  const pinned = JSON.parse(matches[0][1]);
  const old = parse(previous);
  const next = parse(latest);
  if (pinned.js) {
    assert(JSON.stringify(pinned)===JSON.stringify(old.data),"上次适配记录不匹配");
  } else {
    assert(previous.script.sha==="10949d20f65339445e6ebbb976183119c6613404" &&
      previous.snippet.sha==="4c19e40f5f60eb29e7bdd0a4d9dba2c9bae7bdbc","初次适配基线不匹配");
  }
  assert(old.rule === next.rule,"上游监听配置发生变化");
  assert(old.source === next.source,"上游逻辑有变化，需要复核");
  for(const [n,label] of Object.entries(old.data.labels))
    assert(next.data.labels[n] === label,"已有状态含义变化");
  assert(old.data.verification.every(n=>next.data.verification.includes(n)), "验证条件减少");
  const ordinal = v => v.split(".").reduce((a,b)=>a*10000+Number(b),0);
  assert(ordinal(next.data.version)>=ordinal(old.data.version),"上游版本回退");
  if (pinned.js===next.data.js && pinned.rule===next.data.rule) return current;
  return current.replace(marker, () => "// BEGIN QX DATA\nconst qxData = " + JSON.stringify(next.data) + ";\n// END QX DATA")
    .replace(/Quantumult X 脚本 v[\d.]+ 适配/, "Quantumult X 脚本 v"+next.data.version+" 适配");
}
if (typeof module !== "undefined") module.exports = prepare;
