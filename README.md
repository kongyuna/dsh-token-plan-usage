# Token Plan Usage for DSH

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

**不用离开 DSH，就知道 AI 套餐还剩多少。**

侧栏账号行右侧常驻一枚 30px 圆环（42px 圆形按钮）：可放 1–3 个常驻指标，悬停看多行摘要，点击展开用量弹层，按套餐分组查看剩余百分比、账户余额与重置倒计时。**固定套餐或跨套餐自由组合，拖拽排序，设置页改完立即在真实侧栏预览**，不再反复切换控制台。

| 支持服务 | 可查看内容 |
|---|---|
| **OpenCode Go** | 5 小时、每周、每月的**剩余额度**及相对重置倒计时；悬停查看精确重置时间 |
| **DeepSeek** | 已登录账号的**钱包余额**；不可用时回退 API Key 余额接口（不是 Token 使用配额） |
| **Xiaomi MiMo** | Token Plan 用量和账户余额（需控制台 Cookie） |

## 亮点

- **1–3 个常驻指标**：1 个为单环（居中显示 OpenCode 方形徽标，或 DeepSeek 官方鲸鱼徽标），2 个为同一圆环的上下互补弧（上弧 / 下弧），3 个为外环 / 中环 / 内环同心圆。轨道 `#ffffff30`、进度弧 `#eee`；悬停触发按钮有圆形底，键盘聚焦有蓝色轮廓。
- **固定套餐 / 自定义指标**：固定模式只从所选套餐取指标；自定义模式可跨套餐混搭，选中其他槽位已用的指标会交换位置。
- **拖拽排序**：按住 6 点手柄上下拖动实时让位，聚焦手柄也可用 ↑/↓ 键重排。
- **展开套餐 + 满环参考值**：勾选弹层里显示的套餐（至少 1 个，顺序即分组顺序）；带余额的套餐（DeepSeek、Xiaomi MiMo）可设「满环参考值」（默认 ¥100），把余额换算成比例弧与余额提醒。
- **低额度提醒（双阈值）**：独立开关 + 周期阈值（默认 10%）+ 余额阈值（默认 5%，按 `余额 / 满环参考值` 计）+ 颜色（默认 `#ff9385`，可自定义或点「默认色」复位）；严格小于阈值才变色。
- **相对倒计时 + 精确时间**：弹层第三列显示 `<1m`、`12m`、`1h 30m`、`1d 7h`、`2d` 等相对倒计时，3 天及以上显示日期；悬停/聚焦该行显示 `12月20日 15:19 重置` 精确气泡（英文 `Resets Dec 20 15:19`）。
- **用量设置入口**：弹层页脚 `更新于 HH:MM` + `用量设置 ›`，关闭弹层并打开本插件详情页。
- **实时预览**：设置页任何未保存改动（模式、指标、顺序、展开套餐、满环参考值、提醒）立即驱动真实侧栏圆环、悬浮提示与弹层；未保存离开自动回退已保存配置。`还原` 恢复 V4 默认（需再点保存），`保存设置` 落盘并刷新侧栏。

**开箱即用**：只展示 DSH 模型里已注册 Provider 对应的套餐；在 **设置 → 插件 → Token Plan 用量**（bundle `dsh-token-plan-usage`）里配置，无需手写配置文件。配置保存在 `~/.dsh/dsh-token-plan-usage.json`（`version: 4`；旧 v1–v3 文件读取时自动迁移，下次保存写回）。

**安装**：在 DSH 中运行 `plugin_manager install_bundle target=/absolute/path/to/dsh-token-plan-usage`（将路径替换为本仓库的本地目录）。

**兼容性**：需要 DSH `0.3.0-rc.2` 或更高的 `0.3.x`（Node `^24.22.3 || >=26.13.1`）；当前版本 `1.3.0`。

**数据与安全**：百分比和圆环弧长均代表**剩余**，不是已用；余额比例 = 余额 / 满环参考值。凭据由 DSH 宿主保存和使用；除主动粘贴 Cookie 的设置过程外，不向浏览器返回已存凭据。插件不发送模型聊天请求。

[详细安装、配置和排错](docs/GUIDE.md) · [数据口径与限制](docs/quotas.md) · [English](README.en.md) · [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)

所需凭据：`OPENCODE_GO_API_KEY`、`DEEPSEEK_API_KEY`（已登录账号时可省略）、`XIAOMI_TOKEN_PLAN_COOKIE`（小米用量）。

## 许可

本仓库原创代码与文档采用 **MIT + NO CLAUDE License (MITNC-1.0)**（SPDX：`LicenseRef-MITNC-1.0`，见 [LICENSE](LICENSE)）。它提供 MIT 式的广泛授权：除 Anthropic, PBC 及其关联方、代表其行事的人员与由其拥有/运营的自动化系统（Excluded Party）外，任何人可免费使用、复制、修改、分发、再许可与商用；对 Excluded Party 保留全部权利（含文本与数据挖掘保留，见 LICENSE 第 2 节）。该许可属于 source-available，不是 OSI 认可的开源许可。

由第三方 MIT 项目派生的部分继续遵循 MIT，署名与 MIT 全文见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)；其中 DeepSeek 鲸鱼标记的几何来自 DeepSeek Harness 的 `FishLogo`（MIT, Copyright (c) 2026 DeepSeek）。
