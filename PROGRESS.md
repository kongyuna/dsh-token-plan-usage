# PROGRESS

## 当前状态（压缩摘要，供新会话直接接手）

- 项目：`01_Projects 项目/dsh-token-plan-usage`；版本 `1.3.1`（DSH 0.4.0-rc.1 适配轮；含 V4 改造 + 徽标/许可更新）。
- 功能（V4）：侧栏账号行右侧 42px 圆形按钮 + 30px 圆环，常驻 1–3 个指标（单环 / 上弧+下弧 / 外环+中环+内环）；悬停/聚焦显示多行提示（按环位、槽位名开头、跨套餐带套餐名）；点击打开 334px 弹层（按「展开时显示的套餐」分组、`套餐用量 | 剩余 | 重置时间`、相对倒计时、悬停/聚焦精确重置时间气泡、页脚「更新于 HH:MM」+「用量设置 ›」跳转插件详情页）。
- 设置页（`plugins.bundle.config` 槽位，`#202124` 面板）：固定套餐 / 自定义指标分段模式；常驻指标列表可拖拽/方向键排序、添加、移除、交换；展开套餐复选 + 余额套餐「满环参考值」；低额度提醒开关 + 周期阈值 + 余额阈值 + 颜色；还原 / 保存设置；**未保存草稿（dirty）实时驱动真实侧栏圆环/提示/弹层**，干净时由真实 store 状态接管，未保存离开即回退；不再有独立预览卡。
- 配置（v4）：`~/.dsh/dsh-token-plan-usage.json`，`version: 4`；字段 `plans / ringMode / ringPlan / slots / fullRefs / alertsEnabled / alertBelow / alertCashBelow / alertColor`；旧 v1–v3 读取时迁移（同套餐=fixed、跨套餐=custom、旧 capacity→fullRefs、旧 `alertBelow:0`→提醒关、旧 4 槽截断为 3），不自动回写，下次保存写 v4。POST `/config` 校验错误码 `plans / ring-mode / ring-plan / ring / ring-count / full-ref / alert-enabled / alert-below / alert-cash / alert-color`；保留旧 POST 兼容；`/usage?preview=1&plans=…&ring=…` 仍可用（≤3 槽）。
- 数据源/口径：DeepSeek 优先 `deepseekAccount.getBalance`、回退 `DEEPSEEK_API_KEY`；余额按 `余额 / fullRefs[planId]` 画比例弧（默认满环参考值 100）；百分比窗口剩余 = 100 − usedPercent；百分比与弧长都表示**剩余**。
- 测试（最终，2026-12-27）：全量 `node --test` = **220 tests / 220 pass / 0 fail / 0 cancelled**；其中 `client-usage` 58、`ring` 20、`routes` 45、`plans` 49、`usage` 20、`config` 17、`metadata` 7、`apply` 4；`node --check lib/*.js` 通过。
- 真实浏览器夹具（非仓库）：`/tmp/tpu-preview/shots/` 18 张截图 + `report.json`；对**最终客户端** `lib/client.js` sha256 `02429079…`（139,071 B，mtime 2026-12-20 16:06:35）18 张全部 PASS，`coreOk=true`、`hardErrors=false`、console error/warn 0、pageerror 0、React error 0、requestfailed 0、HTTP≥400 0、fixture error 0、缺失 i18n key 0（最终一轮 finishedAt 2026-12-20T08:08:16Z，即 16:08:16 +08:00）；另补测窄屏 600px、clean/dirty 刷新（见审查修复）与徽标截图（`18-opencode-ring.png`–`21-deepseek-popup.png`）。
- 真机验证：**未做**。本轮外观/交互只由真实 Chrome 夹具 + 单测证明；**DSH 真机刷新后的圆环/弹层/设置页外观与「用量设置 ›」真实跳转仍待确认**。依赖真实凭据的线上读数与 API Key 成功路径本轮同样未实测（API Key 成功路径无有效 Key，仍由 fixture 覆盖）。
- 本地安装/生效：Desktop profile 通过 `link:` 指向本目录。本轮 DSH 升级到 **0.4.0-rc.1** 后，`plugin_manager set_bundle enabled=true target=dsh-token-plan-usage` 返回 `application: "applied"`、`changed: false`、`warnings: []`；`list_bundles` 中 `dsh-token-plan-usage` 为 `1.3.1`、`enabled: true`、`installed: true`、`rows` 1 条、无 `incompatible-version`；`list_plugins` 中 `include:dsh-token-plan-usage` 为 `enabled: true`、`fiberPhase: "active"`；客户端 `Slots` 中 `shell.overlay` 的 `dsh-token-plan-usage-card` 与 `plugins.bundle.config` 的 `dsh-token-plan-usage` 均 `active: true`；宿主三条路由经 `curl` 探测已注册（未认证返回 401，未注册路径返回 404）。**真机窗口截图/人工外观确认本次受 CUA 授权超时限制未完成**（本轮无客户端代码改动；外观仍以真实 Chrome 夹具为准）。
- 仓库：CI 使用 Node `24.22.3`；`package.json files` 已包含 `docs/`；`Harness-Usage-V4.html` 为 V4 设计原型（已入库，不是运行时依赖，也不在 npm `files` 列表中）。

> 历史：v1.2.0 及更早的「当前状态」已压缩为下方历史章节引用（`v1.2.0 兼容 DSH 0.3.0-rc.2`、`v1.0.2 修复`、`历史（v0.2.0 时代，已完成）` 以及各轮 UI 迭代记录），内容不删除。

## DSH 0.4.0-rc.1 重新适配（本轮）

- [x] **阻断定位**：升级到 DSH `0.4.0-rc.1` 后，`list_bundles` 中 `dsh-token-plan-usage` 1.3.0 报 `incompatible-version`（`engines.dsh: ^0.3.0-rc.2` vs `runtimeVersion: 0.4.0-rc.1`），`rows: []`、`Config.listConfigs` 无挂载条目；插件未加载。
- [x] **升级指南核对**：读 0.4.0-rc.1 安装内 `docs/upgrade-guide/README.md` 自 `v0.3.0-rc.2` → `v0.4.0-alpha.3` 的全部条目；本插件使用的 Host 接口（`webServer.register` / `getOrigin`、`credentials.resolve/set`、`deepseekAccount.getBalance`、`llm.listProviders`、`profileContext.installAnchor`）与 Client 接口（`shell.overlay`、`plugins.bundle.config`、`settings.launcher` 锚点、`locale`、`slots.inject/register`、`pluginNavigation.openBundle`、`layout.selectPanel`、`window.__ModuleLoader__.load`）在 0.4 源码中复核签名未变；`llm.listProviders()` 仍返回 `{id,name}`，FishLogo 路径一致。未命中本插件的指南项（`std:timer`、`client-commands`、`workspace` 等）不适用，未改对应代码。
- [x] **版本声明与文档**：`package.json` 升为 `1.3.1`、`engines.dsh` 改为 `^0.4.0-rc.1`（`engines.node` 保持 `^24.22.3 || >=26.13.1`）；README（中英）/GUIDE 兼容性基线改为 `0.4.0-rc.1` → `0.4.x`，当前版本 1.3.1；THIRD_PARTY_NOTICES 的 FishLogo 来源版本标注更新为 `0.4.0-rc.1`（几何与 0.3.0-rc.4 相同）。测试中的账号客户端版本改 0.4.0-rc.1，metadata 断言 `engines.dsh === "^0.4.0-rc.1"`。
- [x] **实测生效**：`plugin_manager set_bundle enabled=true target=dsh-token-plan-usage` → `application: "applied"`、`warnings: []`；`list_bundles` 显示 1.3.1 enabled/installed、rows 恢复、无 error；`list_plugins` 中 `include:dsh-token-plan-usage` 无 `incompatible-version` 且 `fiberPhase: "active"`；Client `Slots` 中 `shell.overlay` 的 `dsh-token-plan-usage-card` 与 `plugins.bundle.config` 的 `dsh-token-plan-usage` 均 `active: true`；`curl` 直连 Web GUI 探测 `/dsh-token-plan-usage/config` 与 `/usage` 返回 401（路由已注册、auth required 生效），未注册路径返回 404。
- [x] **测试**：全量 `node --test` = **220 tests / 220 pass / 0 fail**；`node --check lib/*.js`、`git diff --check` 通过。客户端代码本轮无改动（生成产物仍与 1.3.0 的客户端一致），真实 Chrome 夹具结果继续有效。
- [ ] **真机窗口截取**：本会话 `cua.getApp('com.deepseek.dsh')` 审批超时（`APP_ACCESS_TIMED_OUT`），未能在 DSH 窗口内截图/点按核对 0.4 的视觉；无界面输入。已用槽位占用、路由探测与源码复核替代，建议刷新页面后人工看一眼。

## V4 设计稿改造（本轮）

**结论**：客户端、主机 v4 配置模型、测试与真实浏览器夹具均已完成；版本 `1.3.0`（随后 1.3.1 适配 DSH 0.4.0-rc.1）。

### 已做项

- [x] **侧栏触发与圆环**（`lib/client.js`）：42px 圆形按钮 + 30px 圆环，位于账号行右侧（`settings.launcher` 锚点，缺失回退左下角）；hover 圆形底 `#ffffff16`、`:focus-visible` 2px `#9bc5ff` 轮廓；1 槽单环（居中徽标：DeepSeek 余额用官方鲸鱼标志、其余用略缩小的 OpenCode 方形；2 槽同套餐为方形、跨套餐为菱形）、2 槽同一圆环上下互补弧（上弧/下弧）、3 槽外环/中环/内环同心圆；`RING_MAX=3`，4 段/四角环取消；轨道 `#ffffff30`、进度弧 `#eee`，低额度只把该弧换提醒色。
- [x] **悬浮提示**：弹层未开时 hover/键盘聚焦触发；多行、按环位顺序、槽位名开头（2+ 槽位带 `上弧 · ` 等前缀）；跨套餐带套餐名；周期 `5 小时额度 · 剩余 99%`、余额 `账户余额 · ¥17.78`（单槽不带槽位名/套餐前缀）；样式 `#2c2d30` / `#46474a` / radius 10 / padding `9px 14px` / 14px 1.7 / `pre-line`；空槽「暂无读数」。
- [x] **点击弹层**：334px、`#2c2d30`、`1px #46474a`、radius 16、padding `6px 17px`、阴影、最大高度随触发位置、可滚动；表头 `套餐用量 | 剩余 | 重置时间`（`1fr 64px 96px`）；按 `display.plans` 顺序分组（套餐名 15px bold + 可选 `planName` + 控制台 ↗）；百分比行 `指标名 | 百分比（不带「剩余」前缀）| 相对倒计时`；余额行 `账户余额/余额 + 金额` 跨后两列（低额度变红）；行 hover `#ffffff0c`；hover/focus 行显示精确时间气泡（`#323338` / `#55565a` / radius 10 / padding `7px 12px`，`12月20日 15:19 重置` / `Resets Dec 20 15:19`；右侧放不下则左上方）；滚动/离开/Esc/外点隐藏；页脚 `更新于 HH:MM` + `用量设置 ›`（`pluginNavigation.openBundle("dsh-token-plan-usage")`，回退 `layout.selectPanel("plugins")`）；打开强制刷新；Esc/外点关闭；空/加载/错误/上次读数保持。
- [x] **重置时间文案**：弹层第三列改相对倒计时（`<1m`、`12m`、`1h 30m`、`2h`、`1d 7h`、`2d`，≥3 天显示 `1月9日`/`Jan 9`）；已到点 `待更新`/`Pending`；无效 `—`；触限且无有效重置时刻回退「已达限额」，过期「套餐已过期」；旧「今天/明天」格式化仅保留导出（`formatResetValue`），不再用于弹层。
- [x] **设置页**（`plugins.bundle.config`）：`#202124` / 边 `#38393c` / radius 18 / max-width 680 / padding `22px 26px`；标题「显示设置」+ 分隔线；分段控件 固定套餐/自定义指标；固定模式套餐下拉、自定义模式跨套餐池 + 说明；常驻指标 `n / min(3,池大小)` 列表：6 点拖拽手柄（实时让位、拖动行 `#34363b`+阴影、Esc 取消；聚焦手柄 ↑/↓）、位置环 glyph（聚焦槽亮白其余 `#ffffff30`）、槽位名（单环/上弧/下弧/外环/中环/内环；行 hover `#a5caff`）、指标下拉（占用指标互换）、× 移除（剩 1 个禁用/隐藏）、`＋ 添加指标`（达上限/池空隐藏）；「展开时显示的套餐」复选（至少 1 个，最后一项禁用）+ 余额套餐「满环参考值」¥ 输入（默认 100）；「低额度提醒」开关 + 周期低于 [x %]（默认 10）+ 余额低于 [y %]（默认 5）+ 颜色选择器（默认 `#ff9385`，「默认色」复位）；数字字段样式（prefix/suffix、hover 边框、focus 蓝边+3px 环、非法红边、Enter 失焦、失焦回退合法值、隐藏原生 spinner 的 `.tpu-number` 内联 `<style>`）；footer 状态（`设置保存在本机` / `预览中 · 尚未保存` / `已保存` / `保存失败：code`，绿色 `#addbc0` / 错误 `#ff9385`）+ `还原`（恢复 V4 默认，需再保存）+ `保存设置`（POST `/config`，成功后标记已保存并强制刷新侧栏）。
- [x] **实时预览**：设置页无独立预览卡；**仅 dirty（未保存改动）草稿**驱动真实侧栏圆环/悬浮提示/弹层，草稿回到已保存状态或保存成功/离开/卸载时立即释放预览，干净设置页由真实 store 状态接管（打开弹层的强制刷新/轮询不会被旧预览盖住）。dirty 时对草稿需要的套餐并集（展开套餐 ∪ 槽位套餐）探测 `/usage?refresh=1&preview=1&plans=…&ring=…`（180ms 防抖）；只有「展开套餐集合 / 槽位指向的套餐与指标」变化才重新探测（只改阈值/颜色/满环参考值不重复打上游）；dirty 期间真实 store 的 `fetchedAt` 变化（强制刷新/轮询）会再探测预览并把新读数带入；预览带自己的 `fetchedAt`，页脚在预览期间显示该时间。非法阈值/参考值不进入草稿/预览；保存竞态保护（保存期间草稿继续改动则不退出预览态）。
- [x] **主机 v4 配置模型**（`lib/index.js`）：`DISPLAY_VERSION=4`、`RING_MAX=3`、`BALANCE_DEFAULT_REF=100`、`ALERT_DEFAULT_BELOW=10`、`ALERT_DEFAULT_CASH_BELOW=5`、`ALERT_DEFAULT_COLOR=""`；`normalizeDisplayState` 规范 `{plans, ringMode, ringPlan, slots, fullRefs, alertsEnabled, alertBelow, alertCashBelow, alertColor}`；旧 v1–v3 文件迁移（`rings/ringCount/ring/iconPlanId`、同套餐=fixed/跨套餐=custom、旧 `capacity`→`fullRefs`、旧 `alertBelow=0`→`alertsEnabled:false`、旧 4 槽截断 3，读取时不回写）；`previewDisplayState`（≤3 槽、不注入默认套餐、输出 v4 display）；`createUsageHandler` 探测 `display.plans ∪ display.slots[].planId`，预览取 `previewDisplayState`；`createConfigHandler` GET 返回 `ringLimit + plans + selected`，POST 合并语义 + 校验错误码 `plans/ring-mode/ring-plan/ring/ring-count(+ringLimit)/full-ref/alert-enabled/alert-below/alert-cash/alert-color`，400 不写盘，写 `{version:4,...normalized}`；保留旧 POST 兼容（无 slots 但带 ringCount/rings/ring/alertBelow/alertColor → 转 v4 活动槽位；无 slots 且无旧环字段 → v4 局部合并保留当前 slots；旧错误码保留）；保留三条路由的 owner-only 守卫。
- [x] **测试**：全量 `node --test` **220 tests / 220 pass / 0 fail**（`client-usage` 58 项由 lead 重写；`ring` 20 / `routes` 45 由 host-dev 重写与新增；其余 `plans` 49、`usage` 20、`config` 17、`metadata` 7、`apply` 4）；`node --check lib/*.js` 通过。覆盖：v4 常量/迁移/fixed-custom/fullRefs/三槽上限/双阈值与颜色/预览/错误码/旧 POST 兼容/owner 守卫/客户端格式化与渲染树契约/设置页拖拽键盘排序/实时预览（干净不覆盖、dirty 才预览）/保存回读/强制刷新排队。
- [x] **真实浏览器夹具**（`/tmp/tpu-preview/`，非仓库）：真实 Chrome（Playwright headless，1440×960 @2x，zh-CN，Asia/Shanghai）加载项目当前 `lib/client.js`（每次请求现读磁盘，`report.json` 记录 sha256），mock DSH 深色外壳 + 宿主路由；`/tmp/tpu-preview/shots/` 下 **18 张 PNG** 全部 PASS：核心 01–08（初始、触发 hover 提示、弹层、行 hover 精确时间、设置页、数字字段 focus/非法红框、草稿 dirty、低额度变红）+ 扩展 09–17（自定义模式、添加指标、移除指标、拖拽中/拖拽后、保存成功、Xiaomi 设置/弹层/缺 Cookie、limited 0% 弹层）。`report.json`（finishedAt 2026-12-20T08:08:16Z）：对最终客户端 sha256 `02429079…`（139,071 B，mtime 16:06:35），**console errors 0 / warnings 0、pageerror 0、requestfailed 0、HTTP≥400 0、React error 0、fixture error 0、missing i18n 0**、`coreOk=true`、`hardErrors=false`；01 初始 `state.preview=null`（干净不覆盖）、07 dirty `preview.display.alertBelow=15`。夹具局限：不挂 `apply(ctx)`、不验证 `pluginNavigation`/`layout` 真实跳转；`openSettings` 用替身记录调用（`05-settings` 与 `01-initial` 同图属预期）；mock 路由不做真实字段校验、不落盘。另有一次性补测：`/tmp/tpu-preview/verify-review-fixes.py` 与 `shots/narrow-600.png`、`narrow-820.png`。
- [x] **文档同步**：`README.md` / `README.en.md`（产品化、亮点/配置/口径/兼容/安全）、`docs/GUIDE.md`（界面、设置页、v4 配置与迁移/校验/预览、排错）、`docs/quotas.md`（UI 归一化）、`PROGRESS.md`（本节）；`package.json` 升至 `1.3.0`（DSH 0.4 适配轮再升 1.3.1）、`locale/*.json` meta 描述由 lead 同步。

### 徽标微调（追加轮）

- [x] **DeepSeek 徽标**：删除旧的占位鱼/钱包路径（`M-7 -3Q…` + 深色圆眼），改用 DSH 官方 `FishLogo` 的 `FISH_LOGO_PATH`（23.16×17.04，来自 `@deepseek-ai/dsh-client-ui-primitives/src/client/FishLogo.tsx`）作为单 DeepSeek 余额槽的居中徽标；`DEEPSEEK_LOGO_SCALE = 0.58`，在 32 单位图标网格中居中（`translate(-6.716 -4.942) scale(0.58)`），填充 `#eee`。仅 `plan.kind === "deepseek-balance"` 的单槽使用鲸鱼；Xiaomi 单余额槽保持方形，不会误用 DeepSeek 标志。
- [x] **OpenCode 徽标**：原方形标记保留，但外层加 `scale(0.84)` 整体缩小约 16%，在 30px 圆环里更克制；同套餐 2 槽沿用该方形标记；跨套餐 2 槽仍为中性菱形。
- [x] 测试：更新 `test/client-usage.test.js` 徽标用例（OpenCode 方形 `scale(0.84)`、DeepSeek 官方路径前缀 `M22.9168 1.43018` + 居中变换、旧鱼路径/深色圆眼消失、Xiaomi 单余额不显示鲸鱼）；全量 **220 pass / 0 fail**。
- [x] 真实浏览器夹具复跑：18 张 PASS、0 console/page/React error；另截 `18-opencode-ring.png`（默认 OpenCode 方形缩小后）、`19-deepseek-ring.png` + `21-deepseek-popup.png`（固定 DeepSeek 单环鲸鱼徽标）、`opencode-ring-crop-3x.png` / `deepseek-ring-crop-3x.png`（放大对照），已归档 `artifacts/v4/`。
- [x] 真机确认仍待办：刷新 DSH 页面查看实际 30px 渲染；如宿主仍缓存旧客户端，重新启用插件或重启 DSH。

### 许可切换（MIT + NO CLAUDE / MITNC-1.0）

- [x] `LICENSE` 替换为官方 **MIT + NO CLAUDE License (MITNC-1.0)** 全文：源自 `the-shop/mitnc` 的 `v1.0` LICENSE，仅按上游说明把 `Copyright (c) 2026 The Shop` 改为 `Copyright (c) 2026 kongyuna`（88 行，SPDX `LicenseRef-MITNC-1.0`，含 Section 2 NO CLAUDE EXCLUSION 与 TDM 保留）。`package.json` 的 `license` 改为 `SEE LICENSE IN LICENSE`。
- [x] `README.md` / `README.en.md` 增加 MITNC-1.0 徽章与许可章节；`docs/GUIDE.md`「许可与署名」改写为 MITNC-1.0 说明 + 第三方 MIT 部分继续遵循 MIT。注：`the-shop/mitnc` 上游当前已推出 MITNC-1.1（No Capture）；本项目按用户要求采用 **MIT + NO CLAUDE 的 MITNC-1.0** 冻结文本。
- [x] `THIRD_PARTY_NOTICES.md` 重写并保留第三方 MIT 全文与版权人：dsh-opencode-go-plus（MIT, dsh-opencode-go-plus contributors）+ DeepSeek Harness `FishLogo`（`@deepseek-ai/dsh-client-ui-primitives@0.4.0-rc.1`，MIT, Copyright (c) 2026 DeepSeek）；更正旧文「No … logo is bundled」的表述：DeepSeek 鲸鱼来自官方 FishLogo 几何，OpenCode 方形为自绘，Xiaomi/MiMo 未打包 logo。
- [x] `test/metadata.test.js`：`package.json` license 断言改为 `SEE LICENSE IN LICENSE`；新增 MITNC-1.0 条文/版权人/第三方 MIT 通知与 README 许可引用断言（metadata 7 项）。全量 **220 pass / 0 fail**。

### 独立审查与修复（ux-reviewer，task-5）

- 结论：**P0 无**；1 项 P1 + 8 项 P2，均已修复并复验；报告 `/tmp/review-report.md`。
- [x] **P1 干净设置页预览盖住真实刷新**：原实现挂载即 push 预览、只在卸载/保存时清除，导致打开弹层的强制刷新仍显示旧 previewPlans。现改为仅 `dirty` 才 push；干净/回到已保存/保存成功/卸载均 `setPreview(null)`；dirty 时订阅 store `fetchedAt`，强制刷新或轮询后重跑预览探测；预览自带 `fetchedAt` 供页脚显示。复验：干净时打开弹层 99% → 55%（强制刷新生效）；dirty 时同样 99% → 55%，`preview.fetchedAt` 更新；单测改为「干净只清预览、dirty 推送、回到干净释放」。
- [x] **P2-1 满环参考值上限统一**：客户端 `parseRef` / 输入 `max` 由 999999 改为 `1e9`，与宿主一致（宿主合法值不再永久红边）。
- [x] **P2-2 外点关闭排除设置面板**：点击 `data-tpu="config-panel"` 不再关闭弹层，可边调设置边看弹层；补测点击阈值输入后 `card` 仍存在。
- [x] **P2-3 倒计时不刷新**：弹层打开期间每 15s 重算 `now`（`setInterval`，Node 下 `unref` 避免测试挂起），驱动倒计时列/精确气泡；关闭即清除定时器。
- [x] **P2-4 Esc 焦点丢失**：Esc 关闭弹层后把焦点还给 `[data-tpu="trigger"]`（补测 `document.activeElement` 为 trigger）。
- [x] **P2-5 错误文案**：弹层无数据错误态改为「暂不可用」+「暂时无法读取用量；稍后会自动重试。」、页脚显示「暂不可用」；设置页读取失败改为「读取配置失败，请重试。」+重试，不复用空态文案。
- [x] **P2-6 输入文字色**：补 `C.fieldText = "#fafafa"`，输入文字实际渲染 `#fafafa`（原继承 `#c2c5cc`）。
- [x] **P2-7 窄屏指标下拉被压扁**：常驻指标行允许换行、下拉 `flex: 1 1 120px; width: auto`；600px 视口下设置面板 260px 宽时下拉由 46px 提升到 166px 并独占第二行（`shots/narrow-600.png`），820px 下 266px 单行。
- [x] **P2-8 `read({force:true})` 被在飞轮询吞掉**：`read` 记录 `inFlightForce`；强制请求遇到较弱轮询时先等其结束再发 `/usage?refresh=1`，不复用旧结果；新增单测覆盖（poll 未结束时 URL 数=1，结束后=2 且 fetchedAt=222）。
- 说明：审查提到的其他非阻塞项（英文/WebKit 未实拍、真实 DSH 锚点与跳转待真机确认、旧 artifacts 未标废弃、`Harness-Usage-V4.html` 仍为未跟踪用户文件）保留在待确认/说明中，不影响本轮交付。

### 待确认 / 未做

- [ ] **真机刷新确认**：在运行中的 DSH 页面刷新后，人工确认侧栏 42px 触发与 30px 圆环、悬浮提示、334px 弹层、精确时间气泡、设置页新面板与实时预览的实际外观/交互。本轮**没有**做真机 DSH 外观验证（仅单测 + 真实浏览器夹具 + `plugin_manager set_bundle` 重组合返回 applied）；不要写成「已验证真机」。若刷新后设置页仍像旧版，说明运行中的宿主仍加载旧模块，请在插件页关闭再启用本插件或重启 DSH。
- [ ] **真机「用量设置 ›」跳转**：`pluginNavigation.openBundle("dsh-token-plan-usage")` 回退 `layout.selectPanel("plugins")` 的真实路由路径未在真机验证（夹具只证明按钮调用 `openSettings`；`pluginNavigation` 属宿主能力）。
- [ ] **真实数据刷新**：依赖真实凭据的 OpenCode Go / Xiaomi / DeepSeek 线上读数与 DeepSeek 账号钱包路径本轮未实测（API Key 成功路径仍由 fixture 覆盖，现有 Key 无效）。
- [x] **已提交并推送**：功能/许可提交 `0b0fe63` 已推送至 `origin/main`（2026-12-27），含 `Harness-Usage-V4.html` 设计原型；GitHub Actions `test`（run `52080025103`）成功。工作区干净；未打新 tag、未建 Release。

## v1.2.0 兼容 DSH 0.3.0-rc.2（历史轮）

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

## 历史未验证/待办（截至 v1.2.0，保留追溯）

- GUI 卡片与配置页的新外观需刷新页面后人工确认（host 路由与单测已覆盖）。
- API Key 成功路径无法实测：现有 Key 无效，官方无 usage 接口；由 fixture 测试覆盖，换 Key 后可再验证。

## 圆环段数 1–4（v1.1.0 历史轮）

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

## 圆环重绘 + 重置文案（v1.2.0 历史轮；参考 v3 视觉设置稿，开发-审查 Agent 双轮闭环）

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

## 三个线上 UI 修复（v1.2.0 历史轮；提示重复 / 徽标对齐 / 保存 origin）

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

## 剩余不足提醒（v1.2.0 历史轮；阈值 + 自定义颜色）

- [x] 需求：剩余低于阈值时，**侧栏圆环弧**与**卡片百分比**变红；阈值和颜色可在插件详情页配置。
- [x] 存储：显示状态升 v3，新增 `alertBelow`（0–100 整数，默认 10，0=关闭）与 `alertColor`（`""`=跟随主题错误色，或 `#rgb`/`#rrggbb`）；v2 旧文件读取给默认值，保存时写 v3。
- [x] 判定严格小于（正好 10% 不变红）；上色只作用于圆环的**比例填充弧**（轨道保持中性）与百分比文字；金额行不受影响。
- [x] 配置页：阈值数字输入 + 颜色选择器 + 「跟随主题」；预览（大圆环/mini glyph/预览行）跟随未保存草稿；非法值 400 `alert-below`/`alert-color` 且不写盘；未发送字段保留已存值。
- [x] 测试 **210 pass / 0 fail**（新增 9 项：环弧颜色/边界/关闭/主题色回退、卡片文字色、配置页输入与保存体、草稿钳制、主题清空、#rgb 选择器回显、host 默认值/校验/合并/回读）。
- [x] 线上验证：GET 对 v2 文件回默认；POST 存 15/#ff0000 读回一致、文件 version=3；101 与 "red" 均 400 且不写；不带 alert 字段的保存保留原值；测试后已还原原配置。
- [x] 独立审计：`ring-review` 连续两次执行中断（无报告），改由 `ring-dev` 完成只读审计，全项 PASS；其唯一建议（`alertOf` 对小数阈值取整）已修。
- [x] 补充自查发现并修复：`type="color"` 只接受 7 位 hex，`#abc` 会失效 → 回显时展开为 `#aabbcc`；`跟随主题` 禁用态样式。

## 重置时间提示更明确（v1.2.0 历史轮；今天/明天 + 悬浮完整时刻）

- [x] 问题：周窗口重置在「明天 08:00」时只显示 `08:00`，用户以为已过点未重置。
- [x] 24 小时内：`今天 19:44` / `明天 08:00`（按本地日历日判断，不是简单加 24h）；更远：日期（`12月3日`）；已到点：`即将重置`。
- [x] 悬浮标题：完整「日期 + 星期 + 时刻」（如 `11月23日周一 08:00`），新增 `formatResetTitle`。
- [x] 用线上真实数据验证：rolling → `今天 19:44`、weekly → `明天 08:00`、monthly → `12月3日`。
- [x] 测试 210 pass（重写 `formatResetValue` 用例，覆盖中英今天/明天/日期/已到点/非法值 + 标题）。
- [x] 审计（ring-dev，只读）：边界/时区/回归/测试均 PASS；指出非法 locale 时兜底会输出 `8:00:00 AM`，已修（手动补零 `HH:MM`，标题兜底改默认 locale 以保留星期），并补非法 locale 用例。
