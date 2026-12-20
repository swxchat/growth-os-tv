const DATA = window.GROWTH_DATA || [];
let cat = "", favOnly = false, pool = null, stage = "4-5", version = "all";
// 已归档: 玩过并记录的卡移出选卡页; 旧记录自动迁移归档
const _sj=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch(e){return d}};
const archived = new Set(_sj("growth_archived",null) || [...new Set(_sj("growth_records",[]).map(r => r.seed_id))]);
const saveArchived = () => localStorage.setItem("growth_archived", JSON.stringify([...archived]));
const STATES = {low_energy:"🛋️ 家长低能量",five_min:"⏱️ 只有5分钟",rainy:"🌧️ 雨天室内",no_materials:"🎒 没材料",no_mess:"🧹 不想收拾",bedtime:"🌙 睡前安静",burn_energy:"🏃 孩子放电",grandparent:"👵 祖辈带娃",sibling:"👧👦 二胎/多人",small_space:"🏠 小空间"};
const activeStates = new Set();
const stateOK = d => [...activeStates].every(s => (d.family_states||[]).includes(s));
const STAGES = {"4-5":"🌱 4–5岁 启蒙体验","6-7":"🎨 6–7岁 自主表达","8-9":"🔍 8–9岁 独立探究","10-12":"🚀 10–12岁 项目创造"};
const STAGE_DESC = {"4-5":"感官、模仿、想象、短时游戏，不依赖识字","6-7":"理解简单规则、初步规划、开始识字、重视同伴","8-9":"提出假设并验证、记录整理、合作完成复杂任务","10-12":"自主研究、设计迭代、解决真实问题"};
const CAT_ICON = {"讲述与表达":"🗣️","想象与创造":"🎨","探索与发现":"🔍","建造与实践":"🔨","关系与连接":"🤝","爱与守护":"💚"};
const favs = new Set(_sj("growth_favs",[]));
// 跟踪记录: {date, seed_id, reaction, signals[], note}
let records = _sj("growth_records",[]);
const $ = id => document.getElementById(id);
const REACTIONS = ["😍 超喜欢", "🙂 喜欢", "😐 一般", "🙅 不想玩"];
const SIGNALS = ["主动选择", "提了问题", "自己改玩法", "还想再玩", "带到生活里"];

$("versions").innerHTML = [["all","全部"],["general","🏙️ 通用版160"],["rural","🌾 乡镇农村版24"]]
  .map(([k,v]) => `<button data-ver="${k}" class="${k==="all"?"active":""}">${v}</button>`).join("");
$("versions").onclick = e => {
  if (e.target.tagName !== "BUTTON") return;
  version = e.target.dataset.ver; pool = null;
  document.querySelectorAll("#versions button").forEach(b => b.classList.toggle("active", b.dataset.ver === version));
  render();
};
$("tabs").onclick = e => {
  if (e.target.tagName !== "BUTTON") return;
  const tab = e.target.dataset.tab;
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  ["pick","library","explore","path","track","archive"].forEach(k => { const el=$("tab-"+k); el.hidden = k !== tab; el.style.display=""; });
  if (tab === "archive") renderArchive();
  if (tab === "track") renderStats();
  if (tab === "path") renderPaths();
  if (tab === "library") ensureResources(()=>renderRes());
  if (tab === "explore" && window.renderSims) window.renderSims();
};
const cats = ["", ...new Set(DATA.map(d => d.category))];
$("cats").innerHTML = cats.map(c =>
  `<button data-cat="${c}" class="${c===""?"active":""}">${c || "全部分类"}</button>`).join("");
$("cats").onclick = e => {
  if (e.target.tagName !== "BUTTON") return;
  cat = e.target.dataset.cat; pool = null;
  document.querySelectorAll("#cats button").forEach(b => b.classList.toggle("active", b.dataset.cat === cat));
  render();
};
$("stages").innerHTML = Object.entries(STAGES).map(([k,v]) =>
  `<button data-stage="${k}" class="${k===stage?"active":""}">${v}</button>`).join("");
$("stageDesc").textContent = STAGE_DESC[stage] + "（年龄只是参考，看孩子是否出现就绪信号）";
$("stages").onclick = e => {
  if (e.target.tagName !== "BUTTON") return;
  stage = e.target.dataset.stage; pool = null;
  document.querySelectorAll("#stages button").forEach(b => b.classList.toggle("active", b.dataset.stage === stage));
  $("stageDesc").textContent = STAGE_DESC[stage] + "（年龄只是参考，看孩子是否出现就绪信号）";
  render();
};
$("states").innerHTML = Object.entries(STATES).map(([k,v]) =>
  `<button data-state="${k}">${v}</button>`).join("") +
  `<button data-state="__clear">✕ 清除状态</button>`;
$("states").onclick = e => {
  if (e.target.tagName !== "BUTTON") return;
  const k = e.target.dataset.state; pool = null;
  if (k === "__clear") activeStates.clear();
  else activeStates.has(k) ? activeStates.delete(k) : activeStates.add(k);
  document.querySelectorAll("#states button").forEach(b =>
    b.classList.toggle("active", activeStates.has(b.dataset.state)));
  render();
};
$("childBtn").onclick = () => {
  const list = DATA.filter(d => !archived.has(d.seed_id) && (version==="all"||d.version===version) && d.stages_suitable.includes(stage) && stateOK(d));
  pool = [...list].sort(() => Math.random() - .5).slice(0, 3);
  $("count").textContent = "👧 请孩子自己指一张大图卡（不用识字，看图标和名字）";
  $("grid").innerHTML = pool.map(d => `
    <article class="card child-card" onclick="showDetail('${d.seed_id}')">
      <div class="child-icon">${CAT_ICON[d.category] || "🌱"}</div>
      <h3>${d.name}</h3><p>${d.category}</p></article>`).join("");
};
[...new Set(DATA.map(d => d.scene))].forEach(s => $("scene").insertAdjacentHTML("beforeend", `<option>${s}</option>`));
$("search").oninput = () => { pool = null; render(); };
$("scene").onchange = () => { pool = null; render(); };
$("favBtn").onclick = () => { pool = null; favOnly = !favOnly; $("favBtn").textContent = favOnly ? "⭐ 显示全部" : "⭐ 收藏"; render(); };
$("randomBtn").onclick = () => {
  pool = DATA.filter(d => !archived.has(d.seed_id) && (version==="all"||d.version===version) && d.stages_suitable.includes(stage) && stateOK(d)).sort(() => Math.random() - .5).slice(0, 3); render();
  $("count").textContent = "🎲 抽到3张——请孩子自己选一张，不想玩可以再抽。";
};

function playCount(id) { return records.filter(r => r.seed_id === id).length; }
function filtered() {
  if (pool) return pool;
  const q = $("search").value.trim(), scene = $("scene").value;
  return DATA.filter(d =>
    (!cat || d.category === cat) && (version === "all" || d.version === version) &&
    !archived.has(d.seed_id) && d.stages_suitable.includes(stage) && stateOK(d) && (!scene || d.scene === scene) &&
    (!favOnly || favs.has(d.seed_id)) &&
    (!q || JSON.stringify(d).includes(q)));
}
let _renderToken=0;
function cardHTML(d){return `
    <article class="card" onclick="showDetail('${d.seed_id}')">
      <span class="tag">${d.seed_id}</span><span class="tag">${d.category}</span>${d.version==="rural"?'<span class="tag peak">🌾农村版</span>':""}<span class="tag">${d.scene}</span>${d.stage_peak===stage?'<span class="tag peak">⭐本阶段最适合</span>':""}
      <h3>${d.name}</h3><p>任务：${d.quest.name} · 约${d.quest.duration_minutes}分钟</p>
      <p>${d.trigger}</p>
      <p>${favs.has(d.seed_id) ? "⭐ 已收藏 " : ""}${playCount(d.seed_id) ? `✅ 玩过${playCount(d.seed_id)}次` : ""}</p>
    </article>`;}
function render() {
  const list = filtered(); const token=++_renderToken;
  if (!pool) $("count").textContent = `共 ${list.length} 个种子` + (activeStates.size ? `（已按 ${[...activeStates].map(s=>STATES[s]).join(" + ")} 筛选）` : "");
  const FIRST=24;
  $("grid").innerHTML = list.slice(0,FIRST).map(cardHTML).join("") || "<p>这个状态组合下没有种子，试试去掉一个状态筛选。</p>";
  if(list.length>FIRST){let i=FIRST;const step=()=>{if(token!==_renderToken)return;$("grid").insertAdjacentHTML("beforeend",list.slice(i,i+36).map(cardHTML).join(""));i+=36;if(i<list.length)setTimeout(step,30);};setTimeout(step,30);}
  if(false) $("grid").innerHTML = list.map(d => `
    <article class="card" onclick="showDetail('${d.seed_id}')">
      <span class="tag">${d.seed_id}</span><span class="tag">${d.category}</span>${d.version==="rural"?'<span class="tag peak">🌾农村版</span>':""}<span class="tag">${d.scene}</span>${d.stage_peak===stage?'<span class="tag peak">⭐本阶段最适合</span>':""}
      <h3>${d.name}</h3><p>任务：${d.quest.name} · 约${d.quest.duration_minutes}分钟</p>
      <p>${d.trigger}</p>
      <p>${favs.has(d.seed_id) ? "⭐ 已收藏 " : ""}${playCount(d.seed_id) ? `✅ 玩过${playCount(d.seed_id)}次` : ""}</p>
    </article>`).join("") || "<p>这个状态组合下没有种子，试试去掉一个状态筛选。</p>";
}
window.showDetail = id => {
  const d = DATA.find(x => x.seed_id === id), q = d.quest;
  const mine = records.filter(r => r.seed_id === id);
  $("detail").innerHTML = `
    <h2>${d.seed_id} ${d.name}</h2>
    <p><span class="tag">${d.category}</span><span class="tag">${d.age_range}</span><span class="tag">${q.duration_label}</span></p>
    <p><b>阶段：</b>${d.stage_note}</p><p><b>适合状态：</b>${(d.family_states||[]).map(s=>STATES[s]).join(" · ")}</p><p><b>兴趣触发：</b>${d.trigger}</p><p><b>开放问题：</b>${d.open_question}</p>
    <h3>${q.quest_id} ${q.name}</h3>
    <p><b>材料：</b>${q.materials.join("、")}</p><p><b>目标：</b>${q.goal}</p>
    <ol>${q.steps.map(s => `<li>${s}</li>`).join("")}</ol>
    <p><b>输出（孩子主导）：</b>${q.output}</p>
    <p><b>家长支持：</b>${q.parent_support}</p>
    <p><b>爱的维度：</b>${d.love_dimension}｜<b>AI协作：</b>${d.ai_collaboration}</p>
    <p><b>安全：</b>${q.safety}</p>
    <p><b>降低难度：</b>${q.difficulty_adjustment.easier}<br><b>延伸：</b>${d.extension}</p>
    <button onclick="toggleFav('${d.seed_id}')">${favs.has(d.seed_id) ? "取消收藏" : "⭐ 收藏这张"}</button>
    ${(window.GROWTH_RESOURCES||[]).filter(x=>x.seed_ids.includes(d.seed_id)).slice(0,4).map(x=>
      `<p>📚 相关资源：<button onclick="showResource('${x.resource_id}')">${x.title}</button></p>`).join("")}
    ${(window.GROWTH_PATHWAYS||[]).filter(x=>x.entry_seeds.includes(d.seed_id)).map(x=>
      `<p>🛤️ 喜欢的话可以深入：<button onclick="showPathway('${x.pathway_id}')">${x.name}</button></p>`).join("")}
    <hr><h3>📝 记录这次玩得怎么样</h3>
    <div id="reactions">${REACTIONS.map((r, i) =>
      `<button class="chip" data-r="${i}" onclick="pickReaction(this)">${r}</button>`).join("")}</div>
    <div id="signals">${SIGNALS.map(s =>
      `<label class="sig"><input type="checkbox" value="${s}"> ${s}</label>`).join("")}</div>
    <input id="recNote" placeholder="一句话记录：孩子说了什么、问了什么…" style="width:100%;margin:8px 0">
    <button onclick="saveRecord('${d.seed_id}')">保存记录</button>
    ${mine.length ? `<p>这张卡已记录 ${mine.length} 次，最近一次：${mine[0].date} ${mine[0].reaction}</p>` : ""}`;
  openDetailOverlay();
};
let pickedReaction = "";
window.pickReaction = btn => {
  pickedReaction = REACTIONS[+btn.dataset.r];
  document.querySelectorAll("#reactions .chip").forEach(b => b.classList.toggle("active", b === btn));
};
window.saveRecord = id => {
  if (!pickedReaction) return alert("先选一下孩子的反应 😍🙂😐🙅");
  const signals = [...document.querySelectorAll("#signals input:checked")].map(i => i.value);
  records.unshift({ date: new Date().toLocaleDateString("zh-CN"), seed_id: id,
    reaction: pickedReaction, signals, note: $("recNote").value.trim() });
  localStorage.setItem("growth_records", JSON.stringify(records));
  archived.add(id); saveArchived();
  pickedReaction = ""; closeDetail(); render(); renderPaths();
  alert("已记录并归档 🗂️ 这张卡已移出选卡页，在「已归档」里能找到和恢复。");
};
window.toggleFav = id => {
  favs.has(id) ? favs.delete(id) : favs.add(id);
  localStorage.setItem("growth_favs", JSON.stringify([...favs])); render(); showDetail(id);
};
// ---------- 兴趣跟踪统计 ----------
function renderStats() {
  const tried = new Set(records.map(r => r.seed_id));
  const byCat = {}, love = {};
  records.forEach(r => {
    const d = DATA.find(x => x.seed_id === r.seed_id); if (!d) return;
    byCat[d.category] = (byCat[d.category] || 0) + 1;
    if (r.reaction.includes("超喜欢") || r.reaction.includes("🙂"))
      love[r.seed_id] = (love[r.seed_id] || 0) + 1;
  });
  const maxCat = Math.max(1, ...Object.values(byCat));
  const top = Object.entries(love).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const sigCount = {};
  records.forEach(r => (r.signals || []).forEach(s => sigCount[s] = (sigCount[s] || 0) + 1));
  $("stats").innerHTML = records.length ? `
    <p>共记录 <b>${records.length}</b> 次 · 尝试过 <b>${tried.size}</b> 个种子 · 收藏 <b>${favs.size}</b> 张
    <br><small>这不是完成率——看的是孩子对什么真正有兴趣。</small></p>
    <h4>各分类玩的次数</h4>
    ${Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([c,n]) =>
      `<div class="bar"><span>${c}</span><div class="track"><div class="fill" style="width:${n/maxCat*100}%"></div></div><b>${n}</b></div>`).join("")}
    <h4>孩子最喜欢的种子</h4>
    ${top.length ? top.map(([id,n]) => { const d = DATA.find(x=>x.seed_id===id);
      return `<p>⭐ ${id} ${d ? d.name : ""}（喜欢${n}次）</p>`; }).join("") : "<p>还没有「喜欢」的记录</p>"}
    <h4>兴趣信号</h4>
    <p>${SIGNALS.map(s => `${s} ${sigCount[s]||0}次`).join(" · ")}</p>`
    : "<p>还没有记录。玩完一张卡，点开它选一下孩子的反应，这里就会自动统计他最喜欢哪类活动。</p>";
  $("history").innerHTML = records.slice(0, 30).map((r, i) => {
    const d = DATA.find(x => x.seed_id === r.seed_id);
    return `<li>${r.date} · ${r.seed_id} ${d ? d.name : ""} · ${r.reaction}
      ${r.signals && r.signals.length ? "· " + r.signals.join("/") : ""}
      ${r.note ? "· " + r.note : ""} <button onclick="delRecord(${i})">删除</button></li>`;
  }).join("");
}
window.delRecord = i => {
  records.splice(i, 1); localStorage.setItem("growth_records", JSON.stringify(records));
  render();
};
// ---------- 备份导出/导入 ----------
window.exportBackup = () => {
  const payload = JSON.stringify({ favs: [...favs], records, archived: [...archived], resStatus, customRes }, null, 2);
  if (window.AndroidBridge && AndroidBridge.shareText) { AndroidBridge.shareText("Growth OS 备份", payload); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
  a.download = "growth-os-backup.json"; a.click();
};
window.importBackup = input => {
  const f = input.files[0]; if (!f) return;
  f.text().then(t => {
    try {
      const data = JSON.parse(t);
      records = data.records || []; 
      (data.favs || []).forEach(x => favs.add(x));
      (data.archived || []).forEach(x => archived.add(x)); saveArchived(); renderArchive();
      localStorage.setItem("growth_records", JSON.stringify(records));
      localStorage.setItem("growth_favs", JSON.stringify([...favs]));
      render(); alert("导入成功 🌱");
    } catch (e) { alert("文件格式不对，导入失败"); }
  });
};
render();

// ---------- 深度路径 ----------
const PATHS = window.GROWTH_PATHWAYS || [];
let pathProgress = JSON.parse(localStorage.getItem("growth_path_progress") || "{}");
function renderPaths() {
  $("paths").innerHTML = PATHS.map(x => `
    <article class="card" onclick="showPathway('${x.pathway_id}')">
      <span class="tag">${x.category}</span>
      ${pathProgress[x.pathway_id] ? `<span class="tag peak">进行中 · 第${pathProgress[x.pathway_id]}级</span>` : ""}
      <h3>🛤️ ${x.name}</h3><p>进入信号：${x.signal}</p>
      <p>入口种子：${x.entry_seeds.join(" ")}</p></article>`).join("");
  // 根据喜欢记录推荐路径
  const liked = new Set(records.filter(r => r.reaction.includes("喜欢")).map(r => r.seed_id));
  const rec = PATHS.filter(x => x.entry_seeds.some(id => liked.has(id)));
  $("pathRec").innerHTML = rec.length
    ? `<p>💡 根据孩子喜欢过的种子，推荐深入：${rec.map(x =>
        `<button class="chip" onclick="showPathway('${x.pathway_id}')">${x.name}</button>`).join("")}</p>`
    : "<p>玩过并记录「喜欢」后，这里会推荐适合深入的路径。</p>";
}
window.showPathway = pid => {
  const x = PATHS.find(p => p.pathway_id === pid); if (!x) return;
  const cur = pathProgress[pid] || 0;
  $("detail").innerHTML = `
    <h2>🛤️ ${x.name}</h2><p><span class="tag">${x.category}</span></p>
    <p><b>进入信号：</b>${x.signal}</p>
    <p><b>入口种子：</b>${x.entry_seeds.map(id =>
      `<button class="chip" onclick="showDetail('${id}')">${id}</button>`).join("")}</p>
    ${x.levels.map((lv, i) => `
      <h4>${i < cur ? "✅" : i === cur ? "▶️" : "⬜"} ${lv.title}</h4>
      <p>${lv.activities}</p><p><small>家长：${lv.parent_role}</small></p>`).join("")}
    <p><b>不要做：</b>${x.avoid}</p><p><b>里程碑：</b>${x.milestone}</p>
    <p><small>每级可停可退，停下不算失败，兴趣转移是正常发展。</small></p>
    ${cur < 4 ? `<button onclick="advancePath('${pid}')">完成第${cur+1}级，进入下一级</button>` : "<p>🎉 四级已走完，可以自由发展或换一条路径。</p>"}
    ${cur > 0 ? `<button onclick="resetPath('${pid}')">重置进度</button>` : ""}`;
  openDetailOverlay();
};
window.advancePath = pid => {
  pathProgress[pid] = Math.min(4, (pathProgress[pid] || 0) + 1);
  localStorage.setItem("growth_path_progress", JSON.stringify(pathProgress));
  renderPaths(); showPathway(pid);
};
window.resetPath = pid => {
  delete pathProgress[pid];
  localStorage.setItem("growth_path_progress", JSON.stringify(pathProgress));
  renderPaths(); showPathway(pid);
};

// ---------- 归档 ----------
function renderArchive() {
  $("archCount").textContent = archived.size ? `(${archived.size})` : "";
  const list = DATA.filter(d => archived.has(d.seed_id));
  $("archiveGrid").innerHTML = list.length ? list.map(d => `
    <article class="card">
      <span class="tag">${d.seed_id}</span><span class="tag">${d.category}</span>
      ${d.version==="rural" ? '<span class="tag peak">🌾农村版</span>' : ""}
      <h3>${d.name}</h3><p>任务：${d.quest.name} · 玩过${playCount(d.seed_id)}次</p>
      <button onclick="showDetail('${d.seed_id}')">查看/再玩</button>
      <button onclick="restoreCard('${d.seed_id}')">恢复到选卡页</button>
    </article>`).join("")
    : "<p>还没有归档的卡。玩完一张并记录后，它会自动来到这里。</p>";
}
window.restoreCard = id => { archived.delete(id); saveArchived(); renderArchive(); render(); };
renderArchive();
// PWA: 苹果/安卓浏览器添加到主屏幕后可离线使用
if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("sw.js").catch(() => {});

// ---------- 成长资源库 v2.0 ----------
let RES = window.GROWTH_RESOURCES || [];
let embeds = {};
Object.entries(window.PRESET_EMBEDS || {}).forEach(([k, v]) => embeds[k] = v.bvid || v);
try { Object.assign(embeds, JSON.parse(localStorage.getItem("growth_embeds") || "{}")); } catch(e) {}
let resCat = "", resFreeOnly = false, resOfflineOnly = false;
let resStatus = JSON.parse(localStorage.getItem("growth_resource_status") || "{}");
let customRes = JSON.parse(localStorage.getItem("growth_custom_resources") || "[]");
const allRes = () => [...customRes, ...RES];
const priceLabel = p => p === "free" ? "🆓 免费直达" : p === "search" ? "🔎 找官方免费版" : "📖 图书馆借阅";
$("resCats").innerHTML = ["", ...new Set(RES.map(r => r.category))].map(c =>
  `<button data-rcat="${c}" class="${c===""?"active":""}">${c || "全部分类"}</button>`).join("");
$("resCats").onclick = e => {
  if (e.target.tagName !== "BUTTON") return;
  resCat = e.target.dataset.rcat;
  document.querySelectorAll("#resCats button").forEach(b => b.classList.toggle("active", b.dataset.rcat === resCat));
  renderRes();
};
$("resSearch").oninput = renderRes;
$("resFree").onclick = () => { resFreeOnly = !resFreeOnly; $("resFree").classList.toggle("active", resFreeOnly); renderRes(); };
$("resOffline").onclick = () => { resOfflineOnly = !resOfflineOnly; $("resOffline").classList.toggle("active", resOfflineOnly); renderRes(); };
$("elderBtn").onclick = () => {
  document.body.classList.toggle("elder");
  localStorage.setItem("growth_elder", document.body.classList.contains("elder") ? "1" : "");
};
if (localStorage.getItem("growth_elder")) document.body.classList.add("elder");
function renderRes() {
  const q = $("resSearch").value.trim();
  const age = parseInt(stage); // 当前年龄阶段下限
  const list = allRes().filter(r =>
    (!resCat || r.category === resCat) &&
    (!resFreeOnly || r.access[0].price_type === "free") &&
    (!resOfflineOnly || r.access[0].offline_available) &&
    (r.age_min <= age + 3 || (typeof embeds !== "undefined" && embeds[r.resource_id])) &&
    (!q || JSON.stringify(r).includes(q) ||
     r.topics.some(tp => q.includes(tp)) ||
     (q.includes("月亮") && r.topics.includes("宇宙")) ||
     (q.includes("恐龙") && r.topics.includes("动物")) ||
     (q.includes("蚂蚁") && r.topics.includes("昆虫")) ||
     (q.includes("鱼") && r.topics.includes("海洋"))));
  $("resCount").textContent = `共 ${list.length} 项资源（免费优先排序）`;
  list.sort((a,b) => (a.access[0].price_type==="free"?0:1) - (b.access[0].price_type==="free"?0:1));
  try { $("resGrid").innerHTML = list.slice(0,48).map(r => `
    <article class="card">
      <span class="tag">${r.category}</span><span class="tag">${r.type}</span>
      <span class="tag">${r.age_min}-${r.age_max}岁</span>
      <span class="tag peak">${priceLabel(r.access[0].price_type)}</span>
      ${resStatus[r.resource_id] ? `<span class="tag">${resStatus[r.resource_id]}</span>` : ""}
      <h3>${r.title}</h3><p>${r.quality_reason}</p>
      <button class="bigbtn" onclick="openResource('${r.resource_id}')">${embeds[r.resource_id] ? "▶️ 在App里看" : "▶️ 打开"}</button>
      <button onclick="showResource('${r.resource_id}')">详情</button>
    </article>`).join("") || "<p>没找到，换个词或去掉筛选试试。</p>";
  } catch (e) { $("resGrid").innerHTML = "<p>资源显示出错：" + e.message + "</p>"; }
}
window.showResource = rid => {
  const r = allRes().find(x => x.resource_id === rid); if (!r) return;
  const a = r.access[0];
  $("detail").innerHTML = `
    <h2>📚 ${r.title}</h2>
    <p><span class="tag">${r.category}</span><span class="tag">${r.type}</span>
    <span class="tag">${r.age_min}-${r.age_max}岁</span><span class="tag peak">${priceLabel(a.price_type)}</span></p>
    <p><b>为什么值得：</b>${r.quality_reason}</p>
    <p><b>亲子提示：</b>${r.parent_guidance}</p>
    <p><b>安全说明：</b>${r.safety}</p>
    <p><b>获取方式：</b>${a.label}（${a.verification_status}，核验于 ${a.last_checked}）${a.offline_available ? "· 可合法下载离线" : ""}</p>
    <button class="bigbtn" onclick="openResource('${rid}')">${embeds[rid] ? "▶️ 在App里看（无推荐无弹幕）" : "▶️ 打开"}</button>
    <div class="logform"><input id="embedInput" placeholder="家长备用：播放不对时，把正确视频链接粘贴到这里替换">
    <button onclick="saveEmbed('${rid}')">保存为App内播放</button></div>
    <h4>看完之后可以继续</h4>
    ${r.seed_ids.map(id => { const d = DATA.find(x=>x.seed_id===id);
      return d ? `<button class="chip" onclick="showDetail('${id}')">${id} ${d.name}</button>` : ""; }).join("")}
    <h4>标记状态</h4>
    ${["⭐收藏","👀想看","✅看过","🔁想再看","🚫不适合"].map(s =>
      `<button class="chip ${resStatus[rid]===s?"active":""}" onclick="setResStatus('${rid}','${s}')">${s}</button>`).join("")}`;
  openDetailOverlay();
};
window.setResStatus = (rid, s) => {
  resStatus[rid] = resStatus[rid] === s ? "" : s;
  localStorage.setItem("growth_resource_status", JSON.stringify(resStatus));
  renderRes(); showResource(rid);
};
window.addCustomResource = () => {
  const title = $("custTitle").value.trim(); if (!title) return alert("先写资源名称");
  const url = $("custUrl").value.trim();
  customRes.unshift({ resource_id: "C" + Date.now(), title, category: "我家已有",
    type: "个人资源", age_min: 3, age_max: 12, topics: [], quality_reason: "家长添加的家庭已有资源",
    access: [{ url: url || "#", label: url ? "打开链接" : "家里已有，直接取用",
      price_type: "free", offline_available: true,
      verification_status: "用户添加，未核验", last_checked: "" }],
    seed_ids: [], parent_guidance: "陪孩子一起看/读，聊聊最喜欢的部分。",
    safety: "家长自行确认内容适合孩子。" });
  localStorage.setItem("growth_custom_resources", JSON.stringify(customRes));
  $("custTitle").value = ""; $("custUrl").value = ""; renderRes();
  alert("已添加 🌱 在资源库最前面能看到。");
};

// ---------- 安全播放 v2.1: 不让孩子离开App ----------
// embeds 已在资源库段提前声明
let childLock = localStorage.getItem("growth_child_lock") === "1";
function parentGate() {
  const a = 11 + Math.floor(Math.random() * 40), b = 11 + Math.floor(Math.random() * 40);
  const ans = prompt(`家长验证：${a} + ${b} = ?（孩子请把手机给爸爸妈妈）`);
  return ans !== null && parseInt(ans) === a + b;
}
function updateLockBtn() {
  {const _c=$("childLockBtn"); if(_c) _c.textContent = childLock ? "🔒 儿童锁定：开" : "🔒 儿童锁定：关";}
  {const _c=$("childLockBtn"); if(_c) _c.classList.toggle("active", childLock);}
}
if($("childLockBtn")) $("childLockBtn").onclick = () => {
  childLock = !childLock;
  localStorage.setItem("growth_child_lock", childLock ? "1" : "");
  document.body.classList.toggle("locked", childLock);
  if (window.AndroidBridge) {
    if (AndroidBridge.setChildLock) AndroidBridge.setChildLock(childLock);
    if (childLock && AndroidBridge.startKiosk) AndroidBridge.startKiosk();
    if (!childLock && AndroidBridge.stopKiosk) AndroidBridge.stopKiosk();
  }
  updateLockBtn(); renderRes();
  alert(childLock ? "儿童锁定已开：手机已被固定在本App，孩子按主页键也出不去，只显示能在App里看的资源。退出需家长验证。首次使用系统可能弹出固定提示，请点允许；建议给手机设锁屏密码，这样孩子用手势解除固定也要输密码。"
                  : "儿童锁定已关，手机恢复正常。");
};
updateLockBtn();
if (childLock) {
  document.body.classList.add("locked");
  if (window.AndroidBridge && AndroidBridge.setChildLock) AndroidBridge.setChildLock(true);
}
window.openResource = rid => {
  localStorage.setItem("growth_last_tab", "library");
  const r = allRes().find(x => x.resource_id === rid); if (!r) return;
  if (embeds[rid]) return showPlayer(rid);
  if (window.AndroidBridge && AndroidBridge.openInApp) AndroidBridge.openInApp(r.access[0].url);
  else window.open(r.access[0].url, "_blank");
};
window.saveEmbed = rid => {
  const v = $("embedInput").value.trim();
  const m = v.match(/BV[0-9A-Za-z]{10}/);
  if (!m) return alert("没找到视频编号。请粘贴B站视频页链接（带BV号的那种）。");
  embeds[rid] = m[0];
  localStorage.setItem("growth_embeds", JSON.stringify(embeds));
  renderRes(); showResource(rid);
  alert("已保存 🌱 以后点这张卡就在App里播放，没有推荐、没有评论、没有弹幕。");
};
window.showPlayer = rid => {
  const r = allRes().find(x => x.resource_id === rid);
  const old = document.getElementById("playerOverlay"); if (old) old.remove();
  const div = document.createElement("div");
  div.id = "playerOverlay";
  div.innerHTML = `
    <div class="player-head"><b>▶️ ${r ? r.title : ""}</b>
    <button onclick="document.getElementById('playerOverlay').remove()">✕ 看完了</button></div>
    <iframe src="https://player.bilibili.com/player.html?bvid=${embeds[rid]}&page=1&high_quality=1&danmaku=0&autoplay=0"
      allowfullscreen scrolling="no" frameborder="0"></iframe>
    <p>App内安全播放：无推荐流、无评论、无弹幕。看完点右上角关闭。</p>`;
  document.body.appendChild(div);
};
// 儿童锁定时只显示可App内播放的资源
const _renderRes = renderRes;
renderRes = function() {
  _renderRes();
  if (childLock) {
    const cards = document.querySelectorAll("#resGrid .card");
    let shown = 0;
    cards.forEach((card, i) => {
      const btn = card.querySelector(".bigbtn");
      const playable = btn && btn.textContent.includes("在App里看");
      card.style.display = playable ? "" : "none";
      if (playable) shown++;
    });
    $("resCount").textContent = `🔒 儿童锁定中：${shown} 项可在App内安全观看`;
    if (!shown) $("resGrid").innerHTML =
      "<p>还没有能在App里看的资源。家长先关掉锁定，打开一个资源找到官方视频，把链接粘贴保存，之后孩子就能在这里安全观看。</p>";
  }
};

// ---------- 远程内容更新 v2.4: Gitee主源 -> jsDelivr -> GitHub raw ----------
function contentUrls(file) {
  const s = window.CONTENT_SOURCES || {};
  const urls = [];
  if (s.gitee_user) urls.push(`https://gitee.com/${s.gitee_user}/${s.repo}/raw/${s.gitee_branch || s.branch}/${file}`);
  if (s.github_user) {
    urls.push(`https://cdn.jsdelivr.net/gh/${s.github_user}/${s.repo}@${s.branch}/${file}`);
    urls.push(`https://raw.githubusercontent.com/${s.github_user}/${s.repo}/${s.branch}/${file}`);
  }
  return urls;
}
async function fetchFirst(file) {
  for (const u of contentUrls(file)) {
    try {
      if (window.AndroidBridge && AndroidBridge.httpGet) {
        const txt = AndroidBridge.httpGet(u);
        if (txt) return JSON.parse(txt);
      } else {
        const r = await fetch(u, { cache: "no-store" });
        if (r.ok) return await r.json();
      }
    } catch (e) { /* 下一个源 */ }
  }
  return null;
}
let _updating=false;
async function checkContentUpdate(manual) {
  if (_updating) return; _updating=true;
  const ub=document.getElementById("updateBtn");
  if (ub) { ub.disabled=true; ub.textContent="⏳ 更新中…"; }
  try { return await _checkContentUpdate(manual); }
  finally { _updating=false; if (ub) { ub.disabled=false; ub.textContent="🔄 检查资源更新"; } }
}
async function _checkContentUpdate(manual) {
  if (!contentUrls("manifest.json").length) {
    if (manual) alert("内容源还没配置（等Gitee/GitHub仓库建好）。当前用App内置资源。");
    return;
  }
  const man = await fetchFirst("manifest.json");
  if (!man) { if (manual) alert("连不上内容源，继续用本地缓存资源。"); return; }
  const cur = parseInt(localStorage.getItem("growth_content_version") || "0");
  if (man.version <= cur && !manual) return;
  const content = await fetchFirst("content.json");
  if (!content || !Array.isArray(content.resources) || content.version !== man.version) {
    if (manual) alert("新版内容校验失败，未更新，继续用本地资源。"); return;
  }
  // 只接受可确认官方的播放地址
  const safeEmbeds = {};
  Object.entries(content.embeds || {}).forEach(([k, v]) => {
    if (v && v.official === true && /^BV[0-9A-Za-z]{10}$/.test(v.bvid || "")) safeEmbeds[k] = v.bvid;
  });
  localStorage.setItem("growth_remote_resources", JSON.stringify(content.resources));
  localStorage.setItem("growth_remote_embeds", JSON.stringify(safeEmbeds));
  localStorage.setItem("growth_content_version", String(man.version));
  applyRemoteContent();
  if (manual) alert("资源已更新到 v" + man.version + " 🌱");
}
function applyRemoteContent() {
  try {
    const rr = JSON.parse(localStorage.getItem("growth_remote_resources") || "null");
    if (Array.isArray(rr) && rr.length) { window.GROWTH_RESOURCES = rr; RES = rr; }
    const re = JSON.parse(localStorage.getItem("growth_remote_embeds") || "null");
    if (re) { embeds = re; Object.assign(embeds, JSON.parse(localStorage.getItem("growth_embeds") || "{}")); }
  } catch (e) {}
  renderRes();
}
applyRemoteContent();
// 每天最多自动检查一次
(function () {
  const last = parseInt(localStorage.getItem("growth_content_checked") || "0");
  if (Date.now() - last > 24 * 3600 * 1000) {
    localStorage.setItem("growth_content_checked", String(Date.now()));
    setTimeout(()=>checkContentUpdate(false), 6000);
  }
})();

if($("updateBtn")) $("updateBtn").onclick = () => checkContentUpdate(true);

// 恢复上次页签(从资源返回时回到资源库)
(function(){
  const last = localStorage.getItem("growth_last_tab");
  if (last && last !== "library" && document.querySelector('[data-tab="'+last+'"]')) {
    document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("active", b.dataset.tab===last));
    ["pick","library","explore","path","track","archive"].forEach(x=>{
      const el=document.getElementById("tab-"+x); if(el){ el.hidden = x!==last; el.style.display=""; }
    });
  }
  document.querySelectorAll("#tabs button").forEach(b=>b.addEventListener("click",()=>{
    localStorage.setItem("growth_last_tab", b.dataset.tab);
  }));
})();
// 5. 在线更新App按钮(注入工具栏)
(function(){
  const btn=document.createElement("button");
  btn.textContent="🚀 在线更新App";btn.style.display="none";
  btn.onclick=async()=>{
    btn.disabled=true; btn.textContent="⏳ 正在检查新版…";
    try{
      const src=window.CONTENT_SOURCES||{};
      const urls=[];
      if(src.github_user) urls.push("https://cdn.jsdelivr.net/gh/"+src.github_user+"/"+src.repo+"@"+src.branch+"/bundle.json");
      if(src.gitee_user) urls.push("https://gitee.com/"+src.gitee_user+"/"+src.repo+"/raw/"+(src.gitee_branch||src.branch)+"/bundle.json");
      let done=false;
      for(const u of urls){
        try{
          const r=await fetch(u+"?t="+Date.now(),{cache:"no-store"}); if(!r.ok) continue;
          const b=await r.json();
          const cur=JSON.parse(localStorage.getItem("growth_bundle")||"null");
          if(b.version>(cur?cur.version:0) && b.app_js){
            localStorage.setItem("growth_bundle",JSON.stringify(b));
            alert("已更新到最新版，正在刷新"); location.reload(); return;
          }
          alert("已经是最新版了"); done=true; break;
        }catch(e){}
      }
      if(!done) alert("连不上更新源，稍后再试");
    }finally{ btn.disabled=false; btn.textContent="🚀 在线更新App";btn.style.display="none"; }
  };
  const anchor=document.getElementById("updateBtn");
  if(anchor) anchor.after(btn);
})();
// 1+4. App内实时搜索播放: 不打开B站搜索页
window.openResource = rid => {
  localStorage.setItem("growth_last_tab","library");
  const r = allRes().find(x => x.resource_id === rid); if (!r) return;
  if (embeds[rid]) return showPlayer(rid);
  const url = r.access[0].url;
  const kw = new URL(url).searchParams.get("keyword");
  if (kw && window.AndroidBridge && AndroidBridge.httpGet) return searchAndPlay(r, kw);
  if (window.AndroidBridge && AndroidBridge.openInApp) AndroidBridge.openInApp(url);
  else window.open(url, "_blank");
};
window.searchAndPlay = (r, kw) => {
  const old=document.getElementById("playerOverlay"); if(old) old.remove();
  const div=document.createElement("div"); div.id="playerOverlay"; div.style.height="100dvh";
  div.innerHTML=`<div class="player-head"><b>🔍 ${r.title}</b>
    <span></span></div>
    <div id="searchResults" style="overflow:auto;padding:8px">正在查找可播放的视频…</div>`;
  document.body.appendChild(div);
  setTimeout(()=>{
    try{
      const cacheKey="growth_search_"+kw;
      let txt=localStorage.getItem(cacheKey)||"";
      if(!txt){
        const api="https://api.bilibili.com/x/web-interface/search/type?search_type=video&page=1&keyword="+encodeURIComponent(kw);
        txt=AndroidBridge.httpGet(api);
        if(!txt || txt.includes('"code":-412') || txt.includes('"code": -412')){
          const api2="https://api.bilibili.com/x/web-interface/search/type?search_type=video&page=1&keyword="+encodeURIComponent(r.title);
          txt=AndroidBridge.httpGet(api2);
        }
        if(txt && txt.includes('"bvid"')) localStorage.setItem(cacheKey, txt);
      }
      const data=JSON.parse(txt);
      const list=(data.data&&data.data.result||[]).filter(v=>v.bvid&&v.play>1000).sort((a,b)=>b.play-a.play).slice(0,12);
      const box=document.getElementById("searchResults");
      if(!list.length){ box.innerHTML=`暂时没找到可播放的视频（可能被平台限流，稍后再试）。<br><br>
        <button onclick="AndroidBridge.openInApp('${r.access[0].url}')">在App内打开搜索页</button>`; return; }
      box.innerHTML=list.map(v=>{
        const title=v.title.replace(/<[^>]+>/g,"");
        return `<div style="background:#222;border-radius:12px;padding:14px;margin:8px 0;cursor:pointer"
          onclick="playBvid('${v.bvid}','${title.replace(/'/g,"")}')">
          <div style="font-size:17px">▶️ ${title}</div>
          <div style="color:#aaa;font-size:13px;margin-top:4px">${v.author} · ${v.duration}</div></div>`;
      }).join("");
    }catch(e){
      document.getElementById("searchResults").innerHTML=`查找失败，检查网络后重试。<br><br>
        <button onclick="AndroidBridge.openInApp('${r.access[0].url}')">在App内打开搜索页</button>`;
    }
  },50);
};
window.playBvid = (bvid, title) => {
  const div=document.getElementById("playerOverlay");
  div.innerHTML=`<div class="player-head"><b>▶️ ${title}</b>
    <button onclick="if(window.AndroidBridge&&AndroidBridge.setLandscape)AndroidBridge.setLandscape(false);document.getElementById('playerOverlay').remove()">✕ 看完了</button></div>
    <iframe id="playFrame" src="https://player.bilibili.com/player.html?bvid=${bvid}&page=1&high_quality=1&danmaku=0&autoplay=1"
      allowfullscreen scrolling="no" frameborder="0"></iframe>
    <p>App内播放，无推荐、无评论、无弹幕。
    <button onclick="rotatePlayer()">🔄 横屏观看</button></p>`;
};

window.rotatePlayer = () => {
  if (window.AndroidBridge && AndroidBridge.setLandscape) AndroidBridge.setLandscape(true);
  const f = document.getElementById("playFrame") || document.querySelector("#playerOverlay iframe, #playerOverlay video");
  if (f && f.requestFullscreen) f.requestFullscreen().catch(()=>{});
  const ov = document.getElementById("playerOverlay");
  if (ov) ov.style.padding = "0";
};
window.playStream = (url, title) => {
  const old=document.getElementById("playerOverlay"); if(old) old.remove();
  const div=document.createElement("div"); div.id="playerOverlay"; div.style.height="100dvh";
  div.innerHTML=`<div class="player-head"><b>▶️ ${title}</b>
    <button onclick="if(window.AndroidBridge&&AndroidBridge.setLandscape)AndroidBridge.setLandscape(false);document.getElementById('playerOverlay').remove()">✕ 看完了</button></div>
    <video src="${url}" controls autoplay playsinline style="flex:1;width:100%;background:#000"></video>
    <p><button onclick="rotatePlayer()">🔄 横屏全屏</button></p>`;
  document.body.appendChild(div);
};


// FongMi 播放器入口
(function(){
  const btn=document.createElement("button");
  btn.id="playerBtn"; btn.textContent="📺 资源";
  btn.style.cssText="position:fixed;right:12px;bottom:76px;z-index:99;padding:14px 18px;border-radius:999px;background:#2e7d32;color:#fff;font-size:16px;border:none;box-shadow:0 4px 14px rgba(0,0,0,.3)";
  btn.onclick=()=>{ const b=document.querySelector('#tabs button[data-tab="library"]'); if(b){b.click();window.scrollTo(0,0);} };
  document.body.appendChild(btn);
})();

// 动手探索
(function(){
 const SIMS=[["balloons-and-static-electricity","🎈 气球与静电","4岁+"],["color-vision","🌈 颜色视觉","4岁+"],["energy-skate-park-basics","🛹 能量滑板","5岁+"],["forces-and-motion-basics","🧲 力与运动","5岁+"],["states-of-matter-basics","🧊 物质三态","5岁+"],["wave-on-a-string","〰️ 绳子上的波","5岁+"],["balancing-act","⚖️ 平衡实验","5岁+"],["make-a-ten","🔟 凑十法","5岁+"],["circuit-construction-kit-dc","💡 电路搭建","6岁+"],["pendulum-lab","🕰️ 单摆实验室","6岁+"],["gravity-and-orbits","🪐 引力与轨道","6岁+"],["density","🚢 密度沉浮","6岁+"],["fractions-intro","🍰 分数入门","6岁+"],["bending-light","🔦 光的折射","7岁+"],["build-an-atom","⚛️ 搭建原子","7岁+"],["charges-and-fields","⚡ 电荷与电场","6岁+"],["fraction-matcher","🍕 分数配对","6岁+"],["build-a-fraction","🧩 拼分数","6岁+"],["friction","🔥 摩擦生热","6岁+"],["geometric-optics-basics","🔍 透镜成像","7岁+"],["hookes-law","🪀 弹簧拉力","6岁+"],["ratio-and-proportion","⚖️ 比例天平","7岁+"],["ph-scale-basics","🧪 酸碱度","7岁+"],["number-compare","🔢 比大小","4岁+"],["concentration","🥤 浓度调配","7岁+"],["molecule-shapes-basics","🔺 分子形状","7岁+"],["gravity-force-lab-basics","🌍 万有引力","6岁+"]];
 const WEB=[["https://musiclab.chromeexperiments.com","🎵 音乐实验室","4岁+"],["https://artsandculture.google.com/experiment/blob-opera","🎤 Blob Opera","4岁+"],["https://quickdraw.withgoogle.com","✏️ 你画我猜AI","5岁+"],["https://www.autodraw.com","🖍️ AutoDraw","5岁+"]];
 window.renderSims=function(){ const el=document.getElementById("sims"); if(!el||el.children.length) return;
 el.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'+
  SIMS.map(s=>`<button style="padding:22px 8px;font-size:18px;border-radius:16px" onclick="openSim('https://phet.colorado.edu/sims/html/${s[0]}/latest/${s[0]}_zh_CN.html')">${s[1]}<br><small>${s[2]} · 联网</small></button>`).join("")+
  WEB.map(s=>`<button style="padding:22px 8px;font-size:18px;border-radius:16px" onclick="openSim('${s[0]}')">${s[1]}<br><small>${s[2]} · 联网</small></button>`).join("")+'</div>'; };
 window.renderSims();
 window.openSim=u=>{ let c=document.getElementById('simBox'); if(!c){c=document.createElement('div');c.id='simBox';c.style.cssText='position:fixed;left:0;right:0;bottom:0;top:0;z-index:2147483646;background:#000';document.body.appendChild(c);} c.innerHTML='<iframe src="'+u+'" style="width:100%;height:100%;border:0" allowfullscreen></iframe>'; c.hidden=false; if(window.AndroidBridge&&AndroidBridge.setLandscape)AndroidBridge.setLandscape(true); };
})();

// detail overlay (div, not <dialog> top-layer)
window.openDetailOverlay=()=>{const d=document.getElementById('detail');d.hidden=false;d.scrollTop=0;};
window.closeDetail=()=>{document.getElementById('detail').hidden=true;};
window.goHome=()=>{const po=document.getElementById('playerOverlay');if(po)po.remove();const c=document.getElementById('simBox');if(c){c.hidden=true;c.innerHTML='';}if(window.AndroidBridge&&AndroidBridge.setLandscape)AndroidBridge.setLandscape(false);closeDetail();['pick','library','explore','path','track','archive'].forEach(k=>{const el=document.getElementById('tab-'+k);if(el){el.hidden=k!=='pick';el.style.display='';}});document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab==='pick'));try{localStorage.setItem('growth_last_tab','pick')}catch(e){}pool=null;render();window.scrollTo(0,0);};

// build-46 UI: brand header hides on scroll down, shows near top
(function(){var lastY=0;window.addEventListener('scroll',function(){var y=window.scrollY||0;var b=document.getElementById('brand');if(b){b.style.transform=(y>90&&y>lastY)?'translateY(-110%)':'translateY(0)';b.style.opacity=(y>90&&y>lastY)?'0':'1';}lastY=y;},{passive:true});})();

// build-46 filter panel UI only: collapse + selected summary (no filter logic change)
(function(){
  var panel=document.getElementById("filterPanel"),toggle=document.getElementById("filterToggle"),sum=document.getElementById("filterSummary");
  if(!panel||!toggle||!sum)return;
  function refresh(){
    var parts=[];
    ["versions","stages","cats"].forEach(function(id){
      var b=document.querySelector("#"+id+" button.active");
      if(b&&!/^全部/.test(b.textContent.trim()))parts.push(b.textContent.trim());
    });
    document.querySelectorAll("#states button.active").forEach(function(b){parts.push(b.textContent.trim())});
    sum.innerHTML=parts.length?parts.map(function(t){return '<span class="fsum">'+t+'</span>'}).join(""):'<span class="fsum none">全部种子</span>';
  }
  toggle.onclick=function(){
    var open=panel.hidden;
    panel.hidden=!open;
    toggle.textContent=open?"收起 ▴":"筛选 ▾";
  };
  document.getElementById("filterBox").addEventListener("click",function(e){
    if(e.target.tagName==="BUTTON"&&e.target!==toggle)setTimeout(refresh,0);
  });
  refresh();
})();

// build-47 lazy load: resources + extra seeds after first paint
let _resLoaded=false,_resCbs=[];
window.ensureResources=function(cb){if(_resLoaded){cb&&cb();return;}if(cb)_resCbs.push(cb);if(window._resLoading)return;window._resLoading=true;var s=document.createElement('script');s.src='resources.js';s.onload=function(){_resLoaded=true;RES=window.GROWTH_RESOURCES||[];var c=document.getElementById('resCats');if(c&&!c.children.length){c.innerHTML=["",...new Set(RES.map(r=>r.category))].map(x=>`<button data-rcat="${x}" class="${x===""?"active":""}">${x||"全部分类"}</button>`).join("");}_resCbs.forEach(f=>f());_resCbs=[];};document.head.appendChild(s);};
(function(){var tries=0;var load=function(){ensureResources();var s=document.createElement('script');s.src='seeds_extra.js';s.onload=function(){if(window.GROWTH_EXTRA&&window.GROWTH_EXTRA.length&&!window._extraMerged){window._extraMerged=true;DATA.push(...window.GROWTH_EXTRA);var sc=document.getElementById('scene');var cur=sc.value;sc.innerHTML='<option value="">全部场景</option>'+[...new Set(DATA.map(d=>d.scene))].map(x=>`<option>${x}</option>`).join('');sc.value=cur;pool=null;render();}};s.onerror=function(){if(++tries<3)setTimeout(load,1000);};document.head.appendChild(s);};setTimeout(load,300);})();
