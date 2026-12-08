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
const names = {
  bm25: "BM25", cap_and_split: "限额 + 拆分", diversity_cap: "多样性限额",
  hash_vector: "哈希向量", hybrid_rrf: "混合 RRF", rule_split: "规则拆分", topk_only: "仅扩大 Top-K",
};

readJSON("retrieval-results.json").then(data => {
  function renderEvaluation() {
    const split = get("split");
    const rows = data.filter(row => row.split === split.value);
    get("eval-caption").textContent = split.selectedOptions[0].text + " · " + rows[0].n + " 条";
    get("eval-rows").replaceChildren(...rows.map(row => {
      const tr = node("tr");
      const label = node("th", names[row.mode] || row.mode);
      label.scope = "row";
      tr.append(label, ...[
        percent(row.document_recall), row.mrr.toFixed(2), row.mean_irrelevant_chunks.toFixed(2), elapsed(row.p95_ms),
      ].map(value => node("td", value)));
      return tr;
    }));
  }
  get("split").addEventListener("change", renderEvaluation);
  renderEvaluation();
}).catch(() => { get("eval-caption").textContent = "评测数据加载失败"; });

readJSON("skill-results.json").then(data => {
  function renderSkill() {
    const rows = data[get("skill-mode").value];
    const list = node("dl");
    for (const row of rows) {
      const item = node("div");
      item.append(node("dt", row.query), node("dd",
        "检索词 " + row.queries.join(" / ") + " · " +
        (row.ids.length ? "命中政策证据" : "无政策命中（负例）")));
      list.append(item);
    }
    get("skill-results").replaceChildren(list);
  }
  get("skill-mode").addEventListener("change", renderSkill);
  renderSkill();
}).catch(() => { get("skill-results").textContent = "实验数据加载失败"; });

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
