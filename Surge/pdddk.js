// 拼多多百亿补贴会员打卡 · Surge iOS 6
// 依据 TG@ZenMoFiShi 的 Quantumult X 脚本 v1.2.0 适配
// https://github.com/ZenmoFeiShi/Qx/blob/main/pdddk.js
// 仅用于本人账号。登录信息保存在 Surge 本地存储，打卡和消费券查询请求只发往 m.pinduoduo.net。
// 关闭模块不会清除存储。如需删除登录信息，请清理 pdd_checkin_v1。pdd_coupon_notice_150 只用于活动进度提醒去重。
const key = "pdd_checkin_v1";
const host = "https://m.pinduoduo.net";
const base = host + "/proxy/api/api/brand-burberry/bybt_point/";
const page = host + "/tandy_vase.html?__rp_name=xbrand_points_landing&access_from=home&anchor_module=point_sign_module";
// 编辑器可能带模拟请求，优先识别启动方式。
const editor = typeof $trigger !== "undefined" && $trigger === "editor";
const requestMode = !editor && typeof $request !== "undefined" && !!$request;
const responseMode = requestMode && typeof $response !== "undefined" && !!$response;
const log = text => console.log("[拼多多 v" + qxData.version + "] " + text);
let result = {};
let phase = "读取登录状态";
const couponPage = host + "/xbrand_special_sale.html";
function tip(status, detail = "", link = false, title = "拼多多打卡") {
  result = {title, content:[status, detail].filter(Boolean).join("\n")};
  log(result.content);
  try {
    if (link) $notify(title, "", result.content, {action:"open-url", url:couponPage});
    else $notify(title, "", result.content);
  } catch (_) {
    log("未能调用系统通知，请以本次控制台结果为准。");
  }
}
const login = "请将 capture 设为 true，打开百亿补贴会员打卡页，获取成功后改回 false。";
const read = () => JSON.parse($prefs.valueForKey(qxStateKey) || "null");
const input = typeof $argument === "string" ? $argument.trim() : "";
const args = Object.create(null);
for (const field of input.split("&")) {
  const m = field.trim().match(/^(capture|coupon|observe|mode)\s*=\s*(\w+)$/i);
  if (m) args[m[1].toLowerCase()] = m[2].toLowerCase();
}
const capture = args.capture === "true" ? "on" : args.capture === "false" ? "off" : "unknown";
const couponOnly = args.mode === "coupon";
const coupon = args.coupon === "true" || (!input && editor);
const couponIndex = host + "/proxy/api/api/brand-sega/special-sale-coupon/index";
const statusKey = "pdd_checkin_health_140";
// QX 兼容范围限定为本模块已有的存储、通知和三个 POST 请求。
// 仅在发布时更新适配数据，手机不会加载执行第三方脚本。
const qxStateKey = "pdd_qx_state_v1";
const localKey = k => {
  if (k === qxStateKey || k === key) return key;
  if (k === statusKey || k === "pdd_coupon_notice_150") return k;
  throw new Error("未知存储键");
};
const $prefs = {
  valueForKey: k => $persistentStore.read(localKey(k)),
  setValueForKey: (v,k) => $persistentStore.write(v,localKey(k))
};
function $notify(title, subtitle, body, options) {
  if (options?.url === couponPage)
    return $notification.post(title, subtitle, body, {action:"open-url",url:couponPage});
  return $notification.post(title, subtitle, body);
}
const $task = {
  fetch(opts) {
    return new Promise((resolve, reject) => {
      const path = String(opts.url).split("?")[0];
      if (requestMode || opts.method !== "POST" ||
          ![base+"index",base+"manual_sign",couponIndex].includes(path) ||
          !/^\?pdduid=[1-9]\d*$/.test(opts.url.slice(path.length))) {
        return reject("请求不在模块允许范围内");
      }
      $httpClient.post({
        url:opts.url, headers:opts.headers, body:opts.body, timeout:18,
        "auto-redirect":false, "auto-cookie":false
      }, (err,res,body) => {
        if (err || !res) return reject("网络请求失败");
        resolve({statusCode:Number(res.status),headers:res.headers || {},body});
      });
    });
  }
};
// BEGIN QX DATA
const qxData = {"commit":"a783d9058832774532201e24a3089f59d7ef4825","js":"10949d20f65339445e6ebbb976183119c6613404","rule":"4c19e40f5f60eb29e7bdd0a4d9dba2c9bae7bdbc","version":"1.2.0","fields":{"module":["light_up_module","lightUpModule"],"status":["activity_status","activityStatus"],"cur":["current_num","currentNum"],"target":["target_num","targetNum"]},"labels":{"20":"可点亮","21":"点亮中","22":"今日已点亮","23":"可点亮","24":"已达标待兑换","25":"点亮失败","26":"已兑换","27":"已兑换","28":"需解锁","29":"需解锁","30":"版本不支持","40":"待领券","41":"补券中","99":"设备限制"},"verification":[54001,54002,54003,43042,10018]};
// END QX DATA
function qxField(obj, kind) {
  if (!obj || typeof obj !== "object") return;
  for (const k of qxData.fields[kind]) {
    if (Object.prototype.hasOwnProperty.call(obj,k) && obj[k] != null) return obj[k];
  }
}
function couponModule(root) {
  return qxField(root,"module") ?? qxField(root?.data,"module");
}

// 只记录状态和时间，不记录账号、参数值、请求头或地址。
function note(code) {
  const now = Date.now();
  let history = {};
  try { history = JSON.parse($prefs.valueForKey(statusKey) || "{}") || {}; } catch (_) {}
  const confirmed = code === "saved" || code === "same";
  const last = Number(history.confirmedAt) || 0;
  const recent = last > 0 && now >= last && now - last < 60000;
  if (recent && (code === "same" || code === "partial" || code === "seen")) return;
  if (history.code === code && code !== "saved" && now >= history.at && now - history.at < 60000) return;
  const event = {code, at:now, confirmedAt:confirmed ? now : last};
  try {
    if (!$prefs.setValueForKey(JSON.stringify(event), statusKey)) log("诊断状态未能保存。");
  } catch (_) { log("诊断状态未能保存。"); }
  if (code === "same") tip("本机已有相同登录信息", "无需重复保存。可将 capture 改回 false，运行手动打卡验证。");
  if (code === "partial") log("请求已匹配，登录信息尚不完整。");
  if (code === "seen") log("请求已匹配，本次未确认新的登录信息。");
  if (code === "failed") tip("登录状态保存失败", "请运行「拼多多-检查状态」。");
}
// 仅在本人显式开启获取、且活动页账号与当前账号相符时更新入口。
function rememberEntry(s, url, h, cookie, uid, token) {
  if (!coupon || !uid || uid !== s.uid || !s.token || (token && token !== s.token)) return;
  if (!url.startsWith(host + "/")) return;
  const param = (u, name) => {
    const piece = u.split("#")[0].split("?").slice(1).join("?").split("&").find(x => x.startsWith(name + "="));
    if (!piece) return "";
    try {
      const v = decodeURIComponent(piece.slice(name.length + 1));
      return v.length <= 2048 && !/[\x00-\x1f\x7f]/.test(v) ? v : "";
    } catch (_) { return ""; }
  };
  const pageUrl = [url, h.referer || ""].find(u => u.startsWith(host + "/") &&
    (u.split(/[?#]/)[0] === couponPage || param(u, "__rp_name") === "xbrand_special_sale"));
  if (!pageUrl && url.split(/[?#]/)[0] !== couponIndex) return;
  const entry = pageUrl && param(pageUrl, "encrypt_access_from");
  const source = pageUrl && param(pageUrl, "access_from");
  if (entry) s.couponEntry = entry;
  if (source) s.couponFrom = source;
  const tag = h.etag || cookie.ETag || cookie.etag;
  if (tag && /^[\x21-\x7e]{1,512}$/.test(tag)) s.couponTag = tag;
}
function update(r) {
  // 仅允许模块明确开启获取。缺省、关闭或未替换的参数均直接放行。
  if (capture !== "on") return;
  const api = /^https:\/\/api\.pinduoduo\.com\/api\//.test(r.url);
  if (!api && !/^https:\/\/(?:m\.pinduoduo\.net|mobile\.yangkeduo\.com)\//.test(r.url)) return;
  const h = Object.create(null);
  for (const k in r.headers) h[k.toLowerCase()] = String(r.headers[k] || "");
  const c = Object.create(null);
  for (const entry of (h.cookie || "").split(";")) {
    const i = entry.indexOf("=");
    if (i > 0) c[entry.slice(0,i).trim()] = entry.slice(i+1).trim();
  }
  const id = (r.url.match(/[?&]pdduid=([1-9]\d*)(?:[&#]|$)/) || [])[1] || c.pdd_user_id;
  const uid = /^[1-9]\d*$/.test(id || "") ? id : "";
  const token = (h.accesstoken || "").trim() || (!api && c.PDDAccessToken) || "";
  const old = read() || {};
  const changed = uid && old.uid && uid !== old.uid;
  const s = changed ? {} : {...old};
  if (uid) s.uid = uid;
  if (token) s.token = token;
  if (!api && c.pdd_user_uin) s.uin = c.pdd_user_uin;
  if (!api && /iPhone|iPad|Android/i.test(h["user-agent"] || "")) s.ua = h["user-agent"];
  if ((h["anti-token"] || "").length >= 20) s.anti = h["anti-token"];
  if (h.referer?.startsWith(host + "/") && /xbrand_points_landing|tandy_vase/.test(h.referer)) s.page = h.referer;
  if (old.token && s.token !== old.token) {
    delete s.couponEntry;
    delete s.couponFrom;
    delete s.couponTag;
  }
  rememberEntry(s, r.url, h, c, uid, token);
  const newEntry = !!s.couponEntry && s.couponEntry !== old.couponEntry;
  const writeNeeded = JSON.stringify(old) !== JSON.stringify(s);
  if (writeNeeded && !$prefs.setValueForKey(JSON.stringify(s), qxStateKey)) return note("failed");
  if (!s.uid || !s.token) return note("partial");
  if (!old.uid || !old.token || changed || old.token !== s.token) {
    note("saved");
    return tip(old.token ? "CK 已更新" : "CK 获取成功", "请将模块参数 capture 改回 false。定时打卡会继续运行。");
  }
  if (newEntry) {
    note("saved");
    return tip("消费券入口已更新", "可关闭 capture，运行「拼多多-消费券进度」。");
  }
  note(token && token === old.token ? "same" : "seen");
}

const number = value => (typeof value === "number" || typeof value === "string") &&
  /^\d{1,12}$/.test(String(value)) ? Number(value) : null;
const verify = "请在拼多多内完成验证";
const switched = "登录状态已变更，本次已停止";
const expired = "登录已失效。" + login;
function sameAccount(s) {
  const now = read();
  return now?.uid === s.uid && now?.token === s.token;
}
async function post(s, name) {
  if (!sameAccount(s)) throw switched;
  const isCoupon = name === "coupon";
  const url = isCoupon ? couponIndex : base + name;
  log(phase + "…");
  const headers = {"Content-Type":"application/json", Cookie:"PDDAccessToken=" + s.token + "; pdd_user_id=" + s.uid + (s.uin ? "; pdd_user_uin=" + s.uin : ""),
    Origin:host, Referer:isCoupon ? couponPage : (s.page || page), "p-mode":"1"};
  if (s.ua) headers["User-Agent"] = s.ua;
  if (s.anti) headers["anti-token"] = s.anti;
  const body = name === "manual_sign" ? {is_draw:false} : {access_from:"home"};
  body.isPostRisk = true;
  if (isCoupon) {
    if (s.couponFrom) body.access_from = s.couponFrom;
    if (s.couponEntry) body.encrypt_access_from = s.couponEntry;
    if (s.couponTag) headers.ETag = s.couponTag;
  }
  const response = await $task.fetch({
    url:url + "?pdduid=" + encodeURIComponent(s.uid),
    method:"POST", headers, body:JSON.stringify(body)
  });
  const http = response.statusCode;
  log(phase + " HTTP " + http);
  let j;
  try { j = JSON.parse(response.body); } catch (_) {}
  const code = Number(j?.error_code ?? j?.errorCode ?? 0);
  if (http === 401 || [40001,40003,43058].includes(code)) {
    if (isCoupon) throw "消费券登录验证失败，请打开活动页确认";
    try { if (sameAccount(s)) $prefs.setValueForKey(null, qxStateKey); } catch (_) {}
    throw expired;
  }
  if (http === 403 || qxData.verification.includes(code)) throw verify;
  if (http === 429) throw "请求过于频繁，本次已停止";
  if (code === 99) throw "设备限制（99），本次已停止";
  if (http === 200 && (!j || typeof j !== "object")) throw "未收到有效的 JSON 响应";
  if (!j || http !== 200 || j.success === false || code !== 0) {
    const msg = j?.error_msg || j?.errorMsg || j?.message || "";
    if (name === "manual_sign" && /已打卡|已签到|重复签到/.test(msg)) throw "今日已打卡";
    if (isCoupon) {
      if (http !== 200) throw "进度查询失败，HTTP " + http;
      const hint = Number.isSafeInteger(code) && code !== 0 && Math.abs(code) <= 99999999
        ? "，错误码 " + code : "，请到拼多多活动页确认";
      throw "进度查询失败" + hint;
    }
    throw "请求失败，错误码 " + (code || http);
  }
  return j.result ?? j.data ?? {};
}

function state(r) {
  const m = r.signIn || r.sign_in || {};
  const list = m.sevenSignItemList || m.seven_sign_item_list || [];
  const a = Array.isArray(list) ? list.filter(Boolean) : [];
  const t = a.find(x => x.todayItem === true || x.today_item === true) ||
            a.find(x => [0,3].includes(number(x.status)));
  if (t?.isDraw || t?.is_draw) return "抽奖日，已跳过";
  const v = number(t ? (t.status ?? -1) : (m.signBtnStatus ?? m.sign_btn_status ?? -1));
  if (t && v === 4) return "今日暂不可打卡";
  if (v === 0) return "可打卡";
  if (t ? [1,3].includes(v) : v > 0) return "今日已打卡";
  return "暂未确认打卡状态";
}

function summary(r, before = {}) {
  const m = r.signIn || r.sign_in || {};
  const p = number(r.point ?? r.userPoint);
  const old = number(before.point ?? before.userPoint);
  const d = number(m.signInStatus ?? m.sign_in_status);
  let points = p != null ? "积分 " + p : "";
  if (p != null && old != null && p !== old)
    points = "积分 " + old + " → " + p + "（" + (p > old ? "+" : "") + (p - old) + "）";
  return [points, d != null ? "连续打卡 " + d + " 天" : ""].filter(Boolean).join("\n");
}
async function sign(s) {
  phase = "查询打卡状态";
  const first = await post(s, "index");
  const status = state(first);
  if (status !== "可打卡") return [status, summary(first)];
  phase = "提交打卡";
  try { await post(s, "manual_sign"); }
  catch (e) {
    if (e === "今日已打卡") return [e, summary(first)];
    throw e;
  }
  phase = "复查打卡状态";
  await new Promise(ok => setTimeout(ok, 1000));
  const last = await post(s, "index");
  return [state(last) === "今日已打卡" ? "打卡成功" : "已提交，请在拼多多内确认", summary(last, first)];
}
const labels = qxData.labels;
const guide = "请打开拼多多 → 百亿补贴 → 消费券";
function progress(root, hasEntry) {
  const m = couponModule(root);
  const status = number(qxField(m,"status"));
  const cur = number(qxField(m,"cur"));
  const target = number(qxField(m,"target"));
  const known = cur != null && target > 0;
  const full = known && cur >= target;
  const info = known ? " · " + cur + "/" + target : "";
  const refresh = hasEntry ? guide + "确认活动资格" : "可开启 capture 后进入百亿补贴 → 消费券，更新入口后关闭 capture";
  let label = labels[status] || (status == null ? "未返回点亮状态" : "未知状态 " + status);
  let hint = "";
  if (status == null || status === 99 || status === 28 || status === 29) {
    hint = status === 99 ? "本次已停止。" + (hasEntry ? guide + "确认" : refresh) : refresh;
  } else if (status === 20 || status === 23) {
    if (full) {
      label = "已集满，去查看兑换条件";
      hint = guide + "，以活动页的兑换按钮为准。";
    } else {
      label = "可点亮，去完成浏览";
      hint = guide + "，按页面提示浏览。点亮只计进度，仍需手动领券。";
    }
  } else if (status === 21) {
    hint = "请在活动页完成当前任务，等待点亮结果。";
  } else if (status === 22) {
    hint = full ? guide + "，查看能否兑换。" : "本次只确认点亮进度，领券条件以活动页为准。";
  } else if (status === 24) {
    hint = guide + "，点击「兑换」。如显示待领券，还需点「领取」。";
  } else if (status === 40) {
    hint = guide + "，点击「领取」。到账请查拼多多内的优惠券列表。";
  } else if (status === 26 || status === 27) {
    hint = "活动显示已兑换，是否到账请查看拼多多内的优惠券列表。";
  } else if (status === 41) {
    hint = "请稍后再查进度，暂未确认到账。";
  } else if (status === 25) hint = guide + "查看点亮失败原因";
  else if (status === 30) hint = "请检查拼多多版本";
  return {text:["消费券 · " + label + info, hint].filter(Boolean).join("\n"),
    link:!!hint && ![21,26,27,30,41,99].includes(status) && (status !== 22 || full)};
}
// 仅解读拼多多 App 实际返回的任务回执。原样放行，不提交任务或改写响应。
// App 刷新活动页时显示实际进度。短时间内相同进度只提醒一次。
function pageProgress(res) {
  if (Number(res.status) !== 200) return;
  let j;
  try { j = JSON.parse(res.body); } catch (_) { return; }
  if (!j || j.success === false || Number(j.error_code ?? j.errorCode ?? 0) !== 0) return;
  const root = j.result ?? j.data;
  const m = couponModule(root);
  const status = number(qxField(m,"status"));
  if (!labels[status]) return;
  const stamp = [status, number(qxField(m,"cur")), number(qxField(m,"target"))].join("/");
  const k = "pdd_coupon_notice_150";
  const now = Date.now();
  try {
    const prev = JSON.parse($prefs.valueForKey(k) || "{}");
    if (prev?.stamp === stamp && now >= prev.at && now - prev.at < 60000) return;
    $prefs.setValueForKey(JSON.stringify({at:now,stamp}), k);
  } catch (_) {}
  const line = progress(root, true).text;
  tip(line, "", false, "拼多多活动页");
}
function receipt(req, res) {
  if (args.observe !== "true") return;
  if (req.url.split("?")[0] === couponIndex) return pageProgress(res);
  const match = req.url.match(/^https:\/\/m\.pinduoduo\.net\/proxy\/api\/api\/brand-sega\/light-up\/(start_task|end_task)(?:\?|$)/);
  if (!match) return;
  const start = match[1] === "start_task";
  const title = "拼多多消费券";
  let json;
  try { json = JSON.parse(res.body); } catch (_) {}
  const root = json?.result ?? json?.data;
  const data = root?.data ?? root;
  const code = Number(json?.error_code ?? json?.errorCode ?? 0);
  const status = number(data?.status);
  if (Number(res.status) !== 200 || !data || json?.success === false || code !== 0 || status !== 0) {
    const reason = code === 99 || status === 99 ? "设备限制（99）" : "请在拼多多内查看";
    return tip(start ? "未确认任务开始" : "未确认点亮成功", reason, false, title);
  }
  if (start) {
    const seconds = Number(data.task_duration ?? data.taskDuration);
    const duration = seconds > 0 && seconds <= 86400 ? "任务要求浏览 " + Math.ceil(seconds) + " 秒" : "请按活动页提示完成浏览";
    return tip("点亮任务已开始", duration, false, title);
  }
  const all = data.allSuccess === true || data.all_success === true || root.allSuccess === true || root.all_success === true;
  const m = couponModule(data) ?? couponModule(root);
  const detail = m ? progress({lightUpModule:m},true).text :
    all ? "已集满，请到百亿补贴 → 消费券查看兑换条件。" : "可运行「拼多多-消费券进度」复查。";
  tip("点亮任务已完成，未确认领券到账", detail, all, title);
}
const reason = e => typeof e === "string" ? e : "脚本执行异常";
async function run() {
  if (responseMode) return receipt($request, $response);
  if (requestMode) return update($request);
  log(editor ? "编辑器运行" : (typeof $cronexp !== "undefined" ? "定时任务运行" : "手动运行"));
  const s = read();
  if (!s?.uid || !s?.token) return tip("登录信息不完整，未发起请求", login);
  log("已读取本机登录信息");
  let lines = [];
  if (!couponOnly) {
    try { lines = await sign(s); }
    catch (e) {
      lines = [phase + " · " + reason(e)];
      if (phase === "复查打卡状态") lines.push("打卡已提交，请在拼多多内确认。");
      if ([expired,verify,switched].includes(e) || /本次已停止/.test(reason(e))) return tip(lines.join("\n"));
    }
  }
  let link = false;
  if (couponOnly || coupon) {
    phase = "查询消费券进度";
    try {
      const root = await post(s, "coupon");
      if (!sameAccount(s)) throw switched;
      const info = progress(root, !!s.couponEntry);
      lines.push(info.text);
      link = info.link;
    } catch (e) { lines.push("消费券 · " + reason(e)); }
  }
  tip(lines.filter(Boolean).join("\n"), "", link, couponOnly ? "拼多多消费券" : "拼多多打卡");
}
run().catch(e => {
  if (requestMode) {
    if (!responseMode && capture === "on") note("failed");
    log("处理未完成，已原样放行。");
    return;
  }
  tip(phase + " · " + reason(e));
}).finally(() => $done(requestMode ? {} : result));
