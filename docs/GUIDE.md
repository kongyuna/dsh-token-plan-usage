# dsh-token-plan-usage

[English](../README.en.md) | 中文

一个**只读用量**的 DSH 插件：在侧栏账号行的右侧常驻一枚圆环，悬停看多行摘要，点开查看多个 token plan 的剩余额度、余额与重置时间。当前版本 **1.3.1**（V4 界面与 v4 配置模型；DSH 0.4.0-rc.1 适配）。
独立实现，不依赖 `dsh-opencode-go-plus`；用量环/弹层的视觉与缓存思路参考了 MIT 的
[dsh-opencode-go-plus](https://github.com/yumusb/dsh-opencode-go-plus) 与
[kongyuna 的个人 fork](https://github.com/kongyuna/kongyuna-opencode-go-plus)，署名见文末。

- 不注册 LLM 适配器，不发聊天请求，不改 `llm-pi-ai`，也不读、不写 `dsh-opencode-go-plus` 的任何配置或 settings。
- 与 `dsh-opencode-go-plus` **完全独立**：可以同时安装，也可以不装；OpenCode Go 的 `baseURL`、`credentialRef` 都由本插件自己的配置决定。
- 支持：**OpenCode Go**、**小米 MiMo Token Plan**、**DeepSeek 余额**；但只在对应 provider 已注册到 DSH 模型时显示，不按凭据硬凑。

> 口径提醒：面板里的百分比是**剩余**；圆环弧长同样表示**剩余**。0% 为空环（用完），100% 为满环（全新）。
> 余额没有百分比语义：按 `余额 / 满环参考值` 换算比例弧（默认满环参考值 ¥100）。

---

## 界面

### 侧栏触发与圆环

- 位于**侧栏账号行右侧**（头像/名称同一行）：一枚 **42px 圆形按钮**，内含 **30px 圆环**；不占用 Remote/Settings 那一行。找不到账号行锚点时回退到左下角；账号行过窄时隐藏。
- 圆环常驻 **1–3 个指标**（`slots`，按槽位顺序绘制）：
  - **1 个 = 单环**：整圆进度弧 + 居中徽标。DeepSeek 余额槽使用 **DeepSeek 官方鲸鱼标志**（取自 DSH `FishLogo` 的路径几何，23.16×17.04 视图，缩放到约 13.4 单位宽并居中）；其余单槽（OpenCode 百分比等）使用 **OpenCode 方形标记**（较 V4 稿缩小约 16%，`scale(0.84)`）；Xiaomi 单余额槽也回落为方形标记，绝不冒充 DeepSeek；
  - **2 个 = 上弧 + 下弧**：同一圆环上的两段互补弧（各占 43% 环长）；同套餐居中 OpenCode 方形徽标，跨套餐居中菱形徽标；
  - **3 个 = 外环 + 中环 + 内环**：三层同心圆（每层整圆），不画居中徽标。
- 轨道 `#ffffff30`、进度弧 `#eee`；某指标剩余低于提醒阈值时，**只把该指标的进度弧**换成提醒色（默认 `#ff9385`，可自定义；轨道保持中性）。
- 只有带比例的指标才画进度：百分比窗口，或带满环参考值的余额（v4 的余额槽自动带 `capacity = fullRefs[planId]`）；没有容量的余额只画轨道。
- 某指标 `rate-limited` / `expired` / 已用 ≥100% 时该弧长度为 0，不会让整个圆环灰显；**全部槽位都没有可画弧时**按钮才整体降透明度。某槽位缺失或探测失败时该位置留空，后面的指标不会前移。
- 交互：hover 圆形底 `#ffffff16`；键盘 `:focus-visible` 显示 2px `#9bc5ff` 轮廓（offset 2px）；点击打开弹层。按钮的 `aria-label` 汇总当前读数，带 `aria-expanded` / `aria-controls`。

### 悬浮提示（弹层未打开时）

- 悬停或键盘聚焦触发圆环时，在圆环上方浮出**多行提示**，按环位顺序一行一个槽位；触发器移出/失焦/Esc 隐藏；弹层打开后不再显示。
- 每行以**槽位名**开头（2 个及以上槽位才带前缀）：`上弧 · ` / `下弧 · ` / `外环 · ` / `中环 · ` / `内环 · `；单槽不带槽位名。
- 槽位跨多个套餐时，行内带套餐名（如 `下弧 · DeepSeek 账户余额 · ¥17.78`、`上弧 · OpenCode Go 5 小时额度 · 剩余 99%`）；单套餐/单槽不重复套餐名。
- 文案格式：
  - 周期指标：`5 小时额度 · 剩余 99%` / `每周额度 · 剩余 42%` / `每月额度 · 剩余 43%`（英文 `5 hours quota · 99% left`）；
  - 余额指标：`账户余额 · ¥17.78`（DeepSeek）/ `余额 · ¥17.78`（其他）；跨套餐时 `下弧 · DeepSeek 账户余额 · ¥17.78`；
  - 缺失/无读数的槽位：`上弧 · 暂无读数`。
- 样式：`#2c2d30` 背景、`1px solid #46474a` 边、圆角 10px、内边距 `9px 14px`、14px 字号 / 1.7 行高、`white-space: pre-line`、最大宽度 `min(320px, calc(100vw - 16px))`；水平随触发按钮居中并 clamp 在视口内，不接收指针事件。

### 点击弹层

- 点击触发圆环后打开，水平居中于触发按钮并 clamp 在视口内（左右至少 8px），向上展开；最大高度随触发位置（`maxHeight = max(160, ring.top - 24)`），内容超出时在弹层内滚动。
- 外观：宽 **334px**（窄屏 `max-width: calc(100vw - 16px)`）、背景 `#2c2d30`、`1px solid #46474a`、圆角 16px、内边距 `6px 17px`、`0 12px 36px rgba(0,0,0,.333)` 阴影；等宽数字（tabular-nums）。
- 表头三列 `套餐用量 | 剩余 | 重置时间`，列宽 `1fr 64px 96px`。
- **分组**：按「展开时显示的套餐」勾选顺序显示套餐（弹层只显示这些套餐）。每个套餐头为套餐名（15px 粗体）+ 可选 `planName` + 控制台 `↗` 链接（新标签打开，`noreferrer noopener`）。
- 行：
  - 周期指标：`指标名 | 剩余百分比 | 相对重置倒计时`。第二列**只显示百分比**（如 `99%`，不再带「剩余」前缀），第三列为倒计时（见下）。
  - 余额行：标签为「账户余额」（DeepSeek）或「余额」（其他），金额（如 `¥17.78`）**跨「剩余 + 重置时间」两列**右对齐显示，无倒计时列；DeepSeek 余额的赠金/充值明细在行的 `title` 提示中。
  - 行悬停背景 `#ffffff0c`。
- **低额度变色**：周期指标剩余严格小于 `alertBelow`、或余额占 `fullRefs[planId]` 的比例严格小于 `alertCashBelow` 时，对应百分比文字/金额文字变为提醒色；提醒总开关关闭时不变色。
- **精确时间气泡**：悬停或键盘聚焦任一周期指标行（该行含重置列）时，在重置列右侧显示气泡；右侧放不下时显示在该行左上方，且不超出视口。气泡样式：背景 `#323338`、边 `#55565a`、圆角 10px、内边距 `7px 12px`、13px 字号、单行不换行；中文 `12月20日 15:19 重置`，英文 `Resets Dec 20 15:19`。气泡随行离开/失焦、弹层滚动、弹层关闭隐藏；窗口 `scroll`（捕获）与 `resize` 也会隐藏。
- **页脚**：左侧 `更新于 HH:MM`（加载时追加 `正在读取用量…`，已有数据但刷新出错时追加 `暂不可用`，以 ` · ` 连接）；右侧 `用量设置　›`。点击后关闭弹层并调用 DSH `pluginNavigation.openBundle("dsh-token-plan-usage")` 打开本插件详情页；不可用时回退 `layout.selectPanel("plugins")`。
- **行为**：打开时强制刷新一次（`/usage?refresh=1`；若此时已有较弱的轮询在飞，会等它结束后再发强制请求，不复用旧响应）；Esc 或点击弹层/触发按钮/设置面板以外的区域关闭；点击设置面板内的控件**不会**关闭弹层，便于一边调设置一边看弹层更新；Esc 关闭后焦点回到触发按钮；弹层打开期间相对倒计时每 15 秒刷新一次（精确时间与剩余状态随之重算）；页面可见时按 `refreshSeconds`（默认 180 秒）轮询。
- **空/加载/错误态**：无任何可见套餐时分别显示「正在读取用量…」/「没有可显示的 token plan」+ 引导 /「暂不可用」+「暂时无法读取用量；稍后会自动重试。」；不伪造空成功。已有套餐数据时整体刷新失败只在页脚追加「暂不可用」，保留上一次成功读数。设置页读取配置失败时显示「读取配置失败，请重试。」+「重试」，不再复用「没有可显示套餐」文案。
- **失败保留上次读数**：单个套餐探测失败时，弹层保留它的 `last` 窗口行并标 `状态 · 上次读数`（英文 `last reading`），圆环同样回退到这份读数；小米余额成功但 detail/usage 解析失败时仍显示余额并标「部分数据不可用」；小米未配置 Cookie 时在分组内显示「需要控制台 Cookie」+「设置 Cookie」，展开后粘贴并保存（宿主先探测成功才写入）。
- 可访问性：弹层为 `role="group"`、行是 `role="row"`（周期行可聚焦），精确气泡 `role="tooltip"`；键盘 Esc 关闭弹层并把焦点交还触发按钮，聚焦触发按钮按 Esc 仅隐藏悬浮提示。

**重置时间（弹层第三列）**

| 条件 | 显示 |
|---|---|
| `resetsAt` 缺失/非法 | `—` |
| 已到点（≤ 现在） | `待更新`（英文 `Pending`） |
| 距离重置 < 1 分钟 | `<1m` |
| 1 分钟 ～ 1 小时 | `12m`（向上取整到分钟） |
| 1 小时 ～ 1 天 | `1h 30m`、`2h` |
| 1 天 ～ 3 天 | `1d 7h`、`2d` |
| ≥ 3 天（259,200,000 ms） | 日期：中文 `1月9日` / 英文 `Jan 9` |
| `rate-limited` 且无有效重置时刻 | `已达限额`（仍有有效 `resetsAt` 时照常显示倒计时） |
| `expired` | `套餐已过期` |

精确气泡用 `日期 + HH:MM`（中文 `12月20日 15:19 重置` / 英文 `Resets Dec 20 15:19`）。旧版「今天/明天」重置文案的格式化函数仅为兼容导出保留，不再用于弹层。

---

## 安装

本插件是本地/源码安装的 bundle，没有构建步骤、没有依赖、没有安装脚本。

在 DSH 会话里使用插件管理器安装绝对目录：

```text
plugin_manager install_bundle target=/absolute/path/to/dsh-token-plan-usage
```

或按 DSH 的常规方式把本目录（或 `npm pack` 产出的 tgz）装进 profile：

```bash
# 仅限 web / headless 等非 desktop profile；desktop 由 Electron 独占
dsh plugin --profile web add "/absolute/path/to/dsh-token-plan-usage"
```

安装后侧栏账号行右侧出现圆环。若 DSH 提示 `restart-required`，重启 DSH；HMR 生效时刷新页面即可。

卸载：在 DSH 的插件页卸载 `dsh-token-plan-usage`，或对应 profile 的 `dsh plugin remove dsh-token-plan-usage`。

---

## 配置

所有配置都可省略。默认会按你已有的凭据**自动发现** plan：

| plan | 凭据引用 | 数据源 |
|---|---|---|
| OpenCode Go | `OPENCODE_GO_API_KEY` | `GET {baseURL}/v1/usage` |
| 小米 MiMo Token Plan | `XIAOMI_TOKEN_PLAN_COOKIE`（Cookie） | `GET https://platform.xiaomimimo.com/api/v1/balance`、`/tokenPlan/detail`、`/tokenPlan/usage` |
| DeepSeek | `DEEPSEEK_API_KEY`（账号登录时可不配） | 优先 DSH 账号钱包 `deepseekAccount.getBalance`；回退 `GET https://api.deepseek.com/user/balance` |

> **显示范围只看 DSH 模型里已有的 provider，不按凭据猜。** 例如当前 DSH 没有配置小米 provider
> （`xiaomi-token-plan-*` / `xiaomi`），即使 credentials 里有 `XIAOMI_TOKEN_PLAN_CN_API_KEY`，小米分组也不会显示。
> 判断来源是 DSH 的 `llm.listProviders()`：
> - OpenCode Go：`opencode-go` / `opencode-go-plus`；
> - 小米：`xiaomi` / `xiaomi-token-plan-*`；
> - DeepSeek：`deepseek-official` / `deepseek-account` / `deepseek`。
> 某 plan 的 provider 已注册、但凭据没配时，才会显示「未配置凭据」。想显示小米，先在
> 设置 → 模型里启用小米 provider，再在弹层的小米分组里设置控制台 Cookie。

DeepSeek 余额优先走 **DSH 已登录的账号钱包**（`ctx.get("deepseekAccount").getBalance`，不需要 API Key）：
账号已登录时不会请求 API Key；账号未登录、读取失败或宿主没有账号服务时，才回退到
`DEEPSEEK_API_KEY` 的 `GET /user/balance`。两者都只提供余额金额（官方 API 没有 usage/quota 接口）。
失败状态：`signed-out`（未登录账号）、`account-error`（账号读取失败）；弹层会给出「在 设置 → 账号 登录 DeepSeek」
或「检查 API Key」的提示。

### 插件详情页的「显示设置」

打开 **设置 → 插件 → Token Plan 用量**（或点弹层页脚的「用量设置 ›」），bundle 详情页里的配置面板：背景 `#202124`、边 `#38393c`、圆角 18px、最大宽度 680px、内边距 `22px 26px`，标题「显示设置」+ 分隔线。表单干净时侧栏显示**真实已保存状态**；一旦有未保存改动，草稿会**实时预览到真实侧栏**，点「保存设置」才落盘。

- **侧边栏显示模式**：分段控件 `固定套餐` / `自定义指标`。
  - 固定套餐：下方下拉框选一个套餐，常驻指标只能从该套餐的指标池中选择；
  - 自定义指标：指标池变为所有可见套餐的指标（选项显示为 `套餐 · 指标`），并显示说明「可跨套餐选择指标；选中其他槽位已用的指标时会交换位置」。切到自定义时保留当前槽位；`ringPlan` 继续记住上次固定套餐，切回固定时恢复上次的固定排列。
- **常驻指标 `n / min(3, 池大小)`**：
  - 每行：6 点拖拽手柄 → 位置环 glyph + 槽位名（单环 / 上弧 / 下弧 / 外环 / 中环 / 内环）→ 指标下拉 → `×` 移除；
  - 位置 glyph 为 25px 环形状：聚焦槽亮白（`#fff`），其余 `#ffffff30`；行 hover 时槽位名变为 `#a5caff`；
  - **拖拽**：按住手柄上下拖动，目标行实时让位；被拖行背景 `#34363b` 并带阴影；`Esc` 取消拖动；也可聚焦手柄用 `↑` / `↓` 键逐位移动（只有 1 个槽位或池中只有 1 个可选指标时手柄禁用/隐藏）；
  - 指标下拉列出当前池的全部指标（固定模式为 `5 小时` 等指标名，自定义模式为 `套餐 · 指标`）；选中其他槽位已占用的指标时两者**交换位置**（余额槽容量随 `fullRefs` 重新计算）；
  - `×` 移除：只剩 1 个槽位或拖动中禁用/隐藏（至少保留 1 个常驻指标）；
  - `＋ 添加指标`：追加当前池中第一个未占用指标；达到上限（3 个或池大小）或池空时不显示。默认值：固定模式选首个套餐及其全部指标（最多 3 个）。
- **展开时显示的套餐**：每个可见套餐一个复选（至少保留 1 个；最后一项勾选时禁用）。勾选顺序即弹层分组顺序。每个具备余额指标的套餐（DeepSeek、Xiaomi MiMo）右侧带「满环参考值」`¥` 数字输入，默认 `100`：余额按 `余额 / 参考值` 换算比例弧与余额阈值；只影响比例与提醒，不改变金额显示。
- **低额度提醒**：标题右侧开关。
  - 开启后显示：`周期低于 [x] %`（默认 10）、`余额低于 [y] %`（默认 5）、颜色选择器（默认 `#ff9385`；选择自定义色后出现「默认色」按钮，可恢复默认）；
  - 周期阈值作用于百分比指标剩余；余额阈值作用于 `余额 / 满环参考值` 的百分比；严格小于才变色；开关关闭时不提醒、隐藏阈值输入；
  - 颜色控件带有 `title` 说明：周期指标低于周期阈值、或余额占满环参考值低于余额阈值时，圆环弧与对应数值会变色。
- **数字输入**：`¥` 前缀 / `%` 后缀；hover 边框变亮；focus 蓝边 + 3px 外环；非法值（如负数、越界、非数字）红边并标 `aria-invalid`，此时不把非法草稿推给预览；`Enter` 失焦；失焦回退到最近一个合法值。范围：周期/余额阈值 0–100 的整数，满环参考值 `0 < x ≤ 1e9`（与宿主一致）。原生 spinner 通过面板内随组件渲染的 `<style>`（`.tpu-number`）隐藏。
- **底栏**：左侧状态 `设置保存在本机`（干净）/ `预览中 · 尚未保存`（有未保存改动）/ `已保存`（保存成功后）/ `保存失败：<code>`（失败，红色 `#ff9385`）；右侧 `还原` 与 `保存设置`。
  - `还原`：把草稿恢复为 V4 默认——固定首个套餐及其全部指标、显示全部套餐、满环参考值 100、提醒开启（周期 10% / 余额 5%）、默认色；**需要再点「保存设置」才落盘**。
  - `保存设置`：POST 当前 v4 草稿到 `/dsh-token-plan-usage/config`；成功后标记已保存并强制刷新侧栏（重新读取 `/usage`），若保存期间草稿未被继续改动则退出预览态；失败显示 `保存失败：<code>`，草稿保留并维持未保存状态。
- **实时预览**：设置页没有独立的预览卡。**仅当草稿与已保存配置不同（dirty）时**，客户端才把草稿通过 store 的预览槽推给真实侧栏圆环、悬浮提示与弹层；草稿回到已保存状态（或保存成功/离开页面）立即释放预览，由真实 store 状态接管——因此干净设置页上打开弹层的强制刷新、轮询永远不会被旧预览盖住。
  - 草稿 dirty 时，客户端对草稿需要的套餐并集（展开套餐 ∪ 槽位套餐）发起 `GET /usage?refresh=1&preview=1&plans=…&ring=…`（180ms 防抖）。仅当「计划集合 / 槽位指向的套餐与指标」变化时才重新探测；只改提醒阈值、颜色或满环参考值时不会重复打上游。新套餐读数到达前沿用上一次真实探测结果（预览自带其 `fetchedAt`，弹层页脚在预览期间显示预览自己的更新时间）。
  - 草稿 dirty 期间若真实 store 发生强制刷新（打开弹层）或轮询（`fetchedAt` 变化），设置页会再触发一次预览探测，让真实新读数进入预览；干净时直接由真实状态展示新读数。
  - **未保存离开或卸载设置页即丢弃草稿**，侧栏回退到已保存配置。非法阈值/参考值不会进入草稿与预览。

### 配置文件（v4）与迁移

配置保存在 `~/.dsh/dsh-token-plan-usage.json`（若设置 `DSH_HOME` 则为 `$DSH_HOME/dsh-token-plan-usage.json`），非敏感、不需要改 profile、不会触发重启；宿主以临时文件 + 原子 rename 写入（`0600`）。v4 结构：

```json
{
  "version": 4,
  "plans": ["opencode-go", "xiaomi-mimo", "deepseek"],
  "ringMode": "fixed",
  "ringPlan": "opencode-go",
  "slots": [
    { "planId": "opencode-go", "metric": "rolling" },
    { "planId": "opencode-go", "metric": "monthly" }
  ],
  "fullRefs": { "deepseek": 100, "xiaomi-mimo": 100 },
  "alertsEnabled": true,
  "alertBelow": 10,
  "alertCashBelow": 5,
  "alertColor": ""
}
```

- `plans`：弹层显示的套餐（至少 1 个、in-scope 有效、去重、保持顺序）。
- `ringMode`：`fixed` | `custom`；`ringPlan`：固定套餐（custom 时记住的上次固定套餐），必须是当前 in-scope 的有效套餐。
- `slots`：1–3 个有序、不重复的有效槽位 `{ planId, metric }`；余额槽自动带 `capacity = fullRefs[planId]`，其他指标不带 `capacity`。余额槽即使引用的套餐不在 `plans` 中也会被探测。
- `fullRefs`：每个具备余额指标的 in-scope 套餐一个正数（默认 100，最大 1e9）；设置页输入范围与宿主一致（`0 < x ≤ 1e9`）。非余额套餐不进入此表。
- `alertsEnabled`：布尔（默认 `true`）；`alertBelow` / `alertCashBelow`：0–100 整数（默认 10 / 5）；`alertColor`：`""` 或 `#rgb` / `#rrggbb`（保存时小写化；`""` 渲染为默认色 `#ff9385`）。

**旧版迁移（v1–v3，读取时）**：识别 `{ rings, ringCount, ring }`、`{ planId, windows }`、`{ plans:[{ id, windows }] }`、`{ iconPlanId }` 等旧结构；按旧的 `ringCount` / `rings` 预设（缺省时用唯一已存预设，否则 2）取活动槽位，截断到 3 个（旧 4 段预设只保留前 3 个）；槽位全在同一套餐 → `fixed`，跨套餐 → `custom`；旧余额槽的 `capacity` 迁移为 `fullRefs[planId]`（显式 `fullRefs` 优先）；旧 `alertBelow: 0` 且没有 `alertsEnabled` → 视为提醒关闭；缺省字段补默认值。**迁移只在读取时发生，不自动回写文件**，下一次「保存设置」或 POST 才写成 `version: 4`。

**POST `/dsh-token-plan-usage/config` 校验**：要求同源 `Origin` + `application/json`（body ≤ 32KB）；未提供的字段沿用已保存值。非法请求返回 400 且不写盘，`code` 为：`plans`（未选/无有效套餐）、`ring-mode`、`ring-plan`、`ring`（`slots` 非数组/槽位非法/重复，或固定模式槽位不属于 `ringPlan`）、`ring-count`（槽位数 <1 或超过该模式上限）、`full-ref`、`alert-enabled`、`alert-below`、`alert-cash`、`alert-color`。传输层错误：`method`（405）、`origin`（403）、`content-type`（415）、`body`（400）。

**旧 POST 兼容**：不带 `slots`、只带 `plans + ringCount/rings/ring/alertBelow/alertColor` 的 v1–v3 保存请求仍被接受，宿主按旧意图转成 v4 单活动槽位列表后写入（保留 `ring-count` / `ring` / `alert-below` / `alert-color` 旧错误码）；不带 `slots` 也不带旧环字段的 v4 局部保存保留已存槽位并应用模式/套餐/提醒变更。

**预览接口**：`GET /dsh-token-plan-usage/usage?preview=1&plans=…&ring=…` 仍可用，`ring` 为逗号分隔的 `planId::metric[::capacity]`（最多 3 个有效去重槽位）；宿主只探测 `display.plans ∪ display.slots[].planId`，预览 `display` 不注入默认套餐（无有效选择时不覆盖已保存 `display`），提醒字段取默认值。

### OpenCode Go 独立配置

本插件不读取其它插件的 settings。OpenCode Go 的网关地址和凭据引用由本插件自己的 `plans` 决定；
如果你走本地 relay（例如 `http://127.0.0.1:8788`），把 `baseURL` 写在这里即可：

```yaml
plans:
  - id: opencode-go
    kind: opencode-go
    credentialRef: OPENCODE_GO_API_KEY
    baseURL: http://127.0.0.1:8788
```

`OPENCODE_GO_API_KEY` 只是一个凭据引用名；想换名字就改 `credentialRef`，不需要装 `dsh-opencode-go-plus`。

### 自定义/追加 plan

在 profile 的 `cordis.patch.yml` 里给本插件加 `config`（字段都是可选的）：

```yaml
- id: dsh-token-plan-usage
  name: dsh-token-plan-usage
  config:
    refreshSeconds: 180
    timeoutMs: 15000
    includeDefaults: true
    plans:
      - id: opencode-go
        kind: opencode-go
        label: OpenCode Go
        credentialRef: OPENCODE_GO_API_KEY
        baseURL: https://opencode.ai/zen/go
        consoleUrl: https://opencode.ai/console/
      - id: xiaomi-mimo
        kind: xiaomi-console
        label: Xiaomi MiMo
        credentialRef: XIAOMI_TOKEN_PLAN_COOKIE
        baseURL: https://platform.xiaomimimo.com/api/v1
        consoleUrl: https://platform.xiaomimimo.com/#/console/plan-manage
      - id: deepseek
        kind: deepseek-balance
        label: DeepSeek
        credentialRef: DEEPSEEK_API_KEY
        baseURL: https://api.deepseek.com
        consoleUrl: https://platform.deepseek.com/usage
```

- `kind`：`opencode-go` / `deepseek-balance` / `xiaomi-console`。
- `credentialRef`：大写 POSIX 变量名，对应 DSH 的 credentials 引用。
- `baseURL`：必须 `https://`；只有 loopback（`127.0.0.1` / `localhost` / `::1`）允许明文 `http://`，方便本地 relay。
- `includeDefaults: false` 时只探测显式 `plans`；`enabled: false` 可单独停用某个 plan。

### 小米 MiMo 的 Cookie

小米 Token Plan 的**用量只存在于控制台**，API Key（`tp-…` / `ttp-…`）本身没有用量接口。需要：

1. 浏览器登录 <https://platform.xiaomimimo.com/#/console/balance>；
2. 从 DevTools → Network 里复制任意请求的 `Cookie:` 头；
3. 打开本插件弹层 → 小米分组 → 「设置 Cookie」→ 粘贴 → 保存。

宿主会先实际探测一次，**校验通过才写入** DSH credentials（ref：`XIAOMI_TOKEN_PLAN_COOKIE`），
无效或过期的 Cookie 不会落盘。也可以手动把 `XIAOMI_TOKEN_PLAN_COOKIE` 写进凭据后重启/刷新。

---

## 安全

- API Key / Cookie 只在宿主进程里使用；浏览器只收到百分比、金额、重置时间和脱敏错误。
- 上游只允许 HTTPS；本地 relay 的明文 HTTP 仅限 loopback；拒绝 URL 内嵌凭据、拒绝跟随重定向（小米控制台 3xx 视为登录失效）。
- 三条 WebServer 路由（`/usage`、`/config`、`/xiaomi-cookie`）都要求已认证的 owner Peer，其它请求返回 403 且不执行 handler。
- Cookie 保存接口只接受 POST + `application/json` + 同源 `Origin`，body 上限 8KB，保存前先探测；配置保存接口同样要求 POST + 同源 `Origin` + `application/json`，body 上限 32KB。
- 不写 session 日志、不做本地 token 记账；用量是缓存读数（宿主 TTL 30 秒 + 单飞）。
- 面板里的 `status` 只按原始字符串保留；某窗口触顶/套餐过期只影响该行（及对应弧长），不影响其它 plan。

---

## 排错

| 现象 | 原因 | 处理 |
|---|---|---|
| 弹层显示「没有可显示的 token plan」 | 没配到任何凭据，或 `includeDefaults: false` 且 `plans` 为空，或 provider 未注册 | 配置凭据、启用对应 provider，或在 `plans` 里显式添加 |
| 侧栏看不到圆环 | 账号行锚点缺失（回退左下角）或账号行过窄被隐藏；或插件未启用/需刷新 | 刷新页面/重新启用插件；确认账号行存在 |
| 设置页显示「当前 DSH 模型里没有可显示的套餐」 | 当前没有 in-scope 套餐，或 GET `/config` 失败 | 先在 设置 → 模型 启用服务后点「重试」 |
| 设置页显示「保存失败：<code>」 | POST 被拒绝：`plans` / `ring-mode` / `ring-plan` / `ring` / `ring-count` / `full-ref` / `alert-enabled` / `alert-below` / `alert-cash` / `alert-color` / `origin` / `content-type` / `body` 等 | 修正草稿（如至少保留 1 个套餐与 1 个常驻指标、阈值为 0–100 整数、满环参考值为正数、颜色为合法 hex）；`origin` 多见于反代/非 DSH 源 |
| 改了设置但侧栏没变 | 改动只在草稿/实时预览中，尚未保存；离开设置页会回退 | 点「保存设置」；确认底栏从「预览中 · 尚未保存」变为「已保存」 |
| 余额弧长度/变色不对 | 满环参考值设置不合适；余额阈值按 `余额 / 满环参考值` 计算 | 在「展开时显示的套餐」里调整该套餐的满环参考值（默认 100），或调整余额阈值 |
| 重置列显示 `—` / `待更新` / `已达限额` / `套餐已过期` | 上游没给有效 `resetsAt`；已到点但上游读数尚未刷新；触限且无重置时刻；套餐过期 | 稍后刷新/等待上游更新；触限时看控制台；过期需续订 |
| 弹层某行显示 `状态 · 上次读数` | 本轮探测失败，保留上一次成功读数 | 检查网络/凭据，稍后刷新 |
| OpenCode 显示「未配置凭据」 | `OPENCODE_GO_API_KEY` 不存在 | 在 DSH 凭据里配置；或改 `credentialRef` |
| OpenCode 显示「凭据无效」 | 网关 401/403 | 去 Console 重新复制 Key；确认订阅有效 |
| DeepSeek 显示「未登录 DeepSeek 账号」 | DSH 没有已登录的 DeepSeek 账号，且没有可用 API Key | 在 设置 → 账号 登录 DeepSeek，或配置 `DEEPSEEK_API_KEY` |
| DeepSeek 显示「账号余额读取失败」 | 账号钱包接口失败（网络/平台异常） | 稍后刷新；弹层会保留上一次成功读数 |
| DeepSeek 显示「凭据无效」 | 账号不可用，且 `DEEPSEEK_API_KEY` 被 401/403 拒绝 | 在 设置 → 模型 → DeepSeek 检查 API Key |
| 小米显示「需要控制台 Cookie」 | 只有 `XIAOMI_TOKEN_PLAN_CN_API_KEY` | 按上文在弹层的小米分组里设置 Cookie |
| 小米显示「Cookie 格式不识别」 | 缺 `api-platform_serviceToken` 或 `userId` | 重新复制完整 Cookie 头 |
| 全部显示「网络错误 / 请求超时」 | 本机到上游不可达 | 检查网络/代理；OpenCode 可把 `baseURL` 指到本地 relay |
| 数字长时间不动 | 页面隐藏时轮询暂停，或上游失败 | 切回前台、打开弹层触发强制刷新；失败时会标「上次读数」 |
| 小米显示「部分数据不可用」 | 余额成功，但 detail/usage 端点失败 | 稍后刷新；余额仍会显示 |

---

## 与 dsh-opencode-go-plus 的关系

- **完全独立**：不读取、不写入 `dsh-opencode-go-plus` 的配置或 settings，也不依赖它是否安装。
- 两者可以同时安装：它继续负责模型；本插件只负责看用量。
- 唯一共享的是凭据名 `OPENCODE_GO_API_KEY`（只是 DSH credentials 的一个引用名）；想彻底分开，就把 `credentialRef` 改成你自己的名字并单独存一份 Key。
- 本插件走官方 `shell.overlay` slot，把按钮浮在账号行右侧、弹层浮层显示，不做 DOM 注入。

---

## 兼容性

- 基线：DSH **0.4.0-rc.1**（桌面版），Node `^24.22.3 || >=26.13.1`；当前插件版本 `1.3.1`。
- `engines.dsh`: `^0.4.0-rc.1`；依赖官方 slot `shell.overlay`、`plugins.bundle.config`，以及账号行的 `settings.launcher` 锚点（槽位缺失时回退其它 `aria-haspopup="menu"` 按钮与左下角）。
- 宿主的三条路由显式要求已认证的 owner Peer；未认证或非 owner 的请求不会读取用量或写入配置/Cookie。
- 不依赖任何 `@deepseek-ai/*` npm 包，不引入 pi-ai。
- 客户端通过 DSH 的 module-loader 加载，兼容客户端 React 19；无 React 运行时复制、无 DOM 注入、不向文档 `<head>` 注入 `<style>`（设置面板内随组件渲染一个 `<style>` 子节点，仅用于隐藏数字输入的原生 spinner）。

---

## 开发

```bash
node --check lib/*.js
node --test
```

测试覆盖：三个上游的解析与探针（含 DeepSeek 账号钱包与 API Key 兜底优先级）、缓存 TTL/单飞/last-good、v4 配置归一化与旧 v1–v3 迁移、满环参考值/槽位/提醒校验、用量路由、Cookie 保存路由、客户端格式化/圆环几何/多行提示/弹层/设置页与实时预览（module-loader shim）、打包元数据。现有测试全部使用注入的 fake fetch，不依赖网络；外部另用一次性的真实 Chrome 预览夹具做视觉/交互验收（夹具不入库，见 `PROGRESS.md`）。

目录：

```text
lib/index.js    Host：apply、路由、v4 配置归一化/迁移/校验、plan 装配
lib/config.js   默认 plan、校验、自动发现
lib/usage.js    通用请求、脱敏、缓存
lib/plans.js    三个 provider 的解析与探针
lib/client.js   侧栏圆环 / 悬浮提示 / 用量弹层 + 显示设置页（V4）
test/           node:test 单测（含客户端渲染树契约）
```

---

## 许可与署名

本仓库原创代码与文档采用 **MIT + NO CLAUDE License (MITNC-1.0)**（SPDX：`LicenseRef-MITNC-1.0`），全文见 [`LICENSE`](../LICENSE)。除 Anthropic, PBC 及其关联方（Excluded Party）外，可自由使用、修改、分发与商用；对 Excluded Party 保留全部权利，含文本与数据挖掘保留。该协议属于 source-available，不是 OSI 认可的开源许可。

用量环/弹层样式与 `usage.js` 的探针/缓存思路来自 MIT 的
[yumusb/dsh-opencode-go-plus](https://github.com/yumusb/dsh-opencode-go-plus) 与
[kongyuna/kongyuna-opencode-go-plus](https://github.com/kongyuna/kongyuna-opencode-go-plus)；
这些第三方 MIT 派生部分继续遵循 MIT（全文与署名见 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)）。DeepSeek 鲸鱼标记的几何来自 DeepSeek Harness 的 `FishLogo`（MIT, Copyright (c) 2026 DeepSeek）；OpenCode 方形标记为自绘，不含上游的模型适配器、模型目录、响应修复层。
