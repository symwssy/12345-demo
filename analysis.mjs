export const cases = [
  { label: "门诊慢特病", text: "我在芜湖长期吃药，想申请门诊慢特病待遇，需要先准备哪些材料？" },
  { label: "居住证办理", text: "我刚搬到芜湖，想办理居住证，想知道到哪里咨询申领流程。" },
  { label: "复合诉求", text: "我想办理居住证，同时想咨询门诊慢特病待遇申请。" },
  { label: "规则未覆盖", text: "我想给社区老年活动室增加一张乒乓球桌，请问找谁提建议？" },
];

const rules = [
  {
    intent: "门诊慢特病待遇咨询",
    terms: /门诊慢特病|慢特病待遇/,
    department: "医疗保障部门",
    title: "门诊慢特病待遇申请办理指南",
    url: "https://ybj.wuhu.gov.cn/ztzl/ybzszl/mxbp/8411467.html",
    draft: "您好，您咨询的门诊慢特病待遇可先查阅医保部门办理指南。请补充参保地及想咨询的病种，由工作人员协助核实申请条件和材料。",
  },
  {
    intent: "居住证办理咨询",
    terms: /居住证/,
    department: "公安部门（居住地辖区）",
    title: "居住证申领、签注及变更登记办理指南",
    url: "https://weda.wuhu.gov.cn/openness/public/6596841/33815851.html",
    draft: "您好，您可参考居住证办理指南。请告知您的居住地和需要办理的事项，由工作人员协助核实受理窗口、材料及办理条件。",
  },
];

export const workflow = [
  ["诉求理解", "接收群众原话。原型提取事由、时间、地点和期望处理方式，并保留原文供核验。"],
  ["分类与路由", "依据事项目录识别意图并推荐承办部门。复合诉求逐项核对，职责不清时转人工研判。"],
  ["政策依据", "按意图检索候选来源。核对政策地域、有效时间和适用条件，再决定哪些证据可用于答复。"],
  ["草稿生成", "把诉求、建议和依据组装成供审核的草稿。缺少办理条件或证据时，草稿提示补充信息。"],
  ["质量检查", "检查信息缺失、政策适用范围和无依据承诺，将待核验事项交给审核员。"],
  ["人工确认", "审核员查看原文、草稿和依据，决定确认或退回。可在完整工作台体验角色交接。"],
];

export function analyze(raw) {
  const trace = [];
  function step(index, run) {
    const start = performance.now();
    const value = run();
    trace.push({ name: workflow[index][0], ms: performance.now() - start });
    return value;
  }
  const summary = step(0, () => {
    const text = raw.trim().replace(/\s+/g, " ");
    return text.length > 100 ? text.slice(0, 100) + "…" : text;
  });
  const matches = step(1, () => rules.filter(rule => rule.terms.test(raw)));
  const sources = step(2, () => matches.map(({ title, url }) => ({ title, url })));
  const draft = step(3, () => matches.map(rule => rule.draft).join("\n"));
  const quality = step(4, () => {
    if (!matches.length) return "需人工研判。建议明确事发地、具体事项和希望解决的问题。";
    return (matches.length > 1 ? "检测到多个事项，需分别核实处理。 " : "")
      + "仅匹配候选指南。请人工核对地域、时效、办理条件以及输入中可能尚未识别的其他事项。";
  });
  return { summary, matches, sources, draft, quality, trace };
}
