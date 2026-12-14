# 12345 政务热线智能工单 Agent
**AI 产品经理作品集｜完整产品方案、需求分析与系统设计文档（V2.0 图谱完备版）**

> **项目属性：** 个人独立项目 · 2026 长三角（芜湖）算力算法创新应用大赛「鸠兹听澜」赛题驱动 · 事后产品化整理与实机验收  
> **源码基线：** `043452b371eded98a14d47b4ca47357a9b5f87fe` + Stage 2 本地修复（`pytest 177 passed, 2 skipped` · `next build` 通过 · 三角色浏览器 10/10 断言通过）  
> **文档版本：** V2.0（完整补齐业务泳道图、4 套核心交互时序图、产品功能架构图、状态机、ER 数据模型、实机界面标注、离线分层评测与 Bad Case 治理复盘）  
> **演示入口：** [在线静态体验站](https://symwssy.github.io/12345-demo/) · [公开展示仓库](https://github.com/symwssy/12345-demo)

---

## 目录

1. [项目立项、业务痛点与 MVP 边界](#1-项目立项业务痛点与-mvp-边界)
2. [用户画像与端到端业务旅程图](#2-用户画像与端到端业务旅程图)
3. [需求优先级（R01–R07）与 AI 方案取舍](#3-需求优先级r01r07与-ai-方案取舍)
4. [产品功能架构与四层系统拓扑](#4-产品功能架构与四层系统拓扑)
5. [核心业务泳道流程图（跨角色协作）](#5-核心业务泳道流程图跨角色协作)
6. [核心交互时序图 ①：智能立单与工单生成转派](#6-核心交互时序图-智能立单与工单生成转派)
7. [核心交互时序图 ②：审核退回、CAS 并发与返工保护](#7-核心交互时序图-审核退回cas-并发与返工保护)
8. [工单状态机、核心数据模型（ER）与权限矩阵](#8-工单状态机核心数据模型er与权限矩阵)
9. [核心交互时序图 ③：可信政策问答与 RAG 防幻觉校验](#9-核心交互时序图-可信政策问答与-rag-防幻觉校验)
10. [PRD 核心界面实机走查与异常策略](#10-prd-核心界面实机走查与异常策略)
11. [核心交互时序图 ④：反馈驱动 Skill 治理与极端天气 Bad Case 复盘](#11-核心交互时序图-反馈驱动-skill-治理与极端天气-bad-case-复盘)
12. [分层 AI 评测体系、实测结果与后续 Roadmap](#12-分层-ai-评测体系实测结果与后续-roadmap)

---

## 1. 项目立项、业务痛点与 MVP 边界

**一句话产品定位：** 面向 12345 政务热线坐席与审核人员，提供从群众口语诉求文本到**可编辑、可核验、可转派**工单草案的 AI 辅助工作台；以**人工确认、政策溯源、受控演进**守住政务高敏感场景的可信底线。

| 业务问题假设（待真实访谈验证） | 产品目标 | 计划验证方式 |
|---|---|---|
| 口语诉求长文本整理耗时、时间/地点/对象易遗漏 | 降低重复录入成本，提升工单要素完整率 | 同批案例人工填单 vs AI 辅助填单对照计时与完整率统计 |
| 事项分类体系庞大、多意图与跨部门职责交叉 | 提高分类与承办单位推荐命中率，减少错派退单 | 标注标准分类及可接受承办单位集合评测 |
| 政策文件分散、有效期与适用属地复杂 | 输出附原文切片与版本的参考答复建议 | 逐条核对现行有效政策条款及适用条件 |
| AI 生成存在幻觉、越权与不可追溯风险 | 建立强制人工复核、保守拒答、并发与审计护栏 | 越权、过期政策、无依据、并发修改与重复提交专项测试 |

**产品边界（Scope vs. Non-Scope）：**
- **MVP 做什么：** 文本诉求录入与要素抽取、缺失项显式提醒、可编辑工单草案与部门建议、基于有效政策快照的可信问答与转工单联动、三角色权限隔离与审核退回返工、受控策略治理原型。
- **MVP 明确不做：** 不重建电话语音呼叫系统（ASR 预留后续接入）；**不自动对外正式答复群众**；**不自动向真实政务系统实际派单**；不虚构办理结果或政府采购上线经历。

---

## 2. 用户画像与端到端业务旅程图

市民是热线服务的最终受益者，但本工作台的直接使用者为热线内部三类角色：

```mermaid
flowchart LR
  subgraph S1["阶段 1：诉求受理"]
    A1["录入来电/线上文本"]
    P1["痛点：口语歧义、缺时间地点"]
    O1["AI 机会：原文锁定 + 要素抽取 + 缺项提醒"]
  end
  subgraph S2["阶段 2：意图与职责判断"]
    A2["判定事项大类/细类与承办单位"]
    P2["痛点：多意图复合、跨部门职责交叉"]
    O2["AI 机会：分类目录匹配 + 推荐理由展示"]
  end
  subgraph S3["阶段 3：政策条款核查"]
    A3["检索现行政策与办事指南"]
    P3["痛点：文件分散、易误引失效/异地口径"]
    O3["AI 机会：Hybrid 检索 + 状态/有效期/权限校验"]
  end
  subgraph S4["阶段 4：工单草案填报"]
    A4["撰写标题、摘要与预回复/回访话术"]
    P4["痛点：重复编辑、话术口径不统一"]
    O4["AI 机会：结构化草稿 + 政策问答一键转单"]
  end
  subgraph S5["阶段 5：审核与流转"]
    A5["复核事实、依据并确认或退回"]
    P5["痛点：错派误答难追责、多人并发覆盖"]
    O5["AI 机会：原文对照 + 退回返工 + CAS/RBAC 护栏"]
  end
  S1 --> S2 --> S3 --> S4 --> S5
```

| 角色 | 账号（Demo） | 工作目标 | 典型痛点（公开抽象，非实地调研） | 本产品核心价值 |
|---|---|---|---|---|
| **热线坐席** | `operator` (`agent`) | 高效接诉、准确填单、快速查政策 | 整理耗时、遗漏关键要素、找政策慢 | 一键生成可编辑草案 + 缺项提醒 + 问答转草稿 |
| **审核/分派员** | `reviewer` (`reviewer`) | 严控错派与错误承诺，高效复核 | 原文与草案割裂、缺乏政策依据对照 | 同屏对照不可变原文/依据/历史差异，支持退回返工 |
| **运营管理员** | `admin` (`admin`) | 维护政策时效、监督质量、治理策略 | 失效政策误引用、错误反馈污染线上 | 8 步知识入库治理、离线回放审批与版本一键回滚 |

---

## 3. 需求优先级（R01–R07）与 AI 方案取舍

### 3.1 需求优先级矩阵

| ID | 需求名称 | 优先级 | 验收标准 | 当前源码状态 |
|---|---|---|---|---|
| **R01** | 文本录入、诉求要素提取与缺项提醒 | **P0** | 原文不可变、缺失项写入 `missing` 并显式提示 | 已实现并经浏览器/单测验证 |
| **R02** | 结构化工单生成与事项分类 | **P0** | 字段符合 Schema、可人工编辑且留痕 `diff` | 已实现并经浏览器验证 |
| **R03** | 承办单位推荐与有效政策检索 | **P0** | 仅召回授权范围内 `active` 文档并附理由 | 已实现（入库真实芜湖政策实测通过） |
| **R04** | 回复/回访参考与无依据保守护栏 | **P0** | 无模型/无依据时标「未评估」或「需人工复核」 | 已实现并经浏览器验证 |
| **R05** | 草案保存、审核确认、退回与返工 | **P0** | 三态单向机 + RBAC + CAS `409` + 幂等创建 | 已实现（三角色 10/10 E2E 通过） |
| **R06** | 知识版本治理、审计追踪与分层评测 | **P1** | 失效/越权不引用、离线评测可复现 | 已实现 L1/L2/L3 离线评测与审计 |
| **R07** | 反馈闭环、记忆与受控 Skill 演进 | **P2** | 强制离线回放、人工审批、跨部门隔离与回滚 | 后端引擎与治理 Trace 已验证；后台全链审核 UI 规划中 |

### 3.2 AI 架构方案选型对比

| 维度 | 传统规则 + 关键词 | 单次 LLM + RAG | **固定 Harness 编排 + 规则护栏（当前选型）** | 自由循环多 Agent / 自动发布 |
|---|---|---|---|---|
| 口语理解与多意图适应性 | 弱 | 中 | **强（支持拆分与查询改写）** | 强 |
| 关键校验可控性（权限/失效） | 强 | 弱（易被提示注入绕过） | **强（确定性节点不可跳过）** | 弱（步骤与退出难预测） |
| 可观测性与审计追溯 | 中 | 弱 | **强（Trace + 引用版本 + Diff）** | 较弱 |
| 成本与响应可控性 | 低 / 快 | 中 / 中 | **可控（预算/超时/规则兜底降级）** | 高 / 波动大 |
| 产品结论 | 保留作对照组与无模型兜底 | 仅作基线，不作正式流程 | **MVP 最终选型** | 政务高风险场景明确拒绝 |

---

## 4. 产品功能架构与四层系统拓扑

```mermaid
flowchart TB
  subgraph L1["表现层（Next.js 15 三角色工作台）"]
    UI1["坐席工单工作台<br/>TicketStudio.tsx"]
    UI2["可信政策问答工作台<br/>Chat.tsx（支持一键转工单）"]
    UI3["审核返工控制栏<br/>退回 / 恢复草稿 / 保留字段重分析"]
    UI4["运营管理后台<br/>态势总览 / 知识资产 / 进化Loop / 记忆观测"]
  end

  subgraph L2["业务服务与确定性护栏层（FastAPI）"]
    GW["鉴权与安全边界<br/>Cookie会话 / CSRF Origin校验 / 服务端RBAC"]
    TS["工单领域服务 TicketAssistant<br/>三态机 / CAS乐观锁 / Idempotency-Key / 原文不可变"]
    KB["知识入库 Pipeline<br/>解析 → 清洗 → 切分 → 元数据 → 向量 → 关系"]
    GOV["策略治理中心 StrategyGovernor<br/>回放门禁 / 人工审批 / 不可变版本快照 / 一键回滚"]
  end

  subgraph L3["AI 编排与 RAG 能力层（可控 Harness）"]
    ORCH["Orchestrator 固定编排器"]
    RW["意图识别 & 多意图 Query 拆分"]
    RET["混合检索 Hybrid RRF（BM25 + Vector）"]
    QUAL["证据资格校验 EvidenceQualifier<br/>active 状态 / 有效期 / 部门权限"]
    GEN["回答与工单草拟 + Verifier 核验<br/>（无模型时自动规则降级标「未评估」）"]
    SK["SkillExecutor 受控执行器<br/>哈希灰度分桶 / 工作流扩展"]
  end

  subgraph L4["数据平面与独立事实平面"]
    FACT[("独立政策事实平面<br/>active 文档 / Chunk / 版本链 / 冲突关系")]
    BIZ[("业务与审计存储<br/>ticket_orders / traces / feedback_events / bad_cases")]
    MEM[("五层记忆与策略库<br/>工作/情景/用户/组织记忆 / skills / strategy_versions")]
  end

  L1 --> GW
  GW --> TS
  GW --> KB
  GW --> GOV
  TS --> ORCH
  ORCH --> RW --> RET --> QUAL --> GEN
  ORCH <--> SK
  KB --> FACT
  QUAL --> FACT
  TS --> BIZ
  GOV --> MEM
  SK --> MEM
```

---

## 5. 核心业务泳道流程图（跨角色协作）

下图完整呈现从群众诉求进入到坐席立单、AI 分析、审核员确认或退回返工、直至管理员策略治理的端到端跨角色协作路径：

```mermaid
flowchart TD
  subgraph C["市民 / 诉求来源"]
    C1(["提交口语化诉求文本<br/>（来电转写 / 线上留言）"])
  end

  subgraph OP["热线坐席（operator / agent）"]
    O1["录入诉求原文<br/>（或从政策问答页发起转单）"]
    O2["核对 AI 草稿、缺失项提示<br/>及政策依据片段"]
    O3["人工补充/修改字段<br/>点击「保存草稿」"]
    O4["根据退回原因修改<br/>或追加补充说明"]
  end

  subgraph AI["AI Harness 与确定性后端"]
    A1["锁定不可变 original_text<br/>派生服务端部门权限范围"]
    A2["混合检索 + EvidenceQualifier<br/>过滤过期/越权文档"]
    A3{"模型与有效证据<br/>是否可用？"}
    A4["LLM 抽取要素/分类/部门<br/>生成带引用草稿与话术"]
    A5["触发规则降级 / 保守拒答<br/>置信度标「未评估」"]
    A6["原子保存为 draft (v1)<br/>Idempotency-Key 防重复创建"]
    A7["保留 confirmed_fields<br/>重新分析并递增 revision"]
  end

  subgraph RV["审核员（reviewer）"]
    R1["打开待审工单（draft）<br/>同屏对照原文、草稿与依据"]
    R2{"核验是否准确<br/>且依据充分？"}
    R3["执行「审核退回」<br/>draft → rejected"]
    R4["执行「退回草稿」<br/>rejected → draft"]
    R5(["执行「审核确认」<br/>draft → confirmed（终态交接）"])
  end

  subgraph AD["运营管理员（admin）"]
    D1["维护政策入库与版本状态<br/>（active / 归档）"]
    D2["审核反馈/BadCase → 离线回放<br/>→ 人工审批发布或回滚 Skill"]
  end

  C1 --> O1 --> A1 --> A2 --> A3
  A3 -- 是 --> A4 --> O2
  A3 -- 否 --> A5 --> O2
  O2 --> O3 --> A6 --> R1 --> R2
  R2 -- 通过 --> R5
  R2 -- 退回 --> R3 --> R4 --> O4 --> A7 --> R1
  R3 -. 产生差异与反馈信号 .-> D2
  D1 -. 提供权威事实平面 .-> A2
```

---

## 6. 核心交互时序图 ①：智能立单与工单生成转派

对应接口：`POST /api/v1/tickets/analyze`、`POST /api/v1/tickets`（带 `Idempotency-Key`）、`GET /api/v1/tickets/{id}`。

```mermaid
sequenceDiagram
  autonumber
  actor Op as 热线坐席 (operator)
  participant Web as TicketStudio 前端
  participant API as FastAPI 路由 & RBAC
  participant Svc as TicketAssistant 服务
  participant RAG as RetrievalAgent + Qualifier
  participant LLM as LLM 客户端 / 规则兜底
  participant DB as DataStore (tickets / traces)

  Op->>Web: 输入诉求原文并点击「生成工单草稿与转派建议」
  Web->>API: POST /api/v1/tickets/analyze (Cookie 鉴权)
  API->>API: 解析服务端 principal（拒绝客户端伪造身份）
  API->>Svc: analyze(text, principal)
  Svc->>RAG: retrieve([text], top_k=4, allowed_dept_ids=scope)
  RAG->>RAG: BM25 + 向量 RRF → EvidenceQualifier 核验 active/有效期/权限
  RAG-->>Svc: 返回有效政策切片 evidence[]

  alt 模型密钥可用且返回合规 JSON
    Svc->>LLM: complete_json(要素/分类/部门/话术 Prompt + evidence)
    LLM-->>Svc: 结构化草稿 (analysis_mode="llm")
  else 无密钥 / 超时 / 解析失败
    Svc->>LLM: _heuristic(text) 确定性规则回退
    LLM-->>Svc: 规则草稿 (analysis_mode="heuristic_fallback", confidence=null)
  end

  Svc->>DB: 写入执行 trace (trace_id, latency_ms, usage, cost_status)
  Svc-->>Web: 返回 draft + evidence + trace_id + analysis_mode
  Web-->>Op: 展示草稿、黄色缺项提醒；降级时显示「未评估」

  Op->>Web: 人工核对/修订字段，点击「保存草稿」
  Web->>API: POST /api/v1/tickets (Header: Idempotency-Key)
  API->>Svc: save(draft, principal, idempotency_key)
  Svc->>DB: 原子检查幂等键（同 key 同载荷直接返回原工单；异载荷抛 409）
  Svc->>DB: 写入 ticket_orders (status="draft", revision=1, ai_initial_draft)
  Svc-->>Web: 返回已持久化工单（含 ticket_no）
  Web->>API: 刷新列表 GET /api/v1/tickets/{id}
  API->>RAG: 读回时复核 evidence 权威 chunk 状态
  API-->>Web: 返回经二次校验的工单详情
```

---

## 7. 核心交互时序图 ②：审核退回、CAS 并发与返工保护

对应接口：`PATCH /api/v1/tickets/{id}`、`POST /api/v1/tickets/{id}/supplements`、`POST /api/v1/tickets/{id}/reanalyze`。

```mermaid
sequenceDiagram
  autonumber
  actor Op as 坐席 (operator)
  actor RvA as 审核员 A (reviewer)
  actor RvB as 审核员 B (并发)
  participant API as FastAPI / TicketAssistant
  participant DB as DataStore (CAS 乐观锁)

  Note over Op,API: 1. 越权拦截验证
  Op->>API: PATCH /tickets/{id} (status="confirmed", revision=1)
  API-->>Op: 403 Forbidden（坐席无状态流转权）

  Note over RvA,DB: 2. 正常退回与返工恢复
  RvA->>API: PATCH /tickets/{id} (status="rejected", revision=1, note="审核退回")
  API->>DB: cas_upsert(expected_revision=1 → revision=2, 记录 history diff)
  DB-->>API: 成功 (status="rejected", revision=2)
  API-->>RvA: 200 OK

  RvA->>API: PATCH /tickets/{id} (status="draft", revision=2, note="退回草稿")
  API->>DB: cas_upsert(expected_revision=2 → revision=3)
  DB-->>API: 成功 (status="draft", revision=3)

  Note over RvA,API: 3. 并发冲突 (409) 与原文防篡改 (400)
  RvB->>API: PATCH /tickets/{id} (stale revision=2, status="confirmed")
  API-->>RvB: 409 Conflict（StaleRevision，提示刷新）

  RvA->>API: PATCH /tickets/{id} (revision=3, fields.original_text="篡改原文")
  API-->>RvA: 400 Bad Request（ForbiddenField，原文不可变）

  Note over RvA,DB: 4. 保护人工已确认字段的重新分析与终态确认
  RvA->>API: POST /tickets/{id}/reanalyze (revision=3)
  API->>API: 重新生成建议但跳过 confirmed_fields 集合
  API->>DB: cas_upsert(revision=3 → 4)
  RvA->>API: PATCH /tickets/{id} (status="confirmed", revision=4)
  API->>DB: cas_upsert(status="confirmed" 终态, revision=5)
  DB-->>RvA: 200 OK（后续不可再流转）
```

---

## 8. 工单状态机、核心数据模型（ER）与权限矩阵

### 8.1 源码核实工单状态机（`backend/app/ticket/service.py:27-28`）

```mermaid
stateDiagram-v2
  [*] --> draft : POST /api/v1/tickets<br/>(Idempotency-Key 幂等创建, v1)
  draft --> rejected : PATCH status=rejected<br/>(仅 reviewer / 系统 admin)
  rejected --> draft : PATCH status=draft<br/>(退回草稿返工, revision+1)
  draft --> draft : PATCH fields / POST supplements / POST reanalyze<br/>(CAS 锁, 保护 confirmed_fields 与 original_text)
  rejected --> rejected : POST reanalyze / POST supplements
  draft --> confirmed : PATCH status=confirmed<br/>(仅 reviewer / 系统 admin, 终态)
  confirmed --> [*]
```

> **源码核实说明：** V1.0 建议稿曾设想独立 `pending_review`（待审核）中间态；实际源码采用精简严格三态机 `TICKET_STATUSES = ("draft", "confirmed", "rejected")`，保存即进入审核员可见的 `draft`，`confirmed` 为终态（`TICKET_TRANSITIONS["confirmed"] = set()`）。

### 8.2 核心业务与治理数据模型（ER 图）

```mermaid
erDiagram
  TICKET_ORDER ||--o{ TICKET_SUPPLEMENT : "追加续记(不改原文)"
  TICKET_ORDER ||--o{ TICKET_HISTORY : "状态与字段Diff留痕"
  TICKET_ORDER }o--|| TRACE : "关联分析 source_trace_id"
  DOCUMENT ||--|{ CHUNK : "解析切分(版本绑定)"
  TRACE }o--o{ CHUNK : "引用溯源 citations"
  TRACE ||--o{ FEEDBACK_EVENT : "人工纠偏/点踩信号"
  FEEDBACK_EVENT ||--o| BAD_CASE : "归因与待审核队列"
  BAD_CASE }o--o{ SKILL : "受控合成候选策略"
  SKILL ||--|{ STRATEGY_VERSION : "不可变审批/回滚快照"
  SKILL ||--o{ STRATEGY_EXECUTION : "灰度分桶与命中记录"

  TICKET_ORDER {
    string _id PK
    string ticket_no
    string status "draft|rejected|confirmed"
    int revision "CAS 乐观锁版本号"
    string original_text "创建后不可变"
    json ai_initial_draft "服务端留存AI初稿"
    array confirmed_fields "人工已确认防覆写字段"
    string created_by
  }
  DOCUMENT {
    string _id PK
    string dept_id
    string title
    string version
    string status "active|archived|deleted"
    string effective_date
    string expiry_date
  }
  SKILL {
    string _id PK
    string scope "global|department"
    string dept_id
    string status "pending|active|deprecated"
    int version
    float gray_percent
    bool immutable
  }
```

### 8.3 服务端 RBAC 权限矩阵（`backend/app/api/routes/tickets.py:3-8`）

| 能力维度 | 坐席 (`agent`) | 审核员 (`reviewer`) | 部门管理员 (`admin`+`dept_id`) | 系统管理员 (`admin`) |
|---|---|---|---|---|
| 工单查看范围 | 仅本人创建 | 全部工单 | 仅本部门工单（只读） | 全部工单 |
| 编辑工单草案字段 | 仅本人草稿 | 全部未确认工单 | 禁止 | 允许 |
| 状态流转（确认/退回） | **403 拒绝** | 允许 | **403 拒绝** | 允许 |
| 篡改 `original_text` | **400 拒绝** | **400 拒绝** | **400 拒绝** | **400 拒绝** |
| 知识入库与 Skill 审批 | 禁止 | 禁止 | 仅本部门范围 | 全局权限 |

---

## 9. 核心交互时序图 ③：可信政策问答与 RAG 防幻觉校验

对应入口：`Chat.tsx` → `POST /api/v1/chat` → `POST /api/v1/tickets/from-chat`（问答一键转工单草稿）。

```mermaid
sequenceDiagram
  autonumber
  actor User as 坐席 / 审核员
  participant Chat as 可信政策问答工作台 (Chat.tsx)
  participant Orch as Harness Orchestrator
  participant Skill as SkillExecutor
  participant Ret as HybridRetriever (BM25+Vector)
  participant Qual as EvidenceQualifier
  participant Ver as AnswerAgent + VerifierAgent
  participant Tkt as POST /api/v1/tickets/from-chat

  User->>Chat: 提问「芜湖市市区首期物业专项维修资金交存标准与公示天数？」
  Chat->>Orch: POST /api/v1/chat (query, session_id)
  Orch->>Orch: 意图分类 + 多意图 Query 拆分 (QueryRewriter)
  Orch->>Skill: matching(query, dept_scope) & prepare(哈希灰度分桶)
  Skill-->>Orch: 返回 SkillPlan (queries[], top_k, instructions[])

  Orch->>Ret: 混合检索 RRF (BM25 jieba + Vector)
  Ret-->>Orch: 候选切片列表
  Orch->>Qual: 校验 doc.status=="active"、有效期、部门权限、去重配额
  Qual-->>Orch: 权威有效证据 citations[]

  alt 证据为空 / 命中政策冲突 / 模型离线降级
    Orch->>Ver: 触发保守安全护栏
    Ver-->>Orch: safety.requires_manual_review = true（拒绝编造承诺）
  else 证据充分且 LLM 可用
    Orch->>Ver: 基于 citations 生成带溯源答复并核验事实一致性
    Ver-->>Orch: verified answer + citations[]
  end

  Orch-->>Chat: 返回答复、citations[]、智能路由部门、safety 提示
  Chat-->>User: 展开显示 5 条真实条款原文与部门路由

  opt 需转为正式工单流转
    User->>Chat: 点击「创建待审核工单草稿」
    Chat->>Tkt: 透传原始诉求、citations 与 safety 元数据
    Tkt-->>Chat: 生成保留政策依据的草稿并跳转至工单工作台
  end
```

---

## 10. PRD 核心界面实机走查与异常策略

所有截图均采自 **2026-12-14 本地真实后端（上传入库 3 份芜湖公开政策）+ Next.js 15 生产构建（无开发水印）**，顶部导航统一标注「演示环境 · 模拟数据」：

1. **坐席工单工作台**（[01_operator_ticket_draft.png](portfolio/assets/01_operator_ticket_draft.png)）：以合成诉求「小区楼下烧烤店每天深夜营业，油烟和噪声严重，多次找物业未解决，希望尽快核实处理」实跑——左栏完整保留原话；右栏输出结构化草稿、黄色缺项提示（「诉求发生时间、具体地点或地址」）、事项分类与推荐单位，无模型密钥时置信度显式展示「未评估」，后端同步召回 4 条政策依据（含《芜湖市城市排水与污水处理管理办法》第二十二条禁排烹饪油烟条款）。
2. **可信政策问答工作台**（[02_operator_policy_qa.png](portfolio/assets/02_operator_policy_qa.png)）：实查《芜湖市市区物业专项维修资金管理实施办法》，展开展示 5 条原文切片与智能路由「住房和城乡建设局」，并在离线无 LLM 状态下保守提示「需人工审核确认」。
3. **审核工作台与返工流转**（[03_reviewer_audit_workbench.png](portfolio/assets/03_reviewer_audit_workbench.png)、[04_reviewer_rework_rejected.png](portfolio/assets/04_reviewer_rework_rejected.png)）：工单 `12345-2026121417481252CE` 在顶部独立审核控制栏完成 `草稿待审 (v1) → 已退回 (v2) → 退回草稿 (v3) → 审核确认 (v4)` 全生命周期验证。
4. **运营管理后台**（[05_admin_overview.png](portfolio/assets/05_admin_overview.png)、[06_admin_evolution_loop.png](portfolio/assets/06_admin_evolution_loop.png)、[07_admin_knowledge_assets.png](portfolio/assets/07_admin_knowledge_assets.png)）：态势总览实时统计 12 部门 / 12 Trace / 3 待审核单 / 3 Skills；知识资产页完整呈现 3 份真实政策原件与 8 步入库 Pipeline 状态；进化 Loop 展示 5 阶段受控闭环与可执行基线 Skill。

---

## 11. 核心交互时序图 ④：反馈驱动 Skill 治理与极端天气 Bad Case 复盘

### 11.1 受控 Skill 进化、审批与一键回滚时序图

```mermaid
sequenceDiagram
  autonumber
  participant Op as 人工纠偏 / 反馈采集
  participant Learn as OfflineLearner (受控提取)
  participant Replay as 离线回放门禁
  participant Gov as StrategyGovernor (强治理)
  actor Admin as 授权管理员 (人工决策)
  participant Exec as SkillExecutor (灰度执行)

  Op->>Learn: 写入已核验同部门 BadCase 证据与 Trace
  Learn->>Learn: 校验 repeated omissions (>=2) + 受控词表（中/英文）
  Learn-->>Gov: 生成 status="pending" 候选 Skill（绝不自动生效）

  Note over Gov,Admin: 门禁 1：拒绝非人工主体与未通过回放的审批
  Gov->>Gov: 拦截 actor="loop_engine" → Explicit human reviewer required
  Gov->>Gov: 拦截 replay.passed!=true → Passing replay required

  Gov->>Replay: 在留出/对照样本上回放候选 Skill
  Replay-->>Admin: 呈现召回变化、无关切片与延迟增量
  Admin->>Gov: approve(v2, actor=admin)
  Gov->>Gov: 校验 RBAC → 写入不可变 strategy_versions(v2) → 置 active

  Exec->>Exec: 按 user_id:session_id:skill:v2 稳定哈希分桶执行
  Exec-->>Admin: 记录 strategy_executions 命中与结果

  opt 发现验证集退化或无效扩召回
    Admin->>Gov: rollback(skill_id, actor=admin)
    Gov->>Gov: 恢复历史已审批 v1 为新不可变 v3，标记 v2 deprecated
    Gov-->>Exec: 线上立即恢复基线查询与召回行为
  end
```

### 11.2 真实实跑 Bad Case 对照（极端天气 Skill：`extreme_weather_skill_trace.json`）

复现命令：`.\backend\.venv\Scripts\python.exe scripts/generate_badcase_trace_evidence.py`（8 份芜湖真实政策原件，零付费 API 调用）：

| 对照维度 | Before（v1 基线） | After（v2 启用极端天气 Skill） | 负样本 / 跨部门控制 | Rollback（回退至 v3） |
|---|---|---|---|---|
| Trace ID | `trace_before_v1_baseline_sess_before` | `trace_after_v2_skill_enabled_sess_after` | `sess_negative` / `sess_cross_dept` | `trace_after_rollback_to_v1_sess_rollback` |
| 查询与 Top-K | 原查询 × 1，`top_k = 5` | 原查询 + `预警 避险 排水 应急处置`，`top_k = 8` | 居住证查询 / `dept_gaj` 暴雨查询 | 精确恢复原查询 × 1，`top_k = 5` |
| 返回有效切片 | 5 条（含 2 条应急核心条款） | **8 条（+3 条补充切片，应急核心仍 2 条）** | 触发率 **0%**（零误触、零越权） | **5 条（切片 ID 序列 100% 还原）** |
| 产品复盘结论 | 证明盲目扩词与放大 Top-K 虽增加候选覆盖，但不等于核心准确率必然提升；结合 L2 时限 Skill 验证集退化（55%→45%）与中文慢特病实验（留出集均 3/3），充分论证了「强制回放 + 人工审批 + 一键回滚」的产品必要性。 ||||

---

## 12. 分层 AI 评测体系、实测结果与后续 Roadmap

### 12.1 已归档离线评测实测汇总（`portfolio/05_evaluation/evaluation_manifest.json`，`model_api_calls = 0`）

| 评测层级 | 样本与语料规模 | 核心实测结果 | 明确口径局限 |
|---|---|---|---|
| **资产与切片审计** | 2,508 份可入库公开政策 / 28,065 切片 | 原文件重复 `0`；33 份抽查文本守恒 `33/33`；重复片段超额 `19,300` | 文本守恒不代表政策现行有效期（显式失效日期 `0`） |
| **L1 全量回归** | 7,442 道指南派生题（2,508 文档全局检索） | BM25 Recall@5 **`71.94%`**、Recall@10 **`84.87%`**、MRR@10 **`0.536`**、本机 P95 **`15.94 ms`** | 派生题直接含事项标题；跨区同名指南造成单文件标签错排 |
| **L2 四版离线对照** | 1,200 候选题 × 4 版本 = 4,800 记录（冻结测试 360 题） | V0 BM25 Recall@5 `43.06%` / 风险拦截 `0%` → V1 RRF+校验 Recall@5 `33.02%` / 模板风险拦截 **`100%`** → V2 `31.79%` → V3 `31.33%` | 保留负向结果：哈希向量稀释词法排序；但证据资格校验实现 36/36 模板风险 100% 拦截 |
| **L3 人工编写题** | 18 道人工题（12 常规 + 6 门禁） | `--offline` 引用核验 `100%`、转人工一致 `100%` (4/4)；无 LLM 致答案覆盖 `16.67%` | 离线模式验证安全底线，不能替代真实 LLM 生成门禁 |
| **64 题检索消融** | 64 条合成诉求 × 7 配置 = 448 诊断记录 | 规则多意图拆分在留出 25 题将无关切片从 `1.52` 降至 `0.88`（调用次数 `2.16`） | 文档级诊断标签，规模有限，不作泛化宣称 |

> **历史简历声明核查（严禁冒充实测）：** 早期简历中的「综合答复准确率 82.6%→93.1%」「政策引用正确率 96.1%」「部门路由准确率 94.2%」「安全拒答率 97.3%」「单部门 P95 3.6 秒」均**未获本轮可复核原始报告支撑**，已明确列为未复现项。

### 12.2 2026-12-14 全量验收与后续 Roadmap

- **已通过：** 后端 `pytest` **`177 passed, 2 skipped, 0 failed`**；前端 `tsc` + `next build` 通过；三角色生产构建浏览器 E2E **10/10 断言通过**；极端天气 Skill 治理与回滚 Trace 实跑落盘。
- **环境/预算阻塞（如实披露）：** 本地无运行中 MongoDB 实例（持久性未测）；`.env` 中 DeepSeek / Relay 为占位密钥（未执行付费 `--gate-mode full`）。
- **演进 Roadmap：**
  1. **Phase A（真实模型与语义向量评测）：** 接入授权 LLM + 语义 Embedding + Reranker，跑通 `--gate-mode full` 门禁并替换离线哈希代理。
  2. **Phase B（双人盲评金标与持久化）：** 扩充 150 道人工金标并接入 MongoDB + Milvus 完成重启持久性与真实并发压测。
  3. **Phase C（治理后台全链路可视化）：** 补齐管理员 BadCase 审核与候选 Skill 合成前端界面，跑通小流量灰度监控闭环。
