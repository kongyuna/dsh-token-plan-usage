# PROGRESS

## 当前状态（压缩摘要，供新会话直接接手）

- 项目：`01_Projects 项目/dsh-token-plan-usage`；版本 `1.2.0`（本轮，未打 tag；最近 tag `v1.0.2`）。
- 功能：浮层卡片可显示多选套餐（完整指标）；圆环单独配置上半/下半指标（可跨套餐、可只选一个、余额可填满额算比例）。插件详情页为左右两卡：左设置、右示例预览。
- DeepSeek 取数：优先 `ctx.get("deepseekAccount").getBalance(client)` 读账号钱包（`normal_wallets` + `bonus_wallets`）；账号未登录/读取失败/服务缺失时回退 `DEEPSEEK_API_KEY` 的 `GET /user/balance`。API Key 官方只有余额接口，没有 usage/quota。
- DeepSeek 账号客户端元数据：`version` 取 `profileContext.installAnchor` 的 package.json（当前 `0.3.0-rc.2`），`locale` 取宿主 `Intl`，时区为东为正秒；账号调用按 `timeoutMs` 竞速（默认 15s）。
- 失败语义：`signed-out`（未登录账号）、`account-error`（账号读取失败）；无账号服务且无 API Key → `no-key`；无账号服务但 API Key 报错 → 保留 API Key 状态。失败保留 last-good（30s TTL + 单飞）。
- 数据源：套餐选项来自 `ctx.llm.listProviders()`；当前 providers=`deepseek-official`/`deepseek-account`/`opencode-go`，无小米 provider，所以小米不显示。
- 口径：UI 显示剩余（100−used）；圆环上下半按详情页独立选择。
- 测试：系统 Node 22.19 与 DSH 自带 Node 24.22.3 下均 212 pass / 0 fail / 0 cancelled；`node --check lib/*.js` 通过。
- 本地安装：Desktop profile 通过 `link:` 指向本目录，修改后通过 `plugin_manager` 重新组合，无需重新打包 tgz。
- 仓库：CI 使用 Node `24.22.3`；`package.json files` 已包含 `docs/`。

## v1.2.0 兼容 DSH 0.3.0-rc.2（本轮）

- [x] `engines.dsh` 改为 `^0.3.0-rc.2`，`engines.node` 改为 `^24.22.3 || >=26.13.1`，版本升为 `1.2.0`。
- [x] 删除 `dsh.client.inject` 中 0.2.2-rc.3 已移除的 `@deepseek-ai/dsh-client-ui-settings-plugins`。
- [x] 三条 WebServer 路由显式 `auth: "required"`，并用 `ownerOnly` 仅允许 `principal.kind === "owner"` 的 Peer 访问；其它请求返回 403 且不执行 handler。
- [x] 账号行锚点优先使用 `[data-slot="settings.launcher"]`，保留旧选择器与左下角兜底。
- [x] 测试增至 212 pass；覆盖新的引擎/注入元数据、路由 owner 守卫与账号行优先锚点。
- [x] GUIDE、README（中英）、CI Node 版本同步到 0.3.0-rc.2 基线。
- [x] 通过 `plugin_manager set_bundle enabled=true` 重新组合，返回 `application: applied`、无 warnings；`list_bundles` 中 `dsh-token-plan-usage` 为 `1.2.0`、`enabled: true`、rows 非空且无 `incompatible-version`。
- [x] `list_plugins` 中 `include:dsh-token-plan-usage` 为 `enabled: true`、`fiberPhase: active`；`Config.listConfigs` 可见该条目；Client `shell.overlay` 含 `dsh-token-plan-usage-card`，`plugins.bundle.config` 含 `dsh-token-plan-usage`，均为 active。
- [ ] 已认证页面中的圆环/卡片/配置页真机视觉确认（自动化桌面通道取 DSH 窗口超时；需刷新页面后由用户确认外观与数据）。

## v1.0.2 修复（对应外部评审问题）

- [x] P1 整体请求失败不再伪装成空成功：宿主整体异常返回 HTTP 500（无 `plans`）；单个 plan 抛错只影响该 plan；客户端把 `internal` 当失败并保留上次快照。
- [x] P1 配置写入接口补齐同源 + JSON 校验：`POST /config` 要求同源 `Origin` 与 `application/json`（与 Cookie 接口一致）。
- [x] P1 圆环不再因失败/触顶误导：圆环回退 last-good 读数；单个触顶只影响该弧；上下槽位缺失时不再把另一个指标上移。
- [x] P2 配置页预览跟随未保存选择：`/usage?preview=1&plans=…&ring=…` 探测当前勾选（200ms 防抖），不再只看上次保存的套餐。
- [x] P2 小米 partial：detail/usage 即使 HTTP 成功但数据不可解析，也标 `partial`。
- [x] P2 文档/发布：quotas 环口径改为独立槽位语义；GUIDE 英文链接修正；npm 包包含 docs；新增 CI workflow。
- [x] README 改为产品化结构（中英双语），安装/数据安全/凭据说明集中在一页。

## 历史（v0.2.0 时代，已完成）

- 圆环/卡片真机可见；口径为「剩余」；provider 范围过滤；多套餐勾选 + 圆环上下半独立配置；配置持久化到 `~/.dsh/dsh-token-plan-usage.json`；129 个测试覆盖。
- 小米 Cookie 设置流程：宿主先探测成功再写入 `XIAOMI_TOKEN_PLAN_COOKIE`；失败不落盘。
- v0.4.1/v0.4.2：详情页减负、保存按钮主题中性色、弹层表面改用 DSH 原生菜单 token `--dsw-specific-menu`。
- v1.0.1：DeepSeek 改为账号余额优先、API Key 兜底；新增账号客户端元数据、`signed-out`/`account-error` 状态与提示。

## 未验证/待办

- GUI 卡片与配置页的新外观需刷新页面后人工确认（host 路由与单测已覆盖）。
- API Key 成功路径无法实测：现有 Key 无效，官方无 usage 接口；由 fixture 测试覆盖，换 Key 后可再验证。

## 圆环段数 1–4（本轮）

- [x] 圆环可选 1 / 2 / 3 / 4 段；每段独立选择 (套餐, 指标)，余额段可填满额算比例。
- [x] 各段数的设置分别保存（`rings[n]`），切换段数不覆盖其它段数的预设；v1 文件读取时自动迁移，不回写。
- [x] 段数上限 = 当前可选指标数（≤4）；超出时服务端返回 `ring-count`，配置页对应按钮置灰。
- [x] 默认段由已勾选的套餐优先填充（与旧版默认一致）。
- [x] 几何：n=2 与旧版上下弧像素级一致；1 段整圆；3/4 段等分弧带固定间隙。
- [x] 测试：181 pass / 0 fail（新增 `test/ring.test.js`，客户端几何与段数用例）。
- [x] 线上：`/config` 与 `/usage` 对 1/2/3/4 段实测通过；侧栏截图确认 4 段显示为四段弧；越界值返回 400。
- [x] 线上配置已恢复为原值（plans: opencode-go + deepseek；圆环 opencode rolling + monthly）。
- [x] 版本：按用户确认定为 **1.1.0**；先不推送、不打 tag。圆环 3/4 段视觉待 Demo 评审后再改。
- [ ] 推送 GitHub：未推送，待确认。

## 圆环重绘 + 重置文案（参考 v3 视觉设置稿，开发-审查 Agent 双轮闭环）

- [x] 环几何照参考 `ringSpec()`：1–3 指标同心圆环（外/中/内），4 指标 2×2 四角小环（左上/右上/左下/右下）；小 28 与大 180 两套数值逐项照抄；进度 12 点起顺时针、track + progress 双圆。
- [x] 槽位标签照参考 `selectLabels`：圆环 / 外环·内环 / 外环·中环·内环 / 左上·右上·左下·右下（双语）。
- [x] **重置文案**：触限窗口改显示「什么时候重置」（时钟/日期/即将重置）；「已达限额」仅在触限且无可用 `resetsAt` 时兜底；过期仍「套餐已过期」。
- [x] 只画比例：百分比窗口或余额+满额；无满额余额只画轨道；删除中心货币/计划标记 glyph。
- [x] 配置卡：槽位行带迷你环（每槽都画进度，聚焦高亮）、满额输入、重复指标改互换（满额随指标迁移）；「示例效果」用 180 大规格预览。
- [x] 卡片行加环位数字徽标（`aria-label` 含槽位名+指标名；编号跟随 `display.ring` 而非卡片行序）。
- [x] 健壮性：配置页加载只刷一次上游（回退 probe 走缓存）、预览重取不闪空白、迷你环读数逐槽合并（未勾选套餐的环槽也能吃到 probe 值）。
- [x] 测试：**196 pass / 0 fail**（原 181）；几何数值逐值断言、双语标签、触限有/无重置、只画比例、互换、徽标顺序≠行序、dash 比例、迷你环逐槽明暗。
- [x] 开发-审查 Agent 双轮闭环：dev 实现 → review 对照参考逐项核验（8 项）→ dev 修复 A–E → review 复审确认 → dev 收尾 6 项 → 我逐项 grep 复核。
- [x] 文档同步：GUIDE/quotas 的「等分弧/上下两弧/中心货币符号/已达限额」表述已改为同心圆+四角环、只画比例、显示重置时间。
- [ ] 视觉截图未验证：DSH 窗口已关闭且屏幕全黑（休眠/锁定），无法截图确认同心圆/四角环实际渲染。已用渲染树逐值断言 + live `/config`、`/usage` 数据 + slot 注册确认代替；真机外观需用户打开确认。
- [ ] 未提交、未推送。

## 三个线上 UI 修复（提示重复 / 徽标对齐 / 保存 origin）

- [x] **提示只剩一条**：删除环按钮的 `title`（原生气泡与自定义提示重复）；自定义提示改为完整环位清单、一行一个槽位、**槽位名开头**、按环位顺序（外环→内环）；单套餐不重复套餐名，跨套餐才带；余额带满额时追加 `/ 满额 (比例)`。按钮级触发，弧悬停只高亮不移动气泡。
- [x] **卡片行环位标签后置**：数字徽标（环上无数字、无法对应 1/2）改为槽位名小标签（外环/内环/…），排在指标文字之后，标签列左对齐不再被顶歪。
- [x] **保存修复**（与选几条无关，实测根因）：origin 守卫只放行精确 `http://127.0.0.1:62071`，把桌面 `dsh-app://` origin、无 Origin、`localhost` 全 403 → 「保存失败: origin」。新增 `sameOriginAllowed`（无 Origin/非 web scheme/loopback 等价/精确匹配放行，仅拒不同源 web origin 且带 `got`），config 与 cookie 两条路由同改。CSRF 残余风险已实测排除（无 CORS 头、OPTIONS 405、JSON content-type 必触发 preflight）。
- [x] 测试：**199 pass / 0 fail**（原 196）。提示精确清单、按钮无 `title`、标签子元素顺序、origin 矩阵（dsh-app/无头/loopback 等价放行、evil 拒且带 got）均有断言。
- [x] 线上验证：origin 矩阵复测（非法 body 零写入）全符合设计；用应用式 origin 实测保存 1/2/3/4 条全部成功；测试后已恢复原配置（2 槽 rolling+monthly）。
- [ ] 视觉验证未做：DSH 不在前台（屏幕上是别的应用），不去动用户屏幕；提示与标签的外观以渲染树断言为准，需用户打开确认。
- [x] 委派工具（subagent/subagent_fork/subagent_codex）本会话不可用，改由 lead 自实现 + 现有队友 `ring-review` 独立审计。审计全项 PASS（提示/徽标/origin 守卫/测试真实性/契约），并提 5 条清理建议。
- [x] 已修审计建议中的 4 条：`onHover` 去掉无用 rect 参数；过期 tip 夹具更新；content-type 改严格媒体类型匹配（`application/jsonp` 现被 415 拒绝）；`slotLines` 对无读数槽位补占位行（`外环 · 暂无读数`）。第 5 条（行标签的 `title`）保留：它不与环提示重复，且帮助省略号截断。
- [x] 最终测试 **201 pass / 0 fail**；线上复验 content-type 收紧与 UI 等价保存均通过。
- [ ] 未推送（版本保持 1.1.0）。

## 剩余不足提醒（阈值 + 自定义颜色）

- [x] 需求：剩余低于阈值时，**侧栏圆环弧**与**卡片百分比**变红；阈值和颜色可在插件详情页配置。
- [x] 存储：显示状态升 v3，新增 `alertBelow`（0–100 整数，默认 10，0=关闭）与 `alertColor`（`""`=跟随主题错误色，或 `#rgb`/`#rrggbb`）；v2 旧文件读取给默认值，保存时写 v3。
- [x] 判定严格小于（正好 10% 不变红）；上色只作用于圆环的**比例填充弧**（轨道保持中性）与百分比文字；金额行不受影响。
- [x] 配置页：阈值数字输入 + 颜色选择器 + 「跟随主题」；预览（大圆环/mini glyph/预览行）跟随未保存草稿；非法值 400 `alert-below`/`alert-color` 且不写盘；未发送字段保留已存值。
- [x] 测试 **210 pass / 0 fail**（新增 9 项：环弧颜色/边界/关闭/主题色回退、卡片文字色、配置页输入与保存体、草稿钳制、主题清空、#rgb 选择器回显、host 默认值/校验/合并/回读）。
- [x] 线上验证：GET 对 v2 文件回默认；POST 存 15/#ff0000 读回一致、文件 version=3；101 与 "red" 均 400 且不写；不带 alert 字段的保存保留原值；测试后已还原原配置。
- [x] 独立审计：`ring-review` 连续两次执行中断（无报告），改由 `ring-dev` 完成只读审计，全项 PASS；其唯一建议（`alertOf` 对小数阈值取整）已修。
- [x] 补充自查发现并修复：`type="color"` 只接受 7 位 hex，`#abc` 会失效 → 回显时展开为 `#aabbcc`；`跟随主题` 禁用态样式。

## 重置时间提示更明确（今天/明天 + 悬浮完整时刻）

- [x] 问题：周窗口重置在「明天 08:00」时只显示 `08:00`，用户以为已过点未重置。
- [x] 24 小时内：`今天 19:44` / `明天 08:00`（按本地日历日判断，不是简单加 24h）；更远：日期（`12月3日`）；已到点：`即将重置`。
- [x] 悬浮标题：完整「日期 + 星期 + 时刻」（如 `11月23日周一 08:00`），新增 `formatResetTitle`。
- [x] 用线上真实数据验证：rolling → `今天 19:44`、weekly → `明天 08:00`、monthly → `12月3日`。
- [x] 测试 210 pass（重写 `formatResetValue` 用例，覆盖中英今天/明天/日期/已到点/非法值 + 标题）。
- [x] 审计（ring-dev，只读）：边界/时区/回归/测试均 PASS；指出非法 locale 时兜底会输出 `8:00:00 AM`，已修（手动补零 `HH:MM`，标题兜底改默认 locale 以保留星期），并补非法 locale 用例。
