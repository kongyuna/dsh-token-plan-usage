# 用量口径与上游契约

这份文档记录三个 plan 的数据来源、字段含义和归一化规则；第 1–3 节的上游契约沿自 v0.4.2，第 4 节 UI 归一化与配置已同步到 v1.3.0（配置 v4）。上游都是非公开或半公开接口，
可能随服务方改动；插件对字段采取「坏字段丢弃、不坏整份」的策略，并在 UI 里保留原始 `status`。

## 1. OpenCode Go

```http
GET {baseURL}/v1/usage
authorization: Bearer <OPENCODE_GO_API_KEY>
accept: application/json
```

`baseURL` 默认 `https://opencode.ai/zen/go`；本插件不读取其它插件的 settings，走本地 relay
（例如 `http://127.0.0.1:8788`）时在 `plans[].baseURL` 里显式配置。若 `baseURL` 已带 `/v1`，不会重复拼接。

响应：

```json
{
  "usage": {
    "rolling": { "status": "ok", "percent": 3, "resetsAt": "2026-11-07T12:42:26.000Z" },
    "weekly":  { "status": "ok", "percent": 14, "resetsAt": "2026-11-09T00:00:00.000Z" },
    "monthly": { "status": "ok", "percent": 7, "resetsAt": "2026-12-03T13:15:46.000Z" }
  }
}
```

- 三个窗口是月额度的 20% / 50% / 100%，`percent` 是**已用**比例。
- 未知窗口名忽略；`status` 原样保留（`rate-limited` 表示触顶）。
- `resetsAt` 是重置时刻；5 小时窗随消耗滑动，周窗对齐周一 00:00 UTC，月窗对齐订阅锚点。

## 2. 小米 MiMo Token Plan

官方 API Key（`tp-…` / `ttp-…`）只用于推理，没有用量接口。用量只在控制台，需要浏览器 Cookie：

```http
GET https://platform.xiaomimimo.com/api/v1/balance
GET https://platform.xiaomimimo.com/api/v1/tokenPlan/detail
GET https://platform.xiaomimimo.com/api/v1/tokenPlan/usage
Cookie: api-platform_serviceToken=…; userId=…
```

- 必需 Cookie：`api-platform_serviceToken`、`userId`；可选 `api-platform_ph`、`api-platform_slh`。
- `balance`：`{ code, data: { balance, currency, cashBalance, giftBalance } }`。
- `tokenPlan/detail`：`{ code, data: { planCode, currentPeriodEnd, expired } }`；`currentPeriodEnd`
  是 `yyyy-MM-dd HH:mm:ss`（按 UTC 解析）。
- `tokenPlan/usage`：`{ code, data: { monthUsage: { percent, items: [{ name, used, limit, percent }] } } }`；
  `monthUsage.percent` 是 0..1，宿主 ×100 后保存为已用比例；展示时再换算成剩余。第一个 `items[]` 作为 Credits 计数行。
- 控制台的过期会话可能以 3xx 重定向到登录；插件把 3xx / 401 / 403 都映射为 `auth`。
- balance 成功但 detail/usage 失败时，仍显示余额并标 `partial`。

Cookie 保存流程：弹层 → 小米分组 → 设置 Cookie → 宿主先用该 Cookie 实际探测一次 → 成功才写入
DSH credentials 的 `XIAOMI_TOKEN_PLAN_COOKIE`；失败不落盘。

## 3. DeepSeek

DeepSeek 条目按「账号钱包优先、API Key 兜底」取数。两者都只提供余额金额，没有已用百分比。

### 3.1 DSH 账号钱包（优先）

宿主侧调用 `ctx.get("deepseekAccount").getBalance(client)`；账号 provider 用存好的 grant 请求
`{platformOrigin}/api/v0/users/get_user_summary`（`x-dsh-auth-token`）。`client` 是该调用方的
`AccountClientMetadata`：`{ version, locale, timezoneOffsetSeconds }`，其中 version 取 DSH 构建版本
（`profileContext.installAnchor` 的 package.json），locale 取宿主 Intl，时区为东为正的整秒。

返回形状：

```json
{
  "status": "ready",
  "value": [{ "currency": "CNY", "balance": "100.00" }],
  "bonusWallets": [{ "currency": "CNY", "balance": "10.00" }]
}
```

- `value` = 充值余额（normal_wallets），`bonusWallets` = 赠金（bonus_wallets）；均为十进制字符串。
- 一个币种一行：`amount = 充值 + 赠金`，`granted = 赠金`，`toppedUp = 充值`；按 CNY、USD 排序。
- `getBalance` 返回 `null` → 未登录（`signed-out`）；`{ "status": "failed" }` 或抛错 → `account-error`；
  宿主没有账号服务 → `no-account`（无 API Key 时对外表现为 `no-key`）。
- 账号余额成功时不再请求 API Key，避免无意义的 401。

### 3.2 API Key 余额（兜底）

```http
GET {baseURL}/user/balance
authorization: Bearer <DEEPSEEK_API_KEY>
```

`baseURL` 默认 `https://api.deepseek.com`。响应：

```json
{
  "is_available": true,
  "balance_infos": [
    { "currency": "CNY", "total_balance": "110.00", "granted_balance": "10.00", "topped_up_balance": "100.00" }
  ]
}
```

- 一种币种一行，按 CNY、USD 排序；余额金额不是百分比。
- `is_available: false` → 该 plan 状态 `unavailable`。
- 官方 API 只有余额接口（没有 usage/quota 接口），所以 API Key 侧只能显示金额。
- 401/403 → `auth`。只有账号侧不可用（未登录/失败/服务缺失）时才走到这里。

## 4. UI 归一化（v1.3.0 / 配置 v4）

- 显示范围：只展示 `ctx.llm.listProviders()` 里已有 provider 对应的 plan；provider 不存在时即使凭据存在也不显示（例：当前 DSH 没有小米 provider，就不显示小米）。
- 宿主返回的 `usedPercent` 是上游的**已用**比例并 clamp 到 0..100；客户端显示**剩余** = 100 − 已用，宿主不改口径。余额是金额（`amount` / `currency`），不是百分比。
- 常驻槽位：`display.slots` 是 1–3 个有序、不重复的 `{ planId, metric, capacity? }`，按槽位顺序占位；某槽位缺失或探测失败时只留空该位置（提示行显示「暂无读数」），**不会把后面的指标提前到错误位置**。槽位引用的套餐即使不在弹层显示列表，宿主也会探测（`display.plans ∪ display.slots[].planId`）。
- 环几何：1 个槽位 = 单环（居中徽标：单个 DeepSeek 余额槽显示 DeepSeek 官方鲸鱼标志——取自 DSH `FishLogo` 的 23.16×17.04 路径，缩放 0.58 居中；其余单槽显示 OpenCode 方形标记，`scale(0.84)` 略微缩小；Xiaomi 单余额槽也用方形而非鲸鱼）；2 个槽位 = 同一圆环的上下互补弧（上弧 / 下弧，各 43% 环长；同套餐居中 OpenCode 方形，跨套餐居中菱形）；3 个槽位 = 外环 / 中环 / 内环同心圆（各 100% 环长，无居中徽标）。轨道 `#ffffff30`、进度弧 `#eee`。
- 弧长 = 剩余：百分比窗口剩余 = 100 − usedPercent；余额槽的 `capacity = fullRefs[planId]`，剩余比例 = clamp(amount / capacity × 100)。只有百分比窗口或带 `capacity` 的余额才画进度弧，无容量的余额只画轨道。某窗口 `rate-limited` / `expired` / 已用 ≥100% 只让该弧长度为 0，**不会让整个圆环灰显**（全部槽位都没有可画弧时才灰显）。
- 模式与容量：`ringMode=fixed` 的槽位只能来自 `ringPlan`；`custom` 可跨套餐选指标，选中其他槽位已占用的指标时两者交换位置（`ringPlan` 在 custom 下仍记住上次固定套餐）。`fullRefs` 对每个具备余额指标的 in-scope 套餐默认 100（正有限数 ≤ 1e9；设置页输入范围与宿主一致：`0 < x ≤ 1e9`）；余额槽容量始终等于 `fullRefs[planId]`，不单独存容量；非余额套餐不进入 `fullRefs`。
- 弹层口径：按 `display.plans` 的勾选顺序分组显示套餐（至少 1 个），套餐打开后显示其全部指标；分组头 = 套餐名（label，15px 粗体）+ 可选 `planName` + 控制台 `↗`。三列 `标签 | 剩余 | 重置时间`：百分比行第二列只显示百分比（如 `99%`，不再带「剩余」前缀），第三列显示相对倒计时；余额行标签为「账户余额」（DeepSeek）/「余额」（其他），金额跨「剩余 + 重置时间」两列右对齐，不显示倒计时。行悬停背景 `#ffffff0c`。
- 提醒（开关 + 双阈值 + 颜色）：`alertsEnabled=false` 时不提醒；否则周期指标剩余**严格小于** `alertBelow`（默认 10）、或余额占 `fullRefs[planId]` 的比例**严格小于** `alertCashBelow`（默认 5）时，对应的百分比/金额文字与圆环进度弧变为提醒色。`alertColor` 为 `""` 时用默认色（V4 渲染 `#ff9385`），否则为保存的 `#rgb`/`#rrggbb`。正好等于阈值不变色；颜色只作用于进度弧与百分比/金额文字，轨道与行背景不变。
- 重置时间：弹层第三列用相对倒计时——`<1m`、`12m`、`1h 30m`、`2h`、`1d 7h`、`2d`；距重置 ≥ 3 天（259,200,000 ms）显示日期（中文 `1月9日` / 英文 `Jan 9`）；已到点显示「待更新」（英文 `Pending`）；无有效 `resetsAt` 显示 `—`；`rate-limited` 且无有效重置时刻回退「已达限额」（有有效时刻仍显示倒计时）；`expired` 显示「套餐已过期」。弹层打开期间每 15 秒重算一次倒计时与精确时间。悬停/聚焦百分比行时在重置列右侧（放不下则在行左上方）显示精确时间气泡：中文 `12月20日 15:19 重置` / 英文 `Resets Dec 20 15:19`；行离开/失焦、弹层滚动、窗口 resize/scroll、Esc 或点外部关闭弹层时隐藏。旧「今天/明天」格式化函数仅保留导出，不参与弹层渲染。
- 设置页实时预览：**仅未保存草稿（dirty）** 才作为 `display` 预览驱动真实侧栏圆环、悬浮提示与弹层；干净（含刚加载、保存成功、离开/卸载）时预览槽为空，侧栏直接使用真实 store 状态，打开弹层的强制刷新不会被旧预览盖住。
  - dirty 时以 `/usage?refresh=1&preview=1&plans=…&ring=…` 探测草稿需要的套餐并集（客户端 180ms 防抖；`ring` 为 `planId::metric[::capacity]`，最多 3 项）；只有「展开套餐集合 / 槽位指向的套餐与指标」变化才重新探测，仅改提醒阈值、颜色或满环参考值不触发探测（立即作用于预览显示）。
  - dirty 期间真实 store 的 `fetchedAt` 变化（打开弹层强制刷新或 180s 轮询）会触发预览再次探测，使新读数进入预览；预览自带响应 `fetchedAt`，弹层页脚在预览期间显示该时间。
  - 预览不依赖已保存配置：`previewDisplayState` 只保留有效、去重的请求项，不注入默认套餐，告警字段取默认值；无任何有效项时不覆盖已保存 `display`。未保存离开或卸载设置页即丢弃草稿并回退已保存配置；`还原` 仅重置草稿（V4 默认：固定首个套餐及其全部指标、全部套餐、参考值 100、提醒开 10/5、默认色），需再保存。
- 弹层状态：打开弹层强制刷新（`/usage?refresh=1`；若已有较弱轮询在飞，先等它结束再发强制请求，不复用其结果）；弹层打开期间每 15 秒刷新倒计时；页面可见时按 `refreshSeconds`（默认 180 秒）轮询；Esc / 点弹层、触发按钮或设置面板以外的区域关闭；点设置面板内控件不关闭弹层；Esc 关闭后焦点回到触发按钮。无可见套餐时按状态显示「正在读取用量…」/「没有可显示的 token plan」/「暂不可用」+ 自动重试提示；已有套餐数据时整体刷新失败只在页脚追加「暂不可用」，不覆盖旧读数。
- 失败保留 last-good：宿主缓存 30 秒 TTL + 单飞；失败时返回 `last`，弹层保留 `last` 窗口行并标「上次读数」，圆环同样回退到这份上次读数。
- 单个 plan 探测抛错只影响该 plan（显示失败状态）；宿主整体异常返回 HTTP 500，客户端保留上一次成功快照，不会用空列表覆盖界面。
- 小米的 detail/usage 接口即使 HTTP 成功但返回不可解析的数据，也标 `partial`（余额仍显示）。失败状态 `signed-out` / `account-error` / `no-cookie` / `cookie-shape` 等由弹层映射为对应提示（DeepSeek 未登录/账号读取失败会给出登录或检查 API Key 的提示；小米未配 Cookie 时分组内提供「设置 Cookie」表单）。
- 配置持久化：`~/.dsh/dsh-token-plan-usage.json`（`$DSH_HOME` 可覆盖），`version: 4`，字段为 `plans / ringMode / ringPlan / slots / fullRefs / alertsEnabled / alertBelow / alertCashBelow / alertColor`；写入采用临时文件 + 原子 rename（0600）。读取旧 v1–v3 文件时迁移（活动预设按旧 `ringCount`/`rings` 或单环；同套餐 → fixed，跨套餐 → custom；旧金额槽 `capacity` → `fullRefs`；旧 `alertBelow: 0` 且无 `alertsEnabled` → 关闭提醒；旧 4 段预设截断为 3），**不自动回写**，下一次保存才写为 v4。
- 配置保存校验：`POST /config` 要求同源 `Origin` + `application/json`（body ≤ 32KB）；未提供字段沿用已保存值；非法值 400 且不写盘，`code`：`plans`、`ring-mode`、`ring-plan`、`ring`、`ring-count`、`full-ref`、`alert-enabled`、`alert-below`、`alert-cash`、`alert-color`。保留旧 POST 兼容（无 `slots` 的 `plans + ringCount/rings/ring/alertBelow/alertColor` 按旧意图转为 v4 活动槽位列表）。保存成功后设置页标记「已保存」并强制重读 `/usage` 刷新侧栏。

## 5. 安全

- Key/Cookie 只在宿主进程中使用；浏览器只收到百分比、金额、重置时间和脱敏错误。
- 上游必须 HTTPS；本地 relay 的明文 HTTP 只允许 loopback。
- Cookie 保存接口只接受 POST + `application/json` + 同源 `Origin`，body 上限 8KB。
- 配置保存接口 `/dsh-token-plan-usage/config` 的 POST 同样要求同源 `Origin` + `application/json`，body 上限 32KB。
- 不跟随重定向；错误文本会脱敏 `Bearer`、`Cookie:` 和具体凭据。
