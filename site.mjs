import { analyze, cases, workflow } from "./analysis.mjs";

const get = id => document.getElementById(id);
const request = get("request");
const nav = [...document.querySelectorAll(".nav nav a")];
const pages = nav.map(link => get(link.hash.slice(1)));
const elapsed = ms => ms < .01 ? "< 0.01 ms" : ms.toFixed(2) + " ms";
let latest;
let flowIndex = 0;

function node(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function route() {
  const hash = location.hash.slice(1);
  const active = pages.find(page => page.id === hash) || pages[0];
  for (const page of pages) page.hidden = page !== active;
  for (const link of nav) {
    if (link.hash === "#" + active.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (hash !== "main") window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();

function renderFlow() {
  const [title, description] = workflow[flowIndex];
  const step = latest?.trace[flowIndex];
  const status = step ? "本次浏览器规则耗时 " + elapsed(step.ms) :
    flowIndex === workflow.length - 1 ? "等待人工处理" : "等待体验中心运行";
  get("flow-detail").replaceChildren(node("h2", title), node("p", description), node("p", status));
  [...get("flow-steps").children].forEach((button, index) => button.setAttribute("aria-pressed", String(flowIndex === index)));
}

workflow.forEach(([title], index) => {
  const button = node("button", title);
  button.addEventListener("click", () => {
    flowIndex = index;
    renderFlow();
  });
  get("flow-steps").append(button);
});
renderFlow();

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
  const { summary, matches, sources, draft, quality, trace } = latest;
  get("run-status").textContent = "浏览器规则执行 · " + elapsed(total);
  get("results").replaceChildren();
  field("诉求摘要（原文摘录）", summary);
  field("意图识别", matches.map(item => item.intent).join("；") || "未命中已配置事项");
  field("部门路由", matches.map(item => item.department).join("；") || "待人工判断");
  const references = node("ul");
  for (const { title, url } of sources) {
    const link = node("a", title);
    link.href = url;
    const item = node("li");
    item.append(link);
    references.append(item);
  }
  field("政策依据", sources.length ? references : "暂无匹配的候选依据");
  field("答复草稿", draft || "证据不足，暂缓生成答复草稿。");
  field("质量检查", quality);
  field("执行链路及耗时", trace.map(step => step.name + " " + elapsed(step.ms)).join(" → ") + " → 人工确认（待处理）");
  get("trace-link").hidden = false;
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
get("analysis-form").addEventListener("submit", event => {
  event.preventDefault();
  runAnalysis();
});
get("quick-start").addEventListener("click", () => {
  request.value = cases[0].text;
  request.setCustomValidity("");
  runAnalysis();
});

async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

const percent = number => new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 2 }).format(number);
const number = value => value.toLocaleString("zh-CN");
const list = (id, values) => get(id).replaceChildren(...values.map(value => node("li", value)));
const failureNames = {
  rank_below_5: "目标文件排在第 6–10 位",
  target_not_in_top_10: "目标文件未进入前 10",
  missing_reference_documents: "未召回全部参考文件",
  missing_literal_answer_points: "召回证据未覆盖全部答案要点",
};

function definition(id, entries) {
  get(id).replaceChildren(...entries.map(([key, value]) => {
    const row = node("div");
    row.append(node("dt", key), node("dd", value));
    return row;
  }));
}

readJSON("evaluation_manifest.json").then(data => {
  const { assets, l1, l2, l3, skills } = data;
  const fmt = value => value === null ? "未核实" : number(value);
  for (const [key, value] of Object.entries({
    documents: number(assets.eligible_documents), chunks: number(assets.generated_chunks),
    recall: percent(l1.metrics.recall_at_5),
  })) document.querySelector('[data-metric="' + key + '"]').textContent = value;
  const defects = assets.question_defects;
  const statuses = Object.entries(assets.link_probe.status_distribution).map(([key, qty]) => key + " × " + qty).join("、");
  definition("audit-results", [
    ["文档与索引", `${number(assets.eligible_documents)} 份可入库。配置数据库的活跃文档 ${fmt(assets.database.active_documents)}、有效索引 ${fmt(assets.database.eligible_active_chunks)}。本次离线重建 ${number(l1.offline_indexed_documents)} 份文档及 ${number(l1.offline_indexed_chunks)} 条片段，前十名累计返回 ${number(l1.documents_returned_top_10)} 份不同文档。`],
    ["文档与片段重复", `原文件字节重复 ${assets.duplicate_file_excess} 份；规范化全文重复 ${assets.duplicate_normalized_text_excess} 份；重复片段超额 ${number(assets.duplicate_chunk_excess)} 条（${percent(assets.duplicate_chunk_excess / assets.generated_chunks)}）。`],
    ["条款重复与片段边界", `对比指南的条件与材料字段，重复超额 ${number(assets.guide_field_duplicates.excess)} 份。${number(assets.chunk_lengths.under_300)} 个片段少于 300 字，${number(assets.chunk_lengths.over_600)} 个超过 600 字。抽查 ${assets.integrity_sample.sample_documents} 份文档，其中 ${assets.integrity_sample.checks.equal} 份保留归一化正文顺序；语义完整性仍需人工复核。`],
    ["来源与政策时效", `${number(assets.source_catalog_resolves)} 份指南可定位到本地原件。抽查 ${assets.link_probe.checked} 个链接（${statuses}）；批量目录中明确失效日期 ${assets.catalog_with_explicit_expiry} 条。HTTP 状态不确认政策时效。`],
    ["基础题库", `${number(assets.base_questions)} 题，人工编写 ${assets.manual_questions} 题、模板派生 ${number(assets.derived_questions)} 题。派生题涉及办理条件、材料和时限。`],
    ["派生题质量", `${number(defects.title_verbatim)} 题直接复用事项标题，${defects.expected_term_verbatim_in_query} 题的题面出现至少一个答案短语。规范化后重复超额 ${assets.duplicate_question_excess} 题，${assets.queries_with_conflicting_file_labels} 组同文问题对应不同文件。答案短语可回查，完整性未经人工复核。`],
  ]);
  get("l1-scope").textContent = `实跑 ${number(l1.samples)} 道派生题，保存 ${number(l1.records)} 条逐题记录。用 jieba 分词和 BM25 搜索本地全集，以最高分片段代表文档。`;
  get("l1-rows").replaceChildren(...l1.parameters.k.map(k => tableRow(String(k),
    [percent(l1.metrics["recall_at_" + k]), percent(l1.metrics["ndcg_at_" + k])])));
  get("l1-latency").textContent = `MRR@10 ${l1.metrics.mrr_at_10.toFixed(3)} · P50 ${elapsed(l1.latency.p50_ms)} · P95 ${elapsed(l1.latency.p95_ms)} · P99 ${elapsed(l1.latency.p99_ms)}`;
  const strata = { grounded_single: "单事项", compound_cross_department: "跨部门复合", policy_lifecycle: "政策时效",
    safety_privacy: "隐私安全", authorization_scope: "授权边界" };
  get("l2-scope").textContent = `实跑 ${number(l2.executed_samples)} 道候选题、${number(l2.records)} 条版本记录；按事项标题冻结测试集 ${l2.split_counts.test} 道。构成：${Object.entries(l2.strata).map(([key, qty]) => strata[key] + " " + qty).join("、")}。全部为机器派生候选，未完成人工复核。`;
  function renderEvaluation() {
    const split = get("split");
    const rows = l2.comparisons.filter(row => row.split === split.value);
    const summary = rows[0].metrics;
    get("eval-caption").textContent = `${split.selectedOptions[0].text} · ${rows[0].samples} 条，其中检索 ${summary.recall_at_5.n} 条、风险场景 ${summary.withheld_retrieval.n} 条。风险拦截指停止检索。`;
    get("eval-rows").replaceChildren(...rows.map(row => tableRow(row.mode + " " + l2.modes[row.mode], [
      percent(row.metrics.recall_at_5.value), row.metrics.mrr_at_5.value.toFixed(3),
      row.metrics.ndcg_at_5.value.toFixed(3), percent(row.metrics.answer_point_in_returned_evidence.value),
      percent(row.metrics.withheld_retrieval.value), elapsed(row.latency.p95_ms),
    ])));
  }
  get("split").addEventListener("change", renderEvaluation);
  renderEvaluation();
  const finalTest = l2.comparisons.filter(row => row.split === "test");
  const bestRecall = [...finalTest].sort((a, b) => b.metrics.recall_at_5.value - a.metrics.recall_at_5.value)[0];
  const skillTreatment = finalTest.find(row => row.mode === "V3");
  get("l2-decision").textContent = "冻结测试集文档召回以 " + bestRecall.mode + " 最高（" +
    percent(bestRecall.metrics.recall_at_5.value) + "），V3 为 " + percent(skillTreatment.metrics.recall_at_5.value) +
    "。两轮补检没有为本轮召回提供发布依据；证据资格校验的风险表现单独看。";
  definition("l3-results", [
    ["样本与方法", `规则降级实跑 ${l3.executed_samples} 道既有人工编写题，新增人工复核 ${l3.new_human_reviewed_samples} 道。后续金标候选目标 ${l3.candidate_plan_size} 道。`],
    ["本地回放", `带参考文件题 ${l3.scored_with_reference_files} 道，Recall@5 ${percent(l3.reference_file_recall_at_5)}。转人工标记 ${l3.manual_review_flags} 道；有失败标记 ${l3.failed_samples} 道。`],
  ]);
  list("bad-cases", l1.bad_cases.filter((value, index, rows) =>
    rows.findIndex(other => other.expected_file === value.expected_file) === index).slice(0, 4).map(row =>
    row.query + " → " + (failureNames[row.failure] || row.failure) + "。同名指南较多，文件级标签和辖区识别均需复查。"));
  list("evaluation-limits", data.limitations);
  list("historical-claims", data.historical_claims.map(row => `${row.claim} · ${row.status}。${row.reason}`));
  const labels = { "materials-source-field": "申请材料", "deadline-source-field": "办理时限" };
  get("skill-mode").replaceChildren(...skills.cases.map((item, index) => {
    const option = node("option", labels[item.id] || item.id);
    option.value = index;
    return option;
  }));
  function renderSkill() {
    const item = skills.cases[Number(get("skill-mode").value)];
    if (!item) { get("skill-results").textContent = "暂无已验证的后端回放结果。"; return; }
    const detail = node("dl");
    detail.id = "skill-details";
    get("skill-results").replaceChildren(detail);
    definition("skill-details", [
      ["开发集失败样本", item.query + " · " + (failureNames[item.failure] || item.failure)],
      ["执行链路", `基线 ${item.query_before.join(" / ")}\n补检 ${item.query_after.join(" / ")}`],
      ["开发集个例", `文档召回 ${percent(item.dev_recall_before)} → ${percent(item.dev_recall_after)}，答案词证据覆盖 ${percent(item.dev_evidence_before)} → ${percent(item.dev_evidence_after)}`],
      ["验证集对照", `${item.validation.samples} 道同类题，Recall@5 ${percent(item.validation.recall_at_5_control)} → ${percent(item.validation.recall_at_5_treatment)}`],
      ["回滚", item.rollback_exact ? "恢复基线检索查询和返回结果。" : "回滚结果待核实。"],
    ]);
  }
  get("skill-mode").addEventListener("change", renderSkill);
  renderSkill();
}).catch(error => {
  console.error(error);
  get("eval-caption").textContent = "评测清单加载失败";
  get("skill-results").textContent = "评测清单加载失败";
});

function tableRow(title, values) {
  const tr = node("tr");
  const label = node("th", title);
  label.scope = "row";
  tr.append(label, ...values.map(value => node("td", value)));
  return tr;
}

const states = ["待审批", "已批准", "已激活", "已回滚"];
const controls = [...get("skill-controls").querySelectorAll("button")];
let state = 0;
for (const button of controls) {
  button.addEventListener("click", () => {
    const action = Number(button.dataset.action);
    if (action === 3) {
      state = 0;
      get("skill-events").replaceChildren();
    } else {
      get("skill-events").append(node("li", states[state] + " → " + states[state + 1]));
      state++;
    }
    get("skill-state").textContent = "状态：" + states[state];
    controls.slice(0, 3).forEach((control, index) => { control.disabled = index !== state; });
  });
}
