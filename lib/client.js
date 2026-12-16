// dsh-token-plan-usage — browser half.
//
// Hand-authored client bundle in the DSH module-loader factory format:
// `window.__ModuleLoader__.load({ id, factory })`. Only shell-externalized
// modules may be imported (react / react/jsx-runtime are in the static table);
// this plugin needs no react-dom because it renders through one official slot:
//
//   shell.overlay — the account-row ring AND the usage card, frame-wide and
//                   outside the sidebar. The ring is measured against the
//                   account row and positioned over its right edge; rendering
//                   it in the overlay keeps fixed positioning out of any
//                   transformed sidebar ancestor and avoids DOM injection.
//
// The visual language (ring geometry, three-column rows, inline theme-token
// styling, reset-time formatting) is adapted from the usage panel in
// kongyuna/kongyuna-opencode-go-plus (MIT). See THIRD_PARTY_NOTICES.md.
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

		const NS = "dsh-token-plan-usage";
		const CARD_ID = "dsh-token-plan-usage-card";
		const USAGE_URL = "/dsh-token-plan-usage/usage";
		const CONFIG_URL = "/dsh-token-plan-usage/config";
		const COOKIE_URL = "/dsh-token-plan-usage/xiaomi-cookie";

		// ── dictionaries ──────────────────────────────────────────────────
		const zh = {
			title: "Token 用量",
			trigger: "Token 用量",
			triggerAria: "Token 用量：{summary}",
			loading: "正在读取用量…",
			unavailable: "暂不可用",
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
			credits: "Credits",
			rolling: "5 小时",
			weekly: "每周",
			monthly: "每月",
			grantedShort: "赠金 {amount}",
			toppedUpShort: "充值 {amount}",
			rateLimited: "已达限额",
			resetting: "即将重置",
			today: "今天",
			tomorrow: "明天",
			remainingValue: "剩余 {percent}",
			percentAria: "剩余 {percent}",
			rowAriaLimited: "{window}：已达限额",
			"noReading": "暂无读数",
			"config.title": "显示内容",
			"config.desc": "卡片显示勾选的套餐；圆环单独设置。",
			"config.plan": "套餐",
			"config.plans": "显示套餐（多选）",
			"config.metrics": "显示指标（按顺序）",
			"config.selectPlan": "显示套餐",
			"config.ring": "圆环显示（单独设置）",
			"config.ringCount": "圆环段数",
			"config.ringHint": "每个环选一个指标；段数各自保存。余额需填满额才显示比例。",
			"config.ringNoRatio": "无比例",
			"config.slotSwap": "选另一个环已用的指标会交换两者",
			"ring.1": "圆环",
			"ring.2.0": "外环",
			"ring.2.1": "内环",
			"ring.3.0": "外环",
			"ring.3.1": "中环",
			"ring.3.2": "内环",
			"ring.4.0": "左上",
			"ring.4.1": "右上",
			"ring.4.2": "左下",
			"ring.4.3": "右下",
			"config.preview": "示例效果",
			"config.previewLoading": "正在读取示例数据…",
			"config.previewUnavailable": "暂无示例数据",
			"config.capacity": "满额",
			"config.capacityPlaceholder": "如 100",
			"config.capacityHint": "填了满额，圆环按 余额/满额 显示比例；留空只显示金额。",
			"config.alert": "剩余不足提醒",
			"config.alertBelow": "阈值 (%)",
			"config.alertColor": "颜色",
			"config.alertDefault": "跟随主题",
			"config.alertHint": "剩余低于阈值时，圆环弧和百分比会变色；阈值填 0 关闭提醒。颜色留空则跟随主题的错误色。",
			"config.removePlan": "移除套餐",
			"config.atLeastOnePlan": "至少选择一个套餐",
			"config.available": "可添加指标",
			"config.add": "添加",
			"config.remove": "移除",
			"config.up": "上移",
			"config.down": "下移",
			"config.save": "保存",
			"config.saving": "保存中…",
			"config.saved": "已保存",
			"config.failed": "保存失败：{msg}",
			"config.loading": "读取配置…",
			"config.empty": "当前 DSH 模型里没有可显示的套餐。先在 设置 → 模型 里启用一个服务。",
			"config.needOne": "至少选择一个指标",
			"config.retry": "重试"
		};
		const en = {
			title: "Token usage",
			trigger: "Token usage",
			triggerAria: "Token usage: {summary}",
			loading: "Reading usage…",
			unavailable: "Unavailable",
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
			credits: "Credits",
			rolling: "5 hours",
			weekly: "Weekly",
			monthly: "Monthly",
			grantedShort: "Granted {amount}",
			toppedUpShort: "Topped up {amount}",
			rateLimited: "Limit reached",
			resetting: "Resetting",
			today: "Today",
			tomorrow: "Tomorrow",
			remainingValue: "{percent} left",
			percentAria: "{percent} left",
			rowAriaLimited: "{window}: limit reached",
			"noReading": "No reading",
			"config.title": "Display",
			"config.desc": "Card plans and the ring are configured separately.",
			"config.plan": "Plan",
			"config.plans": "Plans to show (multi-select)",
			"config.metrics": "Metrics (in order)",
			"config.selectPlan": "Plans",
			"config.ring": "Ring (configured separately)",
			"config.ringCount": "Ring segments",
			"config.ringHint": "Pick one metric per ring; each count keeps its own choices. A balance needs a full amount to show a ratio.",
			"config.ringNoRatio": "No ratio",
			"config.slotSwap": "Picking a metric another ring already uses swaps the two",
			"ring.1": "Ring",
			"ring.2.0": "Outer",
			"ring.2.1": "Inner",
			"ring.3.0": "Outer",
			"ring.3.1": "Middle",
			"ring.3.2": "Inner",
			"ring.4.0": "Top left",
			"ring.4.1": "Top right",
			"ring.4.2": "Bottom left",
			"ring.4.3": "Bottom right",
			"config.preview": "Preview",
			"config.previewLoading": "Loading preview…",
			"config.previewUnavailable": "No preview data",
			"config.capacity": "Full amount",
			"config.capacityPlaceholder": "e.g. 100",
			"config.capacityHint": "With a full amount, the ring shows balance / full; leave blank for amount only.",
			"config.alert": "Low remaining alert",
			"config.alertBelow": "Threshold (%)",
			"config.alertColor": "Colour",
			"config.alertDefault": "Theme",
			"config.alertHint": "Ring arcs and percentages change colour when the remaining ratio falls below the threshold. Set 0 to turn the alert off; leave the colour empty to follow the theme.",
			"config.removePlan": "Remove plan",
			"config.atLeastOnePlan": "Choose at least one plan",
			"config.available": "Add more metrics",
			"config.add": "Add",
			"config.remove": "Remove",
			"config.up": "Move up",
			"config.down": "Move down",
			"config.save": "Save",
			"config.saving": "Saving…",
			"config.saved": "Saved",
			"config.failed": "Save failed: {msg}",
			"config.loading": "Reading configuration…",
			"config.empty": "No plan is available in DSH models. Enable a service under Settings → Models first.",
			"config.needOne": "Choose at least one metric",
			"config.retry": "Retry",
		};

		// ── formatting ───────────────────────────────────────────────────
		function clampPercent(value) {
			return Math.max(0, Math.min(100, value));
		}

		function formatPercent(value) {
			if (typeof value !== "number" || !Number.isFinite(value)) return "—";
			return `${Math.round(clampPercent(value))}%`;
		}

		/** Saved default: warn below 10% remaining, in the theme's error colour. */
		const ALERT_DEFAULT_BELOW = 10;
		/** Shown in the colour picker while the saved colour is "" (theme colour). */
		const ALERT_FALLBACK_HEX = "#c95d5d";

		/**
		 * The fallback warning preference. Built per call because COLOR is declared
		 * later in this closure than these helpers.
		 *
		 * @returns {{ below: number, color: string }}
		 */
		function defaultAlert() {
			return { below: ALERT_DEFAULT_BELOW, color: COLOR.error };
		}

		/**
		 * The low-remaining warning preference from the saved display state.
		 * `below` is a percentage (0 disables the warning); `color` is `""` for the
		 * theme's error colour or a saved hex literal.
		 *
		 * @param {any} display
		 * @returns {{ below: number, color: string }}
		 */
		function alertOf(display) {
			const source = display !== null && typeof display === "object" ? display : {};
			const saved = source.alertBelow;
			// The host only stores integers; round defensively so a hand-edited file
			// cannot make the comparison depend on a fraction.
			const below = typeof saved === "number" && Number.isFinite(saved) ? Math.round(clampPercent(saved)) : ALERT_DEFAULT_BELOW;
			const color = typeof source.alertColor === "string" && source.alertColor.length > 0 ? source.alertColor : COLOR.error;
			return { below, color };
		}

		/** True when a REMAINING ratio is strictly under the warning threshold. */
		function isLowAlert(alert, remaining) {
			const below = alert !== null && typeof alert === "object" && typeof alert.below === "number" ? alert.below : ALERT_DEFAULT_BELOW;
			return typeof remaining === "number" && Number.isFinite(remaining) && remaining < below;
		}

		function localeOrUndefined(localeTag) {
			return typeof localeTag === "string" && localeTag.length > 0 ? localeTag : undefined;
		}

		/**
		 * The reset instant in the reader's own language: a clock time inside a
		 * day, a calendar date beyond it. `Intl` owns the format.
		 */
		/**
		 * Whole local calendar days between two instants: 0 for the same day, 1
		 * for tomorrow, and so on (negative for the past).
		 */
		function calendarDayOffset(date, reference) {
			const day = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
			return Math.round((day(date) - day(reference)) / 86_400_000);
		}

		function formatClock(date, localeTag) {
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), { hour: "2-digit", minute: "2-digit" }).format(date);
			} catch {
				// A bad locale tag must not turn "08:00" into "8:00:00 AM".
				return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
			}
		}

		/**
		 * When a window resets, in the card's reset column.
		 *
		 * A bare clock time inside the next 24 hours is ambiguous — "08:00" may
		 * already be behind us today, so a user reads it as "why has it not reset
		 * yet". Lead with 今天/明天 (the row's `title` carries the exact date), and
		 * fall back to a month/day date for anything further out.
		 */
		function formatResetValue(resetsAt, now, localeTag, t) {
			const at = typeof resetsAt === "string" ? Date.parse(resetsAt) : NaN;
			if (!Number.isFinite(at)) return "—";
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

		/**
		 * The full instant behind a reset cell, shown as its hover title: the day
		 * word alone is not enough to know exactly when the window reopens.
		 */
		function formatResetTitle(resetsAt, localeTag) {
			const at = typeof resetsAt === "string" ? Date.parse(resetsAt) : NaN;
			if (!Number.isFinite(at)) return undefined;
			const date = new Date(at);
			const options = { month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" };
			try {
				return new Intl.DateTimeFormat(localeOrUndefined(localeTag), options).format(date);
			} catch {
				// An unusable tag still deserves a date + weekday in some locale.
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
					return new Intl.NumberFormat(localeOrUndefined(localeTag), { style: "currency", currency: code }).format(amount);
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

		/**
		 * Resolve the independent ring selection against the probed plan views.
		 * A slot is `{ planId, metric, capacity? }`; slots may reference a plan that
		 * is not shown in the card, so ring and card configuration stay independent.
		 * Slot positions are preserved: a missing metric leaves its own slot empty
		 * rather than promoting the next one into that position.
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
		 * One entry per ring slot, in selection order. Slots 1–3 are concentric rings
		 * and slot order runs outermost to innermost; four slots are separate rings in
		 * the 2×2 corners. A slot draws a progress arc only when it has a ratio: a
		 * percent window, or a balance with a configured full amount. Anything else
		 * keeps its position as a track-only ring. A failing plan falls back to its
		 * last good windows, like the card does.
		 */
		function summarize(plans, ring) {
			const allPlans = Array.isArray(plans) ? plans : [];
			const slots = Array.isArray(ring)
				? ring
				: (allPlans[0] === undefined
					? []
					: windowsOf(allPlans[0]).slice(0, 2).map((window) => ({ planId: allPlans[0].id, metric: window.key })));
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
						kind: "percent",
						used,
						remaining: limited ? 0 : clampPercent(100 - used),
						exhausted: limited || used >= 100
					};
				}
				if (window.kind !== "amount") return undefined;
				const capacity = typeof slot.capacity === "number" && Number.isFinite(slot.capacity) && slot.capacity > 0 ? slot.capacity : undefined;
				const amount = typeof window.amount === "number" && Number.isFinite(window.amount) ? window.amount : undefined;
				/** @type {{ plan: any, window: any, kind: "amount", capacity?: number, remaining?: number }} */
				const amountEntry = { plan, window, kind: "amount" };
				if (capacity !== undefined) amountEntry.capacity = capacity;
				if (capacity !== undefined && amount !== undefined) amountEntry.remaining = clampPercent((amount / capacity) * 100);
				return amountEntry;
			});
			const flat = entries.filter((entry) => entry !== undefined);
			const hasArc = (entry) => entry !== null && entry !== undefined && (entry.kind === "percent" || (entry.kind === "amount" && typeof entry.remaining === "number"));
			// One arc per segment, in slot order. A missing slot keeps its position as
			// an empty arc, so later segments never move up into its place.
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

		/**
		 * One line per ring slot, led by the slot name (外环/内环/…), in ring order.
		 * The plan name appears only when the ring draws from more than one plan,
		 * so the common single-plan case reads "外环 · 5 小时 剩余 100%".
		 */
		function slotLines(summary, t) {
			const arcs = Array.isArray(summary.arcs) ? summary.arcs : [];
			const plans = new Set();
			for (const arc of arcs) {
				if (arc.entry !== null && arc.entry !== undefined) plans.add(arc.entry.plan?.id ?? arc.entry.plan?.label ?? "");
			}
			const manyPlans = plans.size > 1;
			const lines = [];
			arcs.forEach((arc, index) => {
				const entry = arc.entry;
				const slotName = ringSlotLabel(arcs.length, index, t);
				// A configured slot with no reading still gets a line, so the list is
				// complete and an empty arc is explained instead of silently missing.
				if (entry === null || entry === undefined) {
					lines.push(`${slotName} · ${t("noReading")}`);
					return;
				}
				const metric = windowLabel(entry.window.key, entry.window.label, t);
				const name = manyPlans ? `${entry.plan.label ?? entry.plan.id} · ${metric}` : metric;
				const value = entry.kind === "amount"
					? (typeof entry.capacity === "number" && typeof entry.remaining === "number"
						? `${formatAmount(entry.window.amount, entry.window.currency)} / ${formatAmount(entry.capacity, entry.window.currency)} (${formatPercent(entry.remaining)})`
						: formatAmount(entry.window.amount, entry.window.currency))
					: t("remainingValue", { percent: formatPercent(entry.remaining) });
				lines.push(`${slotName} · ${name} ${value}`);
			});
			return lines;
		}

		/** The ring's one-line summary for the trigger's aria-label. */
		function summaryText(summary, t) {
			const lines = slotLines(summary, t);
			return lines.length > 0 ? lines.join(" · ") : t("title");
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

		/**
		 * Slot labels for `count` slots, read from the client dictionaries so both
		 * locales stay in one place: 圆环 / 外环·内环 / 外环·中环·内环 / 四个角.
		 */
		function ringSlotLabels(count, t) {
			const rounded = Math.min(RING_MAX, Math.max(1, Math.round(Number(count) || 1)));
			const translate = typeof t === "function" ? t : (key) => key;
			if (rounded === 1) return [translate("ring.1")];
			return Array.from({ length: rounded }, (_, index) => translate(`ring.${rounded}.${index}`));
		}

		/** The label of one slot, for a select's aria-label. */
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

		/** Where the card goes: above the trigger, always inside the viewport. */
		function cardAnchor(ring, viewport, cardWidth = 300) {
			const width = typeof cardWidth === "number" && cardWidth > 0 ? cardWidth : 300;
			const center = (ring.left + ring.right) / 2;
			const left = Math.round(Math.max(8, Math.min(viewport.width - width - 8, center - width / 2)));
			const bottom = Math.round(Math.max(8, viewport.height - ring.top + 6));
			return { left, bottom };
		}

		function visiblePlans(plans) {
			if (!Array.isArray(plans)) return [];
			return plans.filter((plan) => plan !== null && typeof plan === "object" && (plan.status !== "no-key" || plan.source === "config"));
		}

		/**
		 * Card plans are the user's multi-selection from the display config; the
		 * ring may probe extra plans, so filter those out here and apply the saved
		 * per-plan metric order.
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

		// ── styles ───────────────────────────────────────────────────────
		// Inline styles, not a stylesheet: the fork proved a missed <style>
		// injection can silently flatten this card in the shipped shell. Style
		// objects cannot be lost that way; colours are theme tokens so light and
		// dark both hold. Hover/focus are state-driven for the same reason.
		const COLOR = {
			primary: "var(--dsw-alias-label-primary, CanvasText)",
			secondary: "var(--dsw-alias-label-secondary, #8b8b8b)",
			error: "var(--dsw-alias-state-error-primary, #c95d5d)",
			border: "var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.28))",
			hover: "var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12))",
			brand: "var(--dsw-alias-brand-primary, #4d7cfe)",
			surface: "var(--dsw-specific-menu, var(--dsw-alias-bg-overlay, #222))",
			backdrop: "var(--dsw-menu-backdrop-filter, blur(20px))",
			shadow: "var(--dsw-shadow-lv3, 0 10px 30px rgba(0, 0, 0, 0.32))"
		};

		const STYLE = {
			button: {
				position: "relative",
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: 36,
				height: 36,
				padding: 0,
				border: 0,
				borderRadius: 8,
				background: "none",
				color: COLOR.secondary,
				cursor: "pointer",
				pointerEvents: "auto"
			},
			buttonHover: { background: COLOR.hover, color: COLOR.primary },
			buttonFocus: { outline: `2px solid ${COLOR.brand}`, outlineOffset: -1 },
			buttonMuted: { opacity: 0.6 },
			card: {
				position: "fixed",
				zIndex: 2147483000,
				width: 300,
				maxWidth: "calc(100vw - 16px)",
				maxHeight: "calc(100vh - 24px)",
				boxSizing: "border-box",
				display: "flex",
				flexDirection: "column",
				borderRadius: "var(--dsw-radius-lg, 12px)",
				border: `.5px solid ${COLOR.border}`,
				boxShadow: COLOR.shadow,
				fontSize: 13,
				lineHeight: "20px",
				color: COLOR.primary,
				overflow: "hidden",
				pointerEvents: "auto"
			},
			cardMaterial: {
				position: "absolute",
				inset: 0,
				zIndex: -1,
				borderRadius: "inherit",
				background: COLOR.surface,
				backdropFilter: COLOR.backdrop,
				pointerEvents: "none"
			},
			cardHead: {
				display: "flex",
				alignItems: "center",
				gap: 8,
				padding: "8px 10px 6px",
				flex: "none"
			},
			cardTitle: {
				flex: "1 1 auto",
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: 12,
				lineHeight: "18px",
				color: COLOR.secondary
			},
			iconButton: {
				flex: "none",
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: 24,
				height: 24,
				padding: 0,
				border: 0,
				borderRadius: 6,
				background: "none",
				color: COLOR.secondary,
				cursor: "pointer",
				fontSize: 14,
				lineHeight: "24px"
			},
			iconButtonHover: { background: COLOR.hover, color: COLOR.primary },
			body: {
				padding: "0 10px 4px",
				overflowY: "auto",
				overflowX: "hidden",
				flex: "1 1 auto"
			},
			section: {
				padding: "6px 0 4px"
			},
			slotTag: {
				display: "inline-flex",
				alignItems: "center",
				flex: "none",
				height: 15,
				padding: "0 5px",
				borderRadius: 4,
				background: COLOR.hover,
				fontSize: 10,
				lineHeight: "15px",
				color: COLOR.secondary,
				whiteSpace: "nowrap"
			},
			labelRow: { display: "flex", alignItems: "center", gap: 4, minWidth: 0 },
			labelText: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
			sectionRule: {
				borderTop: `.5px solid ${COLOR.border}`,
				marginTop: 2
			},
			planHead: {
				display: "flex",
				alignItems: "baseline",
				gap: 6,
				minWidth: 0
			},
			planName: {
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: 13,
				fontWeight: 600,
				color: COLOR.primary
			},
			planMeta: {
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: 11,
				color: COLOR.secondary
			},
			console: {
				flex: "none",
				marginLeft: "auto",
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: 22,
				height: 22,
				borderRadius: 5,
				color: COLOR.secondary,
				textDecoration: "none",
				fontSize: 13
			},
			statusLine: {
				padding: "2px 0",
				fontSize: 11,
				lineHeight: "16px",
				color: COLOR.secondary
			},
			statusError: { color: COLOR.error },
			grid: {
				display: "grid",
				gridTemplateColumns: "minmax(0, 1fr) auto auto",
				columnGap: 8,
				rowGap: 0,
				alignItems: "baseline"
			},
			cell: { padding: "3px 0" },
			label: {
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: 12,
				color: COLOR.primary
			},
			value: {
				fontSize: 12,
				fontWeight: 600,
				color: COLOR.primary,
				fontVariantNumeric: "tabular-nums",
				textAlign: "right",
				whiteSpace: "nowrap"
			},
			detail: {
				fontSize: 11,
				color: COLOR.secondary,
				fontVariantNumeric: "tabular-nums",
				textAlign: "right",
				whiteSpace: "nowrap"
			},
			detailLimited: { fontSize: 11, color: COLOR.secondary, whiteSpace: "nowrap" },
			foot: {
				flex: "none",
				padding: "6px 10px 8px",
				borderTop: `.5px solid ${COLOR.border}`,
				fontSize: 11,
				lineHeight: "16px",
				color: COLOR.secondary
			},
			footError: { color: COLOR.error },
			empty: {
				padding: "10px 2px 12px",
				display: "flex",
				flexDirection: "column",
				gap: 4
			},
			emptyTitle: { fontSize: 12, color: COLOR.primary },
			emptyHint: { fontSize: 11, lineHeight: "16px", color: COLOR.secondary },
			setupRow: {
				display: "flex",
				alignItems: "center",
				gap: 8,
				padding: "4px 0"
			},
			setupHint: { flex: "1 1 auto", minWidth: 0, fontSize: 11, lineHeight: "16px", color: COLOR.secondary },
			setupButton: {
				flex: "none",
				height: 24,
				padding: "0 8px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "none",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 11,
				cursor: "pointer"
			},
			setupForm: {
				display: "flex",
				flexDirection: "column",
				gap: 6,
				padding: "4px 0"
			},
			input: {
				width: "100%",
				boxSizing: "border-box",
				height: 28,
				padding: "0 8px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08))",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 11
			},
			actions: { display: "flex", gap: 6, justifyContent: "flex-end" },
			action: {
				height: 26,
				padding: "0 10px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "none",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 11,
				cursor: "pointer"
			},
			actionDisabled: { opacity: 0.5, cursor: "default" },
			tip: {
				position: "fixed",
				zIndex: 2147483001,
				maxWidth: 240,
				padding: "5px 8px",
				borderRadius: 7,
				fontSize: 11.5,
				lineHeight: 1.4,
				whiteSpace: "pre-line",
				pointerEvents: "none",
				color: COLOR.primary,
				background: COLOR.surface,
				backdropFilter: COLOR.backdrop,
				border: `.5px solid ${COLOR.border}`,
				boxShadow: "0 6px 20px rgba(0, 0, 0, 0.28)"
			}
		};


		const CONFIG_STYLE = {
			segmentRow: { display: "flex", alignItems: "center", gap: 6 },
			segmentRowBox: {
				display: "flex",
				alignItems: "center",
				gap: 8,
				padding: "6px 8px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 8
			},
			segmentMain: { display: "flex", flexDirection: "column", gap: 4, flex: "1 1 auto", minWidth: 0 },
			segmentHead: { display: "flex", alignItems: "baseline", gap: 8 },
			segmentName: { fontSize: 11, color: COLOR.secondary },
			segmentValue: { fontSize: 11, color: COLOR.primary, flex: "1 1 auto", textAlign: "right" },
			capacityRow: { display: "flex", alignItems: "center", gap: 4 },
			segmentButton: {
				width: 36,
				height: 28,
				padding: 0,
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "none",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 12,
				cursor: "pointer"
			},
			segmentActive: { background: "var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.16))", fontWeight: 600 },
			layout: {
				display: "grid",
				gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
				gap: 12,
				alignItems: "start"
			},
			previewCard: {
				display: "flex",
				flexDirection: "column",
				gap: 10,
				padding: 12,
				border: `.5px solid ${COLOR.border}`,
				borderRadius: "var(--dsw-radius-lg, 12px)",
				background: "var(--dsw-alias-bg-layer-1, rgba(127, 127, 127, 0.04))",
				color: COLOR.primary,
				fontSize: 12,
				lineHeight: "18px"
			},
			previewRing: {
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				padding: "6px 0 10px",
				flex: "none"
			},
			// Bounds the enlarged (180-unit) ring and keeps it centred in its row.
			previewRingFit: {
				width: "100%",
				maxWidth: 180,
				overflow: "visible",
				color: COLOR.primary
			},
			previewPlans: {
				display: "flex",
				flexDirection: "column",
				gap: 8
			},
			previewPlan: {
				padding: "2px 8px 4px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 8
			},
			capacityRow: {
				display: "flex",
				alignItems: "center",
				gap: 6,
				flexWrap: "wrap"
			},
			card: {
				display: "flex",
				flexDirection: "column",
				gap: 10,
				padding: 12,
				border: `.5px solid ${COLOR.border}`,
				borderRadius: "var(--dsw-radius-lg, 12px)",
				background: "var(--dsw-alias-bg-layer-1, rgba(127, 127, 127, 0.04))",
				color: COLOR.primary,
				fontSize: 12,
				lineHeight: "18px"
			},
			title: { fontSize: 13, fontWeight: 600 },
			desc: { fontSize: 11, lineHeight: "16px", color: COLOR.secondary },
			row: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
			label: { fontSize: 11, color: COLOR.secondary },
			select: {
				height: 30,
				minWidth: 170,
				padding: "0 8px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08))",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 12
			},
			list: { display: "flex", flexDirection: "column", gap: 4 },
			planCard: {
				display: "flex",
				flexDirection: "column",
				gap: 6,
				padding: 8,
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 8
			},
			planHead: {
				display: "flex",
				alignItems: "center",
				gap: 8,
				fontSize: 12,
				fontWeight: 600,
				cursor: "pointer"
			},
			metric: {
				display: "flex",
				alignItems: "center",
				gap: 6,
				padding: "4px 6px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6
			},
			metricName: {
				flex: "1 1 auto",
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: 12
			},
			smallButton: {
				width: 24,
				height: 24,
				padding: 0,
				border: 0,
				borderRadius: 6,
				background: "none",
				color: COLOR.secondary,
				cursor: "pointer",
				font: "inherit",
				fontSize: 13
			},
			addRow: { display: "flex", flexWrap: "wrap", gap: 6 },
			alertRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
			alertField: { display: "inline-flex", alignItems: "center", gap: 6 },
			colorInput: {
				width: 34,
				height: 30,
				padding: 2,
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "none",
				cursor: "pointer"
			},
			textButton: {
				padding: "0 8px",
				height: 30,
				border: 0,
				borderRadius: 6,
				background: "none",
				color: COLOR.secondary,
				font: "inherit",
				fontSize: 11,
				cursor: "pointer"
			},
			textButtonDisabled: { opacity: 0.5, cursor: "default" },
			addButton: {
				height: 24,
				padding: "0 8px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "none",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 11,
				cursor: "pointer"
			},
			footer: { display: "flex", alignItems: "center", gap: 8 },
			primaryButton: {
				height: 28,
				minWidth: 64,
				padding: "0 12px",
				border: `.5px solid ${COLOR.border}`,
				borderRadius: 6,
				background: "var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.16))",
				color: COLOR.primary,
				font: "inherit",
				fontSize: 12,
				fontWeight: 500,
				cursor: "pointer"
			},
			primaryDisabled: { opacity: 0.5, cursor: "default" },
			feedbackOk: { fontSize: 11, color: "var(--dsw-alias-state-success-primary, #3fa463)" },
			feedbackError: { fontSize: 11, color: COLOR.error },
			empty: { fontSize: 11, lineHeight: "16px", color: COLOR.secondary }
		};

		// ── shared state ─────────────────────────────────────────────────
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
				tip: null
			};
			const listeners = new Set();
			let inFlight = null;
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
					// Defensive: an internal failure must never look like an empty
					// successful reading that overwrites the last good snapshot.
					throw new Error(typeof json.error === "string" && json.error.length > 0 ? json.error : "internal error");
				}
				if (json === null || typeof json !== "object" || !Array.isArray(json.plans)) {
					throw new Error("invalid usage response");
				}
				return json;
			};
			const read = ({ force = false } = {}) => {
				if (inFlight !== null) return inFlight;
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
						if (inFlight === promise) inFlight = null;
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

		// ── ring ─────────────────────────────────────────────────────────
		const RING = { size: 28, large: 180, stroke: 3 };
		const RING_MAX = 4;

		/**
		 * Ring geometry, shared with the visual-settings reference: 1–3 slots are
		 * concentric rings around the centre; 4 slots are four separate rings in the
		 * 2×2 corners, ordered top-left, top-right, bottom-left, bottom-right.
		 * Every slot is drawn as a full circle whose progress arc starts at 12
		 * o'clock and runs clockwise.
		 */
		const RING_SPEC = {
			small: {
				1: [{ x: 14, y: 14, r: 11, w: 3.4 }],
				2: [{ x: 14, y: 14, r: 11.1, w: 2.8 }, { x: 14, y: 14, r: 6.6, w: 2.8 }],
				3: [{ x: 14, y: 14, r: 11.15, w: 2.25 }, { x: 14, y: 14, r: 7.3, w: 2.2 }, { x: 14, y: 14, r: 3.55, w: 2.0 }],
				4: [{ x: 7.5, y: 7.5, r: 4.55, w: 2.05 }, { x: 20.5, y: 7.5, r: 4.55, w: 2.05 }, { x: 7.5, y: 20.5, r: 4.55, w: 2.05 }, { x: 20.5, y: 20.5, r: 4.55, w: 2.05 }]
			},
			large: {
				1: [{ x: 90, y: 90, r: 67, w: 14 }],
				2: [{ x: 90, y: 90, r: 67, w: 13 }, { x: 90, y: 90, r: 41, w: 13 }],
				3: [{ x: 90, y: 90, r: 68, w: 11 }, { x: 90, y: 90, r: 45, w: 10 }, { x: 90, y: 90, r: 22, w: 9.5 }],
				4: [{ x: 55, y: 55, r: 23.5, w: 9.5 }, { x: 125, y: 55, r: 23.5, w: 9.5 }, { x: 55, y: 125, r: 23.5, w: 9.5 }, { x: 125, y: 125, r: 23.5, w: 9.5 }]
			}
		};

		/**
		 * Geometry for `count` slots. `large` selects the 180-unit spec used by the
		 * config preview; the sidebar uses the 28-unit small spec.
		 */
		function ringSpec(count, large = false) {
			const rounded = Math.min(RING_MAX, Math.max(1, Math.round(Number(count) || 1)));
			const spec = large === true ? RING_SPEC.large : RING_SPEC.small;
			return spec[rounded].map((slot, index) => ({ ...slot, index }));
		}

		/** Circumference, used for the progress dash array. */
		function circleLength(r) {
			return 2 * Math.PI * r;
		}

		/**
		 * The (plan, metric) candidates a ring segment may show. Plans in `preferred`
		 * (the card's own selection) come first, mirroring the host's ringPool.
		 */
		function ringPoolOf(plans, preferred) {
			const pool = [];
			for (const plan of Array.isArray(plans) ? plans : []) {
				for (const metric of Array.isArray(plan?.metrics) ? plan.metrics : []) pool.push({ planId: plan.id, metric });
			}
			const chosen = Array.isArray(preferred) ? preferred : [];
			const rank = (planId) => {
				const index = chosen.indexOf(planId);
				return index === -1 ? chosen.length : index;
			};
			return pool
				.map((option, position) => ({ option, position }))
				.sort((a, b) => rank(a.option.planId) - rank(b.option.planId) || a.position - b.position)
				.map((entry) => entry.option);
		}

		/**
		 * Client mirror of the host's fillRing: keep valid, distinct slots in order,
		 * then fill from the pool up to `count`. Capacity survives when still valid.
		 */
		function fillRingClient(slots, count, pool) {
			const out = [];
			const push = (slot) => {
				if (out.length >= count) return;
				if (out.some((item) => item.planId === slot.planId && item.metric === slot.metric)) return;
				out.push(slot);
			};
			for (const raw of Array.isArray(slots) ? slots : []) {
				if (raw === null || typeof raw !== "object") continue;
				const match = pool.find((option) => option.planId === raw.planId && option.metric === raw.metric);
				if (match === undefined) continue;
				/** @type {{ planId: string, metric: string, capacity?: number }} */
				const slot = { planId: match.planId, metric: match.metric };
				if (typeof raw.capacity === "number" && Number.isFinite(raw.capacity) && raw.capacity > 0) slot.capacity = raw.capacity;
				push(slot);
			}
			for (const option of pool) push({ planId: option.planId, metric: option.metric });
			return out;
		}

		/** The segments the sidebar ring draws: `rings[ringCount]`. */
		function currentRingOf(state) {
			return state !== null && typeof state === "object" && state.rings !== null && typeof state.rings === "object" && Array.isArray(state.rings[state.ringCount])
				? state.rings[state.ringCount]
				: [];
		}

		/**
		 * One slot: a dim track circle plus, only when the slot has a ratio, a
		 * progress circle starting at 12 o'clock. `fill` is remaining (0..100).
		 * `focus` is the config card's mini-glyph highlight; `hovered` is the
		 * sidebar's per-slot hover index. `muted` draws tracks only. `alertColor`
		 * replaces the fill stroke when the remaining ratio is under the warning
		 * threshold; the track keeps the neutral colour so the arc stays legible.
		 */
		function ringSlot({ spec, fill, muted, hovered, onHover, reduced, alertColor }) {
			const active = hovered === spec.index;
			const stroke = typeof spec.w === "number" ? spec.w : RING.stroke;
			const showsFill = fill !== null && fill !== undefined && muted !== true;
			const circumference = circleLength(spec.r);
			const dash = (Math.max(0, Math.min(100, fill ?? 0)) * circumference) / 100;
			return jsxs("g", {
				children: [
					jsx("circle", {
						cx: spec.x,
						cy: spec.y,
						r: spec.r,
						fill: "none",
						stroke: "currentColor",
						strokeOpacity: muted === true ? 0.24 : 0.16,
						strokeDasharray: muted === true ? "2 4" : undefined,
						strokeWidth: stroke,
						strokeLinecap: "round"
					}),
					showsFill && dash > 0 ? jsx("circle", {
						cx: spec.x,
						cy: spec.y,
						r: spec.r,
						fill: "none",
						stroke: typeof alertColor === "string" && alertColor.length > 0 ? alertColor : "currentColor",
						strokeOpacity: 0.95,
						strokeWidth: active ? stroke + 0.8 : stroke,
						strokeLinecap: "round",
						strokeDasharray: `${dash.toFixed(2)} ${circumference.toFixed(2)}`,
						transform: `rotate(-90 ${spec.x} ${spec.y})`,
						style: { transition: reduced ? "none" : "stroke-width .12s ease" }
					}) : null,
					onHover === undefined ? null : jsx("circle", {
						cx: spec.x,
						cy: spec.y,
						r: spec.r,
						fill: "none",
						stroke: "transparent",
						strokeWidth: stroke + 12,
						onMouseEnter: () => onHover(spec.index),
						onMouseLeave: () => onHover(null)
					})
				]
			}, spec.index);
		}

		/**
		 * The sidebar ring. Ring length is REMAINING headroom and a slot draws a fill
		 * only when the metric has a ratio (a percent window, or a balance with a
		 * configured full amount).
		 */
		function UsageRing({ summary, muted, hovered, onHover, reduced, alert, size = RING.size }) {
			const arcs = Array.isArray(summary.arcs) && summary.arcs.length > 0
				? summary.arcs
				: [{ remaining: 0, entry: null, hasArc: false }];
			const specs = ringSpec(arcs.length, size === RING.large);
			return jsx("svg", {
				viewBox: `0 0 ${size} ${size}`,
				width: size,
				height: size,
				"aria-hidden": "true",
				"data-tpu": "ring",
				style: { overflow: "visible", display: "block" },
				children: specs.map((spec) => {
					const arc = arcs[spec.index];
					const remaining = arc !== undefined && arc.hasArc === true ? arc.remaining : null;
					const low = remaining !== null && isLowAlert(alert, remaining);
					return ringSlot({
						spec,
						fill: remaining,
						muted,
						hovered,
						onHover,
						reduced,
						alertColor: low ? (alert?.color ?? COLOR.error) : undefined
					});
				})
			});
		}

		/**
		 * Merge the draft preview's per-slot ratios with the last full probe, slot by
		 * slot. The preview only probes the checked plans, so a ring slot pointing at
		 * an unchecked plan takes its reading from the probe instead.
		 */
		function mergedSlotFills(previewSummary, probedPlans, ring) {
			const toFills = (summary) => (Array.isArray(summary.arcs) ? summary.arcs : []).map((arc) => (arc.hasArc === true ? arc.remaining : null));
			const filled = toFills(previewSummary);
			if (!filled.some((value) => value === null)) return filled;
			const fallback = toFills(summarize(Array.isArray(probedPlans) ? probedPlans : [], ring));
			return filled.map((value, index) => value ?? fallback[index] ?? null);
		}

		/**
		 * A read-only mini ring for one config row: the small spec with every slot's
		 * own progress drawn, the row's slot bright and the others dimmed, like the
		 * reference `draw(..., miniIndex)`. `fills` is one remaining ratio (or null)
		 * per slot.
		 */
		function RingGlyph({ count, index, fills, alert }) {
			const values = Array.isArray(fills) ? fills : [];
			return jsx("span", {
				"aria-hidden": "true",
				style: { display: "inline-flex", flex: "none", width: RING.size, height: RING.size, color: COLOR.primary },
				children: jsx("svg", {
					viewBox: `0 0 ${RING.size} ${RING.size}`,
					width: RING.size,
					height: RING.size,
					style: { display: "block" },
					children: ringSpec(count, false).map((spec) => {
						const active = spec.index === index;
						const length = circleLength(spec.r);
						const value = values[spec.index];
						const ratio = typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : null;
						const dash = ratio === null ? 0 : (ratio * length) / 100;
						return jsxs("g", {
							children: [
								jsx("circle", {
									cx: spec.x,
									cy: spec.y,
									r: spec.r,
									fill: "none",
									stroke: "currentColor",
									strokeOpacity: active ? 0.16 : 0.1,
									strokeWidth: spec.w
								}),
								dash > 0 ? jsx("circle", {
									cx: spec.x,
									cy: spec.y,
									r: spec.r,
									fill: "none",
									stroke: isLowAlert(alert, ratio) ? (alert?.color ?? COLOR.error) : "currentColor",
									strokeOpacity: active ? 0.95 : 0.45,
									strokeWidth: spec.w,
									strokeLinecap: "round",
									strokeDasharray: `${dash.toFixed(2)} ${length.toFixed(2)}`,
									transform: `rotate(-90 ${spec.x} ${spec.y})`
								}) : null
							]
						}, `slot-${spec.index}`);
					})
				})
			});
		}

		// ── footer action ────────────────────────────────────────────────
		// The official `sidebar.footer.action` row sits BELOW the account row, so
		// a control rendered there appears next to Remote/Settings instead of the
		// account name. We render the ring through that row (no second React root,
		// no menu injection) but measure the account row and position the button
		// over its right edge with `position: fixed`. If a transformed/filtered
		// ancestor turns fixed into ancestor-relative positioning, the verification
		// effect falls back to the in-flow footer seat rather than misplacing it.
		function findAccountTrigger() {
			if (typeof document === "undefined" || typeof window === "undefined") return null;
			// DSH 0.3 renders the account menu inside the `settings.launcher`
			// slot. Prefer that stable outlet, then keep the older global scan
			// as a fallback for compositions that do not expose the slot.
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
			if (row === null) {
				// The account selectors are the only structural assumption in this
				// plugin. If a shell change removes them, keep the ring reachable in
				// the sidebar's bottom-left corner instead of losing it entirely.
				return { left: 12, bottom: 56, fallback: true };
			}
			const rect = row.getBoundingClientRect();
			if (rect.width === 0 || rect.height === 0) return { left: 12, bottom: 56, fallback: true };
			if (rect.width < 72) return { hidden: true };
			return {
				right: Math.max(8, Math.round(window.innerWidth - rect.right + 12)),
				top: Math.round(rect.top + rect.height / 2 - 18)
			};
		}

		function UsageFooterAction(props) {
			const { store, t } = props;
			const state = react.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
			const summary = summarize(state.plans, state.display !== null && typeof state.display === "object" ? state.display.ring : undefined);
			const alert = alertOf(state.display);
			const [hover, setHover] = react.useState(false);
			const [focus, setFocus] = react.useState(false);
			const [hoveredArc, setHoveredArc] = react.useState(null);
			const [placement, setPlacement] = react.useState(null);
			const [fixedOkay, setFixedOkay] = react.useState(true);
			const ref = react.useRef(null);
			const muted = !summary.hasArc;
			const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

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

			// One tooltip for the whole ring: the full slot list, slot-led, in ring
			// order. Hovering an arc only highlights that arc — the bubble never
			// moves, and the browser's own title tooltip is not used at all.
			const onHover = (which) => {
				setHoveredArc(which);
			};
			const showTip = () => {
				const node = ref.current;
				if (node === null || state.open === true) return;
				const lines = slotLines(summary, t);
				if (lines.length === 0) return;
				const rect = node.getBoundingClientRect();
				store.setTip({
					text: lines.join("\n"),
					left: Math.max(8, Math.round(rect.left - 12)),
					bottom: Math.max(8, Math.round(window.innerHeight - rect.top + 8))
				});
			};
			const hideTip = () => {
				setHoveredArc(null);
				store.setTip(null);
			};
			const activate = () => {
				const node = ref.current;
				if (node === null) return;
				const rect = node.getBoundingClientRect();
				// The card is positioned with a *bottom offset*, not the trigger's
				// viewport bottom: `bottom: rect.bottom` puts a 300px card above the
				// top edge. cardAnchor() clamps left and computes the offset.
				store.toggle(cardAnchor(rect, { width: window.innerWidth, height: window.innerHeight }));
			};
			const label = summary.hasPercent || summary.hasAmount ? t("triggerAria", { summary: summaryText(summary, t) }) : t("trigger");
			const anchored = placement !== null && placement.hidden !== true && placement.fallback !== true;
			const corner = placement !== null && placement.fallback === true;
			const fixed = fixedOkay && anchored;
			const absoluteFallback = fixedOkay === false && anchored && typeof window !== "undefined";
			const buttonStyle = {
				...STYLE.button,
				...(fixed ? { position: "fixed", right: placement.right, top: placement.top, zIndex: 5 } : {}),
				...(absoluteFallback ? { position: "absolute", left: Math.round(window.innerWidth - placement.right - 36), top: placement.top, zIndex: 5 } : {}),
				...(corner ? { position: "fixed", left: placement.left, bottom: placement.bottom, zIndex: 5 } : {}),
				...(hover || state.open ? STYLE.buttonHover : {}),
				...(focus ? STYLE.buttonFocus : {}),
				...(muted ? STYLE.buttonMuted : {}),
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
				onFocus: () => setFocus(true),
				onBlur: () => setFocus(false),
				children: jsx(UsageRing, {
					summary,
					muted,
					hovered: hoveredArc,
					onHover,
					reduced,
					alert
				})
			});
		}

		// ── card ─────────────────────────────────────────────────────────
		function windowRow(plan, window, t, localeTag, now, ringIndex = -1, ringCount = 0, alert = defaultAlert()) {
			const label = windowLabel(window.key, window.label, t);
			// The ring position is part of the row's meaning, so a small slot-name tag
			// (外环/内环/…) follows the metric name. The metric text stays first in the
			// cell, so every row keeps one shared left edge; the ring has no numbers,
			// so numbers would not map to anything the user can see.
			const slotTag = ringIndex >= 0
				? jsx("span", { style: STYLE.slotTag, children: ringSlotLabel(ringCount, ringIndex, t) })
				: null;
			if (window.kind === "amount") {
				const amount = formatAmount(window.amount, window.currency, localeTag);
				let detail = typeof window.currency === "string" ? window.currency : "";
				const granted = typeof window.granted === "number" ? t("grantedShort", { amount: formatAmount(window.granted, window.currency, localeTag) }) : null;
				const toppedUp = typeof window.toppedUp === "number" ? t("toppedUpShort", { amount: formatAmount(window.toppedUp, window.currency, localeTag) }) : null;
				if (granted !== null || toppedUp !== null) detail = [granted, toppedUp].filter(Boolean).join(" · ");
				return jsxs(Fragment, {
					children: [
						jsxs("span", { role: "cell", style: { ...STYLE.cell, ...STYLE.labelRow }, dir: "auto", title: label, children: [jsx("span", { style: STYLE.labelText, children: label }), slotTag] }),
						jsx("span", { role: "cell", style: { ...STYLE.cell, ...STYLE.value }, children: amount }),
						jsx("span", { role: "cell", style: { ...STYLE.cell, ...STYLE.detail }, title: detail, children: detail })
					]
				}, window.key);
			}
			const limited = window.status === "rate-limited";
			const expired = window.status === "expired";
			const remaining = limited || expired
				? 0
				: typeof window.usedPercent === "number"
					? clampPercent(100 - clampPercent(window.usedPercent))
					: undefined;
			const percent = remaining === undefined ? "—" : t("remainingValue", { percent: formatPercent(remaining) });
			// The percentage turns the alert colour when the remaining headroom is
			// under the saved threshold; the rest of the row stays neutral.
			const percentStyle = isLowAlert(alert, remaining)
				? { ...STYLE.cell, ...STYLE.value, color: alert?.color ?? COLOR.error }
				: { ...STYLE.cell, ...STYLE.value };
			// A reached limit still resets: show when, not a bare "limit reached".
			// "已达限额" is only the fallback when there is no usable reset instant.
			// formatResetValue() answers "—" when there is no usable instant.
			const resetAt = formatResetValue(window.resetsAt, now, localeTag, t);
			const hasReset = typeof resetAt === "string" && resetAt.length > 0 && resetAt !== "—";
			const reset = expired
				? t("expired")
				: hasReset
					? resetAt
					: limited
						? t("rateLimited")
						: resetAt;
			const rowAria = limited && !hasReset ? t("rowAriaLimited", { window: label }) : null;
			const resetTitle = formatResetTitle(window.resetsAt, localeTag);
			const ratio = formatCreditRatio(window.used, window.limit, localeTag);
			const nodes = [
				jsxs("span", { role: "cell", style: { ...STYLE.cell, ...STYLE.labelRow }, dir: "auto", title: label, children: [jsx("span", { style: STYLE.labelText, children: label }), slotTag] }, "label"),
				jsx("span", {
					role: "cell",
					"aria-label": rowAria ?? t("percentAria", { percent: formatPercent(remaining) }),
					style: percentStyle,
					children: percent
				}, "percent"),
				jsx("span", {
					role: "cell",
					style: { ...STYLE.cell, ...(limited || expired ? STYLE.detailLimited : STYLE.detail) },
					title: resetTitle,
					children: reset
				}, "reset")
			];
			if (ratio !== undefined) {
				nodes.push(jsx("span", { role: "cell", style: { ...STYLE.cell, ...STYLE.label }, children: t("credits") }, "credits-label"));
				nodes.push(jsx("span", { role: "cell", style: { ...STYLE.cell, ...STYLE.detail }, children: ratio }, "credits-value"));
				nodes.push(jsx("span", { role: "cell", style: { ...STYLE.cell } }, "credits-empty"));
			}
			return jsx(Fragment, { children: nodes }, window.key);
		}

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
						jsx("button", {
							type: "button",
							style: STYLE.setupButton,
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
					error === null ? null : jsx("div", { style: { ...STYLE.statusLine, ...STYLE.statusError }, children: t("cookieFailed", { msg: setupErrorText(error, t) }) }),
					jsxs("div", {
						style: STYLE.actions,
						children: [
							jsx("button", {
								type: "button",
								style: { ...STYLE.action, ...(busy || value.trim().length === 0 ? STYLE.actionDisabled : {}) },
								disabled: busy || value.trim().length === 0,
								onClick: submit,
								children: busy ? t("saving") : t("save")
							}),
							jsx("button", {
								type: "button",
								style: STYLE.action,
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

		/** Build the one-shot preview URL for an unsaved config selection. */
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

		function DisplayConfigCard(props) {
			const { t, store } = props;
			// `initialData` / `initialPreview` are internal test seams; production
			// always loads from the host routes.
			const initialData = props !== null && typeof props === "object" && props.initialData !== undefined
				? props.initialData
				: null;
			const initialPreview = props !== null && typeof props === "object" && props.initialPreview !== undefined
				? props.initialPreview
				: null;
			const [data, setData] = react.useState(initialData === null ? {
				status: "loading",
				error: null,
				plans: [],
				selectedPlans: [],
				ringCount: 2,
				ringLimit: 0,
				rings: {},
				alertBelow: ALERT_DEFAULT_BELOW,
				alertColor: ""
			} : {
				alertBelow: ALERT_DEFAULT_BELOW,
				alertColor: "",
				...initialData
			});
			const [preview, setPreview] = react.useState(initialPreview ?? { status: "loading", plans: [] });
			// Every probed plan, independent of the card selection, so a row's mini
			// ring can show its own reading even before the preview arrives.
			const [probed, setProbed] = react.useState(initialPreview ?? { plans: [] });
			const [saving, setSaving] = react.useState(false);
			const [feedback, setFeedback] = react.useState(null);
			// The threshold input keeps its own text so a half-typed number never
			// rewrites the draft; the numeric draft only moves once it parses.
			const [alertDraft, setAlertDraft] = react.useState(String(initialData?.alertBelow ?? ALERT_DEFAULT_BELOW));

			const fetchPreview = (plans, ring) => {
				if (typeof fetch !== "function") {
					setPreview({ status: "error", plans: [] });
					return;
				}
				if (!Array.isArray(plans) || plans.length === 0) {
					setPreview({ status: "empty", plans: [] });
					return;
				}
				// Keep the previous reading on screen while the draft is re-probed;
				// only an empty preview shows the loading copy.
				setPreview((current) => (Array.isArray(current.plans) && current.plans.length > 0 ? current : { status: "loading", plans: [] }));
				fetch(previewURL(plans, ring), { cache: "no-store", headers: { accept: "application/json" } })
					.then((response) => response.json())
					.then((json) => {
						const previewPlans = json !== null && typeof json === "object" && json.ok === true && Array.isArray(json.plans) ? json.plans : [];
						setPreview({ status: previewPlans.length > 0 ? "ready" : "empty", plans: previewPlans });
					})
					.catch(() => setPreview({ status: "error", plans: [] }));
			};

			const load = () => {
				setData((current) => ({ ...current, status: "loading", error: null }));
				// Cache snapshot only: the draft preview carries the one deliberate
				// refresh, so opening the page must not force upstream twice.
				if (typeof fetch === "function") {
					fetch(USAGE_URL, { cache: "no-store", headers: { accept: "application/json" } })
						.then((response) => response.json())
						.then((json) => {
							const probedPlans = json !== null && typeof json === "object" && Array.isArray(json.plans) ? json.plans : [];
							if (probedPlans.length > 0) setProbed({ plans: probedPlans });
						})
						.catch(() => {});
				}
				if (typeof fetch !== "function") {
					setData({ status: "error", error: "fetch unavailable", plans: [], selectedPlans: [], ringCount: 2, ringLimit: 0, rings: {}, alertBelow: ALERT_DEFAULT_BELOW, alertColor: "" });
					return;
				}
				fetch(CONFIG_URL, { cache: "no-store", headers: { accept: "application/json" } })
					.then((response) => response.json())
					.then((json) => {
						if (json === null || typeof json !== "object" || json.ok !== true) {
							setData({ status: "error", error: "unavailable", plans: [], selectedPlans: [], ringCount: 2, ringLimit: 0, rings: {}, alertBelow: ALERT_DEFAULT_BELOW, alertColor: "" });
							return;
						}
						const plans = Array.isArray(json.plans) ? json.plans : [];
						const selected = json.selected !== null && typeof json.selected === "object" ? json.selected : {};
						const rawPlans = Array.isArray(selected.plans) ? selected.plans : [];
						const selectedPlans = rawPlans
							.map((entry) => typeof entry === "string" ? entry : entry?.id)
							.filter((id) => typeof id === "string" && plans.some((plan) => plan.id === id));
						const uniquePlans = selectedPlans.filter((id, index) => selectedPlans.indexOf(id) === index);
						const pool = ringPoolOf(plans, selectedPlans);
						const ringLimit = typeof json.ringLimit === "number" && json.ringLimit >= 1
							? Math.min(RING_MAX, json.ringLimit)
							: Math.min(RING_MAX, pool.length);
						const requestedCount = Number.isInteger(selected.ringCount) ? selected.ringCount : 2;
						const ringCount = Math.min(Math.max(1, ringLimit), Math.max(1, requestedCount));
						const rings = {};
						for (let count = 1; count <= ringLimit; count += 1) {
							const saved = selected.rings !== null && typeof selected.rings === "object" ? selected.rings[String(count)] : undefined;
							rings[count] = fillRingClient(saved ?? (count === ringCount ? selected.ring : undefined), count, pool);
						}
						if (uniquePlans.length === 0 && plans.length > 0) uniquePlans.push(plans[0].id);
						const alertBelow = typeof selected.alertBelow === "number" && Number.isInteger(selected.alertBelow) && selected.alertBelow >= 0 && selected.alertBelow <= 100
							? selected.alertBelow
							: ALERT_DEFAULT_BELOW;
						const alertColor = typeof selected.alertColor === "string" ? selected.alertColor : "";
						setData({ status: "ready", error: null, plans, selectedPlans: uniquePlans, ringCount, ringLimit, rings, alertBelow, alertColor });
						setAlertDraft(String(alertBelow));
					})
					.catch((error) => {
						setData({ status: "error", error: String(error?.message ?? error), plans: [], selectedPlans: [], ringCount: 2, ringLimit: 0, rings: {} });
					});
			};

			react.useEffect(() => {
				if (initialData === null) load();
			}, []);

			// Preview must follow the unsaved selection: the saved display only
			// covers what was last stored, so newly checked plans need their own
			// probe. Debounced so a burst of checkbox edits issues one request.
			react.useEffect(() => {
				if (initialData !== null || data.status !== "ready") return undefined;
				const plans = Array.isArray(data.selectedPlans) ? data.selectedPlans : [];
				if (plans.length === 0) {
					setPreview({ status: "empty", plans: [] });
					return undefined;
				}
				const timer = setTimeout(() => fetchPreview(plans, currentRingOf(data)), 200);
				return () => clearTimeout(timer);
			}, [data.status, data.selectedPlans, data.rings, data.ringCount]);

			const togglePlan = (id, checked) => {
				setData((current) => {
					const selectedPlans = checked
						? (current.selectedPlans.includes(id) ? current.selectedPlans : [...current.selectedPlans, id])
						: current.selectedPlans.filter((item) => item !== id);
					return { ...current, selectedPlans };
				});
				setFeedback(null);
			};
			const metricOptions = data.plans.flatMap((plan) => (Array.isArray(plan.metrics) ? plan.metrics : []).map((metric) => ({
				planId: plan.id,
				metric,
				label: `${plan.label ?? plan.id} · ${windowLabel(metric, undefined, t)}`
			})));
			const encodeRing = (slot) => slot === null || slot === undefined ? "" : `${slot.planId}::${slot.metric}`;
			const slotIsAmount = (slot) => slot !== null && slot !== undefined && slot.metric === "balance";
			const withRing = (current, ring) => ({ ...current, rings: { ...current.rings, [current.ringCount]: ring } });
			const slotLabel = (index) => ringSlotLabel(data.ringCount, index, t);
			const setRingCount = (count) => {
				setData((current) => {
					if (count < 1 || count > current.ringLimit) return current;
					const ring = fillRingClient(current.rings?.[count], count, ringPoolOf(current.plans, current.selectedPlans));
					return { ...current, ringCount: count, rings: { ...current.rings, [count]: ring } };
				});
				setFeedback(null);
			};
			const setRingSlot = (index, value) => {
				const separator = value.indexOf("::");
				if (separator <= 0) return;
				const next = { planId: value.slice(0, separator), metric: value.slice(separator + 2) };
				if (!metricOptions.some((option) => option.planId === next.planId && option.metric === next.metric)) return;
				setData((current) => {
					const ring = currentRingOf(current).map((slot) => ({ ...slot }));
					const held = ring[index];
					if (held === undefined || data.ringCount < 1) return current;
					// Choosing a metric that another slot already shows swaps the two
					// slots, so no metric is ever duplicated or silently rejected. A
					// balance keeps its full amount when it moves to the other slot.
					const other = ring.findIndex((item, position) => position !== index && item.planId === next.planId && item.metric === next.metric);
					/** @type {{ planId: string, metric: string, capacity?: number }} */
					const slot = { planId: next.planId, metric: next.metric };
					if (other >= 0) {
						const moved = ring[other];
						ring[other] = { planId: held.planId, metric: held.metric, ...(typeof held.capacity === "number" ? { capacity: held.capacity } : {}) };
						if (typeof moved.capacity === "number") slot.capacity = moved.capacity;
					} else if (held.planId === next.planId && held.metric === next.metric && typeof held.capacity === "number") {
						slot.capacity = held.capacity;
					}
					ring[index] = slot;
					return withRing(current, ring);
				});
				setFeedback(null);
			};

			const setCapacity = (index, value) => {
				setData((current) => {
					const ring = currentRingOf(current).map((slot) => ({ ...slot }));
					const slot = ring[index];
					if (slot === undefined) return current;
					const parsed = Number(String(value).trim());
					if (String(value).trim().length > 0 && Number.isFinite(parsed) && parsed > 0) slot.capacity = parsed;
					else delete slot.capacity;
					return withRing(current, ring);
				});
				setFeedback(null);
			};
			const setAlertBelow = (text) => {
				setAlertDraft(text);
				const parsed = Number(String(text).trim());
				if (String(text).trim().length === 0 || !Number.isFinite(parsed)) return;
				const below = Math.max(0, Math.min(100, Math.round(parsed)));
				setData((current) => (current.alertBelow === below ? current : { ...current, alertBelow: below }));
				setFeedback(null);
			};
			const setAlertColor = (value) => {
				const next = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value.toLowerCase() : "";
				setData((current) => ({ ...current, alertColor: next }));
				setFeedback(null);
			};
			const currentRing = currentRingOf(data);
			const ringReady = currentRing.length === data.ringCount && data.ringCount >= 1;
			// The preview follows the unsaved alert draft, not the saved state.
			const draftAlert = alertOf({ alertBelow: data.alertBelow, alertColor: data.alertColor });
			// A colour picker only accepts #rrggbb, so a saved #rgb expands here.
			const alertHex = (() => {
				const saved = typeof data.alertColor === "string" ? data.alertColor : "";
				if (/^#[0-9a-f]{3}$/i.test(saved)) return `#${saved[1]}${saved[1]}${saved[2]}${saved[2]}${saved[3]}${saved[3]}`;
				return /^#[0-9a-f]{6}$/i.test(saved) ? saved : ALERT_FALLBACK_HEX;
			})();
			const previewPlans = cardPlans(preview.plans, { plans: data.selectedPlans, ring: currentRing });
			const previewSummary = summarize(preview.plans, currentRing);
			// Per-slot remaining ratios for the row mini rings, merged slot by slot:
			// the preview only probes the checked plans, while a ring slot may point at
			// a plan that is not checked, so such a slot falls back to the last probe.
			const slotFills = mergedSlotFills(previewSummary, Array.isArray(probed.plans) ? probed.plans : [], currentRing);

			const save = async () => {
				if (saving || data.selectedPlans.length === 0 || !ringReady) return;
				setSaving(true);
				setFeedback(null);
				try {
					const response = await fetch(CONFIG_URL, {
						method: "POST",
						headers: { "content-type": "application/json", accept: "application/json" },
						body: JSON.stringify({
							plans: data.selectedPlans,
							ringCount: data.ringCount,
							rings: data.rings,
							alertBelow: data.alertBelow,
							alertColor: data.alertColor
						})
					});
					const json = await response.json().catch(() => null);
					if (json !== null && typeof json === "object" && json.ok === true) {
						setFeedback({ kind: "ok" });
						void store?.read?.({ force: true });
					} else {
						setFeedback({ kind: "error", message: t("config.failed", { msg: String(json?.code ?? "http") }) });
					}
				} catch (error) {
					setFeedback({ kind: "error", message: t("config.failed", { msg: String(error?.message ?? error) }) });
				} finally {
					setSaving(false);
				}
			};

			const segmentRow = (index) => {
				const slot = currentRing[index];
				const name = slotLabel(index);
				return jsxs("div", {
					style: CONFIG_STYLE.segmentRowBox,
					children: [
						jsx(RingGlyph, { count: data.ringCount, index, fills: slotFills, alert: draftAlert }),
						jsx("div", {
							style: CONFIG_STYLE.segmentMain,
							children: [
								jsxs("div", {
									style: CONFIG_STYLE.segmentHead,
									children: [
										jsx("span", { style: CONFIG_STYLE.segmentName, children: name }),
										slotFills[index] === null || slotFills[index] === undefined
											? jsx("span", { style: CONFIG_STYLE.segmentValue, children: t("config.ringNoRatio") })
											: jsx("span", { style: CONFIG_STYLE.segmentValue, children: t("remainingValue", { percent: formatPercent(slotFills[index]) }) })
									]
								}),
								jsx("select", {
									style: CONFIG_STYLE.select,
									"aria-label": name,
									value: encodeRing(slot),
									onChange: (event) => setRingSlot(index, event.target.value),
									children: metricOptions.map((option) => jsx("option", {
										value: `${option.planId}::${option.metric}`,
										children: option.label
									}, `${option.planId}::${option.metric}`))
								})
							]
						}),
						slotIsAmount(slot) ? jsxs("div", {
							style: CONFIG_STYLE.capacityRow,
							children: [
								jsx("span", { style: CONFIG_STYLE.label, children: t("config.capacity") }),
								jsx("input", {
									type: "number",
									min: 1,
									step: 1,
									value: slot.capacity ?? "",
									placeholder: t("config.capacityPlaceholder"),
									"aria-label": t("config.capacity"),
									style: { ...CONFIG_STYLE.select, minWidth: 90, width: 110 },
									onChange: (event) => setCapacity(index, event.target.value)
								})
							]
						}) : null
					]
				}, index);
			};

			let settingsBody;
			if (data.status === "loading") {
				settingsBody = jsx("div", { style: CONFIG_STYLE.empty, children: t("config.loading") });
			} else if (data.status === "error") {
				settingsBody = jsxs("div", {
					style: CONFIG_STYLE.empty,
					children: [
						jsx("div", { children: t("config.empty") }),
						jsx("button", { type: "button", style: CONFIG_STYLE.addButton, onClick: load, children: t("config.retry") })
					]
				});
			} else if (data.plans.length === 0) {
				settingsBody = jsx("div", { style: CONFIG_STYLE.empty, children: t("config.empty") });
			} else {
				settingsBody = jsxs(Fragment, {
					children: [
						jsx("div", { style: CONFIG_STYLE.label, children: t("config.plans") }),
						jsx("div", {
							style: CONFIG_STYLE.list,
							children: data.plans.map((plan) => jsxs("label", {
								style: CONFIG_STYLE.planHead,
								children: [
									jsx("input", {
										type: "checkbox",
										checked: data.selectedPlans.includes(plan.id),
										onChange: (event) => togglePlan(plan.id, event.target.checked)
									}),
									jsx("span", { children: plan.label ?? plan.id })
								]
							}, plan.id))
						}),
						jsx("div", { style: CONFIG_STYLE.label, children: t("config.ring") }),
						jsx("div", {
							style: CONFIG_STYLE.segmentRow,
							children: [1, 2, 3, 4].map((count) => jsx("button", {
								type: "button",
								disabled: count > data.ringLimit,
								"aria-pressed": count === data.ringCount ? "true" : "false",
								title: t("config.ringCount"),
								"aria-label": t("config.ringCount"),
								style: {
									...CONFIG_STYLE.segmentButton,
									...(count === data.ringCount ? CONFIG_STYLE.segmentActive : {}),
									...(count > data.ringLimit ? CONFIG_STYLE.primaryDisabled : {})
								},
								onClick: () => setRingCount(count),
								children: String(count)
							}, count))
						}),
						...Array.from({ length: data.ringCount }, (_, index) => segmentRow(index)),
						jsx("div", { style: CONFIG_STYLE.desc, children: t("config.ringHint") }),
						jsx("div", { style: CONFIG_STYLE.desc, children: t("config.slotSwap") }),
						slotIsAmount(currentRing[0]) || slotIsAmount(currentRing[1]) || slotIsAmount(currentRing[2]) || slotIsAmount(currentRing[3])
							? jsx("div", { style: CONFIG_STYLE.desc, children: t("config.capacityHint") })
							: null,
						jsx("div", { style: CONFIG_STYLE.label, children: t("config.alert") }),
						jsxs("div", {
							style: CONFIG_STYLE.alertRow,
							children: [
								jsxs("label", {
									style: CONFIG_STYLE.alertField,
									children: [
										jsx("span", { style: CONFIG_STYLE.label, children: t("config.alertBelow") }),
										jsx("input", {
											type: "number",
											min: 0,
											max: 100,
											step: 1,
											value: alertDraft,
											"aria-label": t("config.alertBelow"),
											style: { ...CONFIG_STYLE.select, minWidth: 72, width: 84 },
											onChange: (event) => setAlertBelow(event.target.value),
											onBlur: () => setAlertDraft(String(data.alertBelow))
										})
									]
								}),
								jsxs("label", {
									style: CONFIG_STYLE.alertField,
									children: [
										jsx("span", { style: CONFIG_STYLE.label, children: t("config.alertColor") }),
										jsx("input", {
											type: "color",
											value: alertHex,
											"aria-label": t("config.alertColor"),
											style: CONFIG_STYLE.colorInput,
											onChange: (event) => setAlertColor(event.target.value)
										})
									]
								}),
								jsx("button", {
									type: "button",
									style: { ...CONFIG_STYLE.textButton, ...(typeof data.alertColor !== "string" || data.alertColor === "" ? CONFIG_STYLE.textButtonDisabled : {}) },
									disabled: typeof data.alertColor !== "string" || data.alertColor === "",
									onClick: () => setAlertColor(""),
									children: t("config.alertDefault")
								})
							]
						}),
						jsx("div", { style: CONFIG_STYLE.desc, children: t("config.alertHint") }),
						jsxs("div", {
							style: CONFIG_STYLE.footer,
							children: [
								jsx("button", {
									type: "button",
									style: { ...CONFIG_STYLE.primaryButton, ...(saving || data.selectedPlans.length === 0 || !ringReady ? CONFIG_STYLE.primaryDisabled : {}) },
									disabled: saving || data.selectedPlans.length === 0 || !ringReady,
									onClick: save,
									children: saving ? t("config.saving") : t("config.save")
								}),
								feedback === null
									? null
									: jsx("span", {
										style: feedback.kind === "ok" ? CONFIG_STYLE.feedbackOk : CONFIG_STYLE.feedbackError,
										children: feedback.kind === "ok" ? t("config.saved") : feedback.message
									})
							]
						})
					]
				});
			}

			let previewBody;
			const previewHasData = Array.isArray(preview.plans) && preview.plans.length > 0;
			if (preview.status === "loading" && !previewHasData) {
				previewBody = jsx("div", { style: CONFIG_STYLE.empty, children: t("config.previewLoading") });
			} else if (preview.status === "error" || preview.status === "empty") {
				previewBody = jsx("div", { style: CONFIG_STYLE.empty, children: t("config.previewUnavailable") });
			} else {
				previewBody = jsxs(Fragment, {
					children: [
						// The enlarged ring uses the 180-unit spec; CSS scales it down to the
						// card's width so the config page never overflows.
						jsx("div", {
							style: { ...CONFIG_STYLE.previewRing, ...CONFIG_STYLE.previewRingFit },
							children: jsx(UsageRing, {
								summary: previewSummary,
								muted: !previewSummary.hasArc,
								hovered: null,
								onHover: () => {},
								reduced: true,
								alert: draftAlert,
								size: RING.large
							})
						}),
						previewPlans.length === 0
							? jsx("div", { style: CONFIG_STYLE.empty, children: t("config.previewUnavailable") })
							: jsx("div", {
								style: CONFIG_STYLE.previewPlans,
								children: previewPlans.map((plan) => jsx("div", {
									style: CONFIG_STYLE.previewPlan,
									children: jsx(PlanSection, { plan, t, localeTag: undefined, store, first: true, alert: draftAlert })
								}, plan.id))
							})
					]
				});
			}

			return jsxs("div", {
				style: CONFIG_STYLE.layout,
				children: [
					jsxs("div", {
						style: CONFIG_STYLE.card,
						children: [
							jsx("div", { style: CONFIG_STYLE.title, children: t("config.title") }),
							settingsBody
						]
					}),
					jsxs("div", {
						style: CONFIG_STYLE.previewCard,
						children: [
							jsx("div", { style: CONFIG_STYLE.title, children: t("config.preview") }),
							previewBody
						]
					})
				]
			});
		}

		/** Actionable hint under a failing DeepSeek card; other kinds keep their setup rows. */
		function planHint(plan, t) {
			if (plan.kind !== "deepseek-balance") return null;
			if (plan.status === "signed-out") return t("accountSignInHint");
			if (plan.status === "auth" || plan.status === "no-key") return t("apiKeyHint");
			return null;
		}

		function PlanSection({ plan, t, localeTag, store, first, ring, alert = defaultAlert() }) {
			const ringSlots = Array.isArray(ring) ? ring : [];
			const slotOf = (window) => ringSlots.findIndex((slot) => slot !== null && typeof slot === "object" && slot.planId === plan.id && slot.metric === window.key);
			const status = statusText(plan, t);
			const hint = planHint(plan, t);
			// The setup row already says "console cookie required"; do not print
			// the same sentence twice in the status line above it.
			const showStatus = status !== null && !(plan.setup === "xiaomi-cookie" && plan.status === "no-cookie");
			const direct = windowsOf(plan);
			const last = plan.last !== null && typeof plan.last === "object" && Array.isArray(plan.last.windows) ? plan.last.windows : [];
			const rows = direct.length > 0 ? direct : last;
			const stale = direct.length === 0 && last.length > 0;
			return jsxs("section", {
				style: { ...STYLE.section, ...(first ? {} : STYLE.sectionRule) },
				children: [
					jsxs("div", {
						style: STYLE.planHead,
						children: [
							jsx("span", { style: STYLE.planName, children: plan.label ?? plan.id }),
							typeof plan.planName === "string" && plan.planName.length > 0
								? jsx("span", { style: STYLE.planMeta, children: plan.planName })
								: null,
							typeof plan.consoleUrl === "string" && plan.consoleUrl.length > 0
								? jsx("a", {
									href: plan.consoleUrl,
									target: "_blank",
									rel: "noreferrer noopener",
									title: t("openConsole"),
									"aria-label": t("openConsole"),
									style: STYLE.console,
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
							style: STYLE.grid,
							children: rows.map((window) => windowRow(plan, window, t, localeTag, Date.now(), slotOf(window), ringSlots.length, alert))
						})
						: null,
					plan.partial === true ? jsx("div", { style: STYLE.statusLine, children: t("partial") }) : null
				]
			});
		}

		function UsageCardLayer(props) {
			const { store, t, getLocale } = props;
			const state = react.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
			const localeTag = typeof getLocale === "function" ? getLocale() : undefined;
			react.useEffect(() => {
				if (!state.open) return undefined;
				const onKey = (event) => {
					if (event.key === "Escape") store.close();
				};
				const onDown = (event) => {
					const target = event.target instanceof Element ? event.target : null;
					if (target === null) return;
					if (target.closest('[data-tpu="card"]') !== null) return;
					if (target.closest('[data-tpu="trigger"]') !== null) return;
					store.close();
				};
				document.addEventListener("keydown", onKey, true);
				document.addEventListener("mousedown", onDown, true);
				return () => {
					document.removeEventListener("keydown", onKey, true);
					document.removeEventListener("mousedown", onDown, true);
				};
			}, [state.open, store]);
			const tip = state.tip;
			const tipNode = tip === null || tip === undefined ? null : jsx("div", {
				role: "tooltip",
				"data-tpu": "tip",
				style: { ...STYLE.tip, left: tip.left, bottom: tip.bottom },
				children: tip.text
			});
			const triggerNode = jsx(UsageFooterAction, { store, t });
			if (!state.open) return jsxs(Fragment, { children: [triggerNode, tipNode] });
			const plans = cardPlans(state.plans, state.display);
			const anchor = state.anchor;
			const cardStyle = anchor === null
				? { ...STYLE.card, left: 12, bottom: 80 }
				: { ...STYLE.card, left: anchor.left, bottom: anchor.bottom };
			const updatedAt = formatUpdatedAt(state.fetchedAt, localeTag);
			const pieces = [];
			if (state.loading) pieces.push(t("loading"));
			if (updatedAt !== null) pieces.push(t("updatedAt", { time: updatedAt }));
			if (state.error !== null && plans.length > 0) pieces.push(t("unavailable"));
			const footText = pieces.length > 0 ? pieces.join(" · ") : null;
			return jsxs(Fragment, {
				children: [
					triggerNode,
					tipNode,
					jsxs("div", {
						id: CARD_ID,
						role: "group",
						"aria-label": t("title"),
						"data-tpu": "card",
						style: cardStyle,
						children: [
							jsx("div", { style: STYLE.cardMaterial, "aria-hidden": "true" }),
							jsxs("div", {
								style: STYLE.cardHead,
								children: [
									jsx("span", { style: STYLE.cardTitle, children: t("title") }),
									jsx("button", {
										type: "button",
										style: STYLE.iconButton,
										title: t("refresh"),
										"aria-label": t("refresh"),
										disabled: state.loading,
										onClick: () => void store.read({ force: true }),
										children: state.loading ? "…" : "↻"
									})
								]
							}),
							jsx("div", {
								style: STYLE.body,
								children: plans.length === 0
									? jsxs("div", {
										style: STYLE.empty,
										children: [
											jsx("div", { style: STYLE.emptyTitle, children: t("noPlans") }),
											jsx("div", { style: STYLE.emptyHint, children: t("noPlansHint") })
										]
									})
									: plans.map((plan, index) => jsx(PlanSection, {
										plan,
										t,
										localeTag,
										store,
										first: index === 0,
										ring: state.display !== null && typeof state.display === "object" ? state.display.ring : undefined,
										alert: alertOf(state.display)
									}, plan.id))
							}),
							footText === null ? null : jsx("div", {
								style: { ...STYLE.foot, ...(state.error !== null && plans.length === 0 ? STYLE.footError : {}) },
								"aria-live": "polite",
								children: footText
							})
						]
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
			const injected = () => ({ store, t, getLocale });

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
		// Pure formatting and summarization, exposed so tests can assert the
		// rendered contract without a DOM.
		exports.usageFormat = {
			clampPercent,
			formatPercent,
			formatResetValue,
			formatResetTitle,
			formatUpdatedAt,
			formatAmount,
			formatNumber,
			formatCreditRatio,
			summarize,
			summaryText,
			windowLabel,
			statusText,
			cardAnchor,
			measureAccountPlacement,
			visiblePlans,
			cardPlans,
			ringEntries,
			previewURL,
			ringSpec,
			ringSlotLabels,
			RING_SPEC
		};
		exports.usageFooterAction = UsageFooterAction;
		exports.usageCardLayer = UsageCardLayer;
		exports.usageRing = UsageRing;
		exports.ringGlyph = RingGlyph;
		exports.mergedSlotFills = mergedSlotFills;
		exports.planSection = PlanSection;
		exports.displayConfigCard = DisplayConfigCard;
		exports.createStore = createStore;
		return module.exports;
	}
});
