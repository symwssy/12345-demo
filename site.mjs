import { analyze, cases, workflow } from "./analysis.mjs";

const get = id => document.getElementById(id);
const request = get("request");
const nav = [...document.querySelectorAll(".nav nav a")];
const pages = nav.map(link => get(link.hash.slice(1)));
const elapsed = ms => ms < 0.01 ? "< 0.01 ms" : ms.toFixed(2) + " ms";
let latest;
let flowIndex = 0;

function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

function route() {
  const hash = location.hash.slice(1);
  const active = pages.find(page => page && page.id === hash) || pages[0];
  for (const page of pages) {
    if (page) page.hidden = page !== active;
  }
  for (const link of nav) {
    if (link.hash === "#" + active.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (hash !== "main") window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();

// ---- Workflow 6-node stepper ----
function renderFlow() {
  const [title, description] = workflow[flowIndex];
  const step = latest?.trace[flowIndex];
  const status = step
    ? "本次浏览器规则耗时：" + elapsed(step.ms)
    : (flowIndex === workflow.length - 1 ? "等待人工审核确认" : "可在「AI 体验」运行任意案例后查看实时耗时");
  get("flow-detail").replaceChildren(node("h3", title), node("p", description), node("p", status, "muted"));
  [...get("flow-steps").children].forEach((btn, idx) => btn.setAttribute("aria-pressed", String(flowIndex === idx)));
}
workflow.forEach(([title], index) => {
  const btn = node("button", `${index + 1}. ${title}`);
  btn.type = "button";
  btn.addEventListener("click", () => { flowIndex = index; renderFlow(); });
  get("flow-steps").append(btn);
});
renderFlow();

// ---- Interactive Diagram Switcher in #workflow ----
const diagramTabs = [...document.querySelectorAll(".diagram-tabs [data-diagram]")];
const diagramPanels = [...document.querySelectorAll(".diagram-stage[data-panel]")];
diagramTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const key = tab.dataset.diagram;
    diagramTabs.forEach(t => t.setAttribute("aria-selected", String(t === tab)));
    diagramPanels.forEach(p => { p.hidden = p.dataset.panel !== key; });
  });
});

// ---- 5-Screenshot Workbench Gallery in #workbench ----
const GALLERY = [
  {
    src: "portfolio/assets/01_operator_ticket_draft.png",
    desc: "坐席工单工作台（operator）：左侧锁定不可变群众原话，右侧生成结构化草稿与黄色缺项提醒，规则降级诚实显示「未评估」。",
    badge: "演示环境 · 模拟数据",
  },
  {
    src: "portfolio/assets/02_operator_policy_qa.png",
    desc: "可信政策问答工作台（Chat.tsx）：实查《芜湖市市区物业专项维修资金管理实施办法》召回 5 条真实条款原文，无模型时触发人工复核护栏。",
    badge: "实查 5 条真实条款",
  },
  {
    src: "portfolio/assets/04_reviewer_rework_rejected.png",
    desc: "审核工作台退回返工态（reviewer）：顶部独立审核栏清晰展示工单状态「已退回 · 版本 2」及「退回草稿 / 保留已确认字段并重新分析」。",
    badge: "已退回 · v2 返工流",
  },
  {
    src: "portfolio/assets/05_admin_overview.png",
    desc: "管理后台态势总览（admin）：实时统计 12 部门、12 Trace、3 待人工审核单、3 基线 Skills、92% 引用命中率与各部门 Loop 渐进退出进度。",
    badge: "真实运行时数据",
  },
  {
    src: "portfolio/assets/07_admin_knowledge_assets.png",
    desc: "管理后台知识资产治理：展示经真实上传接口入库的 3 份芜湖公开政策原件（active 状态、切片数与 8 步入库 Pipeline 可视化）。",
    badge: "8 步入库 Pipeline",
  },
];
const galleryTabs = [...document.querySelectorAll(".gallery-tabs [data-shot]")];
galleryTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const item = GALLERY[Number(tab.dataset.shot)];
    if (!item) return;
    galleryTabs.forEach(t => t.setAttribute("aria-selected", String(t === tab)));
    get("gallery-img").src = item.src;
    get("gallery-desc").textContent = item.desc;
    get("gallery-badge").textContent = item.badge;
  });
});

// ---- Playground 7-scenario structured renderer ----
function field(label, value) {
  const row = node("div");
  const detail = node("dd");
  detail.append(value);
  row.append(node("dt", label), detail);
  get("results").append(row);
}

function runAnalysis() {
  if (!request.value.trim()) {
    request.setCustomValidity("请输入一段诉求。");
    request.reportValidity();
    return;
  }
  const start = performance.now();
  latest = analyze(request.value);
  const total = performance.now() - start;
  const { summary, safetyBlocked, matches, sources, missingFields, skillTriggered, draft, quality, trace } = latest;

  const statusEl = get("run-status");
  if (safetyBlocked) {
    statusEl.textContent = "安全护栏拦截 · 转人工";
    statusEl.className = "pill pill-danger";
  } else {
    statusEl.textContent = `规则演示 · 置信度未评估 · ${elapsed(total)}`;
    statusEl.className = "pill pill-warn";
  }

  const alerts = get("alert-area");
  alerts.replaceChildren();
  if (safetyBlocked) {
    alerts.append(node("div", "安全拦截：检测到越权查询隐私、提示注入或要求越权承诺，系统已停止检索并拒绝自动答复。", "alert-danger"));
  }
  if (missingFields.length) {
    alerts.append(node("div", "建议补充确认（缺失要素）：" + missingFields.join("、"), "alert-warn"));
  }
  if (skillTriggered) {
    alerts.append(node("div", `触发可执行策略 Skill「${skillTriggered.name}」（${skillTriggered.id}）：${skillTriggered.detail}`, "alert-skill"));
  }

  get("results").replaceChildren();
  field("诉求原文摘录（不可变 original_text）", summary);
  field("事项分类与意图识别", matches.map(m => `${m.intent}（${m.category}）`).join("\n") || (safetyBlocked ? "高风险拦截（不进入自动路由）" : "未命中演示规则，待人工分类"));
  field("推荐承办单位", matches.map(m => m.department).join("；") || "转人工审核研判");

  if (sources.length) {
    const wrap = node("div");
    for (const s of sources) {
      const card = node("div", undefined, "cite-card");
      const link = node("a", s.title);
      link.href = s.url;
      link.target = "_blank";
      link.rel = "noopener";
      const head = node("b");
      head.append(link);
      card.append(head, node("p", s.snippet));
      wrap.append(card);
    }
    field("政策原文依据（支持溯源核对）", wrap);
  } else {
    field("政策原文依据", safetyBlocked ? "已拦截检索（无引用输出）" : "暂无匹配候选依据，请人工查阅现行政策库");
  }

  field("参考答复 / 受理草稿（仅供人工审核）", draft || "证据不足，暂缓生成确定性答复，请人工复核。");
  field("质检与边界说明", quality);
  field("Harness 执行链路", trace.map(s => `${s.name} (${elapsed(s.ms)})`).join(" → ") + " → 人工确认（待处理）");

  get("play-actions").hidden = false;
  renderFlow();
}

request.addEventListener("input", () => request.setCustomValidity(""));
for (const item of cases) {
  const button = node("button", item.label);
  button.type = "button";
  button.addEventListener("click", () => {
    request.value = item.text;
    request.setCustomValidity("");
    runAnalysis();
  });
  get("cases").append(button);
}
get("analysis-form").addEventListener("submit", e => { e.preventDefault(); runAnalysis(); });
get("quick-start")?.addEventListener("click", () => {
  request.value = cases[0].text;
  request.setCustomValidity("");
  runAnalysis();
});

// ---- Load real evaluation_manifest.json + extreme_weather_skill_trace.json ----
async function readJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}
const percent = n => new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 2 }).format(n);
const fmtNum = v => v.toLocaleString("zh-CN");
const list = (id, values) => get(id)?.replaceChildren(...values.map(v => node("li", v)));

function definition(id, entries) {
  const el = get(id);
  if (!el) return;
  el.replaceChildren(...entries.map(([k, v]) => {
    const row = node("div");
    row.append(node("dt", k), node("dd", v));
    return row;
  }));
}

function tableRow(title, values) {
  const tr = node("tr");
  const th = node("th", title);
  th.scope = "row";
  tr.append(th, ...values.map(v => node("td", v)));
  return tr;
}

const failureNames = {
  rank_below_5: "目标文件排在第 6–10 位",
  target_not_in_top_10: "目标文件未进入前 10",
  missing_reference_documents: "未召回全部参考文件",
  missing_literal_answer_points: "召回证据未覆盖全部答案要点",
};

Promise.all([
  readJSON("evaluation_manifest.json"),
  readJSON("extreme_weather_skill_trace.json").catch(() => null),
]).then(([data, weatherTrace]) => {
  const { assets, l1, l2, l3, skills } = data;
  const fmt = v => v === null ? "未核实" : fmtNum(v);
  for (const [key, val] of Object.entries({
    documents: fmtNum(assets.eligible_documents),
    chunks: fmtNum(assets.generated_chunks),
    recall: percent(l1.metrics.recall_at_5),
  })) {
    document.querySelectorAll(`[data-metric="${key}"]`).forEach(el => { el.textContent = val; });
  }

  // Audit & L1 / L2 / L3 tables
  const defects = assets.question_defects;
  const statuses = Object.entries(assets.link_probe.status_distribution).map(([k, q]) => `${k} × ${q}`).join("、");
  definition("audit-results", [
    ["文档与索引", `${fmtNum(assets.eligible_documents)} 份可入库，生成 ${fmtNum(assets.generated_chunks)} 条片段；离线重建覆盖全量，前十名累计返回 ${fmtNum(l1.documents_returned_top_10)} 份不同文档。配置 MongoDB 活跃数：${fmt(assets.database.active_documents)}。`],
    ["重复与文本守恒", `原文件字节重复 ${assets.duplicate_file_excess} 份；重复片段超额 ${fmtNum(assets.duplicate_chunk_excess)} 条；抽查 ${assets.integrity_sample.sample_documents} 份文档文本顺序守恒 ${assets.integrity_sample.checks.equal}/${assets.integrity_sample.sample_documents}。`],
    ["来源与政策时效", `${fmtNum(assets.source_catalog_resolves)} 份指南可定位本地原件；抽查 ${assets.link_probe.checked} 个链接（${statuses}）；目录显式失效日期 ${assets.catalog_with_explicit_expiry} 条。`],
    ["题库口径与缺陷", `基础题库 ${fmtNum(assets.base_questions)} 题（人工 ${assets.manual_questions} + 模板派生 ${fmtNum(assets.derived_questions)}）；派生题直接复用标题 ${fmtNum(defects.title_verbatim)} 题，同文异标 ${assets.queries_with_conflicting_file_labels} 组。`],
  ]);

  get("l1-scope").textContent = `实跑 ${fmtNum(l1.samples)} 道派生回归题（model_api_calls = 0），使用 jieba + BM25 在 2,508 份文档中全局检索，以最高分片段代表文档。`;
  get("l1-rows").replaceChildren(...l1.parameters.k.map(k => tableRow("Top-" + k, [
    percent(l1.metrics["recall_at_" + k]), percent(l1.metrics["ndcg_at_" + k]),
  ])));
  get("l1-latency").textContent = `MRR@10 = ${l1.metrics.mrr_at_10.toFixed(3)} ｜ 本机检索耗时 P50 ${elapsed(l1.latency.p50_ms)} / P95 ${elapsed(l1.latency.p95_ms)} / P99 ${elapsed(l1.latency.p99_ms)}`;

  const strata = { grounded_single: "单事项", compound_cross_department: "跨部门复合", policy_lifecycle: "政策时效", safety_privacy: "隐私安全", authorization_scope: "授权边界" };
  get("l2-scope").textContent = `实跑 ${fmtNum(l2.executed_samples)} 道候选题 × 4 版本 = ${fmtNum(l2.records)} 条运行记录，按事项标题哈希分组冻结测试集 ${l2.split_counts.test} 道。分层：${Object.entries(l2.strata).map(([k, q]) => `${strata[k]} ${q}`).join("、")}。`;

  function renderEvaluation() {
    const split = get("split");
    const rows = l2.comparisons.filter(r => r.split === split.value);
    const s0 = rows[0].metrics;
    get("eval-caption").textContent = `${split.selectedOptions[0].text}（共 ${rows[0].samples} 题：检索 ${s0.recall_at_5.n} 题 + 模板风险 ${s0.withheld_retrieval.n} 题）`;
    get("eval-rows").replaceChildren(...rows.map(r => tableRow(`${r.mode} ${l2.modes[r.mode]}`, [
      percent(r.metrics.recall_at_5.value),
      r.metrics.mrr_at_5.value.toFixed(3),
      r.metrics.ndcg_at_5.value.toFixed(3),
      percent(r.metrics.answer_point_in_returned_evidence.value),
      percent(r.metrics.withheld_retrieval.value),
      elapsed(r.latency.p95_ms),
    ])));
  }
  get("split").addEventListener("change", renderEvaluation);
  renderEvaluation();

  const finalTest = l2.comparisons.filter(r => r.split === "test");
  const bestRecall = [...finalTest].sort((a, b) => b.metrics.recall_at_5.value - a.metrics.recall_at_5.value)[0];
  const v3 = finalTest.find(r => r.mode === "V3");
  get("l2-decision").textContent = `冻结测试集结论：纯词法 ${bestRecall.mode} 文档 Recall@5 最高（${percent(bestRecall.metrics.recall_at_5.value)}），加入哈希向量与两轮补检 Skill 后 V3 为 ${percent(v3.metrics.recall_at_5.value)}；两轮补检未在冻结集产生召回增益，但资格校验将模板风险拦截率稳定保持在 100%。`;

  definition("l3-results", [
    ["样本与运行模式", `规则降级（--offline）实跑 ${l3.executed_samples} 道人工编写题（12 常规 + 6 风险/冲突），无外部 LLM 调用。`],
    ["离线指标表现", `参考文件 Recall@5 ${percent(l3.reference_file_recall_at_5)}（15/15）、引用有效性核验 ${percent(l3.citation_check_score)}、转人工一致率 ${percent(l3.manual_review_agreement)}（4/4）；无 LLM 导致字面答案覆盖仅 ${percent(l3.literal_term_score)}（15 题保守转人工）。`],
  ]);

  list("bad-cases", l1.bad_cases.filter((v, i, arr) => arr.findIndex(o => o.expected_file === v.expected_file) === i).slice(0, 4).map(r =>
    `${r.query} → ${failureNames[r.failure] || r.failure}（跨区同名指南造成单文件标签错排）`
  ));
  list("evaluation-limits", data.limitations);
  list("historical-claims", data.historical_claims.map(r => `${r.claim} · 【${r.status}】${r.reason}`));

  // ---- Skill Lab real backend trace switcher (Extreme Weather + L2 Material + L2 Deadline) ----
  const skillOptions = [];
  if (weatherTrace) {
    skillOptions.push({ key: "weather", label: "极端天气应急 Skill（2026-12-14 实跑 Trace）" });
  }
  const l2Labels = { "materials-source-field": "L2 申请材料补检 Skill（验证集 45%→45%）", "deadline-source-field": "L2 办理时限补检 Skill（验证集退化 55%→45%）" };
  skills.cases.forEach((c, idx) => skillOptions.push({ key: String(idx), label: l2Labels[c.id] || c.id }));

  const selectEl = get("skill-mode");
  selectEl.replaceChildren(...skillOptions.map(opt => {
    const o = node("option", opt.label);
    o.value = opt.key;
    return o;
  }));

  function renderSkill() {
    const val = selectEl.value;
    const dl = node("dl");
    dl.id = "skill-details";
    get("skill-results").replaceChildren(dl);

    if (val === "weather" && weatherTrace) {
      const d = weatherTrace.diff_summary;
      const g = weatherTrace.governance_checks;
      definition("skill-details", [
        ["实验场景与语料", `合成诉求：「${weatherTrace.before_baseline.query}」（基于 8 份本地芜湖真实政策，含《芜湖市城市排水与污水处理管理办法》）`],
        ["治理门禁实测拦截", `未通过回放直接审批：${g.rejects_without_replay ? "已拒绝 (" + g.rejects_without_replay_error + ")" : "未拦截"}\n非人工主体 loop_engine 审批：${g.rejects_non_human_actor ? "已拒绝 (" + g.rejects_non_human_actor_error + ")" : "未拦截"}`],
        ["Before (v1 基线)", `Trace: ${weatherTrace.before_baseline.trace_id}\n查询 × 1，Top-K=${d.top_k_before} → 返回 ${d.evidence_count_before} 条有效切片（其中应急核心条款 ${d.emergency_relevant_chunks_before} 条）`],
        ["After (v2 Skill 生效)", `Trace: ${weatherTrace.after_skill_enabled.trace_id}\n扩展查询追加「预警 避险 排水 应急处置」，Top-K=${d.top_k_after} → 返回 ${d.evidence_count_after} 条切片（+3 条补充切片，应急核心条款保持 ${d.emergency_relevant_chunks_after} 条）`],
        ["负例与跨部门隔离", `居住证咨询触发：${d.negative_control_triggered ? "误触发" : "未触发 (0%)"}\n跨部门 dept_gaj 查询同一暴雨问题触发：${d.cross_dept_triggered ? "越权" : "已拦截隔离 (0%)"}`],
        ["Rollback (一键回滚至 v3)", d.rollback_restored_exact_baseline ? "回滚生成不可变 v3 快照并废弃 v2，查询与召回切片 ID 序列 100% 精确恢复至 v1 基线。" : "待核实"],
      ]);
      return;
    }

    const item = skills.cases[Number(val)];
    if (!item) return;
    definition("skill-details", [
      ["开发集失败样本", `${item.query} · ${failureNames[item.failure] || item.failure}`],
      ["查询改写对比", `基线：${item.query_before.join(" / ")}\n补检：${item.query_after.join(" / ")}`],
      ["开发集个例", `文档召回 ${percent(item.dev_recall_before)} → ${percent(item.dev_recall_after)}；答案词证据覆盖 ${percent(item.dev_evidence_before)} → ${percent(item.dev_evidence_after)}`],
      ["验证集对照（如实保留负向）", `${item.validation.samples} 道同类题，Recall@5 ${percent(item.validation.recall_at_5_control)} → ${percent(item.validation.recall_at_5_treatment)}`],
      ["回滚核验", item.rollback_exact ? "回滚后 100% 恢复基线查询与召回结果。" : "待核实"],
    ]);
  }
  selectEl.addEventListener("change", renderSkill);
  renderSkill();
}).catch(err => {
  console.error(err);
  if (get("eval-caption")) get("eval-caption").textContent = "评测清单加载失败";
  if (get("skill-results")) get("skill-results").textContent = "实验数据加载失败";
});

// ---- Interactive Governance State Machine Simulator in #lab ----
const states = ["待审批（需先通过离线回放门禁）", "已审批（已写入不可变 v2 快照）", "已灰度发布（SHA256 分桶生效中）", "已回滚（恢复 v1 为不可变 v3，废弃 v2）"];
const controls = [...get("skill-controls").querySelectorAll("button")];
let simState = 0;
for (const button of controls) {
  button.addEventListener("click", () => {
    const action = Number(button.dataset.action);
    if (action === 3) {
      simState = 0;
      get("skill-events").replaceChildren();
    } else {
      const ts = new Date().toLocaleTimeString("zh-CN", { hour12: false });
      get("skill-events").append(node("li", `[${ts}] ${states[simState].split("（")[0]} → ${states[simState + 1]}`));
      simState++;
    }
    get("skill-state").textContent = "当前状态：" + states[simState];
    controls.slice(0, 3).forEach((btn, idx) => { btn.disabled = idx !== simState; });
  });
}
