// dsh-token-plan-usage — browser half.
//
// Hand-authored client bundle in the DSH module-loader factory format:
// `window.__ModuleLoader__.load({ id, factory })`. Only shell-externalized
// modules may be imported (react / react/jsx-runtime are in the static table);
// this plugin needs no react-dom because it renders through two official slots:
//
//   shell.overlay          — the sidebar ring trigger, its hover summary, the
//                            usage popup with exact reset-time bubble, and the
//                            live draft preview driven by the settings page.
//   plugins.bundle.config  — the "显示设置" panel on the bundle detail page.
//
// V4 visual language follows Harness-Usage-V4.html: a 42px round trigger with
// a 30px ring, a 334px #2c2d30 popup with three-column rows and relative reset
// countdowns, and a #202124 settings panel with a segmented mode switch,
// draggable pinned metrics, per-plan full-ring references and split alert
// thresholds. Colours are literal design tokens from that prototype (it is a
// dark-theme design); geometry and copy are shared with the host config v4.
window.__ModuleLoader__.load({
	id: "dsh-token-plan-usage",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const react = require("react");
		const jsxRuntime = require("react/jsx-runtime");
		const jsx = jsxRuntime.jsx;
		const jsxs = jsxRuntime.jsxs;
		const Fragment = jsxRuntime.Fragment;
		const useIsoLayoutEffect = typeof react.useLayoutEffect === "function" ? react.useLayoutEffect : react.useEffect;

		const NS = "dsh-token-plan-usage";
		const CARD_ID = "dsh-token-plan-usage-card";
		const USAGE_URL = "/dsh-token-plan-usage/usage";
		const CONFIG_URL = "/dsh-token-plan-usage/config";
		const COOKIE_URL = "/dsh-token-plan-usage/xiaomi-cookie";

		// ── dictionaries ──────────────────────────────────────────────────
		const zh = {
			title: "Token 用量",
			usageHeader: "套餐用量",
			trigger: "Token 用量",
			triggerAria: "Token 用量：{summary}",
			loading: "正在读取用量…",
			unavailable: "暂不可用",
			unavailableHint: "暂时无法读取用量；稍后会自动重试。",
			noPlans: "没有可显示的 token plan",
			noPlansHint: "只显示 DSH 模型里已有的套餐。先在 设置 → 模型 里启用对应服务，并配好凭据。",
			noKey: "未配置凭据",
			noCookie: "需要控制台 Cookie",
			auth: "凭据无效",
			http: "上游暂不可用",
			network: "网络错误",
			timeout: "请求超时",
			shape: "响应格式不识别",
			unavailableAccount: "账号不可用",
			expired: "套餐已过期",
			cookieShape: "Cookie 格式不识别",
			signedOut: "未登录 DeepSeek 账号",
			accountError: "账号余额读取失败",
			apiKeyHint: "在 设置 → 模型 → DeepSeek 检查 API Key 后刷新。",
			accountSignInHint: "在 设置 → 账号 登录 DeepSeek 后刷新。",
			partial: "部分数据不可用",
			stale: "上次读数",
			updatedAt: "更新于 {time}",
			refresh: "刷新",
			openConsole: "在控制台打开",
			setupCookie: "设置 Cookie",
			cookieHint: "粘贴 platform.xiaomimimo.com 的 Cookie 头（至少包含 api-platform_serviceToken 和 userId）。只保存在宿主凭据里。",
			cookiePlaceholder: "api-platform_serviceToken=…; userId=…",
			save: "保存",
			saving: "保存中…",
			cancel: "取消",
			cookieSaved: "Cookie 已保存",
			cookieFailed: "保存失败：{msg}",
			saveFailed: "保存失败",
			balance: "余额",
			accountBalance: "账户余额",
			credits: "Credits",
			rolling: "5 小时",
			weekly: "每周",
			monthly: "每月",
			grantedShort: "赠金 {amount}",
			toppedUpShort: "充值 {amount}",
			rateLimited: "已达限额",
			resetting: "即将重置",
			pendingUpdate: "待更新",
			today: "今天",
			tomorrow: "明天",
			remainingValue: "剩余 {percent}",
			percentAria: "剩余 {percent}",
			rowAriaLimited: "{window}：已达限额",
			noReading: "暂无读数",
			quotaLabel: "{metric}额度",
			resetExact: "{date} 重置",
			openSettings: "用量设置",
			remainingShort: "剩余",
			resetTime: "重置时间",
			"ring.1": "单环",
			"ring.2.0": "上弧",
			"ring.2.1": "下弧",
			"ring.3.0": "外环",
			"ring.3.1": "中环",
			"ring.3.2": "内环",
			"config.title": "显示设置",
			"config.mode": "侧边栏显示模式",
			"config.modeFixed": "固定套餐",
			"config.modeCustom": "自定义指标",
			"config.modeCustomHint": "可跨套餐选择指标；选中其他槽位已用的指标时会交换位置。",
			"config.fixedPlanAria": "侧边栏固定套餐",
			"config.metrics": "常驻指标",
			"config.addMetric": "＋ 添加指标",
			"config.metricAria": "常驻指标 {slot}",
			"config.reorder": "上下拖动排序，或使用方向键",
			"config.reorderAria": "调整{slot}顺序",
			"config.remove": "移除",
			"config.removeAria": "移除 {slot}",
			"config.plans": "展开时显示的套餐",
			"config.fullRef": "满环参考值",
			"config.fullRefAria": "{plan} 满环参考值",
			"config.alert": "低额度提醒",
			"config.alertToggleAria": "低额度提醒开关",
			"config.alertBelow": "周期低于",
			"config.cashBelow": "余额低于",
			"config.alertBelowAria": "周期额度提醒百分比",
			"config.cashBelowAria": "余额提醒百分比",
			"config.alertColor": "提醒颜色",
			"config.alertDefault": "默认色",
			"config.alertHint": "周期指标低于周期阈值、或余额占满环参考值低于余额阈值时，圆环弧与对应数值会变色。",
			"config.reset": "还原",
			"config.resetTitle": "恢复默认设置",
			"config.save": "保存设置",
			"config.saving": "保存中…",
			"config.saved": "已保存",
			"config.savedLocal": "设置保存在本机",
			"config.previewing": "预览中 · 尚未保存",
			"config.failed": "保存失败：{msg}",
			"config.loading": "读取配置…",
			"config.loadError": "读取配置失败，请重试。",
			"config.empty": "当前 DSH 模型里没有可显示的套餐。先在 设置 → 模型 里启用一个服务。",
			"config.retry": "重试",
			"config.needPlan": "至少选择一个套餐",
			"config.needMetric": "至少保留一个常驻指标"
		};
		const en = {
			title: "Token usage",
			usageHeader: "Plan usage",
			trigger: "Token usage",
			triggerAria: "Token usage: {summary}",
			loading: "Reading usage…",
			unavailable: "Unavailable",
			unavailableHint: "Could not read usage right now; it will retry automatically.",
			noPlans: "No token plans to show",
			noPlansHint: "Only plans whose service is registered in DSH models are shown. Enable it under Settings → Models and store its credential.",
			noKey: "No credential configured",
			noCookie: "Console cookie required",
			auth: "Credential rejected",
			http: "Upstream unavailable",
			network: "Network error",
			timeout: "Request timed out",
			shape: "Unrecognized response",
			unavailableAccount: "Account unavailable",
			expired: "Plan expired",
			cookieShape: "Unrecognized cookie",
			signedOut: "Not signed in to DeepSeek",
			accountError: "Account balance unavailable",
			apiKeyHint: "Check the DeepSeek API key under Settings → Models, then refresh.",
			accountSignInHint: "Sign in to DeepSeek under Settings → Account, then refresh.",
			partial: "Some data unavailable",
			stale: "last reading",
			updatedAt: "Updated {time}",
			refresh: "Refresh",
			openConsole: "Open in console",
			setupCookie: "Set cookie",
			cookieHint: "Paste the Cookie header from platform.xiaomimimo.com (api-platform_serviceToken and userId required). It is stored host-side only.",
			cookiePlaceholder: "api-platform_serviceToken=…; userId=…",
			save: "Save",
			saving: "Saving…",
			cancel: "Cancel",
			cookieSaved: "Cookie saved",
			cookieFailed: "Save failed: {msg}",
			saveFailed: "Save failed",
			balance: "Balance",
			accountBalance: "Account balance",
			credits: "Credits",
			rolling: "5 hours",
			weekly: "Weekly",
			monthly: "Monthly",
			grantedShort: "Granted {amount}",
			toppedUpShort: "Topped up {amount}",
			rateLimited: "Limit reached",
			resetting: "Resetting",
			pendingUpdate: "Pending",
			today: "Today",
			tomorrow: "Tomorrow",
			remainingValue: "{percent} left",
			percentAria: "{percent} left",
			rowAriaLimited: "{window}: limit reached",
			noReading: "No reading",
			quotaLabel: "{metric} quota",
			resetExact: "Resets {date}",
			openSettings: "Usage settings",
			remainingShort: "Remaining",
			resetTime: "Reset time",
			"ring.1": "Ring",
			"ring.2.0": "Upper arc",
			"ring.2.1": "Lower arc",
			"ring.3.0": "Outer",
			"ring.3.1": "Middle",
			"ring.3.2": "Inner",
			"config.title": "Display settings",
			"config.mode": "Sidebar display mode",
			"config.modeFixed": "Fixed plan",
			"config.modeCustom": "Custom metrics",
			"config.modeCustomHint": "Pick metrics across plans; choosing one already in another slot swaps the two.",
			"config.fixedPlanAria": "Fixed sidebar plan",
			"config.metrics": "Pinned metrics",
			"config.addMetric": "＋ Add metric",
			"config.metricAria": "Pinned metric {slot}",
			"config.reorder": "Drag to reorder, or use the arrow keys",
			"config.reorderAria": "Reorder {slot}",
			"config.remove": "Remove",
			"config.removeAria": "Remove {slot}",
			"config.plans": "Plans shown in the popup",
			"config.fullRef": "Full-ring reference",
			"config.fullRefAria": "{plan} full-ring reference",
			"config.alert": "Low balance alert",
			"config.alertToggleAria": "Low balance alert",
			"config.alertBelow": "Period below",
			"config.cashBelow": "Balance below",
			"config.alertBelowAria": "Period alert percentage",
			"config.cashBelowAria": "Balance alert percentage",
			"config.alertColor": "Alert colour",
			"config.alertDefault": "Default",
			"config.alertHint": "When a period metric drops below the period threshold, or the balance falls below that share of its full-ring reference, the arcs and values change colour.",
			"config.reset": "Reset",
			"config.resetTitle": "Restore defaults",
			"config.save": "Save settings",
			"config.saving": "Saving…",
			"config.saved": "Saved",
			"config.savedLocal": "Settings stored on this host",
			"config.previewing": "Previewing · unsaved",
			"config.failed": "Save failed: {msg}",
			"config.loading": "Reading configuration…",
			"config.loadError": "Could not read the configuration. Try again.",
			"config.empty": "No plan is available in DSH models. Enable a service under Settings → Models first.",
			"config.retry": "Retry",
			"config.needPlan": "Choose at least one plan",
			"config.needMetric": "Keep at least one pinned metric"
		};

		// ── pure formatting ───────────────────────────────────────────────
		function clampPercent(value) {
			return Math.max(0, Math.min(100, value));
		}

		function formatPercent(value) {
			if (typeof value !== "number" || !Number.isFinite(value)) return "—";
			return `${Math.round(clampPercent(value))}%`;
		}

		const ALERT_DEFAULT_BELOW = 10;
		const ALERT_DEFAULT_CASH_BELOW = 5;
		const BALANCE_DEFAULT_REF = 100;
		/** The alert colour used when the saved colour is "" (V4 salmon red). */
		const ALERT_FALLBACK_HEX = "#ff9385";
		const ALERT_HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

		/** V4 defaults; built fresh so callers cannot share one mutable object. */
		function defaultAlert() {
			return { enabled: true, below: ALERT_DEFAULT_BELOW, cashBelow: ALERT_DEFAULT_CASH_BELOW, color: "" };
		}

		/** The warning preference from the saved display state (v3 or v4). */
		function alertOf(display) {
			const source = display !== null && typeof display === "object" ? display : {};
			const legacyOff = source.alertBelow === 0;
			const enabled = typeof source.alertsEnabled === "boolean" ? source.alertsEnabled : !legacyOff;
			const rawBelow = source.alertBelow;
			const below = typeof rawBelow === "number" && Number.isFinite(rawBelow) ? Math.round(clampPercent(rawBelow)) : ALERT_DEFAULT_BELOW;
			const rawCash = source.alertCashBelow;
			const cashBelow = typeof rawCash === "number" && Number.isFinite(rawCash) ? Math.round(clampPercent(rawCash)) : ALERT_DEFAULT_CASH_BELOW;
			const rawColor = source.alertColor;
			const color = typeof rawColor === "string" && ALERT_HEX_RE.test(rawColor.trim()) ? rawColor.trim().toLowerCase() : "";
			return { enabled, below, cashBelow, color };
		}

		/** Effective warning colour (saved hex, or the V4 salmon default). */
		function alertColorOf(alert) {
			return alert !== null && typeof alert === "object" && typeof alert.color === "string" && alert.color.length > 0
				? alert.color
				: ALERT_FALLBACK_HEX;
		}

		/** True when a REMAINING ratio is strictly under its kind's threshold. */
		function isLowAlert(alert, remaining, kind = "percent") {
			if (typeof remaining !== "number" || !Number.isFinite(remaining)) return false;
			const source = alert !== null && typeof alert === "object" ? alert : defaultAlert();
			if (source.enabled === false) return false;
			const fallback = kind === "amount" ? ALERT_DEFAULT_CASH_BELOW : ALERT_DEFAULT_BELOW;
			const threshold = kind === "amount"
				? (typeof source.cashBelow === "number" ? source.cashBelow : fallback)
				: (typeof source.below === "number" ? source.below : fallback);
			return remaining < threshold;
		}

		function localeOrUndefined(localeTag) {
			return typeof localeTag === "string" && localeTag.length > 0 ? localeTag : undefined;
		}

		function isZhLocale(localeTag) {
			return typeof localeTag === "string" && /^zh\b/i.test(localeTag);
		}

		function formatClock(date, localeTag) {
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
			} catch {
				return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
			}
		}

		/** Date without the clock: 12月3日 in Chinese, Dec 3 elsewhere. */
		function formatMonthDay(date, localeTag) {
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), isZhLocale(localeTag) ? { month: "long", day: "numeric" } : { month: "short", day: "numeric" }).format(date);
			} catch {
				return `${date.getMonth() + 1}/${date.getDate()}`;
			}
		}

		function resetInstant(resetsAt) {
			if (typeof resetsAt === "number" && Number.isFinite(resetsAt)) return resetsAt;
			if (typeof resetsAt === "string" && resetsAt.length > 0) {
				const parsed = Date.parse(resetsAt);
				if (Number.isFinite(parsed)) return parsed;
			}
			return undefined;
		}

		/**
		 * Reset countdown for the popup's third column (V4): under 3 days it is a
		 * compact relative countdown (`12m`, `1h 30m`, `1d 7h`); beyond that a date
		 * (`12月3日` / `Dec 3`); an elapsed instant reads `待更新` (Pending).
		 */
		function formatResetCountdown(resetsAt, now, localeTag, t) {
			const at = resetInstant(resetsAt);
			if (at === undefined) return "—";
			const reference = typeof now === "number" && Number.isFinite(now) ? now : Date.now();
			const delta = at - reference;
			if (delta <= 0) return t("pendingUpdate");
			if (delta < 60_000) return "<1m";
			if (delta >= 259_200_000) return formatMonthDay(new Date(at), localeTag);
			const minutes = Math.ceil(delta / 60_000);
			const hours = Math.floor(minutes / 60);
			const mins = minutes % 60;
			const days = Math.floor(hours / 24);
			const restHours = hours % 24;
			if (days > 0) return `${days}d${restHours > 0 ? ` ${restHours}h` : ""}`;
			if (hours > 0) return `${hours}h${mins > 0 ? ` ${mins}m` : ""}`;
			return `${Math.max(1, mins)}m`;
		}

		/** Exact reset instant for the hover/focus bubble: `12月20日 15:19 重置`. */
		function formatResetExact(resetsAt, localeTag, t) {
			const at = resetInstant(resetsAt);
			if (at === undefined) return null;
			const date = new Date(at);
			return t("resetExact", { date: `${formatMonthDay(date, localeTag)} ${formatClock(date, localeTag)}` });
		}

		/**
		 * Legacy "今天 19:44 / 明天 08:00 / 日期" reset label, kept exported for
		 * callers/tests that still read it; the V4 popup uses the countdown above.
		 */
		function calendarDayOffset(date, reference) {
			const day = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
			return Math.round((day(date) - day(reference)) / 86_400_000);
		}

		function formatResetValue(resetsAt, now, localeTag, t) {
			const at = resetInstant(resetsAt);
			if (at === undefined) return "—";
			const reference = typeof now === "number" && Number.isFinite(now) ? now : Date.now();
			const delta = at - reference;
			if (delta <= 0) return t("resetting");
			const date = new Date(at);
			if (delta < 24 * 3600 * 1000) {
				const offset = calendarDayOffset(date, new Date(reference));
				const clock = formatClock(date, localeTag);
				if (offset === 0) return `${t("today")} ${clock}`;
				if (offset === 1) return `${t("tomorrow")} ${clock}`;
				return clock;
			}
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), { month: "short", day: "numeric" }).format(date);
			} catch {
				return date.toLocaleString();
			}
		}

		function formatResetTitle(resetsAt, localeTag) {
			const at = resetInstant(resetsAt);
			if (at === undefined) return undefined;
			const date = new Date(at);
			const options = { month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" };
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), options).format(date);
			} catch {
				try {
					return new Intl.DateTimeFormat(undefined, options).format(date);
				} catch {
					return date.toLocaleString();
				}
			}
		}

		function formatUpdatedAt(fetchedAt, localeTag) {
			if (typeof fetchedAt !== "number" || !Number.isFinite(fetchedAt)) return null;
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), { hour: "2-digit", minute: "2-digit" }).format(new Date(fetchedAt));
			} catch {
				return new Date(fetchedAt).toLocaleTimeString();
			}
		}

		function formatAmount(amount, currency, localeTag) {
			if (typeof amount !== "number" || !Number.isFinite(amount)) return "—";
			const code = typeof currency === "string" && currency.length > 0 ? currency.toUpperCase() : undefined;
			if (code !== undefined) {
				try {
					return new Intl.NumberFormat(localeOrUndefined(localeTag), { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).format(amount);
				} catch {
					// fall through to a plain number plus the currency code
				}
			}
			return `${formatNumber(amount, localeTag)}${code === undefined ? "" : ` ${code}`}`;
		}

		function formatNumber(value, localeTag) {
			if (typeof value !== "number" || !Number.isFinite(value)) return "—";
			const compact = Math.abs(value) >= 10000;
			try {
				return new Intl.NumberFormat(localeOrUndefined(localeTag), compact
					? { notation: "compact", maximumFractionDigits: 1 }
					: { maximumFractionDigits: 0 }).format(value);
			} catch {
				return String(Math.round(value));
			}
		}

		function formatCreditRatio(used, limit, localeTag) {
			if (typeof used !== "number" || typeof limit !== "number") return undefined;
			return `${formatNumber(used, localeTag)} / ${formatNumber(limit, localeTag)}`;
		}

		// ── plan/window helpers ───────────────────────────────────────────
		function windowsOf(plan) {
			return plan !== null && typeof plan === "object" && Array.isArray(plan.windows)
				? plan.windows.filter((window) => window !== null && typeof window === "object" && !Array.isArray(window))
				: [];
		}

		function ringWindowsOf(plan) {
			const direct = windowsOf(plan);
			if (direct.length > 0) return direct;
			return plan !== null && typeof plan === "object" && plan.last !== null && typeof plan.last === "object" && Array.isArray(plan.last.windows)
				? plan.last.windows.filter((window) => window !== null && typeof window === "object" && !Array.isArray(window))
				: [];
		}

		function slotCapacity(slot) {
			return slot !== null && typeof slot === "object" && typeof slot.capacity === "number" && Number.isFinite(slot.capacity) && slot.capacity > 0
				? slot.capacity
				: undefined;
		}

		/**
		 * Resolve the pinned ring slots against the probed plan views. A slot is
		 * `{ planId, metric, capacity? }`; slots may reference a plan not shown in
		 * the popup so ring and popup stay independent. Missing metrics keep their
		 * own empty position instead of promoting the next slot.
		 */
		function ringEntries(plans, ring) {
			const byId = new Map((Array.isArray(plans) ? plans : []).filter((plan) => plan !== null && typeof plan === "object").map((plan) => [plan.id, plan]));
			const slots = Array.isArray(ring) ? ring : [];
			return slots.map((slot) => {
				if (slot === null || typeof slot !== "object") return undefined;
				const plan = byId.get(slot.planId);
				if (plan === undefined) return undefined;
				const window = ringWindowsOf(plan).find((item) => item.key === slot.metric);
				return window === undefined ? undefined : { plan, window, slot };
			});
		}

		/**
		 * One entry per pinned slot, in order. Slots 1 = one ring, 2 = upper/lower
		 * arcs of one ring, 3 = outer/middle/inner concentric rings. A slot draws a
		 * progress arc only when it has a ratio: a percent window, or a balance
		 * with a configured full amount. A failing plan falls back to its last good
		 * windows, like the popup does.
		 */
		function summarize(plans, ring) {
			const allPlans = Array.isArray(plans) ? plans : [];
			const slots = Array.isArray(ring)
				? ring
				: (allPlans[0] === undefined
					? []
					: windowsOf(allPlans[0]).slice(0, RING_MAX).map((window) => ({ planId: allPlans[0].id, metric: window.key })));
			const entries = ringEntries(allPlans, slots).map((entry) => {
				if (entry === undefined) return undefined;
				const { plan, window, slot } = entry;
				if (window.kind === "percent") {
					const limited = window.status === "rate-limited" || window.status === "expired";
					const used = typeof window.usedPercent === "number" && Number.isFinite(window.usedPercent)
						? clampPercent(window.usedPercent)
						: limited ? 100 : undefined;
					if (used === undefined) return undefined;
					return {
						plan,
						window,
						slot,
						kind: "percent",
						used,
						remaining: limited ? 0 : clampPercent(100 - used),
						exhausted: limited || used >= 100
					};
				}
				if (window.kind !== "amount") return undefined;
				const capacity = slotCapacity(slot);
				const amount = typeof window.amount === "number" && Number.isFinite(window.amount) ? window.amount : undefined;
				/** @type {{ plan: any, window: any, slot: any, kind: "amount", capacity?: number, remaining?: number }} */
				const amountEntry = { plan, window, slot, kind: "amount" };
				if (capacity !== undefined) amountEntry.capacity = capacity;
				if (capacity !== undefined && amount !== undefined) amountEntry.remaining = clampPercent((amount / capacity) * 100);
				return amountEntry;
			});
			const flat = entries.filter((entry) => entry !== undefined);
			const hasArc = (entry) => entry !== null && entry !== undefined && (entry.kind === "percent" || (entry.kind === "amount" && typeof entry.remaining === "number"));
			const arcs = entries.map((entry) => ({
				entry: entry ?? null,
				remaining: hasArc(entry) ? entry.remaining : 0,
				exhausted: entry !== undefined && entry.kind === "percent" && entry.exhausted === true,
				hasArc: hasArc(entry)
			}));
			return {
				arcs,
				exhausted: arcs.some((arc) => arc.exhausted),
				hasPercent: flat.some((entry) => entry.kind === "percent"),
				hasArc: arcs.some((arc) => arc.hasArc),
				hasAmount: flat.some((entry) => entry.kind === "amount"),
				amountEntry: flat.find((entry) => entry.kind === "amount") ?? null
			};
		}

		function windowLabel(key, fallback, t) {
			switch (key) {
				case "rolling": return t("rolling");
				case "weekly": return t("weekly");
				case "monthly": return t("monthly");
				case "balance": return t("balance");
				default:
					if (typeof key === "string" && key.startsWith("balance-")) return t("balance");
					return typeof fallback === "string" && fallback.length > 0 ? fallback : String(key ?? t("title"));
			}
		}

		/** The metric's display name inside the ring tooltip / popup. */
		function metricTitle(plan, window, t) {
			if (window.kind === "amount") {
				const balanceOnly = window.key === "balance" || (typeof window.key === "string" && window.key.startsWith("balance-"));
				if (balanceOnly) return plan?.kind === "deepseek-balance" ? t("accountBalance") : t("balance");
			}
			return windowLabel(window.key, window.label, t);
		}

		/**
		 * The trigger's hover summary, one line per slot in ring order. Two or
		 * more slots lead with the slot name; a ring that mixes plans adds the plan
		 * name before the metric. Percent lines read `5 小时额度 · 剩余 99%`, amount
		 * lines read `DeepSeek 账户余额 · ¥17.78`.
		 */
		function slotLines(summary, t, localeTag) {
			const arcs = Array.isArray(summary?.arcs) ? summary.arcs : [];
			const plans = new Set();
			for (const arc of arcs) {
				if (arc.entry !== null && arc.entry !== undefined) plans.add(arc.entry.plan?.id ?? arc.entry.plan?.label ?? "");
			}
			const mixed = plans.size > 1;
			const many = arcs.length > 1;
			const lines = [];
			arcs.forEach((arc, index) => {
				const entry = arc.entry;
				const slotName = ringSlotLabel(arcs.length, index, t);
				const prefix = `${many ? `${slotName} · ` : ""}`;
				if (entry === null || entry === undefined) {
					lines.push(`${prefix}${t("noReading")}`);
					return;
				}
				const planName = mixed && entry.plan?.label ? `${entry.plan.label} ` : "";
				const metricName = entry.kind === "amount"
					? metricTitle(entry.plan, entry.window, t)
					: t("quotaLabel", { metric: metricTitle(entry.plan, entry.window, t) });
				const value = entry.kind === "amount"
					? formatAmount(entry.window.amount, entry.window.currency, localeTag)
					: t("remainingValue", { percent: formatPercent(entry.remaining) });
				lines.push(`${prefix}${planName}${metricName} · ${value}`);
			});
			return lines;
		}

		function summaryText(summary, t, localeTag) {
			const lines = slotLines(summary, t, localeTag);
			return lines.length > 0 ? lines.join(" · ") : t("title");
		}

		/**
		 * Slot names read from the client dictionaries: 单环 / 上弧·下弧 /
		 * 外环·中环·内环 (and their English equivalents).
		 */
		function ringSlotLabels(count, t) {
			const rounded = Math.min(RING_MAX, Math.max(1, Math.round(Number(count) || 1)));
			const translate = typeof t === "function" ? t : (key) => key;
			if (rounded === 1) return [translate("ring.1")];
			return Array.from({ length: rounded }, (_, index) => translate(`ring.${rounded}.${index}`));
		}

		function ringSlotLabel(count, index, t) {
			return ringSlotLabels(count, t)[index] ?? String(index + 1);
		}

		function statusKey(status) {
			switch (status) {
				case "no-key": return "noKey";
				case "no-cookie": return "noCookie";
				case "auth": return "auth";
				case "http": return "http";
				case "network": return "network";
				case "timeout": return "timeout";
				case "shape": return "shape";
				case "unavailable": return "unavailableAccount";
				case "expired": return "expired";
				case "cookie-shape": return "cookieShape";
				case "signed-out": return "signedOut";
				case "account-error": return "accountError";
				default: return "unavailable";
			}
		}

		function statusText(plan, t) {
			if (plan.status === "ok") return null;
			return t(statusKey(plan.status));
		}

		function setupErrorText(code, t) {
			switch (code) {
				case "auth": return t("auth");
				case "cookie-shape": return t("cookieShape");
				case "network": return t("network");
				case "timeout": return t("timeout");
				case "http": return t("http");
				case "store-failed": return t("saveFailed");
				default: return t("unavailable");
			}
		}

		/** Where the V4 popup goes: centred over the trigger, above it, clamped. */
		function cardAnchor(ring, viewport, cardWidth = 334) {
			const width = typeof cardWidth === "number" && cardWidth > 0 ? cardWidth : 334;
			const center = (ring.left + ring.right) / 2;
			const left = Math.round(Math.max(8, Math.min(viewport.width - width - 8, center - width / 2)));
			const bottom = Math.round(Math.max(8, viewport.height - ring.top + 12));
			const maxHeight = Math.max(160, Math.round(ring.top - 24));
			return { left, bottom, maxHeight };
		}

		function visiblePlans(plans) {
			if (!Array.isArray(plans)) return [];
			return plans.filter((plan) => plan !== null && typeof plan === "object" && (plan.status !== "no-key" || plan.source === "config"));
		}

		/**
		 * Popup plans are the user's multi-selection from the display settings; the
		 * ring may probe extra plans, so filter those out here.
		 */
		function cardPlans(plans, display) {
			const all = Array.isArray(plans) ? plans : [];
			if (display === null || typeof display !== "object" || !Array.isArray(display.plans)) return visiblePlans(all);
			return display.plans
				.map((entry) => {
					const id = typeof entry === "string" ? entry : entry.id;
					const plan = all.find((candidate) => candidate !== null && typeof candidate === "object" && candidate.id === id);
					return plan === undefined ? undefined : plan;
				})
				.filter((plan) => plan !== undefined);
		}

		/** The ring slots of a v4 display state (undefined before the first load). */
		function slotsOf(display) {
			return display !== null && typeof display === "object" && Array.isArray(display.slots) ? display.slots : undefined;
		}

		/** Plan ids that expose a balance (amount) metric; they get a full-ring reference. */
		function balancePlanIds(plans) {
			return (Array.isArray(plans) ? plans : [])
				.filter((plan) => plan !== null && typeof plan === "object" && Array.isArray(plan.metrics) && plan.metrics.includes("balance"))
				.map((plan) => plan.id);
		}

		/** Copy a slot while keeping only fields the v4 model uses. */
		function cleanSlot(slot, fullRefs, plans) {
			if (slot === null || typeof slot !== "object" || typeof slot.planId !== "string" || typeof slot.metric !== "string") return null;
			if (Array.isArray(plans) && !plans.some((plan) => plan.id === slot.planId)) return null;
			const next = { planId: slot.planId, metric: slot.metric };
			if (slot.metric === "balance") {
				const ref = fullRefs !== null && typeof fullRefs === "object" ? fullRefs[slot.planId] : undefined;
				next.capacity = typeof ref === "number" && Number.isFinite(ref) && ref > 0 ? ref : BALANCE_DEFAULT_REF;
			}
			return next;
		}

		function withRefs(slots, fullRefs, plans) {
			return (Array.isArray(slots) ? slots : []).map((slot) => cleanSlot(slot, fullRefs, plans)).filter((slot) => slot !== null);
		}

		function cloneSlots(slots) {
			return (Array.isArray(slots) ? slots : []).map((slot) => ({ ...slot }));
		}

		function slotsEqual(a, b) {
			if (a.length !== b.length) return false;
			for (let index = 0; index < a.length; index += 1) {
				if (a[index].planId !== b[index].planId || a[index].metric !== b[index].metric) return false;
			}
			return true;
		}

		/** URL for the one-shot preview probe of an unsaved draft. */
		function previewURL(plans, ring) {
			const params = new URLSearchParams();
			params.set("refresh", "1");
			params.set("preview", "1");
			params.set("plans", (Array.isArray(plans) ? plans : []).filter((id) => typeof id === "string").join(","));
			const slots = (Array.isArray(ring) ? ring : [])
				.filter((slot) => slot !== null && typeof slot === "object" && typeof slot.planId === "string" && typeof slot.metric === "string")
				.map((slot) => `${slot.planId}::${slot.metric}${typeof slot.capacity === "number" && Number.isFinite(slot.capacity) && slot.capacity > 0 ? `::${slot.capacity}` : ""}`);
			params.set("ring", slots.join(","));
			return `${USAGE_URL}?${params.toString()}`;
		}

		/** A stable signature of the editable draft for dirty checking. */
		function draftSignature(draft) {
			if (draft === null || typeof draft !== "object") return "";
			const slots = (Array.isArray(draft.slots) ? draft.slots : []).map((slot) => [slot.planId, slot.metric, slot.capacity ?? null]);
			return JSON.stringify({
				plans: Array.isArray(draft.selectedPlans) ? draft.selectedPlans : [],
				ringMode: draft.ringMode,
				ringPlan: draft.ringPlan,
				slots,
				fullRefs: draft.fullRefs ?? {},
				alertsEnabled: draft.alertsEnabled !== false,
				alertBelow: draft.alertBelow,
				alertCashBelow: draft.alertCashBelow,
				alertColor: draft.alertColor ?? ""
			});
		}

		// ── palette & styles (V4 design tokens) ───────────────────────────
		const C = {
			text: "#eee",
			textStrong: "#fafafa",
			muted: "#a4a6ad",
			time: "#b8bac1",
			plain: "#afb0b6",
			iconMuted: "#b3b6be",
			popupBg: "#2c2d30",
			popupBorder: "#46474a",
			panelBg: "#202124",
			panelBorder: "#38393c",
			rule: "#ffffff18",
			ruleSoft: "#ffffff16",
			controlBg: "#2a2b2f",
			controlBorder: "#424348",
			controlHover: "#ffffff10",
			segBg: "#17181b",
			segOn: "#383a40",
			segText: "#babcc2",
			rowHover: "#ffffff0c",
			tipBg: "#323338",
			tipBorder: "#55565a",
			low: ALERT_FALLBACK_HEX,
			fieldBg: "#191a1d",
			fieldBorder: "#616369",
			fieldHover: "#979ba3",
			fieldFocus: "#91bdff",
			fieldRing: "#74acff30",
			fieldFocusBg: "#14171c",
			fieldText: "#fafafa",
			caret: "#bdd9ff",
			primaryBg: "#eee",
			primaryText: "#17181b",
			ok: "#addbc0",
			accent: "#a5caff",
			slotHover: "#a5caff",
			movingBg: "#34363b"
		};

		const STYLE = {
			trigger: {
				position: "relative",
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: 42,
				height: 42,
				padding: 6,
				border: 0,
				borderRadius: "50%",
				background: "transparent",
				boxShadow: "none",
				color: C.text,
				cursor: "pointer",
				pointerEvents: "auto",
				boxSizing: "border-box",
				transition: "background .12s ease"
			},
			triggerHover: { background: "#ffffff16" },
			triggerFocus: { outline: "2px solid #9bc5ff", outlineOffset: 2 },
			triggerMuted: { opacity: 0.55 },
			card: {
				position: "fixed",
				zIndex: 2147483000,
				width: 334,
				maxWidth: "calc(100vw - 16px)",
				boxSizing: "border-box",
				display: "flex",
				flexDirection: "column",
				padding: "6px 17px",
				borderRadius: 16,
				border: `1px solid ${C.popupBorder}`,
				background: C.popupBg,
				boxShadow: "0 12px 36px rgba(0, 0, 0, 0.333)",
				color: C.text,
				fontSize: 14,
				lineHeight: 1.55,
				fontVariantNumeric: "tabular-nums",
				overflowY: "auto",
				overflowX: "hidden",
				pointerEvents: "auto",
				scrollbarWidth: "thin"
			},
			headRow: {
				display: "grid",
				gridTemplateColumns: "1fr 64px 96px",
				alignItems: "center",
				padding: "6px 7px",
				margin: "1px -7px",
				borderRadius: 6,
				color: C.muted,
				fontSize: 13,
				lineHeight: 1.55
			},
			headCellRight: { textAlign: "right" },
			group: { padding: "10px 0", borderTop: `1px solid ${C.rule}` },
			groupHead: { display: "flex", alignItems: "center", gap: 8, minWidth: 0, marginBottom: 5, minHeight: 22 },
			planName: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 15, fontWeight: 700, lineHeight: 1.5, color: C.text },
			planMeta: { flex: "none", fontSize: 12, color: C.muted, whiteSpace: "nowrap" },
			console: {
				flex: "none",
				marginLeft: "auto",
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: 22,
				height: 22,
				borderRadius: 6,
				color: C.muted,
				textDecoration: "none",
				fontSize: 13,
				cursor: "pointer",
				transition: "background .12s ease, color .12s ease"
			},
			consoleHover: { background: C.controlHover, color: "#fff" },
			statusLine: { padding: "2px 7px", fontSize: 12, lineHeight: "17px", color: C.muted },
			statusError: { color: C.low },
			row: {
				display: "grid",
				gridTemplateColumns: "1fr 64px 96px",
				alignItems: "center",
				padding: "6px 7px",
				margin: "1px -7px",
				borderRadius: 6,
				color: C.text,
				cursor: "default",
				outline: "none",
				transition: "background .1s ease"
			},
			rowHover: { background: C.rowHover },
			rowLabel: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14, color: C.text },
			rowValue: { fontSize: 14, fontWeight: 700, textAlign: "right", whiteSpace: "nowrap", color: C.text, fontVariantNumeric: "tabular-nums" },
			rowTime: { fontSize: 13, textAlign: "right", whiteSpace: "nowrap", color: C.time, fontVariantNumeric: "tabular-nums" },
			rowAmount: { gridColumn: "2 / -1", fontSize: 14, fontWeight: 700, textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" },
			foot: {
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: 10,
				minHeight: 34,
				padding: "6px 0 2px",
				borderTop: `1px solid ${C.rule}`,
				color: C.muted,
				fontSize: 13
			},
			footInfo: { minWidth: 0, color: C.muted, fontSize: 13, lineHeight: 1.55, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
			plainButton: {
				flex: "none",
				border: 0,
				background: "none",
				padding: "6px 8px",
				borderRadius: 8,
				color: C.plain,
				font: "inherit",
				fontSize: 13,
				lineHeight: 1.55,
				whiteSpace: "nowrap",
				cursor: "pointer",
				transition: "background .12s ease, color .12s ease"
			},
			plainButtonHover: { background: C.controlHover, color: "#fff" },
			empty: { padding: "16px 0 14px", display: "flex", flexDirection: "column", gap: 6 },
			emptyTitle: { fontSize: 14, lineHeight: 1.55, color: C.text },
			emptyHint: { fontSize: 12.5, lineHeight: 1.65, color: C.muted },
			setupRow: { display: "flex", alignItems: "center", gap: 8, padding: "4px 7px" },
			setupHint: { flex: "1 1 auto", minWidth: 0, fontSize: 12, lineHeight: 1.6, color: C.muted },
			setupButton: createSmallButton(),
			setupForm: { display: "flex", flexDirection: "column", gap: 6, padding: "4px 7px 6px" },
			input: {
				width: "100%",
				boxSizing: "border-box",
				height: 32,
				padding: "0 10px",
				border: `1px solid ${C.fieldBorder}`,
				borderRadius: 7,
				background: C.fieldBg,
				color: C.fieldText,
				font: "inherit",
				fontSize: 12,
				outline: "none",
				boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.2)"
			},
			actions: { display: "flex", gap: 6, justifyContent: "flex-end" },
			action: createSmallButton(),
			actionDisabled: { opacity: 0.35, cursor: "default" },
			tip: {
				position: "fixed",
				zIndex: 2147483001,
				width: "max-content",
				maxWidth: "min(320px, calc(100vw - 16px))",
				padding: "9px 14px",
				borderRadius: 10,
				fontSize: 14,
				lineHeight: 1.7,
				whiteSpace: "pre-line",
				pointerEvents: "none",
				color: C.text,
				background: C.popupBg,
				border: `1px solid ${C.popupBorder}`,
				boxShadow: "0 12px 36px rgba(0, 0, 0, 0.333)",
				boxSizing: "border-box"
			},
			exact: {
				position: "fixed",
				zIndex: 2147483002,
				padding: "7px 12px",
				borderRadius: 10,
				fontSize: 13,
				lineHeight: 1.5,
				whiteSpace: "nowrap",
				pointerEvents: "none",
				color: C.text,
				background: C.tipBg,
				border: `1px solid ${C.tipBorder}`,
				boxShadow: "0 6px 18px rgba(0, 0, 0, 0.333)"
			}
		};

		function createSmallButton() {
			return {
				flex: "none",
				height: 26,
				padding: "0 10px",
				border: `1px solid ${C.controlBorder}`,
				borderRadius: 7,
				background: C.controlBg,
				color: C.text,
				font: "inherit",
				fontSize: 12,
				lineHeight: 1.4,
				cursor: "pointer"
			};
		}

		// One tiny stylesheet rendered with the panel itself (never injected into
		// <head>): pseudo-elements cannot be expressed as inline styles, and the
		// V4 number fields hide the native spin buttons.
		const CONFIG_CSS = [
			".tpu-number::-webkit-inner-spin-button,.tpu-number::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}",
			".tpu-number{-moz-appearance:textfield;appearance:textfield}",
			".tpu-number:focus-visible{outline:none}"
		].join("\n");

		const CONFIG_STYLE = {
			panel: {
				boxSizing: "border-box",
				width: "100%",
				maxWidth: 680,
				padding: "22px 26px",
				borderRadius: 18,
				border: `1px solid ${C.panelBorder}`,
				background: C.panelBg,
				color: C.text,
				fontSize: 14,
				lineHeight: 1.55,
				fontVariantNumeric: "tabular-nums",
				colorScheme: "dark"
			},
			nav: {
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: 10,
				padding: "0 0 13px",
				borderBottom: `1px solid ${C.panelBorder}`,
				fontSize: 16,
				lineHeight: 1.5,
				color: C.text
			},
			navTitle: { fontWeight: 700, fontSize: 16, lineHeight: 1.5 },
			h3Row: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, margin: "17px 0 9px" },
			h3: { margin: 0, fontSize: 14, fontWeight: 700, lineHeight: 1.5, color: C.text },
			count: { flex: "none", fontSize: 13, color: C.muted, fontWeight: 400, whiteSpace: "nowrap" },
			seg: { display: "flex", alignItems: "stretch", gap: 3, padding: 3, borderRadius: 10, background: C.segBg },
			segButton: {
				flex: "1 1 0",
				minWidth: 0,
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				padding: "7px 3px",
				border: 0,
				borderRadius: 8,
				background: "none",
				color: C.segText,
				font: "inherit",
				fontSize: 14,
				lineHeight: 1.55,
				whiteSpace: "nowrap",
				cursor: "pointer",
				transition: "background .12s ease, color .12s ease"
			},
			segButtonHover: { background: C.segOn, color: "#fff" },
			segButtonOn: { background: C.segOn, color: "#fff" },
			line: { display: "flex", alignItems: "center", gap: 8, margin: "7px 0", minWidth: 0 },
			lineSelect: { marginTop: 9, marginBottom: 3 },
			select: {
				flex: "1 1 auto",
				width: "100%",
				minWidth: 0,
				boxSizing: "border-box",
				padding: "7px 11px",
				border: `1px solid ${C.controlBorder}`,
				borderRadius: 8,
				background: C.controlBg,
				color: C.text,
				font: "inherit",
				fontSize: 14,
				lineHeight: 1.55,
				cursor: "pointer",
				colorScheme: "dark",
				outlineOffset: 2
			},
			small: { color: C.muted, fontSize: 13, lineHeight: 1.55 },
			slot: { display: "flex", flexDirection: "column", minHeight: 0 },
			metric: {
				display: "flex",
				alignItems: "center",
				flexWrap: "wrap",
				rowGap: 6,
				columnGap: 10,
				padding: "2px 0",
				margin: "3px 0",
				borderRadius: 8,
				transition: "transform .14s ease, background .12s ease, box-shadow .12s ease"
			},
			metricMoving: { position: "relative", zIndex: 5, background: C.movingBg, boxShadow: "0 6px 18px rgba(0, 0, 0, 0.333)" },
			grip: {
				display: "grid",
				placeItems: "center",
				width: 30,
				height: 34,
				flex: "none",
				padding: 0,
				border: 0,
				borderRadius: 8,
				background: "none",
				color: C.iconMuted,
				cursor: "grab",
				touchAction: "none",
				userSelect: "none",
				transition: "background .12s ease, color .12s ease"
			},
			gripHover: { background: C.controlHover, color: "#fff" },
			gripActive: { cursor: "grabbing" },
			gripHidden: { visibility: "hidden" },
			pos: { display: "flex", alignItems: "center", gap: 9, flex: "none", minWidth: 70, color: C.text, transition: "color .12s ease" },
			posHover: { color: C.slotHover },
			posLabel: { fontSize: 14, lineHeight: 1.55, whiteSpace: "nowrap" },
			metricSelect: { flex: "1 1 120px", width: "auto", minWidth: 0, padding: "7px 10px" },
			iconButton: {
				display: "grid",
				placeItems: "center",
				width: 30,
				height: 34,
				flex: "none",
				padding: 0,
				border: 0,
				borderRadius: 8,
				background: "none",
				color: C.iconMuted,
				font: "inherit",
				fontSize: 19,
				lineHeight: 1,
				cursor: "pointer",
				transition: "background .12s ease, color .12s ease"
			},
			iconButtonHover: { background: C.controlHover, color: "#fff" },
			iconButtonHidden: { visibility: "hidden" },
			addButton: {
				alignSelf: "flex-start",
				border: 0,
				background: "none",
				padding: "5px 8px",
				marginTop: 2,
				borderRadius: 8,
				color: C.plain,
				font: "inherit",
				fontSize: 14,
				lineHeight: 1.55,
				cursor: "pointer",
				transition: "background .12s ease, color .12s ease"
			},
			addButtonHover: { background: C.controlHover, color: "#fff" },
			block: { marginTop: 6, paddingTop: 14, borderTop: `1px solid ${C.ruleSoft}` },
			blockTitleRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 34 },
			blockTitle: { margin: 0, fontSize: 14, fontWeight: 700, color: C.text },
			planRow: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, minHeight: 34, margin: "4px 0" },
			planLabel: { display: "flex", alignItems: "center", gap: 9, minWidth: 0, color: "#e4e5e8", fontSize: 14, cursor: "pointer" },
			checkbox: { margin: "0 2px", width: 15, height: 15, accentColor: C.accent, cursor: "pointer", flex: "none" },
			fullRefLabel: { display: "flex", alignItems: "center", gap: 10, marginLeft: "auto", color: "#e4e5e8", fontSize: 14, lineHeight: 1.55, cursor: "text" },
			field: {
				display: "inline-flex",
				alignItems: "center",
				gap: 6,
				height: 36,
				padding: "0 10px",
				border: `1px solid ${C.fieldBorder}`,
				borderRadius: 7,
				background: C.fieldBg,
				color: "#c2c5cc",
				boxSizing: "border-box",
				boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.2)",
				transition: "border-color .12s ease, box-shadow .12s ease, background .12s ease"
			},
			fieldHover: { borderColor: C.fieldHover },
			fieldFocus: { borderColor: C.fieldFocus, boxShadow: `0 0 0 3px ${C.fieldRing}`, background: C.fieldFocusBg },
			fieldInvalid: { borderColor: C.low },
			fieldAffix: { flex: "none", userSelect: "none", color: "#c2c5cc", fontSize: 14, lineHeight: 1.55 },
			fieldInput: {
				height: 34,
				padding: 0,
				margin: 0,
				border: 0,
				outline: "none",
				background: "transparent",
				color: C.fieldText,
				caretColor: C.caret,
				font: "inherit",
				fontWeight: 500,
				fontSize: 14,
				lineHeight: 1.55,
				fontVariantNumeric: "tabular-nums",
				cursor: "text",
				boxSizing: "border-box",
				appearance: "textfield",
				MozAppearance: "textfield"
			},
			alertsRow: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: "12px 24px", marginTop: 12, marginBottom: 4, color: "#c5c6ca" },
			alertField: { display: "inline-flex", alignItems: "center", gap: 10, flex: "0 0 auto", color: "#e4e5e8", fontSize: 14, lineHeight: 1.55, cursor: "text" },
			alertColorField: { display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto", color: "#e4e5e8", fontSize: 14, lineHeight: 1.55 },
			colorInput: { width: 30, height: 26, padding: 2, border: `1px solid ${C.fieldBorder}`, borderRadius: 7, background: C.fieldBg, cursor: "pointer", boxSizing: "border-box" },
			textButton: { border: 0, background: "none", padding: "4px 6px", borderRadius: 7, color: C.plain, font: "inherit", fontSize: 13, lineHeight: 1.55, cursor: "pointer" },
			textButtonHover: { background: C.controlHover, color: "#fff" },
			textButtonDisabled: { opacity: 0.35, cursor: "default" },
			footer: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 19, paddingTop: 15, borderTop: `1px solid rgba(255, 255, 255, 0.082)` },
			msg: { minWidth: 0, flex: "1 1 auto", fontSize: 13, lineHeight: 1.55, color: C.ok, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
			msgError: { color: C.low },
			footerActions: { display: "flex", alignItems: "center", gap: 10, flex: "none" },
			resetButton: {
				border: 0,
				background: "none",
				padding: "7px 10px",
				borderRadius: 8,
				color: C.plain,
				font: "inherit",
				fontSize: 14,
				lineHeight: 1.55,
				cursor: "pointer",
				transition: "background .12s ease, color .12s ease"
			},
			resetButtonHover: { background: C.controlHover, color: "#fff" },
			saveButton: {
				border: 0,
				borderRadius: 8,
				padding: "7px 20px",
				background: C.primaryBg,
				color: C.primaryText,
				font: "inherit",
				fontSize: 14,
				lineHeight: 1.55,
				fontWeight: 600,
				whiteSpace: "nowrap",
				cursor: "pointer",
				transition: "opacity .12s ease"
			},
			saveButtonDisabled: { opacity: 0.35, cursor: "default" },
			placeholder: { padding: "12px 0", color: C.muted, fontSize: 13, lineHeight: 1.6 },
			retryButton: createSmallButton()
		};

		// ── shared state ─────────────────────────────────────────────────
		const NOOP_SUBSCRIBE = () => () => {};
		const NOOP_SNAPSHOT = () => null;

		function createStore() {
			let state = {
				status: "idle",
				plans: [],
				fetchedAt: null,
				refreshSeconds: 180,
				display: null,
				error: null,
				cached: false,
				loading: false,
				open: false,
				anchor: null,
				tip: null,
				/** Live draft pushed by the settings page while it is editing. */
				preview: null
			};
			const listeners = new Set();
			let inFlight = null;
			let inFlightForce = false;
			const emit = () => {
				for (const listener of listeners) listener();
			};
			const set = (patch) => {
				state = { ...state, ...patch };
				emit();
			};
			const fetchUsage = async (force) => {
				if (typeof fetch !== "function") throw new Error("fetch unavailable");
				const response = await fetch(`${USAGE_URL}${force ? "?refresh=1" : ""}`, {
					cache: "no-store",
					headers: { accept: "application/json" }
				});
				if (!response.ok) throw new Error(`HTTP ${response.status}`);
				const json = await response.json();
				if (json !== null && typeof json === "object" && json.ok === false && json.code === "internal") {
					// An internal failure must never look like an empty successful reading.
					throw new Error(typeof json.error === "string" && json.error.length > 0 ? json.error : "internal error");
				}
				if (json === null || typeof json !== "object" || !Array.isArray(json.plans)) {
					throw new Error("invalid usage response");
				}
				return json;
			};
			const read = ({ force = false } = {}) => {
				if (inFlight !== null) {
					// A forced read (opening the popup, saving) must not be answered
					// by a weaker poll already in flight: let it settle, then fetch.
					if (!force || inFlightForce) return inFlight;
					return inFlight.catch(() => null).then(() => read({ force: true }));
				}
				inFlightForce = force;
				set({ loading: true });
				const promise = fetchUsage(force)
					.then((json) => {
						set({
							status: "ok",
							plans: json.plans,
							display: json.display !== null && typeof json.display === "object" ? json.display : null,
							fetchedAt: typeof json.fetchedAt === "number" ? json.fetchedAt : Date.now(),
							refreshSeconds: typeof json.refreshSeconds === "number" ? json.refreshSeconds : state.refreshSeconds,
							error: null,
							cached: json.cached === true,
							loading: false
						});
						return json;
					})
					.catch((error) => {
						set({
							status: "error",
							error: String(error?.message ?? error),
							loading: false
						});
						return null;
					})
					.finally(() => {
						if (inFlight === promise) {
							inFlight = null;
							inFlightForce = false;
						}
					});
				inFlight = promise;
				return promise;
			};
			const saveXiaomiCookie = async (cookie) => {
				if (typeof fetch !== "function") return { ok: false, code: "network" };
				try {
					const response = await fetch(COOKIE_URL, {
						method: "POST",
						headers: { "content-type": "application/json", accept: "application/json" },
						body: JSON.stringify({ cookie })
					});
					const json = await response.json().catch(() => null);
					if (json === null || typeof json !== "object") return { ok: false, code: "http" };
					if (json.ok === true) return { ok: true };
					return { ok: false, code: typeof json.code === "string" ? json.code : "error" };
				} catch {
					return { ok: false, code: "network" };
				}
			};
			return {
				subscribe(listener) {
					listeners.add(listener);
					return () => {
						listeners.delete(listener);
					};
				},
				getSnapshot: () => state,
				read,
				saveXiaomiCookie,
				setPreview(preview) {
					const next = preview === undefined ? null : preview;
					if (state.preview === next) return;
					set({ preview: next });
				},
				toggle(anchor) {
					if (state.open) {
						set({ open: false, anchor: null, tip: null });
						return;
					}
					set({ open: true, anchor, tip: null });
					void read({ force: true });
				},
				close() {
					if (state.open) set({ open: false, anchor: null, tip: null });
				},
				setTip(tip) {
					set({ tip });
				}
			};
		}

		// ── ring geometry & rendering (V4) ───────────────────────────────
		/** V4 pins at most three resident metrics: outer/middle/inner rings. */
		const RING_MAX = 3;
		const RING = { size: 30 };
		const RING_GEOMETRY = {
			1: [{ r: 14.5, w: 2.6, rot: -90, len: 100 }],
			2: [{ r: 14.5, w: 2.6, rot: 193, len: 43 }, { r: 14.5, w: 2.6, rot: 13, len: 43 }],
			3: [{ r: 14.5, w: 2.3, rot: -90, len: 100 }, { r: 10.6, w: 2.3, rot: -90, len: 100 }, { r: 6.7, w: 2.3, rot: -90, len: 100 }]
		};

		/** Geometry for `count` slots on the 32-unit V4 icon grid. */
		function ringSpec(count) {
			const rounded = Math.min(RING_MAX, Math.max(1, Math.round(Number(count) || 1)));
			return RING_GEOMETRY[rounded].map((slot, index) => ({ ...slot, index, x: 16, y: 16 }));
		}

		function circleLength(r) {
			return 2 * Math.PI * r;
		}

		/**
		 * The official DeepSeek whale mark (DSH's `FishLogo` / `FISH_LOGO_PATH`,
		 * 23.16 × 17.04 viewBox, from @deepseek-ai/dsh-client-ui-primitives).
		 * Embedded as geometry so the client bundle keeps its no-import contract.
		 */
		const DEEPSEEK_LOGO = Object.freeze({
			width: 23.16,
			height: 17.04,
			path: "M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z"
		});
		/** OpenCode's square mark is drawn ~16% smaller than the V4 draft so it sits inside the ring. */
		const OPENCODE_LOGO_SCALE = 0.84;
		/** DeepSeek's wide whale mark centred in the 32-unit icon grid (width ≈ 13.4 units). */
		const DEEPSEEK_LOGO_SCALE = 0.58;

		/**
		 * The centred brand glyph used while the icon has fewer than 3 rings:
		 * one DeepSeek balance slot = the official DeepSeek whale; one or two
		 * same-plan slots = OpenCode's square mark (scaled down slightly);
		 * two mixed-plan slots = the neutral diamond.
		 */
		function ringLogo(arcs) {
			const n = arcs.length;
			if (n >= 3) return null;
			const entries = arcs.map((arc) => arc.entry).filter((entry) => entry !== null && entry !== undefined);
			if (n === 1) {
				const single = entries[0];
				return single !== undefined && single.plan?.kind === "deepseek-balance" ? "deepseek" : "opencode";
			}
			const same = entries.length === n && entries.every((entry) => (entry.plan?.id ?? entry.plan?.label) === (entries[0].plan?.id ?? entries[0].plan?.label));
			return same ? "opencode" : "diamond";
		}

		function ringLogoNode(kind, key) {
			if (kind === "diamond") {
				return jsx("path", { d: "M0 -6L6 0 0 6 -6 0Z", fill: "#eee", "data-logo": "mixed" }, key);
			}
			if (kind === "deepseek") {
				const scale = DEEPSEEK_LOGO_SCALE;
				const offsetX = (-(DEEPSEEK_LOGO.width * scale) / 2).toFixed(3);
				const offsetY = (-(DEEPSEEK_LOGO.height * scale) / 2).toFixed(3);
				return jsx("g", {
					"data-logo": "deepseek",
					transform: `translate(${offsetX} ${offsetY}) scale(${scale})`,
					children: jsx("path", { d: DEEPSEEK_LOGO.path, fill: "#eee" })
				}, key);
			}
			return jsxs("g", {
				"data-logo": "opencode",
				transform: `scale(${OPENCODE_LOGO_SCALE})`,
				children: [
					jsx("path", { d: "M-6 -7H6V7H-6Z M-3 -4V4H3V-4Z", fill: "#eee", fillRule: "evenodd" }),
					jsx("path", { d: "M-3 0H3V4H-3Z", fill: "#eee", opacity: 0.5 })
				]
			}, key);
		}

		/**
		 * The sidebar ring trigger icon. One ring (with the centred brand glyph),
		 * two complementary 43% arcs on one circle (上弧/下弧), or three concentric
		 * rings (外环/中环/内环). Tracks are #ffffff30 and progress arcs are #eee,
		 * turning the alert colour when that metric's remaining ratio is low.
		 */
		function UsageRing({ summary, alert, muted }) {
			const raw = Array.isArray(summary?.arcs) && summary.arcs.length > 0
				? summary.arcs.slice(0, RING_MAX)
				: [{ remaining: 0, entry: null, hasArc: false }];
			const specs = ringSpec(raw.length);
			const logo = ringLogo(raw);
			const children = [];
			specs.forEach((spec) => {
				const arc = raw[spec.index];
				const entry = arc?.entry ?? null;
				const hasFill = arc !== undefined && arc !== null && arc.hasArc === true && muted !== true && typeof arc.remaining === "number";
				const low = hasFill && isLowAlert(alert, arc.remaining, entry?.kind === "amount" ? "amount" : "percent");
				const stroke = low ? alertColorOf(alert) : "#eee";
				children.push(jsx("circle", {
					cx: 16,
					cy: 16,
					r: spec.r,
					fill: "none",
					pathLength: 100,
					stroke: "#ffffff30",
					strokeWidth: spec.w,
					strokeLinecap: "round",
					strokeDasharray: `${spec.len} 100`,
					transform: `rotate(${spec.rot} 16 16)`
				}, `track-${spec.index}`));
				if (hasFill) {
					const amount = (spec.len * Math.max(0, Math.min(100, arc.remaining))) / 100;
					if (amount > 0) {
						children.push(jsx("circle", {
							cx: 16,
							cy: 16,
							r: spec.r,
							fill: "none",
							pathLength: 100,
							stroke,
							strokeWidth: spec.w,
							strokeLinecap: "round",
							strokeDasharray: `${amount.toFixed(2)} 100`,
							transform: `rotate(${spec.rot} 16 16)`
						}, `arc-${spec.index}`));
					}
				}
			});
			if (logo !== null) {
				children.push(jsx("g", { transform: "translate(16 16)", children: ringLogoNode(logo, "logo") }, "logo"));
			}
			return jsx("svg", {
				viewBox: "0 0 32 32",
				width: RING.size,
				height: RING.size,
				"aria-hidden": "true",
				"data-tpu": "ring",
				style: { display: "block", overflow: "visible", color: C.text },
				children
			});
		}

		/**
		 * The 25px ring-shape glyph before a pinned metric row: all slots are drawn
		 * at full arc length, the focused slot bright white and the others dim,
		 * exactly like the V4 prototype's position indicator.
		 */
		function RingGlyph({ count, index }) {
			const specs = ringSpec(count);
			return jsx("span", {
				"aria-hidden": "true",
				"data-tpu": "ring-glyph",
				style: { display: "inline-flex", flex: "none", width: 25, height: 25, color: C.text },
				children: jsx("svg", {
					viewBox: "0 0 32 32",
					width: 25,
					height: 25,
					style: { display: "block", overflow: "visible" },
					children: specs.map((spec) => jsx("circle", {
						cx: 16,
						cy: 16,
						r: spec.r,
						fill: "none",
						pathLength: 100,
						stroke: spec.index === index ? "#fff" : "#ffffff30",
						strokeWidth: spec.w,
						strokeLinecap: "round",
						strokeDasharray: `${spec.len} 100`,
						transform: `rotate(${spec.rot} 16 16)`
					}, `glyph-${spec.index}`))
				})
			});
		}

		// ── anchor measurement & placement ───────────────────────────────
		function findAccountTrigger() {
			if (typeof document === "undefined" || typeof window === "undefined") return null;
			const selectors = [
				'[data-slot="settings.launcher"] button[aria-haspopup="menu"][data-collapsed]',
				'button[aria-haspopup="menu"][data-collapsed]'
			];
			for (const selector of selectors) {
				for (const element of document.querySelectorAll(selector)) {
					const rect = element.getBoundingClientRect();
					if (rect.width === 0 || rect.height === 0) continue;
					if (rect.left < window.innerWidth * 0.45 && rect.top > window.innerHeight * 0.55) return element;
				}
			}
			return null;
		}

		function findAccountRow(trigger) {
			if (typeof trigger.closest === "function") {
				const slot = trigger.closest('[data-slot="settings.launcher"]');
				if (slot !== null) {
					const rect = slot.getBoundingClientRect();
					if (rect.width >= 140 && rect.height >= 20 && rect.height <= 96) return slot;
				}
			}
			let node = trigger.parentElement;
			while (node !== null && node !== document.body) {
				const rect = node.getBoundingClientRect();
				if (rect.width >= 140 && rect.height >= 20 && rect.height <= 96) return node;
				node = node.parentElement;
			}
			return trigger.parentElement;
		}

		function measureAccountPlacement() {
			if (typeof document === "undefined" || typeof window === "undefined") return null;
			const trigger = findAccountTrigger();
			const row = trigger === null ? null : findAccountRow(trigger);
			if (row === null) return { left: 12, bottom: 56, fallback: true };
			const rect = row.getBoundingClientRect();
			if (rect.width === 0 || rect.height === 0) return { left: 12, bottom: 56, fallback: true };
			if (rect.width < 72) return { hidden: true };
			return {
				right: Math.max(8, Math.round(window.innerWidth - rect.right + 12)),
				top: Math.round(rect.top + rect.height / 2 - 21)
			};
		}

		// ── small hover-aware primitives ─────────────────────────────────
		function HoverButton(props) {
			const { style, hoverStyle, onMouseEnter, onMouseLeave, disabled, children, ...rest } = props;
			const [hover, setHover] = react.useState(false);
			const merged = { ...style, ...(hover && disabled !== true && hoverStyle ? hoverStyle : {}) };
			return jsx("button", {
				type: "button",
				...rest,
				disabled: disabled === true,
				style: merged,
				onMouseEnter: (event) => {
					setHover(true);
					if (typeof onMouseEnter === "function") onMouseEnter(event);
				},
				onMouseLeave: (event) => {
					setHover(false);
					if (typeof onMouseLeave === "function") onMouseLeave(event);
				},
				children
			});
		}

		function HoverLink(props) {
			const { style, hoverStyle, children, ...rest } = props;
			const [hover, setHover] = react.useState(false);
			return jsx("a", {
				...rest,
				style: { ...style, ...(hover && hoverStyle ? hoverStyle : {}) },
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				children
			});
		}

		/** The trigger; resolves effective state (live draft preview wins). */
		function effectiveState(state) {
			const preview = state !== null && typeof state === "object" && state.preview !== null && typeof state.preview === "object" ? state.preview : null;
			if (preview === null) return { display: state?.display ?? null, plans: Array.isArray(state?.plans) ? state.plans : [], fetchedAt: state?.fetchedAt ?? null };
			const previewPlans = Array.isArray(preview.plans) ? preview.plans : [];
			const basePlans = Array.isArray(state?.plans) ? state.plans : [];
			return {
				display: preview.display !== null && typeof preview.display === "object" ? preview.display : (state?.display ?? null),
				// Keep the last real probe until the preview for newly picked plans lands.
				plans: previewPlans.length > 0 ? previewPlans : basePlans,
				fetchedAt: typeof preview.fetchedAt === "number" ? preview.fetchedAt : null
			};
		}

		function UsageFooterAction(props) {
			const { store, t, getLocale } = props;
			const state = react.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
			const effective = effectiveState(state);
			const summary = summarize(effective.plans, slotsOf(effective.display));
			const alert = alertOf(effective.display);
			const [hover, setHover] = react.useState(false);
			const [focusVisible, setFocusVisible] = react.useState(false);
			const [placement, setPlacement] = react.useState(null);
			const [fixedOkay, setFixedOkay] = react.useState(true);
			const ref = react.useRef(null);
			const muted = !summary.hasArc;

			react.useEffect(() => {
				if (typeof document === "undefined" || typeof window === "undefined") return undefined;
				let scheduled = false;
				const run = () => {
					scheduled = false;
					setPlacement(measureAccountPlacement());
				};
				const schedule = () => {
					if (scheduled) return;
					scheduled = true;
					if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
					else setTimeout(run, 16);
				};
				run();
				const observer = typeof MutationObserver === "function" && document.body !== null
					? new MutationObserver(schedule)
					: null;
				if (observer !== null) {
					observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-expanded", "class"] });
				}
				window.addEventListener("resize", schedule);
				return () => {
					if (observer !== null) observer.disconnect();
					window.removeEventListener("resize", schedule);
				};
			}, []);

			react.useEffect(() => {
				if (placement === null || placement.hidden === true || placement.fallback === true || typeof window === "undefined") return;
				const node = ref.current;
				if (node === null) return;
				const rect = node.getBoundingClientRect();
				const expectedRight = window.innerWidth - placement.right;
				if (Math.abs(rect.right - expectedRight) > 8 || Math.abs(rect.top - placement.top) > 8) {
					setFixedOkay(false);
				}
			}, [placement]);

			const showTip = () => {
				const node = ref.current;
				if (node === null || state.open === true) return;
				const lines = slotLines(summary, t, typeof getLocale === "function" ? getLocale() : undefined);
				if (lines.length === 0) return;
				const rect = node.getBoundingClientRect();
				store.setTip({
					text: lines.join("\n"),
					anchorX: Math.round(rect.left + rect.width / 2),
					bottom: Math.max(8, Math.round(window.innerHeight - rect.top + 12))
				});
			};
			const hideTip = () => {
				store.setTip(null);
			};
			const activate = () => {
				const node = ref.current;
				if (node === null) return;
				const rect = node.getBoundingClientRect();
				store.toggle(cardAnchor(rect, { width: window.innerWidth, height: window.innerHeight }));
			};
			const label = summary.hasPercent || summary.hasAmount ? t("triggerAria", { summary: summaryText(summary, t, typeof getLocale === "function" ? getLocale() : undefined) }) : t("trigger");
			const anchored = placement !== null && placement.hidden !== true && placement.fallback !== true;
			const corner = placement !== null && placement.fallback === true;
			const fixed = fixedOkay && anchored;
			const absoluteFallback = fixedOkay === false && anchored && typeof window !== "undefined";
			const buttonStyle = {
				...STYLE.trigger,
				...(fixed ? { position: "fixed", right: placement.right, top: placement.top, zIndex: 5 } : {}),
				...(absoluteFallback ? { position: "absolute", left: Math.round(window.innerWidth - placement.right - 42), top: placement.top, zIndex: 5 } : {}),
				...(corner ? { position: "fixed", left: placement.left, bottom: placement.bottom, zIndex: 5 } : {}),
				...(hover ? STYLE.triggerHover : {}),
				...(focusVisible ? STYLE.triggerFocus : {}),
				...(muted ? STYLE.triggerMuted : {}),
				...(placement === null ? { visibility: "hidden" } : {}),
				...(placement !== null && placement.hidden === true ? { display: "none" } : {})
			};
			return jsx("button", {
				ref,
				type: "button",
				"data-tpu": "trigger",
				"data-placement": fixed ? "account-row" : absoluteFallback ? "account-row-absolute" : corner ? "fallback-corner" : placement !== null && placement.hidden === true ? "hidden" : "footer",
				style: buttonStyle,
				"aria-label": label,
				"aria-expanded": state.open ? "true" : "false",
				"aria-controls": CARD_ID,
				onClick: (event) => {
					event.preventDefault();
					event.stopPropagation();
					activate();
				},
				onMouseEnter: () => {
					setHover(true);
					showTip();
				},
				onMouseLeave: () => {
					setHover(false);
					hideTip();
				},
				onFocus: (event) => {
					let visible = true;
					try {
						visible = typeof event.target.matches === "function" ? event.target.matches(":focus-visible") : true;
					} catch {
						visible = true;
					}
					setFocusVisible(visible);
					showTip();
				},
				onBlur: () => {
					setFocusVisible(false);
					hideTip();
				},
				onKeyDown: (event) => {
					if (event.key === "Escape") hideTip();
				},
				children: jsx(UsageRing, { summary, alert, muted })
			});
		}

		// ── floating tooltips ────────────────────────────────────────────
		function FloatingTip({ tip }) {
			const ref = react.useRef(null);
			const [left, setLeft] = react.useState(null);
			useIsoLayoutEffect(() => {
				const node = ref.current;
				if (node === null || typeof window === "undefined" || typeof node.getBoundingClientRect !== "function") return;
				const width = node.getBoundingClientRect().width;
				if (!Number.isFinite(width) || width <= 0) return;
				const anchor = typeof tip.anchorX === "number" ? tip.anchorX : 0;
				const next = Math.max(8, Math.min(window.innerWidth - width - 8, anchor - width / 2));
				setLeft((current) => (current !== null && Math.abs(current - next) < 0.5 ? current : next));
			}, [tip.text, tip.anchorX]);
			const positioned = typeof left === "number";
			return jsx("div", {
				ref,
				role: "tooltip",
				"data-tpu": "tip",
				style: {
					...STYLE.tip,
					left: positioned ? left : tip.anchorX,
					bottom: tip.bottom,
					transform: positioned ? "none" : "translateX(-50%)"
				},
				children: tip.text
			});
		}

		/** Exact reset-time bubble: right of the row when it fits, else above/left. */
		function ExactBubble({ exact }) {
			const ref = react.useRef(null);
			const [pos, setPos] = react.useState(null);
			useIsoLayoutEffect(() => {
				const node = ref.current;
				if (node === null || typeof window === "undefined" || typeof node.getBoundingClientRect !== "function") return;
				const rect = node.getBoundingClientRect();
				const width = rect.width;
				const height = rect.height;
				const fitsRight = exact.right + 12 + width + 14 <= window.innerWidth;
				const left = fitsRight ? exact.right + 12 : Math.max(5, exact.right - width);
				const top = fitsRight ? exact.top : Math.max(5, exact.top - height - 4);
				setPos((current) => (current !== null && current.left === left && current.top === top ? current : { left, top }));
			}, [exact.text, exact.right, exact.top]);
			return jsx("div", {
				ref,
				role: "tooltip",
				"data-tpu": "exact",
				style: { ...STYLE.exact, left: pos === null ? -9999 : pos.left, top: pos === null ? -9999 : pos.top },
				children: exact.text
			});
		}

		// ── popup rows ───────────────────────────────────────────────────
		function asNumberOrUndefined(value) {
			return typeof value === "number" && Number.isFinite(value) ? value : undefined;
		}

		/** Whether a plan failing in the popup deserves an actionable hint. */
		function planHint(plan, t) {
			if (plan.kind !== "deepseek-balance") return null;
			if (plan.status === "signed-out") return t("accountSignInHint");
			if (plan.status === "auth" || plan.status === "no-key") return t("apiKeyHint");
			return null;
		}

		function PercentUsageRow(props) {
			const { window, t, localeTag, alert, onExact, now } = props;
			const [hover, setHover] = react.useState(false);
			const label = windowLabel(window.key, window.label, t);
			const limited = window.status === "rate-limited";
			const expired = window.status === "expired";
			const remaining = limited || expired
				? 0
				: typeof window.usedPercent === "number"
					? clampPercent(100 - clampPercent(window.usedPercent))
					: undefined;
			const value = typeof remaining === "number" ? formatPercent(remaining) : "—";
			const low = isLowAlert(alert, remaining, "percent");
			const countdown = formatResetCountdown(window.resetsAt, now, localeTag, t);
			const timeText = expired ? t("expired") : (limited && countdown === "—" ? t("rateLimited") : countdown);
			const exactText = formatResetExact(window.resetsAt, localeTag, t);
			const showExact = (event) => {
				if (typeof onExact !== "function" || exactText === null || event === null || typeof event !== "object") return;
				const node = event.currentTarget;
				if (node === null || node === undefined || typeof node.getBoundingClientRect !== "function") return;
				const rect = node.getBoundingClientRect();
				onExact({ text: exactText, right: rect.right, top: rect.top });
			};
			const hideExact = () => {
				if (typeof onExact === "function") onExact(null);
			};
			return jsx("div", {
				role: "row",
				tabIndex: 0,
				"data-tpu": "usage-row",
				"data-metric": window.key,
				"aria-label": `${label} ${value}${exactText === null ? "" : ` · ${exactText}`}`,
				style: { ...STYLE.row, ...(hover ? STYLE.rowHover : {}) },
				onMouseEnter: (event) => {
					setHover(true);
					showExact(event);
				},
				onMouseLeave: () => {
					setHover(false);
					hideExact();
				},
				onFocus: (event) => {
					setHover(true);
					showExact(event);
				},
				onBlur: () => {
					setHover(false);
					hideExact();
				},
				children: [
					jsx("span", { role: "cell", style: STYLE.rowLabel, children: label }, "label"),
					jsx("strong", {
						role: "cell",
						style: { ...STYLE.rowValue, ...(low ? { color: alertColorOf(alert) } : {}) },
						children: value
					}, "value"),
					jsx("span", { role: "cell", style: STYLE.rowTime, children: timeText }, "time")
				]
			});
		}

		function AmountUsageRow(props) {
			const { plan, window, t, localeTag, alert, refs } = props;
			const [hover, setHover] = react.useState(false);
			const balanceOnly = window.key === "balance" || (typeof window.key === "string" && window.key.startsWith("balance-"));
			const label = balanceOnly && plan.kind === "deepseek-balance"
				? t("accountBalance")
				: balanceOnly
					? (typeof window.currency === "string" && window.currency.length > 0 && window.key !== "balance" ? `${t("balance")} · ${window.currency.toUpperCase()}` : t("balance"))
					: windowLabel(window.key, window.label, t);
			const amount = asNumberOrUndefined(window.amount);
			const refValue = refs !== null && typeof refs === "object" && typeof refs[plan.id] === "number" && refs[plan.id] > 0 ? refs[plan.id] : BALANCE_DEFAULT_REF;
			const ratio = amount !== undefined ? clampPercent((amount / refValue) * 100) : undefined;
			const low = isLowAlert(alert, ratio, "amount");
			const granted = typeof window.granted === "number" ? t("grantedShort", { amount: formatAmount(window.granted, window.currency, localeTag) }) : null;
			const toppedUp = typeof window.toppedUp === "number" ? t("toppedUpShort", { amount: formatAmount(window.toppedUp, window.currency, localeTag) }) : null;
			const detail = [granted, toppedUp].filter((item) => item !== null).join(" · ");
			return jsx("div", {
				role: "row",
				"data-tpu": "usage-row",
				"data-metric": window.key,
				title: detail.length > 0 ? detail : undefined,
				"aria-label": `${label} ${formatAmount(window.amount, window.currency, localeTag)}`,
				style: { ...STYLE.row, ...(hover ? STYLE.rowHover : {}) },
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				children: [
					jsx("span", { role: "cell", style: STYLE.rowLabel, children: label }, "label"),
					jsx("strong", {
						role: "cell",
						style: { ...STYLE.rowAmount, ...(low ? { color: alertColorOf(alert) } : {}) },
						children: formatAmount(window.amount, window.currency, localeTag)
					}, "value")
				]
			});
		}

		// ── Xiaomi cookie setup (inside a plan group) ────────────────────
		function XiaomiSetup({ store, t }) {
			const [open, setOpen] = react.useState(false);
			const [value, setValue] = react.useState("");
			const [busy, setBusy] = react.useState(false);
			const [error, setError] = react.useState(null);
			const submit = async () => {
				if (busy || value.trim().length === 0) return;
				setBusy(true);
				setError(null);
				const result = await store.saveXiaomiCookie(value.trim());
				if (result.ok === true) {
					setBusy(false);
					setOpen(false);
					setValue("");
					void store.read({ force: true });
					return;
				}
				setBusy(false);
				setError(result.code);
			};
			if (!open) {
				return jsxs("div", {
					style: STYLE.setupRow,
					children: [
						jsx("span", { style: STYLE.setupHint, children: t("noCookie") }),
						jsx(HoverButton, {
							style: STYLE.setupButton,
							hoverStyle: STYLE.plainButtonHover,
							onClick: () => setOpen(true),
							children: t("setupCookie")
						})
					]
				});
			}
			return jsxs("div", {
				style: STYLE.setupForm,
				children: [
					jsx("div", { style: STYLE.setupHint, children: t("cookieHint") }),
					jsx("input", {
						type: "password",
						value,
						placeholder: t("cookiePlaceholder"),
						autoComplete: "off",
						spellCheck: false,
						style: STYLE.input,
						onChange: (event) => setValue(event.target.value)
					}),
					error === null ? null : jsx("div", { style: { ...STYLE.statusLine, ...STYLE.statusError, padding: "0 0 6px" }, children: t("cookieFailed", { msg: setupErrorText(error, t) }) }),
					jsxs("div", {
						style: STYLE.actions,
						children: [
							jsx(HoverButton, {
								style: { ...STYLE.action, ...(busy || value.trim().length === 0 ? STYLE.actionDisabled : {}) },
								hoverStyle: STYLE.plainButtonHover,
								disabled: busy || value.trim().length === 0,
								onClick: submit,
								children: busy ? t("saving") : t("save")
							}),
							jsx(HoverButton, {
								style: STYLE.action,
								hoverStyle: STYLE.plainButtonHover,
								disabled: busy,
								onClick: () => {
									setOpen(false);
									setError(null);
									setValue("");
								},
								children: t("cancel")
							})
						]
					})
				]
			});
		}

		/** One plan group inside the V4 popup. */
		function PlanSection(props) {
			const { plan, t, localeTag, store, alert, refs, onExact, now } = props;
			const status = statusText(plan, t);
			const hint = planHint(plan, t);
			const showStatus = status !== null && !(plan.setup === "xiaomi-cookie" && plan.status === "no-cookie");
			const direct = windowsOf(plan);
			const last = plan.last !== null && typeof plan.last === "object" && Array.isArray(plan.last.windows) ? plan.last.windows : [];
			const rows = direct.length > 0 ? direct : last;
			const stale = direct.length === 0 && last.length > 0;
			const clock = typeof now === "number" && Number.isFinite(now) ? now : Date.now();
			return jsxs("section", {
				role: "group",
				"aria-label": plan.label ?? plan.id,
				"data-tpu": "plan-group",
				"data-plan": plan.id,
				style: STYLE.group,
				children: [
					jsxs("div", {
						style: STYLE.groupHead,
						children: [
							jsx("b", { style: STYLE.planName, children: plan.label ?? plan.id }),
							typeof plan.planName === "string" && plan.planName.length > 0
								? jsx("small", { style: STYLE.planMeta, children: plan.planName })
								: null,
							typeof plan.consoleUrl === "string" && plan.consoleUrl.length > 0
								? jsx(HoverLink, {
									href: plan.consoleUrl,
									target: "_blank",
									rel: "noreferrer noopener",
									title: t("openConsole"),
									"aria-label": t("openConsole"),
									style: STYLE.console,
									hoverStyle: STYLE.consoleHover,
									children: "↗"
								})
								: null
						]
					}),
					showStatus ? jsx("div", {
						style: { ...STYLE.statusLine, ...(plan.status === "auth" || plan.status === "cookie-shape" ? STYLE.statusError : {}) },
						children: stale ? `${status} · ${t("stale")}` : status
					}) : null,
					hint === null ? null : jsx("div", { style: STYLE.statusLine, children: hint }),
					plan.setup === "xiaomi-cookie" ? jsx(XiaomiSetup, { store, t }) : null,
					rows.length > 0
						? jsx("div", {
							role: "table",
							"aria-label": plan.label ?? plan.id,
							children: rows.map((window) => window.kind === "amount"
								? jsx(AmountUsageRow, { plan, window, t, localeTag, alert, refs }, window.key)
								: jsx(PercentUsageRow, { plan, window, t, localeTag, alert, onExact, now: clock }, window.key))
						})
						: null,
					plan.partial === true ? jsx("div", { style: STYLE.statusLine, children: t("partial") }) : null
				]
			});
		}

		/** The floating popup + trigger + tooltips. */
		function UsageCardLayer(props) {
			const { store, t, getLocale, openSettings } = props;
			const state = react.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
			const localeTag = typeof getLocale === "function" ? getLocale() : undefined;
			const [exact, setExact] = react.useState(null);
			const [now, setNow] = react.useState(() => Date.now());

			// The V4 popup counts down live while it is open; a 15s tick keeps the
			// relative reset column fresh between 180s polls.
			react.useEffect(() => {
				if (!state.open) return undefined;
				setNow(Date.now());
				const timer = setInterval(() => setNow(Date.now()), 15000);
				if (timer !== null && typeof timer === "object" && typeof timer.unref === "function") timer.unref();
				return () => clearInterval(timer);
			}, [state.open]);

			react.useEffect(() => {
				if (!state.open) return undefined;
				if (typeof document === "undefined") return undefined;
				const onKey = (event) => {
					if (event.key === "Escape") {
						store.close();
						const trigger = document.querySelector('[data-tpu="trigger"]');
						if (trigger !== null && typeof trigger.focus === "function") trigger.focus();
					}
				};
				const onDown = (event) => {
					const target = event.target instanceof Element ? event.target : null;
					if (target === null) return;
					if (target.closest('[data-tpu="card"]') !== null) return;
					if (target.closest('[data-tpu="trigger"]') !== null) return;
					// The V4 prototype keeps the popup open while the settings panel is
					// used, so live tweaks remain visible next to it.
					if (target.closest('[data-tpu="config-panel"]') !== null) return;
					store.close();
				};
				const hideExact = () => setExact(null);
				document.addEventListener("keydown", onKey, true);
				document.addEventListener("mousedown", onDown, true);
				if (typeof window !== "undefined") {
					window.addEventListener("scroll", hideExact, true);
					window.addEventListener("resize", hideExact);
				}
				return () => {
					document.removeEventListener("keydown", onKey, true);
					document.removeEventListener("mousedown", onDown, true);
					if (typeof window !== "undefined") {
						window.removeEventListener("scroll", hideExact, true);
						window.removeEventListener("resize", hideExact);
					}
				};
			}, [state.open, store]);

			react.useEffect(() => {
				if (!state.open && exact !== null) setExact(null);
			}, [state.open, exact]);

			const effective = effectiveState(state);
			const display = effective.display;
			const alert = alertOf(display);
			const tip = state.tip;
			const tipNode = tip === null || tip === undefined ? null : jsx(FloatingTip, { tip });
			const triggerNode = jsx(UsageFooterAction, { store, t, getLocale });
			if (!state.open) return jsxs(Fragment, { children: [triggerNode, tipNode] });
			const plans = cardPlans(effective.plans, display);
			const anchor = state.anchor;
			const cardStyle = anchor === null
				? { ...STYLE.card, left: 12, bottom: 80, maxHeight: "calc(100vh - 120px)" }
				: { ...STYLE.card, left: anchor.left, bottom: anchor.bottom, maxHeight: anchor.maxHeight ?? "calc(100vh - 120px)" };
			const shownFetchedAt = effective.fetchedAt !== null && effective.fetchedAt !== undefined ? effective.fetchedAt : state.fetchedAt;
			const updatedAt = formatUpdatedAt(shownFetchedAt, localeTag);
			const pieces = [];
			if (state.loading) pieces.push(t("loading"));
			if (updatedAt !== null) pieces.push(t("updatedAt", { time: updatedAt }));
			if (state.error !== null) pieces.push(t("unavailable"));
			const footText = pieces.length > 0 ? pieces.join(" · ") : t("usageHeader");
			const refs = display !== null && typeof display === "object" && display.fullRefs !== null && typeof display.fullRefs === "object" ? display.fullRefs : {};
			const closeAndOpenSettings = () => {
				store.close();
				if (typeof openSettings === "function") openSettings();
			};
			let body;
			if (plans.length === 0) {
				if (state.loading && state.fetchedAt === null) {
					body = jsx("div", { style: STYLE.empty, children: jsx("div", { style: STYLE.emptyHint, children: t("loading") }) });
				} else {
					body = jsxs("div", {
						style: STYLE.empty,
						children: [
							jsx("div", { style: STYLE.emptyTitle, children: state.error !== null && state.fetchedAt === null ? t("unavailable") : t("noPlans") }),
							jsx("div", { style: STYLE.emptyHint, children: state.error !== null && state.fetchedAt === null ? t("unavailableHint") : t("noPlansHint") })
						]
					});
				}
			} else {
				body = plans.map((plan) => jsx(PlanSection, {
					plan,
					t,
					localeTag,
					store,
					alert,
					refs,
					onExact: setExact,
					now
				}, plan.id));
			}
			return jsxs(Fragment, {
				children: [
					triggerNode,
					jsxs("div", {
						id: CARD_ID,
						role: "group",
						"aria-label": t("title"),
						"data-tpu": "card",
						style: cardStyle,
						onScroll: () => setExact(null),
						children: [
							jsxs("div", {
								style: STYLE.headRow,
								"aria-hidden": "true",
								children: [
									jsx("span", { children: t("usageHeader") }),
									jsx("span", { style: STYLE.headCellRight, children: t("remainingShort") }),
									jsx("span", { style: STYLE.headCellRight, children: t("resetTime") })
								]
							}),
							body,
							jsxs("div", {
								style: STYLE.foot,
								children: [
									jsx("small", { style: STYLE.footInfo, "aria-live": "polite", children: footText }),
									jsx(HoverButton, {
										style: STYLE.plainButton,
										hoverStyle: STYLE.plainButtonHover,
										onClick: closeAndOpenSettings,
										children: `${t("openSettings")}　›`
									})
								]
							})
						]
					}),
					exact === null ? null : jsx(ExactBubble, { exact })
				]
			});
		}

		// ── settings page ────────────────────────────────────────────────
		/** Pinned-metric pool for the current mode, in V4 option order. */
		function poolFor(plans, mode, ringPlan, t) {
			const list = Array.isArray(plans) ? plans : [];
			const chosen = mode === "fixed" ? list.filter((plan) => plan.id === ringPlan) : list;
			const options = [];
			for (const plan of chosen) {
				for (const metric of Array.isArray(plan.metrics) ? plan.metrics : []) {
					options.push({
						planId: plan.id,
						metric,
						label: mode === "fixed"
							? windowLabel(metric, undefined, t)
							: `${plan.label ?? plan.id} · ${windowLabel(metric, undefined, t)}`
					});
				}
			}
			return options;
		}

		/** All metrics of one plan as slots, with the balance capacity filled. */
		function seedSlotsForPlan(plan, fullRefs, plans) {
			if (plan === undefined || plan === null) return [];
			return (Array.isArray(plan.metrics) ? plan.metrics : [])
				.slice(0, RING_MAX)
				.map((metric) => cleanSlot({ planId: plan.id, metric }, fullRefs, plans))
				.filter((slot) => slot !== null);
		}

		function defaultFullRefsFor(plans) {
			const refs = {};
			for (const plan of Array.isArray(plans) ? plans : []) {
				if (balancePlanIds([plan]).length > 0) refs[plan.id] = BALANCE_DEFAULT_REF;
			}
			return refs;
		}

		/** The V4 "restore defaults" draft for the given plan list. */
		function defaultDraft(plans) {
			const list = Array.isArray(plans) ? plans : [];
			const first = list[0];
			const fullRefs = defaultFullRefsFor(list);
			return {
				selectedPlans: list.map((plan) => plan.id),
				ringMode: "fixed",
				ringPlan: first?.id ?? null,
				slots: first === undefined ? [] : seedSlotsForPlan(first, fullRefs, list),
				fullRefs,
				alertsEnabled: true,
				alertBelow: ALERT_DEFAULT_BELOW,
				alertCashBelow: ALERT_DEFAULT_CASH_BELOW,
				alertColor: ""
			};
		}

		function normalizeDraft(selected, plans) {
			const list = Array.isArray(plans) ? plans : [];
			const defaults = defaultDraft(list);
			const source = selected !== null && typeof selected === "object" ? selected : {};
			const ids = new Set(list.map((plan) => plan.id));
			const selectedPlans = (Array.isArray(source.plans) ? source.plans : defaults.selectedPlans).filter((id) => ids.has(id));
			const fullRefs = { ...defaults.fullRefs };
			if (source.fullRefs !== null && typeof source.fullRefs === "object") {
				for (const [id, value] of Object.entries(source.fullRefs)) {
					if (!ids.has(id) || balancePlanIds(list.filter((plan) => plan.id === id)).length === 0) continue;
					if (typeof value === "number" && Number.isFinite(value) && value > 0) fullRefs[id] = value;
				}
			}
			const ringPlan = typeof source.ringPlan === "string" && ids.has(source.ringPlan) ? source.ringPlan : (typeof defaults.ringPlan === "string" ? defaults.ringPlan : null);
			const ringMode = source.ringMode === "custom" ? "custom" : "fixed";
			let slots = Array.isArray(source.slots) ? withRefs(source.slots, fullRefs, list) : [];
			const seen = new Set();
			slots = slots.filter((slot) => {
				const key = `${slot.planId}::${slot.metric}`;
				if (seen.has(key)) return false;
				seen.add(key);
				return true;
			});
			if (ringMode === "fixed") slots = slots.filter((slot) => slot.planId === ringPlan);
			if (slots.length === 0) {
				const plan = list.find((item) => item.id === ringPlan) ?? list[0];
				slots = plan === undefined ? [] : seedSlotsForPlan(plan, fullRefs, list);
			}
			slots = slots.slice(0, RING_MAX);
			const alertsEnabled = typeof source.alertsEnabled === "boolean" ? source.alertsEnabled : true;
			const intOr = (value, fallback) => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100 ? value : fallback);
			return {
				selectedPlans: selectedPlans.length > 0 ? selectedPlans : defaults.selectedPlans,
				ringMode,
				ringPlan,
				slots,
				fullRefs,
				alertsEnabled,
				alertBelow: intOr(source.alertBelow, ALERT_DEFAULT_BELOW),
				alertCashBelow: intOr(source.alertCashBelow, ALERT_DEFAULT_CASH_BELOW),
				alertColor: typeof source.alertColor === "string" && ALERT_HEX_RE.test(source.alertColor.trim()) ? source.alertColor.trim().toLowerCase() : ""
			};
		}

		function emptyConfigData() {
			return {
				status: "loading",
				error: null,
				plans: [],
				ringLimit: RING_MAX,
				...defaultDraft([])
			};
		}

		function buildConfigData(plans, selected, ringLimit) {
			const draft = normalizeDraft(selected, plans);
			return { status: "ready", error: null, plans, ringLimit: typeof ringLimit === "number" ? ringLimit : RING_MAX, ...draft };
		}

		/** The editable draft packed as an overlay display state. */
		function draftDisplay(data) {
			return {
				plans: data.selectedPlans,
				ringMode: data.ringMode,
				ringPlan: data.ringPlan,
				slots: data.slots,
				fullRefs: data.fullRefs,
				alertsEnabled: data.alertsEnabled,
				alertBelow: data.alertBelow,
				alertCashBelow: data.alertCashBelow,
				alertColor: data.alertColor
			};
		}

		/** Valid integer text 0..100 → number, else undefined. */
		function parseThreshold(text) {
			const trimmed = String(text).trim();
			if (!/^\d+$/.test(trimmed)) return undefined;
			const value = Number(trimmed);
			return Number.isInteger(value) && value >= 0 && value <= 100 ? value : undefined;
		}

		/** Valid full-ring reference text → number, else undefined. */
		function parseRef(text) {
			const trimmed = String(text).trim();
			if (!/^\d+(?:\.\d+)?$/.test(trimmed)) return undefined;
			const value = Number(trimmed);
			return Number.isFinite(value) && value > 0 && value <= 1e9 ? value : undefined;
		}

		function toHex6(value) {
			const text = typeof value === "string" ? value : "";
			if (/^#[0-9a-f]{6}$/i.test(text)) return text.toLowerCase();
			if (/^#[0-9a-f]{3}$/i.test(text)) return `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`.toLowerCase();
			return ALERT_FALLBACK_HEX;
		}

		/**
		 * The profile's display settings panel — a V4 single-panel redesign:
		 * 显示设置 → 侧边栏显示模式 → 常驻指标 (drag / keyboard reorder) →
		 * 展开时显示的套餐 (with per-plan 满环参考值) → 低额度提醒 → footer.
		 * Every draft edit is pushed to the overlay as a live preview of the
		 * actual sidebar ring + popup; saving persists the v4 state on the host.
		 */
		function DisplayConfigCard(props) {
			const { t, store } = props;
			const initialData = props !== null && typeof props === "object" && props.initialData !== undefined ? props.initialData : null;
			const initialSeed = initialData === null
				? null
				: buildConfigData(
					Array.isArray(initialData.plans) ? initialData.plans : [],
					initialData.selected ?? initialData,
					initialData.ringLimit
				);
			const [data, setData] = react.useState(initialSeed ?? emptyConfigData());
			const [alertBelowDraft, setAlertBelowDraft] = react.useState(() => String((initialSeed ?? emptyConfigData()).alertBelow));
			const [alertCashDraft, setAlertCashDraft] = react.useState(() => String((initialSeed ?? emptyConfigData()).alertCashBelow));
			const [refDrafts, setRefDrafts] = react.useState(() => {
				const seed = initialSeed ?? emptyConfigData();
				const out = {};
				for (const id of Object.keys(seed.fullRefs)) out[id] = String(seed.fullRefs[id]);
				return out;
			});
			const [baseline, setBaseline] = react.useState(() => (initialSeed === null ? null : draftSignature(initialSeed)));
			const [savedNotice, setSavedNotice] = react.useState(false);
			const [feedback, setFeedback] = react.useState(null);
			const [saving, setSaving] = react.useState(false);
			const [previewPlans, setPreviewPlans] = react.useState([]);
			const [previewFetchedAt, setPreviewFetchedAt] = react.useState(null);
			const [drag, setDrag] = react.useState(null);
			const [hoveredRow, setHoveredRow] = react.useState(null);
			const dragRef = react.useRef(null);
			const rowRefs = react.useRef([]);
			const gripRefs = react.useRef([]);
			const fixedMemoryRef = react.useRef({});
			const mountedRef = react.useRef(true);
			const latestSignatureRef = react.useRef("");

			// ── loading ────────────────────────────────────────────────────
			const load = () => {
				setData((current) => ({ ...current, status: "loading", error: null }));
				if (typeof fetch !== "function") {
					setData({ ...emptyConfigData(), status: "error", error: "fetch unavailable" });
					return;
				}
				fetch(CONFIG_URL, { cache: "no-store", headers: { accept: "application/json" } })
					.then((response) => response.json())
					.then((json) => {
						if (mountedRef.current !== true) return;
						if (json === null || typeof json !== "object" || json.ok !== true) {
							setData({ ...emptyConfigData(), status: "error", error: "unavailable" });
							return;
						}
						const plans = Array.isArray(json.plans) ? json.plans : [];
						const next = buildConfigData(plans, json.selected, json.ringLimit);
						setData(next);
						setBaseline(draftSignature(next));
						setAlertBelowDraft(String(next.alertBelow));
						setAlertCashDraft(String(next.alertCashBelow));
						const drafts = {};
						for (const id of Object.keys(next.fullRefs)) drafts[id] = String(next.fullRefs[id]);
						setRefDrafts(drafts);
						setSavedNotice(false);
						setFeedback(null);
						setPreviewPlans([]);
						setPreviewFetchedAt(null);
						fixedMemoryRef.current = next.ringMode === "fixed" && next.ringPlan !== null ? { [next.ringPlan]: cloneSlots(next.slots) } : {};
					})
					.catch((error) => {
						if (mountedRef.current !== true) return;
						setData({ ...emptyConfigData(), status: "error", error: String(error?.message ?? error) });
					});
			};

			react.useEffect(() => {
				mountedRef.current = true;
				if (initialData === null) load();
				return () => {
					mountedRef.current = false;
					if (store !== undefined && store !== null && typeof store.setPreview === "function") store.setPreview(null);
				};
			}, []);

			// Remember the current fixed-plan arrangement when leaving it.
			react.useEffect(() => {
				if (data.status === "ready" && data.ringMode === "fixed" && typeof data.ringPlan === "string") {
					fixedMemoryRef.current[data.ringPlan] = cloneSlots(data.slots);
				}
			}, [data.status, data.ringMode, data.ringPlan, data.slots]);

			// Subscribe to the real store's fetch clock: a popup forced refresh (or a
			// poll) while a dirty draft is previewed must re-probe the preview too.
			const storeApi = store !== undefined && store !== null && typeof store.subscribe === "function" && typeof store.getSnapshot === "function"
				? store
				: null;
			const storeSnapshot = react.useSyncExternalStore(
				storeApi !== null ? storeApi.subscribe : NOOP_SUBSCRIBE,
				storeApi !== null ? storeApi.getSnapshot : NOOP_SNAPSHOT,
				storeApi !== null ? storeApi.getSnapshot : NOOP_SNAPSHOT
			);
			const storeFetchedAt = storeSnapshot !== null && typeof storeSnapshot === "object" && typeof storeSnapshot.fetchedAt === "number" ? storeSnapshot.fetchedAt : null;

			// ── live preview: only an UNSAVED draft overlays the real sidebar ──
			// While the form is clean the overlay must keep reading the store's real
			// state, so opening the popup's forced refresh is never masked by a
			// stale preview. `draftKey` covers every editable field (alerts/refs
			// apply instantly); `probeKey` only covers what changes the upstream
			// probe (visible plans + which plan/metric each slot reads), so typing a
			// threshold never re-hits an upstream API.
			const draftKey = data.status === "ready" ? draftSignature(data) : "";
			const probeKey = data.status === "ready"
				? JSON.stringify({ plans: data.selectedPlans, slots: data.slots.map((slot) => [slot.planId, slot.metric]) })
				: "";
			const currentSignature = draftKey;
			latestSignatureRef.current = currentSignature;
			const dirty = data.status === "ready" && baseline !== null && currentSignature !== baseline;
			react.useEffect(() => {
				if (storeApi === null || typeof store.setPreview !== "function") return;
				if (data.status !== "ready") return;
				if (!dirty) {
					store.setPreview(null);
					return;
				}
				store.setPreview({ display: draftDisplay(data), plans: previewPlans, fetchedAt: previewFetchedAt });
			}, [draftKey, previewPlans, previewFetchedAt, data.status, dirty]);

			// Debounced probe for the plans the dirty draft needs (visible ∪ pinned).
			react.useEffect(() => {
				if (initialData !== null || !dirty || data.status !== "ready" || data.plans.length === 0 || typeof fetch !== "function") return undefined;
				const union = [];
				for (const id of [...data.selectedPlans, ...data.slots.map((slot) => slot.planId)]) {
					if (typeof id === "string" && !union.includes(id)) union.push(id);
				}
				let cancelled = false;
				const timer = setTimeout(() => {
					fetch(previewURL(union, data.slots), { cache: "no-store", headers: { accept: "application/json" } })
						.then((response) => response.json())
						.then((json) => {
							if (cancelled || mountedRef.current !== true) return;
							const plans = json !== null && typeof json === "object" && json.ok === true && Array.isArray(json.plans) ? json.plans : [];
							setPreviewPlans(plans);
							setPreviewFetchedAt(json !== null && typeof json === "object" && typeof json.fetchedAt === "number" ? json.fetchedAt : Date.now());
						})
						.catch(() => {
							// Keep the last preview reading; the sidebar falls back to the real probe.
						});
				}, 180);
				return () => {
					cancelled = true;
					clearTimeout(timer);
				};
			}, [dirty, probeKey, storeFetchedAt, data.status, data.plans.length]);

			// ── draft helpers ──────────────────────────────────────────────
			const markEdited = () => {
				setSavedNotice(false);
				setFeedback(null);
			};
			const update = (fn) => {
				markEdited();
				setData((current) => (current.status !== "ready" ? current : fn(current)));
			};
			const refsOf = (current) => current.fullRefs;
			const syncDraftsFrom = (next) => {
				setAlertBelowDraft(String(next.alertBelow));
				setAlertCashDraft(String(next.alertCashBelow));
				const drafts = {};
				for (const id of Object.keys(next.fullRefs)) drafts[id] = String(next.fullRefs[id]);
				setRefDrafts(drafts);
			};

			const modePool = (source, mode = source.ringMode, ringPlan = source.ringPlan) => poolFor(source.plans, mode, ringPlan, t);
			const modeLimit = (source, mode = source.ringMode, ringPlan = source.ringPlan) => Math.min(RING_MAX, modePool(source, mode, ringPlan).length);

			const setMode = (mode) => {
				if (mode === data.ringMode || data.status !== "ready") return;
				update((cur) => {
					const plans = cur.plans;
					if (mode === "fixed") {
						const ringPlan = typeof cur.ringPlan === "string" && plans.some((plan) => plan.id === cur.ringPlan)
							? cur.ringPlan
							: (cur.selectedPlans[0] ?? plans[0]?.id ?? null);
						const plan = plans.find((item) => item.id === ringPlan);
						const remembered = fixedMemoryRef.current[ringPlan];
						let slots;
						if (Array.isArray(remembered) && remembered.length > 0) slots = cloneSlots(remembered);
						else {
							const same = cur.slots.filter((slot) => slot.planId === ringPlan);
							slots = same.length > 0 ? cloneSlots(same) : seedSlotsForPlan(plan, cur.fullRefs, plans);
						}
						slots = withRefs(slots, cur.fullRefs, plans).slice(0, Math.max(1, Math.min(RING_MAX, plan?.metrics?.length ?? RING_MAX)));
						return { ...cur, ringMode: "fixed", ringPlan, slots };
					}
					return { ...cur, ringMode: "custom" };
				});
			};

			const setFixedPlan = (planId) => {
				if (data.status !== "ready" || data.ringMode !== "fixed" || planId === data.ringPlan) return;
				const plan = data.plans.find((item) => item.id === planId);
				if (plan === undefined) return;
				if (typeof data.ringPlan === "string") fixedMemoryRef.current[data.ringPlan] = cloneSlots(data.slots);
				update((cur) => {
					const remembered = fixedMemoryRef.current[planId];
					const slots = Array.isArray(remembered) && remembered.length > 0
						? cloneSlots(remembered)
						: seedSlotsForPlan(plan, cur.fullRefs, cur.plans);
					return { ...cur, ringPlan: planId, slots: withRefs(slots, cur.fullRefs, cur.plans) };
				});
			};

			const setSlotMetric = (index, value) => {
				const separator = typeof value === "string" ? value.indexOf("::") : -1;
				if (separator <= 0) return;
				const planId = value.slice(0, separator);
				const metric = value.slice(separator + 2);
				update((cur) => {
					const options = modePool(cur);
					if (!options.some((option) => option.planId === planId && option.metric === metric)) return cur;
					const slots = cloneSlots(cur.slots);
					const held = slots[index];
					if (held === undefined) return cur;
					const target = cleanSlot({ planId, metric }, cur.fullRefs, cur.plans);
					if (target === null) return cur;
					const other = slots.findIndex((slot, position) => position !== index && slot.planId === planId && slot.metric === metric);
					if (other >= 0) {
						// Swap, keeping each slot's capacity with its metric.
						const moved = slots[other];
						slots[other] = cleanSlot({ planId: held.planId, metric: held.metric }, cur.fullRefs, cur.plans) ?? held;
						if (moved.capacity !== undefined && moved.metric === "balance") slots[index] = { ...target };
						else slots[index] = target;
					} else {
						slots[index] = target;
					}
					return { ...cur, slots };
				});
			};

			const addMetric = () => {
				update((cur) => {
					if (cur.slots.length >= modeLimit(cur)) return cur;
					const options = modePool(cur);
					const next = options.find((option) => !cur.slots.some((slot) => slot.planId === option.planId && slot.metric === option.metric));
					if (next === undefined) return cur;
					const slot = cleanSlot({ planId: next.planId, metric: next.metric }, cur.fullRefs, cur.plans);
					if (slot === null) return cur;
					return { ...cur, slots: [...cloneSlots(cur.slots), slot] };
				});
			};

			const removeSlot = (index) => {
				update((cur) => {
					if (cur.slots.length <= 1 || index < 0 || index >= cur.slots.length) return cur;
					const slots = cloneSlots(cur.slots);
					slots.splice(index, 1);
					return { ...cur, slots };
				});
			};

			const moveSlot = (from, to) => {
				update((cur) => {
					if (from === to || from < 0 || to < 0 || from >= cur.slots.length || to >= cur.slots.length) return cur;
					const slots = cloneSlots(cur.slots);
					const moved = slots.splice(from, 1)[0];
					slots.splice(to, 0, moved);
					return { ...cur, slots };
				});
			};

			const togglePlan = (id, checked) => {
				update((cur) => {
					const selectedPlans = Array.isArray(cur.selectedPlans) ? cur.selectedPlans : [];
					if (checked) {
						if (selectedPlans.includes(id)) return cur;
						return { ...cur, selectedPlans: [...selectedPlans, id] };
					}
					if (selectedPlans.length <= 1 || !selectedPlans.includes(id)) return cur;
					return { ...cur, selectedPlans: selectedPlans.filter((item) => item !== id) };
				});
			};

			const setRefDraft = (planId, text) => {
				setRefDrafts((current) => ({ ...current, [planId]: text }));
				const parsed = parseRef(text);
				if (parsed === undefined) return;
				update((cur) => {
					if (cur.fullRefs[planId] === parsed) return cur;
					const fullRefs = { ...cur.fullRefs, [planId]: parsed };
					return { ...cur, fullRefs, slots: withRefs(cur.slots, fullRefs, cur.plans) };
				});
			};
			const revertRefDraft = (planId) => {
				setRefDrafts((current) => ({ ...current, [planId]: String(data.fullRefs[planId] ?? BALANCE_DEFAULT_REF) }));
			};

			const setBelowDraft = (text) => {
				setAlertBelowDraft(text);
				const parsed = parseThreshold(text);
				if (parsed === undefined) return;
				update((cur) => (cur.alertBelow === parsed ? cur : { ...cur, alertBelow: parsed }));
			};
			const setCashDraft = (text) => {
				setAlertCashDraft(text);
				const parsed = parseThreshold(text);
				if (parsed === undefined) return;
				update((cur) => (cur.alertCashBelow === parsed ? cur : { ...cur, alertCashBelow: parsed }));
			};
			const setAlertColor = (value) => {
				const next = typeof value === "string" && ALERT_HEX_RE.test(value) ? value.toLowerCase() : "";
				update((cur) => ({ ...cur, alertColor: next }));
			};
			const toggleAlerts = (checked) => {
				update((cur) => ({ ...cur, alertsEnabled: checked === true }));
			};

			const resetToDefaults = () => {
				if (data.status !== "ready") return;
				const defaults = defaultDraft(data.plans);
				markEdited();
				fixedMemoryRef.current = {};
				setData((cur) => ({ ...cur, ...defaults }));
				setAlertBelowDraft(String(defaults.alertBelow));
				setAlertCashDraft(String(defaults.alertCashBelow));
				const drafts = {};
				for (const id of Object.keys(defaults.fullRefs)) drafts[id] = String(defaults.fullRefs[id]);
				setRefDrafts(drafts);
			};

			const save = async () => {
				if (saving || data.status !== "ready" || data.selectedPlans.length === 0 || data.slots.length === 0) return;
				setSaving(true);
				setFeedback(null);
				const signatureAtSave = draftSignature(data);
				try {
					const response = await fetch(CONFIG_URL, {
						method: "POST",
						headers: { "content-type": "application/json", accept: "application/json" },
						body: JSON.stringify({
							plans: data.selectedPlans,
							ringMode: data.ringMode,
							ringPlan: data.ringPlan,
							slots: data.slots,
							fullRefs: data.fullRefs,
							alertsEnabled: data.alertsEnabled,
							alertBelow: data.alertBelow,
							alertCashBelow: data.alertCashBelow,
							alertColor: data.alertColor
						})
					});
					const json = await response.json().catch(() => null);
					if (json !== null && typeof json === "object" && json.ok === true) {
						setSavedNotice(true);
						setBaseline(signatureAtSave);
						if (store !== undefined && store !== null && typeof store.read === "function") {
							await Promise.resolve(store.read({ force: true }));
						}
						// Only leave preview mode if the draft did not move while the POST was in flight.
						if (latestSignatureRef.current === signatureAtSave && store !== undefined && store !== null && typeof store.setPreview === "function") store.setPreview(null);
					} else {
						const code = json !== null && typeof json === "object" && typeof json.code === "string" ? json.code : "http";
						setFeedback({ kind: "error", message: t("config.failed", { msg: code }) });
					}
				} catch (error) {
					setFeedback({ kind: "error", message: t("config.failed", { msg: String(error?.message ?? error) }) });
				} finally {
					if (mountedRef.current === true) setSaving(false);
				}
			};

			// ── drag & drop reorder (pointer) ──────────────────────────────
			const targetOf = (stateDrag, clientY) => {
				const y = stateDrag.startCenter + (clientY - stateDrag.startY);
				const last = stateDrag.centers.length - 1;
				const clamped = Math.max(stateDrag.centers[0], Math.min(y, stateDrag.centers[last]));
				let index = stateDrag.from;
				let best = Infinity;
				stateDrag.centers.forEach((center, i) => {
					const distance = Math.abs(clamped - center);
					if (distance < best) {
						best = distance;
						index = i;
					}
				});
				return { index, y: clamped };
			};

			const finishDrag = (clientY, commit) => {
				const stateDrag = dragRef.current;
				dragRef.current = null;
				if (stateDrag === null) return;
				let target = stateDrag.to;
				if (typeof clientY === "number") {
					target = targetOf(stateDrag, clientY).index;
				}
				setDrag(null);
				setHoveredRow(null);
				if (commit && target !== stateDrag.from) {
					moveSlot(stateDrag.from, target);
					if (typeof requestAnimationFrame === "function") {
						requestAnimationFrame(() => {
							const node = gripRefs.current[target];
							if (node !== null && node !== undefined && typeof node.focus === "function") node.focus();
						});
					}
				}
			};

			react.useEffect(() => {
				if (drag === null || typeof document === "undefined") return undefined;
				const onKey = (event) => {
					if (event.key === "Escape") {
						event.preventDefault();
						finishDrag(undefined, false);
					}
				};
				document.addEventListener("keydown", onKey, true);
				return () => document.removeEventListener("keydown", onKey, true);
			}, [drag !== null]);

			const onGripDown = (event, index) => {
				if (event === null || typeof event !== "object") return;
				if (event.button !== undefined && event.button !== 0) return;
				if (event.isPrimary === false) return;
				if (data.slots.length < 2) return;
				if (typeof event.preventDefault === "function") event.preventDefault();
				const rows = data.slots.map((_, i) => rowRefs.current[i]).filter((node) => node !== null && node !== undefined && typeof node.getBoundingClientRect === "function");
				if (rows.length !== data.slots.length) return;
				const centers = rows.map((node) => {
					const rect = node.getBoundingClientRect();
					return rect.top + rect.height / 2;
				});
				const next = {
					from: index,
					to: index,
					y: centers[index],
					centers,
					startCenter: centers[index],
					startY: event.clientY,
					pointerId: event.pointerId
				};
				if (typeof event.currentTarget?.setPointerCapture === "function" && event.pointerId !== undefined) {
					try {
						event.currentTarget.setPointerCapture(event.pointerId);
					} catch {
						// Synthetic events may not have an active pointer; drag still works via move events.
					}
				}
				dragRef.current = next;
				setDrag({ ...next });
				setHoveredRow(index);
			};
			const onGripMove = (event) => {
				const stateDrag = dragRef.current;
				if (stateDrag === null || event === null || typeof event !== "object") return;
				if (event.pointerId !== undefined && stateDrag.pointerId !== undefined && event.pointerId !== stateDrag.pointerId) return;
				const hit = targetOf(stateDrag, event.clientY);
				if (hit.index !== stateDrag.to || hit.y !== stateDrag.y) {
					stateDrag.to = hit.index;
					stateDrag.y = hit.y;
					setDrag({ ...stateDrag });
				}
			};
			const onGripUp = (event) => {
				if (dragRef.current === null) return;
				const clientY = event !== null && typeof event === "object" && typeof event.clientY === "number" ? event.clientY : undefined;
				finishDrag(clientY, true);
			};
			const onGripCancel = () => finishDrag(undefined, false);

			const onGripKey = (event, index) => {
				if (event === null || typeof event !== "object") return;
				if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
				if (typeof event.preventDefault === "function") event.preventDefault();
				const target = index + (event.key === "ArrowUp" ? -1 : 1);
				if (target < 0 || target >= data.slots.length) return;
				moveSlot(index, target);
				if (typeof requestAnimationFrame === "function") {
					requestAnimationFrame(() => {
						const node = gripRefs.current[target];
						if (node !== null && node !== undefined && typeof node.focus === "function") node.focus();
					});
				}
			};

			// ── render helpers ────────────────────────────────────────────
			const renderNumberField = ({ key, draft, prefix, suffix, width, min, max, step, ariaLabel, invalid, onChange, onBlur }) => jsx(NumberField, {
				value: draft,
				prefix,
				suffix,
				width,
				min,
				max,
				step,
				ariaLabel,
				invalid,
				onChange,
				onBlur
			}, key);

			let body;
			if (data.status === "loading") {
				body = jsx("div", { style: CONFIG_STYLE.placeholder, children: t("config.loading") });
			} else if (data.status === "error") {
				body = jsxs("div", {
					style: CONFIG_STYLE.placeholder,
					children: [
						jsx("div", { children: t("config.loadError") }),
						jsx(HoverButton, { style: CONFIG_STYLE.retryButton, hoverStyle: { background: C.controlHover, color: "#fff" }, onClick: load, children: t("config.retry") })
					]
				});
			} else if (data.plans.length === 0) {
				body = jsx("div", { style: CONFIG_STYLE.placeholder, children: t("config.empty") });
			} else {
				const options = modePool(data);
				const limit = modeLimit(data);
				const rows = data.slots.map((slot, index) => {
					const count = data.slots.length;
					const slotName = ringSlotLabel(count, index, t);
					let transform = "none";
					let moving = false;
					if (drag !== null) {
						if (index === drag.from) {
							transform = `translateY(${Math.round(drag.y - drag.centers[index])}px)`;
							moving = true;
						} else {
							let target = index;
							if (index > drag.from && index <= drag.to) target = index - 1;
							else if (index < drag.from && index >= drag.to) target = index + 1;
							if (target !== index) transform = `translateY(${Math.round(drag.centers[target] - drag.centers[index])}px)`;
						}
					}
					const rowHovered = hoveredRow === index && drag === null;
					return jsx(SlotRow, {
						index,
						count,
						slot,
						slotName,
						options,
						canRemove: count > 1,
						canReorder: count > 1 && options.length > 1 && drag === null,
						dragging: moving,
						transform,
						rowHovered,
						t,
						onSelect: setSlotMetric,
						onRemove: removeSlot,
						onGripDown,
						onGripMove,
						onGripUp,
						onGripCancel,
						onGripKey,
						onHoverRow: (value) => setHoveredRow(value),
						rowRef: (node) => { rowRefs.current[index] = node; },
						gripRef: (node) => { gripRefs.current[index] = node; }
					}, `${slot.planId}::${slot.metric}`);
				});
				const addVisible = data.slots.length < limit;
				const alertEnabled = data.alertsEnabled !== false;
				body = jsxs(Fragment, {
					children: [
						jsx("h3", { style: { ...CONFIG_STYLE.h3, margin: "17px 0 9px" }, children: t("config.mode") }),
						jsxs("div", {
							role: "group",
							"aria-label": t("config.mode"),
							style: CONFIG_STYLE.seg,
							children: [
								jsx(HoverButton, {
									style: { ...CONFIG_STYLE.segButton, ...(data.ringMode === "fixed" ? CONFIG_STYLE.segButtonOn : {}) },
									hoverStyle: CONFIG_STYLE.segButtonHover,
									"aria-pressed": data.ringMode === "fixed" ? "true" : "false",
									onClick: () => setMode("fixed"),
									children: t("config.modeFixed")
								}),
								jsx(HoverButton, {
									style: { ...CONFIG_STYLE.segButton, ...(data.ringMode === "custom" ? CONFIG_STYLE.segButtonOn : {}) },
									hoverStyle: CONFIG_STYLE.segButtonHover,
									"aria-pressed": data.ringMode === "custom" ? "true" : "false",
									onClick: () => setMode("custom"),
									children: t("config.modeCustom")
								})
							]
						}),
						jsx("div", { style: { ...CONFIG_STYLE.line, ...CONFIG_STYLE.lineSelect }, children: data.ringMode === "fixed"
							? jsx("select", {
								style: CONFIG_STYLE.select,
								"aria-label": t("config.fixedPlanAria"),
								value: data.ringPlan ?? "",
								onChange: (event) => setFixedPlan(event.target.value),
								children: data.plans.map((plan) => jsx("option", { value: plan.id, children: plan.label ?? plan.id }, plan.id))
							})
							: jsx("small", { style: CONFIG_STYLE.small, children: t("config.modeCustomHint") })
						}),
						jsxs("h3", {
							style: CONFIG_STYLE.h3Row,
							children: [
								jsx("span", { style: CONFIG_STYLE.h3, children: t("config.metrics") }),
								jsx("small", { style: CONFIG_STYLE.count, children: `${data.slots.length} / ${limit}` })
							]
						}),
						jsxs("div", {
							style: CONFIG_STYLE.slot,
							children: [
								rows,
								addVisible
									? jsx(HoverButton, {
										style: CONFIG_STYLE.addButton,
										hoverStyle: CONFIG_STYLE.addButtonHover,
										onClick: addMetric,
										children: t("config.addMetric")
									})
									: null
							]
						}),
						jsxs("div", {
							style: CONFIG_STYLE.block,
							children: [
								jsx("h3", { style: { ...CONFIG_STYLE.h3, margin: "0 0 9px" }, children: t("config.plans") }),
								data.plans.map((plan) => {
									const checked = data.selectedPlans.includes(plan.id);
									const only = checked && data.selectedPlans.length === 1;
									const hasBalance = balancePlanIds([plan]).length > 0;
									const refDraft = refDrafts[plan.id] ?? String(data.fullRefs[plan.id] ?? BALANCE_DEFAULT_REF);
									const refInvalid = parseRef(refDraft) === undefined;
									return jsxs("div", {
										style: CONFIG_STYLE.planRow,
										children: [
											jsx("label", {
												style: CONFIG_STYLE.planLabel,
												children: [
													jsx("input", {
														type: "checkbox",
														checked,
														disabled: only,
														style: CONFIG_STYLE.checkbox,
														onChange: (event) => togglePlan(plan.id, event.target.checked)
													}),
													jsx("span", { children: plan.label ?? plan.id })
												]
											}),
											hasBalance
												? jsxs("label", {
													style: CONFIG_STYLE.fullRefLabel,
													children: [
														jsx("span", { children: t("config.fullRef") }),
														renderNumberField({
															key: `ref-${plan.id}`,
															draft: refDraft,
															prefix: "¥",
															width: 85,
															min: 0.01,
															max: 1000000000,
															step: "any",
															ariaLabel: t("config.fullRefAria", { plan: plan.label ?? plan.id }),
															invalid: refInvalid,
															onChange: (text) => setRefDraft(plan.id, text),
															onBlur: () => revertRefDraft(plan.id)
														})
													]
												})
												: null
										]
									}, plan.id);
								})
							]
						}),
						jsxs("div", {
							style: CONFIG_STYLE.block,
							children: [
								jsxs("div", {
									style: CONFIG_STYLE.blockTitleRow,
									children: [
										jsx("h3", { style: CONFIG_STYLE.blockTitle, children: t("config.alert") }),
										jsx("input", {
											type: "checkbox",
											checked: alertEnabled,
											"aria-label": t("config.alertToggleAria"),
											style: CONFIG_STYLE.checkbox,
											onChange: (event) => toggleAlerts(event.target.checked)
										})
									]
								}),
								alertEnabled
									? jsxs("div", {
										style: CONFIG_STYLE.alertsRow,
										children: [
											jsxs("label", {
												style: CONFIG_STYLE.alertField,
												children: [
													jsx("span", { children: t("config.alertBelow") }),
													renderNumberField({
														key: "alert-below",
														draft: alertBelowDraft,
														suffix: "%",
														width: 55,
														min: 0,
														max: 100,
														step: 1,
														ariaLabel: t("config.alertBelowAria"),
														invalid: parseThreshold(alertBelowDraft) === undefined,
														onChange: setBelowDraft,
														onBlur: () => setAlertBelowDraft(String(data.alertBelow))
													})
												]
											}),
											jsxs("label", {
												style: CONFIG_STYLE.alertField,
												children: [
													jsx("span", { children: t("config.cashBelow") }),
													renderNumberField({
														key: "alert-cash",
														draft: alertCashDraft,
														suffix: "%",
														width: 55,
														min: 0,
														max: 100,
														step: 1,
														ariaLabel: t("config.cashBelowAria"),
														invalid: parseThreshold(alertCashDraft) === undefined,
														onChange: setCashDraft,
														onBlur: () => setAlertCashDraft(String(data.alertCashBelow))
													})
												]
											}),
											jsxs("span", {
												style: CONFIG_STYLE.alertColorField,
												title: t("config.alertHint"),
												children: [
													jsx("input", {
														type: "color",
														value: toHex6(data.alertColor),
														"aria-label": t("config.alertColor"),
														style: CONFIG_STYLE.colorInput,
														onChange: (event) => setAlertColor(event.target.value)
													}),
													typeof data.alertColor === "string" && data.alertColor.length > 0
														? jsx(HoverButton, {
															style: CONFIG_STYLE.textButton,
															hoverStyle: CONFIG_STYLE.textButtonHover,
															onClick: () => setAlertColor(""),
															children: t("config.alertDefault")
														})
														: null
												]
											})
										]
									})
									: null
							]
						})
					]
				});
			}

			const canSave = data.status === "ready" && data.selectedPlans.length > 0 && data.slots.length > 0 && !saving;
			const msg = feedback !== null && feedback.kind === "error"
				? feedback.message
				: dirty
					? t("config.previewing")
					: savedNotice
						? t("config.saved")
						: t("config.savedLocal");
			return jsxs("div", {
				"data-tpu": "config-panel",
				style: CONFIG_STYLE.panel,
				children: [
					jsx("style", { children: CONFIG_CSS }),
					jsx("div", { style: CONFIG_STYLE.nav, children: jsx("b", { style: CONFIG_STYLE.navTitle, children: t("config.title") }) }),
					body,
					jsxs("div", {
						style: CONFIG_STYLE.footer,
						children: [
							jsx("small", {
								"aria-live": "polite",
								"data-tpu": "config-msg",
								style: { ...CONFIG_STYLE.msg, ...(feedback !== null && feedback.kind === "error" ? CONFIG_STYLE.msgError : {}) },
								children: msg
							}),
							jsxs("div", {
								style: CONFIG_STYLE.footerActions,
								children: [
									jsx(HoverButton, {
										style: { ...CONFIG_STYLE.resetButton, ...(data.status !== "ready" || saving ? { opacity: 0.35, cursor: "default" } : {}) },
										hoverStyle: CONFIG_STYLE.resetButtonHover,
										title: t("config.resetTitle"),
										disabled: data.status !== "ready" || saving,
										onClick: resetToDefaults,
										children: t("config.reset")
									}),
									jsx(HoverButton, {
										style: { ...CONFIG_STYLE.saveButton, ...(canSave ? {} : CONFIG_STYLE.saveButtonDisabled) },
										hoverStyle: null,
										disabled: !canSave,
										"data-tpu": "config-save",
										onClick: save,
										children: saving ? t("config.saving") : t("config.save")
									})
								]
							})
						]
					})
				]
			});
		}

		/** A number field in the V4 field shell (prefix/suffix, hover/focus/invalid). */
		function NumberField(props) {
			const { value, prefix, suffix, width, min, max, step, ariaLabel, invalid, onChange, onBlur } = props;
			const [hover, setHover] = react.useState(false);
			const [focused, setFocused] = react.useState(false);
			const style = {
				...CONFIG_STYLE.field,
				...(hover && !focused && invalid !== true ? CONFIG_STYLE.fieldHover : {}),
				...(focused ? CONFIG_STYLE.fieldFocus : {}),
				...(invalid === true ? CONFIG_STYLE.fieldInvalid : {})
			};
			return jsx("span", {
				style,
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				children: [
					prefix === undefined ? null : jsx("span", { style: CONFIG_STYLE.fieldAffix, children: prefix }),
					jsx("input", {
						className: "tpu-number",
						type: "number",
						value,
						min,
						max,
						step,
						inputMode: "decimal",
						"aria-label": ariaLabel,
						"aria-invalid": invalid === true ? "true" : "false",
						style: { ...CONFIG_STYLE.fieldInput, width },
						onChange: (event) => onChange(event.target.value),
						onFocus: () => setFocused(true),
						onBlur: (event) => {
							setFocused(false);
							if (typeof onBlur === "function") onBlur(event);
						},
						onKeyDown: (event) => {
							if (event.key === "Enter") event.currentTarget.blur();
						}
					}),
					suffix === undefined ? null : jsx("span", { style: CONFIG_STYLE.fieldAffix, children: suffix })
				]
			});
		}

		/** One pinned-metric row: drag grip, ring-shape position glyph, metric select, remove. */
		function SlotRow(props) {
			const { index, count, slot, slotName, options, canRemove, canReorder, dragging, transform, rowHovered, t, onSelect, onRemove, onGripDown, onGripMove, onGripUp, onGripCancel, onGripKey, onHoverRow, rowRef, gripRef } = props;
			const [gripHover, setGripHover] = react.useState(false);
			const [removeHover, setRemoveHover] = react.useState(false);
			const [active, setActive] = react.useState(false);
			const encoded = `${slot.planId}::${slot.metric}`;
			const rowStyle = {
				...CONFIG_STYLE.metric,
				...(dragging ? { ...CONFIG_STYLE.metricMoving, transition: "none" } : {}),
				transform,
				...(rowHovered ? {} : {})
			};
			return jsx("div", {
				ref: rowRef,
				"data-tpu": "metric-row",
				"data-slot": slotName,
				style: rowStyle,
				onMouseEnter: () => { if (typeof onHoverRow === "function") onHoverRow(index); },
				onMouseLeave: () => { if (typeof onHoverRow === "function") onHoverRow(null); },
				children: [
					jsx("button", {
						ref: gripRef,
						type: "button",
						"data-tpu": "metric-grip",
						title: t("config.reorder"),
						"aria-label": t("config.reorderAria", { slot: slotName }),
						disabled: !canReorder && !dragging,
						style: {
							...CONFIG_STYLE.grip,
							...(gripHover ? CONFIG_STYLE.gripHover : {}),
							...(dragging ? CONFIG_STYLE.gripActive : {}),
							...(!canReorder && !dragging ? CONFIG_STYLE.gripHidden : {})
						},
						onMouseEnter: () => setGripHover(true),
						onMouseLeave: () => { setGripHover(false); setActive(false); },
						onPointerDown: (event) => { setActive(true); if (typeof onGripDown === "function") onGripDown(event, index); },
						onPointerMove: (event) => { if (typeof onGripMove === "function") onGripMove(event); },
						onPointerUp: (event) => { setActive(false); if (typeof onGripUp === "function") onGripUp(event); },
						onPointerCancel: () => { setActive(false); if (typeof onGripCancel === "function") onGripCancel(); },
						onLostPointerCapture: () => { setActive(false); if (typeof onGripCancel === "function") onGripCancel(); },
						onKeyDown: (event) => { if (typeof onGripKey === "function") onGripKey(event, index); },
						children: jsx("svg", {
							width: 14,
							height: 18,
							viewBox: "0 0 14 18",
							"aria-hidden": "true",
							style: { display: "block" },
							children: [4, 10].flatMap((x) => [4, 9, 14].map((y) => jsx("circle", { cx: x, cy: y, r: 1.35, fill: "currentColor" }, `${x}-${y}`)))
						})
					}),
					jsxs("span", {
						style: { ...CONFIG_STYLE.pos, ...(rowHovered ? CONFIG_STYLE.posHover : {}) },
						children: [
							jsx(RingGlyph, { count, index }),
							jsx("span", { style: CONFIG_STYLE.posLabel, children: slotName })
						]
					}),
					jsx("select", {
						style: { ...CONFIG_STYLE.select, ...CONFIG_STYLE.metricSelect },
						"aria-label": t("config.metricAria", { slot: slotName }),
						value: encoded,
						onChange: (event) => onSelect(index, event.target.value),
						children: options.map((option) => jsx("option", { value: `${option.planId}::${option.metric}`, children: option.label }, `${option.planId}::${option.metric}`))
					}),
					jsx("button", {
						type: "button",
						"data-tpu": "metric-remove",
						title: t("config.remove"),
						"aria-label": t("config.removeAria", { slot: slotName }),
						disabled: !canRemove || dragging,
						onClick: () => onRemove(index),
						onMouseEnter: () => setRemoveHover(true),
						onMouseLeave: () => setRemoveHover(false),
						style: {
							...CONFIG_STYLE.iconButton,
							...(removeHover && canRemove && !dragging ? CONFIG_STYLE.iconButtonHover : {}),
							...(!canRemove || dragging ? CONFIG_STYLE.iconButtonHidden : {})
						},
						children: "×"
					})
				]
			});
		}

		// ── plugin entry ──────────────────────────────────────────────────
		const inject = ["slots", "locale"];

		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-token-plan-usage: dictionaries");
			const t = ctx.locale.bind(NS);
			const store = createStore();
			const getLocale = () => {
				try {
					const snapshot = ctx.locale.getLocale();
					return typeof snapshot?.active === "string" ? snapshot.active : undefined;
				} catch {
					return undefined;
				}
			};
			const openSettings = () => {
				try {
					const navigation = typeof ctx.get === "function" ? ctx.get("pluginNavigation") : undefined;
					if (navigation !== undefined && navigation !== null && typeof navigation.openBundle === "function") {
						navigation.openBundle(NS);
						return;
					}
					const layout = typeof ctx.get === "function" ? ctx.get("layout") : undefined;
					if (layout !== undefined && layout !== null && typeof layout.selectPanel === "function") layout.selectPanel("plugins");
				} catch {
					// Navigation is a progressive enhancement; the popup still closes cleanly.
				}
			};
			const injected = () => ({ store, t, getLocale, openSettings });

			ctx.effect(() => ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay",
				id: `${NS}-card`,
				order: 30,
				locale: NS,
				inject: injected
			}, UsageCardLayer)), "dsh-token-plan-usage: usage card");

			ctx.effect(() => ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: NS,
				locale: NS,
				inject: () => ({ t, store })
			}, DisplayConfigCard)), "dsh-token-plan-usage: display config card");

			ctx.effect(() => {
				let timer = null;
				let lastSeconds = null;
				const visible = () => typeof document === "undefined" || document.visibilityState === "visible";
				const arm = () => {
					const seconds = Math.max(30, Number(store.getSnapshot().refreshSeconds) || 180);
					if (seconds === lastSeconds && timer !== null) return;
					lastSeconds = seconds;
					if (timer !== null) clearInterval(timer);
					timer = setInterval(() => {
						if (visible()) void store.read();
					}, seconds * 1000);
				};
				const unsubscribe = store.subscribe(arm);
				arm();
				const onVisible = () => {
					if (visible()) void store.read();
				};
				if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
				void store.read();
				return () => {
					unsubscribe();
					if (timer !== null) clearInterval(timer);
					if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
				};
			}, "dsh-token-plan-usage: polling");
		}

		exports.apply = apply;
		exports.inject = inject;
		exports.dictionaries = { zh, en };
		// Pure formatting, summarization and settings helpers, exposed so tests can
		// assert the contract without a DOM.
		exports.usageFormat = {
			clampPercent,
			formatPercent,
			formatResetValue,
			formatResetTitle,
			formatResetCountdown,
			formatResetExact,
			formatUpdatedAt,
			formatAmount,
			formatNumber,
			formatCreditRatio,
			summarize,
			slotLines,
			summaryText,
			windowLabel,
			ringSlotLabels,
			statusText,
			cardAnchor,
			measureAccountPlacement,
			visiblePlans,
			cardPlans,
			ringEntries,
			previewURL,
			ringSpec,
			ringSlotLabel,
			defaultDraft,
			draftSignature,
			normalizeDraft,
			poolFor,
			seedSlotsForPlan,
			toHex6,
			parseThreshold,
			parseRef,
			alertOf,
			alertColorOf,
			isLowAlert,
			RING_GEOMETRY
		};
		exports.usageFooterAction = UsageFooterAction;
		exports.usageCardLayer = UsageCardLayer;
		exports.usageRing = UsageRing;
		exports.ringGlyph = RingGlyph;
		exports.planSection = PlanSection;
		exports.displayConfigCard = DisplayConfigCard;
		exports.createStore = createStore;
		return module.exports;
	}
});
