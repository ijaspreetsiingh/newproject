import { o as __toESM } from "../_runtime.mjs";
import { l as require_react_dom, u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { $t as IndianRupee, C as TrendingUp, In as ChevronRight, It as Map, J as Search, Jn as CalendarClock, Jt as LayoutDashboard, Mt as MessageCircle, On as Clock, Vn as ChartColumn, ht as PhoneForwarded, lt as Plane, nt as Receipt, ot as Plus, pn as FileText, tr as Bell, u as Users, zn as Check } from "../_libs/lucide-react.mjs";
import { b as Link, v as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/landing-CZHWMhb0.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var import_react_dom = /* @__PURE__ */ __toESM(require_react_dom());
var KEYCAPS = {
	cmd: "⌘",
	shift: "⇧",
	alt: "⌥",
	option: "⌥",
	ctrl: "⌃",
	enter: "↵",
	return: "↵",
	esc: "esc",
	tab: "⇥",
	up: "↑",
	down: "↓",
	left: "←",
	right: "→",
	backspace: "⌫"
};
/** 'cmd+k' as caps: ['⌘', 'K']. */
var capsOf = (combo) => combo.split("+").map((k) => KEYCAPS[k.trim().toLowerCase()] ?? k.trim().toUpperCase());
/** The last row (fading out) and the current one. */
function Keycaps({ rows, at }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: rows.map((row) => row && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ss-keys",
		"data-show": row.show,
		"data-at": at,
		"aria-hidden": true,
		children: row.caps.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
			className: "ss-key",
			"data-down": row.down,
			children: c
		}, i))
	}, row.id)) });
}
var EMPTY = {
	x: 0,
	y: 0,
	width: 0,
	height: 0
};
var nameOf = (t) => typeof t === "string" ? t : "at" in t ? t.at : null;
var drawnScale = (root, fallback) => root?.offsetWidth && root.getBoundingClientRect().width / root.offsetWidth || fallback || 1;
function stageSpace(root, fallback) {
	const bounds = root.getBoundingClientRect();
	return {
		left: bounds.left,
		top: bounds.top,
		scale: root.offsetWidth && bounds.width / root.offsetWidth || fallback || 1,
		borderX: root.clientLeft,
		borderY: root.clientTop
	};
}
function rectOf(root, el, fallback, space = stageSpace(root, fallback)) {
	const b = el.getBoundingClientRect();
	const { scale } = space;
	return {
		x: (b.left - space.left) / scale - space.borderX,
		y: (b.top - space.top) / scale - space.borderY,
		width: b.width / scale,
		height: b.height / scale
	};
}
function targetRectOf(root, el, fallback, space = stageSpace(root, fallback)) {
	const r = rectOf(root, el, fallback, space);
	const style = getComputedStyle(el);
	const t = style.transform;
	const m = t && t !== "none" ? t.match(/^matrix\(([^)]+)\)$/) : null;
	if (!m) return r;
	const [a, b, c, d, e, f] = (m[1] ?? "").split(",").map(Number);
	if (b || c || e || f || !a || !d) return r;
	const w = r.width / a;
	const h = r.height / d;
	const [ox = 0, oy = 0] = style.transformOrigin.split(" ").map(parseFloat);
	return {
		x: r.x - ox * (1 - a),
		y: r.y - oy * (1 - d),
		width: w,
		height: h
	};
}
var transformed = (n) => {
	const c = getComputedStyle(n);
	return c.transform !== "none" || c.translate && c.translate !== "none" || c.scale && c.scale !== "none" || c.rotate && c.rotate !== "none";
};
function layoutRectOf(root, el) {
	let still = true;
	for (let a = el; a && a !== root; a = a.parentElement) if (transformed(a)) {
		still = false;
		break;
	}
	if (still) return rectOf(root, el, 1);
	let x = 0;
	let y = 0;
	let n = el;
	while (n && n !== root) {
		x += n.offsetLeft;
		y += n.offsetTop;
		const parent = n.offsetParent;
		if (!parent || !root.contains(parent)) break;
		n = parent;
		if (n !== root) {
			x += n.clientLeft - n.scrollLeft;
			y += n.clientTop - n.scrollTop;
		}
	}
	return {
		x,
		y,
		width: el.offsetWidth,
		height: el.offsetHeight
	};
}
function sameRects(a, b) {
	const ka = Object.keys(a);
	if (ka.length !== Object.keys(b).length) return false;
	return ka.every((k) => {
		const x = a[k];
		const y = b[k];
		return !!x && !!y && Math.abs(x.x - y.x) < .5 && Math.abs(x.y - y.y) < .5 && Math.abs(x.width - y.width) < .5 && Math.abs(x.height - y.height) < .5;
	});
}
/** Places a Scroll's bar thumb for the element's current scroll position. */
function thumb(el) {
	const wrap = el.parentElement;
	if (!wrap?.classList.contains("ss-scroller")) return;
	const h = el.clientHeight;
	const total = el.scrollHeight;
	const size = total > h ? Math.max(24, h / total * h) : 0;
	const y = total > h ? el.scrollTop / (total - h) * (h - size) : 0;
	wrap.style.setProperty("--ss-thumb-h", `${size}px`);
	wrap.style.setProperty("--ss-thumb-y", `${y}px`);
}
var EASE = {
	/** Moves inside a shot (push-in, pan, a long cursor trip): peak at about 40%, long soft tail. 1.4 to 2.7 s. */
	house: [
		.65,
		0,
		.1,
		1
	],
	/** The outgoing half of a move that ends in a cut: accelerates into it. */
	through: [
		.8,
		0,
		.1,
		1
	],
	/** The incoming half after a cut: arrives at speed, settles. 0.6 to 0.8 s (1.6 s for a big pull-out). */
	settle: [
		.05,
		.85,
		.3,
		1
	],
	/** A cursor arriving from off-frame, already moving. */
	enter: [
		.1,
		.8,
		.3,
		.95
	],
	/** One long cursor trip across the frame. */
	trip: [
		.78,
		0,
		.17,
		1
	],
	/** The kit's camera push-in (Camera). */
	camera: [
		.45,
		0,
		.1,
		1
	]
};
/** cubic-bezier(x1, y1, x2, y2) as a function of time 0..1, as CSS works it out. */
function bezier(e) {
	const [x1, y1, x2, y2] = typeof e === "string" ? EASE[e] : e;
	const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
	const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
	const x = (u) => ((ax * u + bx) * u + cx) * u;
	const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
	return (t) => {
		if (t <= 0) return 0;
		if (t >= 1) return 1;
		let u = t;
		for (let i = 0; i < 8; i++) {
			const d = dx(u);
			if (Math.abs(d) < 1e-6) break;
			const next = u - (x(u) - t) / d;
			if (next < 0 || next > 1) break;
			u = next;
		}
		if (Math.abs(x(u) - t) > 1e-6) {
			let lo = 0, hi = 1;
			for (let i = 0; i < 40; i++) {
				u = (lo + hi) / 2;
				if (x(u) < t) lo = u;
				else hi = u;
			}
		}
		return ((ay * u + by) * u + cy) * u;
	};
}
function isDev() {
	try {
		return false;
	} catch {
		return true;
	}
}
function warn(msg) {
	if (isDev()) console.warn(`[stageshow] ${msg}`);
}
var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
var easeInOutCubic = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
var hash = (i) => {
	const x = Math.sin(i * 12.9898) * 43758.5453;
	return x - Math.floor(x);
};
var fingerGone = (el) => {
	if (!el) return;
	window.setTimeout(() => el.removeAttribute("data-touching"), 240);
};
var Stopped = class extends Error {};
function createAct(signal, env) {
	const { rootRef, cursorRef, pos, hovered, kindRef, keysRef, dragging, autoUsed, autoRef, scaleRef, speed, layout, cursor, resolve, place, remeasure, ripple, setState, setKind, setKeys, setLastKeys } = env;
	const entering = bezier("enter");
	const check = () => {
		if (signal.aborted) throw new Stopped();
	};
	const pause = (schedule, cancel) => new Promise((res, rej) => {
		check();
		const abort = () => {
			cancel(id);
			signal.removeEventListener("abort", abort);
			rej(new Stopped());
		};
		const id = schedule(() => {
			signal.removeEventListener("abort", abort);
			if (signal.aborted) rej(new Stopped());
			else res();
		});
		signal.addEventListener("abort", abort, { once: true });
	});
	const frame = () => pause((done) => requestAnimationFrame(done), cancelAnimationFrame);
	const wait = (ms) => pause((done) => setTimeout(done, ms / speed), clearTimeout);
	const own = (release) => {
		let live = true;
		const done = () => {
			if (!live) return;
			live = false;
			signal.removeEventListener("abort", done);
			release();
		};
		signal.addEventListener("abort", done, { once: true });
		return done;
	};
	const tween = async (ms, step) => {
		const start = performance.now();
		const dur = ms / speed;
		for (;;) {
			check();
			const t = Math.min(1, (performance.now() - start) / dur);
			step(t);
			if (t === 1) return;
			await frame();
		}
	};
	const chain = (el) => {
		const out = [];
		for (let n = el; n && n !== rootRef.current; n = n.parentElement) if (n.hasAttribute("data-target")) out.push(n);
		return out;
	};
	const auto = (p) => {
		const root = rootRef.current;
		if (!root) return;
		const marked = root.querySelectorAll("[data-cursor]");
		if (!marked.length && !autoUsed.current) return;
		if (marked.length) autoUsed.current = true;
		const box = root.getBoundingClientRect();
		const s = box.width / root.offsetWidth || 1;
		const base = root.dataset["cursorBase"] ?? "pointer";
		let next = base;
		root.setAttribute("data-hit", "");
		const stack = document.elementsFromPoint(box.left + p.x * s, box.top + p.y * s);
		root.removeAttribute("data-hit");
		const top = stack.find((el) => {
			if (!root.contains(el) || el.closest(".ss-cursor, .ss-keys, .ss-ripple")) return false;
			if (getComputedStyle(el).pointerEvents === "none" && !el.closest("[data-cursor], [data-target], button, a[href], [role=\"button\"], [role=\"menuitem\"], [role=\"option\"], [role=\"tab\"]")) return false;
			let o = 1;
			for (let n = el; n && n !== root.parentElement; n = n.parentElement) {
				const cs = getComputedStyle(n);
				if (cs.visibility === "hidden") return false;
				o *= Number(cs.opacity);
			}
			return o > .15;
		});
		if (top) {
			const n = top.closest("[data-cursor], button, a[href], [role=\"button\"], [role=\"menuitem\"], [role=\"option\"], [role=\"tab\"]");
			next = n && root.contains(n) && n.dataset["cursor"] ? n.dataset["cursor"] : base;
			if (next !== kindRef.current) setKind(next);
			return;
		}
		marked.forEach((n) => {
			const r = n.getBoundingClientRect();
			const x = (r.left - box.left) / s;
			const y = (r.top - box.top) / s;
			if (p.x >= x && p.x <= x + r.width / s && p.y >= y && p.y <= y + r.height / s) next = n.dataset["cursor"];
		});
		if (next !== kindRef.current) setKind(next);
	};
	autoRef.current = auto;
	if (!dragging.current) auto(pos.current);
	const hover = (el) => {
		if (hovered.current === el) return;
		const next = chain(el);
		chain(hovered.current).forEach((n) => next.includes(n) || n.removeAttribute("data-hover"));
		next.forEach((n) => n.setAttribute("data-hover", ""));
		hovered.current = el;
	};
	let keyId = keysRef.current.id;
	let carets = 0;
	const targetEl = (t) => {
		const name = nameOf(t);
		return name === null ? null : rootRef.current?.querySelector(`[data-target="${name}"]`) ?? null;
	};
	const a = {
		get signal() {
			return signal;
		},
		put(patch) {
			if (!signal.aborted) setState((s) => ({
				...s,
				...typeof patch === "function" ? patch(s) : patch
			}));
		},
		async set(patch) {
			check();
			a.put(patch);
			await frame();
			await frame();
			autoRef.current?.(pos.current);
			check();
		},
		wait: async (ms) => {
			check();
			await wait(ms);
		},
		rect: (name, opts) => {
			const root = rootRef.current;
			const el = root?.querySelector(`[data-target="${name}"]`);
			if (!root || !el) {
				warn(`no element with data-target="${name}"`);
				return EMPTY;
			}
			return opts?.layout ? layoutRectOf(root, el) : rectOf(root, el, scaleRef.current);
		},
		center: (name) => resolve(name),
		caret(name, at) {
			carets++;
			const el = targetEl(name);
			const root = rootRef.current;
			if (!el || !root) return 0;
			const box = root.getBoundingClientRect();
			const k = box.width / root.offsetWidth || 1;
			const x = box.left + at.x * k;
			const y = box.top + at.y * k;
			const chars = [];
			const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
			const r = document.createRange();
			let offset = 0;
			const hidden = (node) => {
				for (let p = node.parentElement; p; p = p === el ? null : p.parentElement) {
					const cs = getComputedStyle(p);
					if (cs.opacity === "0" || cs.visibility === "hidden" || cs.display === "none") return true;
				}
				return false;
			};
			for (let n = walk.nextNode(); n; n = walk.nextNode()) {
				const text = n.textContent ?? "";
				if (hidden(n)) continue;
				for (let c = 0; c < text.length; c++) {
					r.setStart(n, c);
					r.setEnd(n, c + 1);
					const b = r.getBoundingClientRect();
					if (b.width || b.height) chars.push({
						left: b.left,
						right: b.right,
						mid: (b.left + b.right) / 2,
						top: b.top,
						bottom: b.bottom,
						at: offset + c
					});
				}
				offset += text.length;
			}
			const first = chars[0];
			const last = chars[chars.length - 1];
			if (!first || !last) return 0;
			if (y < first.top) return 0;
			if (y > last.bottom) return offset;
			let line = first;
			for (const ch of chars) if (Math.abs((ch.top + ch.bottom) / 2 - y) < Math.abs((line.top + line.bottom) / 2 - y)) line = ch;
			const row = chars.filter((ch) => Math.abs(ch.top - line.top) < (line.bottom - line.top) / 2);
			const next = row.find((ch) => ch.mid > x);
			const end = row[row.length - 1];
			return next ? next.at : end ? end.at + 1 : offset;
		},
		async move(to, opts) {
			check();
			const from = { ...pos.current };
			const end = resolve(to);
			const dist = Math.hypot(end.x - from.x, end.y - from.y);
			if (dist < .5) return hover(targetEl(to));
			const dest = chain(targetEl(to));
			hover(chain(hovered.current).find((n) => dest.includes(n)) ?? null);
			const ms = opts?.duration ?? clamp(260 + dist * .9, 300, 650);
			const curve = easeInOutCubic;
			const bow = Math.min(dist * .08, 24);
			const nx = -(end.y - from.y) / dist;
			const ny = (end.x - from.x) / dist;
			await tween(ms, (t) => {
				const e = curve(t);
				const lift = Math.sin(Math.PI * e) * bow;
				const p = opts?.path ? opts.path(e, from, end) : {
					x: from.x + (end.x - from.x) * e + nx * lift,
					y: from.y + (end.y - from.y) * e + ny * lift
				};
				place(p);
				auto(p);
				if (opts?.onMove) (0, import_react_dom.flushSync)(() => opts.onMove(p, from, t));
			});
			check();
			hover(targetEl(to));
		},
		async click(to, opts) {
			check();
			if (to !== void 0) {
				await a.move(to);
				await wait(120);
			}
			check();
			const el = to !== void 0 ? targetEl(to) : hovered.current;
			const cursorEl = cursorRef.current;
			const finger = cursor?.style === "touch";
			const release = own(() => {
				cursorEl?.removeAttribute("data-pressed");
				el?.removeAttribute("data-pressed");
				if (finger) fingerGone(cursorEl);
			});
			try {
				if (finger) {
					cursorEl?.setAttribute("data-touching", "");
					await wait(140);
					check();
				}
				for (let i = 0; i < (opts?.double ? 2 : 1); i++) {
					if (i) await wait(70);
					check();
					cursorEl?.setAttribute("data-pressed", "true");
					if (cursor?.ripple) ripple(pos.current);
					el?.setAttribute("data-pressed", opts?.right ? "right" : "");
					await wait(opts?.double ? 80 : 100);
					check();
					cursorEl?.removeAttribute("data-pressed");
					el?.removeAttribute("data-pressed");
				}
			} finally {
				release();
			}
		},
		async scroll(name, to, opts) {
			check();
			const el = targetEl(name);
			if (!el) return;
			const from = el.scrollTop;
			let end = typeof to === "number" ? to : from;
			if (typeof to === "string") {
				const t = targetEl(to);
				if (t) end = from + (t.getBoundingClientRect().top - el.getBoundingClientRect().top) / drawnScale(rootRef.current, scaleRef.current) - (opts?.offset ?? 0);
			}
			end = clamp(end, 0, el.scrollHeight - el.clientHeight);
			if (cursor) {
				const box = rectOf(rootRef.current, el, scaleRef.current || 1);
				const p = pos.current;
				if (!(p.x >= box.x + 8 && p.x <= box.x + box.width - 8 && p.y >= box.y + 8 && p.y <= box.y + box.height - 8)) {
					await this.move({
						x: box.x + box.width * .6,
						y: box.y + box.height * .55
					});
					await this.wait(120);
				}
			}
			const wrap = el.parentElement?.classList.contains("ss-scroller") ? el.parentElement : null;
			wrap?.setAttribute("data-scrolling", "");
			const release = own(() => wrap?.removeAttribute("data-scrolling"));
			try {
				await tween(opts?.duration ?? clamp(420 + Math.abs(end - from) * 1.2, 500, 1400), (t) => {
					el.scrollTop = from + (end - from) * easeInOutCubic(t);
					el.toggleAttribute("data-scrolled", el.scrollTop > .5);
					thumb(el);
				});
				check();
			} finally {
				release();
			}
			remeasure();
			autoRef.current?.(pos.current);
		},
		async snap(patch, scope) {
			check();
			const el = scope ? rootRef.current?.querySelector(`[data-target="${scope}"]`) : rootRef.current;
			el?.setAttribute("data-instant", "");
			const release = own(() => el?.removeAttribute("data-instant"));
			try {
				a.put(patch);
				await frame();
				await frame();
				check();
			} finally {
				release();
			}
		},
		async key(combo) {
			check();
			const caps = capsOf(combo);
			const id = ++keyId;
			const k = keysRef.current;
			setLastKeys(k.caps.length ? {
				...k,
				show: false,
				down: false
			} : null);
			setKeys({
				id,
				caps,
				show: false,
				down: false
			});
			await frame();
			await frame();
			check();
			setKeys({
				id,
				caps,
				show: true,
				down: false
			});
			await wait(180);
			check();
			setKeys({
				id,
				caps,
				show: true,
				down: true
			});
			await wait(140);
			check();
			setKeys({
				id,
				caps,
				show: true,
				down: false
			});
			wait(600).then(() => {
				if (keyId === id && !signal.aborted) setKeys({
					id,
					caps,
					show: false,
					down: false
				});
			}, (error) => {
				if (!(error instanceof Stopped)) console.error("[stageshow] script error", error);
			});
		},
		async stagger(items, fn, gap = 60) {
			await Promise.all(items.map(async (item, i) => {
				if (i) await wait(gap * i);
				check();
				await fn(item, i);
			}));
		},
		mark(name) {
			if (!signal.aborted) rootRef.current?.setAttribute("data-mark", name);
		},
		async cursor(k) {
			check();
			setKind(k);
			await frame();
		},
		async type(key, text, opts) {
			const interval = opts?.interval ?? 35;
			for (let i = 0; i <= text.length; i++) {
				check();
				setState((s) => ({
					...s,
					[key]: text.slice(0, i)
				}));
				await wait(interval * (.7 + .6 * hash(i)));
			}
		},
		place(to) {
			if (signal.aborted) return;
			const p = resolve(to);
			place(p);
			autoRef.current?.(p);
		},
		async enter(to, opts) {
			check();
			const end = resolve(to);
			const root = rootRef.current;
			const f = {
				x: 0,
				y: 0,
				w: root.offsetWidth,
				h: root.offsetHeight
			};
			const out = 40;
			const gaps = [
				end.x - f.x,
				f.x + f.w - end.x,
				end.y - f.y,
				f.y + f.h - end.y
			];
			const side = gaps.indexOf(Math.min(...gaps));
			const from = side === 0 ? {
				x: f.x - out,
				y: end.y + f.h * .12
			} : side === 1 ? {
				x: f.x + f.w + out * .4,
				y: end.y + f.h * .12
			} : side === 2 ? {
				x: end.x - f.w * .06,
				y: f.y - out
			} : {
				x: end.x + f.w * .06,
				y: f.y + f.h + out * .4
			};
			place(from);
			hover(null);
			await tween(opts?.duration ?? 700, (t) => {
				const e = entering(t);
				const p = {
					x: from.x + (end.x - from.x) * e,
					y: from.y + (end.y - from.y) * e
				};
				place(p);
				auto(p);
			});
			check();
			hover(targetEl(to));
		},
		async drag(to, onMove, opts) {
			check();
			const from = { ...pos.current };
			const end = resolve(to);
			const dist = Math.hypot(end.x - from.x, end.y - from.y);
			hover(null);
			const before = kindRef.current;
			const selects = before === "ibeam" || before === "crosshair";
			const closesHand = !selects && opts?.cursor !== "preserve";
			const finger = cursor?.style === "touch";
			const fingerEase = (t) => {
				const a = .25, k = 1 / (1 - a / 2);
				return t < a ? t * t / (2 * a) * k : (t - a / 2) * k;
			};
			if (finger) {
				cursorRef.current?.setAttribute("data-touching", "");
				await wait(140);
				check();
			}
			const streak = finger ? cursorRef.current?.querySelector(".ss-cursor__streak") ?? null : null;
			const trail = [];
			const drawTrail = (at) => {
				trail.unshift({ ...at });
				if (trail.length > 9) trail.pop();
				const h = trail[trail.length - 1];
				const dx = at.x - h.x, dy = at.y - h.y;
				const len = Math.min(Math.hypot(dx, dy), 100);
				if (!streak) return;
				streak.style.width = `${len}px`;
				streak.style.left = `${-len}px`;
				streak.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
			};
			dragging.current = true;
			const cursorEl = cursorRef.current;
			const release = own(() => {
				dragging.current = false;
				cursorEl?.removeAttribute("data-pressed");
				cursorEl?.removeAttribute("data-swiping");
				if (finger) fingerGone(cursorEl);
			});
			try {
				cursorEl?.setAttribute("data-pressed", "true");
				await wait(finger ? 170 : 60);
				if (finger) {
					if (streak) streak.style.width = "0px";
					cursorEl?.setAttribute("data-swiping", "");
				}
				check();
				if (closesHand && !finger) setKind("grab");
				if (!finger) await wait(70);
				check();
				cursorEl?.removeAttribute("data-pressed");
				const bow = selects ? 0 : Math.min(dist * .06, 18);
				const nx = dist ? -(end.y - from.y) / dist : 0;
				const ny = dist ? (end.x - from.x) / dist : 0;
				const lines = selects && Math.abs(end.y - from.y) > 6;
				if (lines && end.y > from.y && end.x < from.x - 2) warn("a text selection that ends left of where it starts overshoots and shrinks back; select text that starts a line, or fits on one");
				const caretsBefore = carets;
				await tween(finger ? opts?.duration ?? clamp(180 + dist * .5, 240, 300) : opts?.duration ?? clamp(360 + dist * 1.1, 450, 900), (t) => {
					const e = finger ? fingerEase(t) : easeInOutCubic(t);
					const lift = Math.sin(Math.PI * e) * bow;
					const ey = lines ? 1 - (1 - e) * (1 - e) : e;
					const ex = lines ? e * e : e;
					const at = opts?.path?.(e, from, end) ?? {
						x: from.x + (end.x - from.x) * ex + nx * lift,
						y: from.y + (end.y - from.y) * ey + ny * lift
					};
					(0, import_react_dom.flushSync)(() => onMove?.(at, from, t));
					place(at);
					if (finger) drawTrail(at);
				});
				if (selects && onMove && carets === caretsBefore) warn("selection drift: a text selection drag never read a.caret(), so the highlight is not under the I-beam; set it from a.caret(name, at) in onMove");
				check();
				if (closesHand && !finger) setKind(before === "grab" ? "pointer" : before);
			} finally {
				release();
			}
			autoRef.current?.(end);
		},
		layout
	};
	for (const k of Object.keys(a)) {
		const fn = a[k];
		if (typeof fn !== "function") continue;
		a[k] = (...args) => {
			const out = fn.apply(a, args);
			if (out instanceof Promise) out.catch((e) => {
				if (!(e instanceof Stopped)) console.error("[stageshow] script error", e);
			});
			return out;
		};
	}
	return a;
}
function checkSeam(end, initial, at, rest) {
	const changed = Object.keys(initial).filter((k) => JSON.stringify(end[k]) !== JSON.stringify(initial[k]));
	if (changed.length) warn(`loop seam: state still differs from initial at the end of the script (${changed.join(", ")})`);
	if (rest && Math.hypot(at.x - rest.x, at.y - rest.y) > 1) warn("loop seam: cursor does not end where it starts");
}
function MacPointer() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		height: "24",
		width: "24",
		viewBox: "0 0 32 32",
		fill: "none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
			transform: "translate(10 7)",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "m6.148 18.473 1.863-1.003 1.615-.839-2.568-4.816h4.332l-11.379-11.408v16.015l3.316-3.221z",
				fill: "#fff"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "m6.431 17 1.765-.941-2.775-5.202h3.604l-8.025-8.043v11.188l2.53-2.442z",
				fill: "#000"
			})]
		})
	});
}
function MacIbeam() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width: "10",
		height: "16",
		viewBox: "0 0 10 16",
		fill: "none",
		overflow: "visible",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M3 1H7M3 15H7M5 1V15",
			style: { stroke: "var(--ss-cursor-edge, #fff)" },
			strokeWidth: "2.6",
			strokeLinecap: "round"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M3 1H7M3 15H7M5 1V15",
			style: { stroke: "var(--ss-cursor-line, #000)" },
			strokeWidth: "1",
			strokeLinecap: "round"
		})]
	});
}
function MacCrosshair() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 17 17",
		fill: "none",
		overflow: "visible",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M8.5 0V17M0 8.5H17",
			style: { stroke: "var(--ss-cursor-edge, #fff)" },
			strokeWidth: "2.6"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M8.5 0V17M0 8.5H17",
			style: { stroke: "var(--ss-cursor-line, #000)" },
			strokeWidth: "1"
		})]
	});
}
function MacPointingHand() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width: "26",
		height: "26",
		viewBox: "0 0 32 32",
		fill: "none",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M10.6 6a1.7 1.7 0 0 1 3.4 0v6.6a1.3 1.3 0 0 1 2.6 0v.7a1.3 1.3 0 0 1 2.6 0v.7a1.3 1.3 0 0 1 2.6 0V19c0 3.1-2 5.6-5 5.6h-2.6c-2 0-3.3-.9-4.4-2.4l-3.1-4.1c-.6-.9-.4-2 .5-2.5.8-.4 1.7-.2 2.3.5l1.1 1.4V6Z",
			fill: "#fff",
			stroke: "#000",
			strokeWidth: "1.1",
			strokeLinejoin: "round"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M14 12.6v3.6M16.6 13.3v3M19.2 14v2.6",
			stroke: "#000",
			strokeWidth: "1",
			strokeLinecap: "round"
		})]
	});
}
function MacOpenHand() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		width: "26",
		height: "26",
		viewBox: "0 0 32 32",
		fill: "none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
			transform: "translate(7 6)",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "m4.5557 8.5742c-.098-.375-.196-.847-.406-1.552-.167-.557-.342-.859-.47-1.233-.155-.455-.303-.721-.496-1.181-.139-.329-.364-1.048-.457-1.44-.119-.509.033-.924.244-1.206.253-.339.962-.49 1.357-.351.371.13.744.512.916.788.288.46.357.632.717 1.542.393.992.564 1.918.611 2.231l.085.452c-.001-.04-.043-1.122-.044-1.162-.035-1.029-.06-1.823-.038-2.939.002-.126.064-.587.084-.715.078-.5.305-.8.673-.979.412-.201.926-.215 1.401-.017.423.173.626.55.687 1.022.014.109.094.987.093 1.107-.013 1.025.006 1.641.015 2.174.004.231.003 1.625.017 1.469.061-.656.094-3.189.344-3.942.144-.433.405-.746.794-.929.431-.203 1.113-.07 1.404.243.285.305.446.692.482 1.153.032.405-.019.897-.02 1.245 0 .867-.021 1.324-.037 2.121-.001.038-.015.298.023.182.094-.28.188-.542.266-.745.049-.125.241-.614.359-.859.114-.234.211-.369.415-.688.2-.313.415-.448.668-.561.54-.235 1.109.112 1.301.591.086.215.009.713-.028 1.105-.061.647-.254 1.306-.352 1.648-.128.447-.274 1.235-.34 1.601-.072.394-.234 1.382-.359 1.82-.086.301-.371.978-.652 1.384 0 0-1.074 1.25-1.192 1.812-.117.563-.078.567-.101.965-.024.399.121.923.121.923s-.802.104-1.234.034c-.391-.062-.875-.841-1-1.078-.172-.328-.539-.265-.682-.023-.225.383-.709 1.07-1.051 1.113-.668.084-2.054.03-3.139.02 0 0 .185-1.011-.227-1.358-.305-.26-.83-.784-1.144-1.06l-.832-.921c-.284-.36-.629-1.093-1.243-1.985-.348-.504-1.027-1.085-1.284-1.579-.223-.425-.331-.954-.19-1.325.225-.594.675-.897 1.362-.832.519.05.848.206 1.238.537.225.19.573.534.75.748.163.195.203.276.377.509.23.307.302.459.214.121",
				fill: "#fff"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				stroke: "#000",
				strokeLinecap: "round",
				strokeWidth: ".75",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "m4.5557 8.5742c-.098-.375-.196-.847-.406-1.552-.167-.557-.342-.859-.47-1.233-.155-.455-.303-.721-.496-1.181-.139-.329-.364-1.048-.457-1.44-.119-.509.033-.924.244-1.206.253-.339.962-.49 1.357-.351.371.13.744.512.916.788.288.46.357.632.717 1.542.393.992.564 1.918.611 2.231l.085.452c-.001-.04-.043-1.122-.044-1.162-.035-1.029-.06-1.823-.038-2.939.002-.126.064-.587.084-.715.078-.5.305-.8.673-.979.412-.201.926-.215 1.401-.017.423.173.626.55.687 1.022.014.109.094.987.093 1.107-.013 1.025.006 1.641.015 2.174.004.231.003 1.625.017 1.469.061-.656.094-3.189.344-3.942.144-.433.405-.746.794-.929.431-.203 1.113-.07 1.404.243.285.305.446.692.482 1.153.032.405-.019.897-.02 1.245 0 .867-.021 1.324-.037 2.121-.001.038-.015.298.023.182.094-.28.188-.542.266-.745.049-.125.241-.614.359-.859.114-.234.211-.369.415-.688.2-.313.415-.448.668-.561.54-.235 1.109.112 1.301.591.086.215.009.713-.028 1.105-.061.647-.254 1.306-.352 1.648-.128.447-.274 1.235-.34 1.601-.072.394-.234 1.382-.359 1.82-.086.301-.371.978-.652 1.384 0 0-1.074 1.25-1.192 1.812-.117.563-.078.567-.101.965-.024.399.121.923.121.923s-.802.104-1.234.034c-.391-.062-.875-.841-1-1.078-.172-.328-.539-.265-.682-.023-.225.383-.709 1.07-1.051 1.113-.668.084-2.054.03-3.139.02 0 0 .185-1.011-.227-1.358-.305-.26-.83-.784-1.144-1.06l-.832-.921c-.284-.36-.629-1.093-1.243-1.985-.348-.504-1.027-1.085-1.284-1.579-.223-.425-.331-.954-.19-1.325.225-.594.675-.897 1.362-.832.519.05.848.206 1.238.537.225.19.573.534.75.748.163.195.203.276.377.509.23.307.302.459.214.121",
						strokeLinejoin: "round"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m11.566 12.734v-3.459" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m9.551 12.746-.016-3.473" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m7.555 9.305.021 3.426" })
				]
			})]
		})
	});
}
function MacGrab() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		width: "30",
		height: "30",
		viewBox: "0 0 32 32",
		fill: "none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
			transform: "translate(8 9)",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "m3.44281398 1.68449726c-.74326136.27630142-1.05584685.8131257-1.07636853 1.38003696-.01344897.37336893.06665513.72649286.23114214 1.18694303-.02596219-.07267623.09676488.29282004.12116236.37362273.05052942.16918921-.4865367-.05865774-.81377307.00741883-.36363321.07113868-.84783757.38332307-1.10006887.79754775-.29643467.48542737-.3109609 1.04368567-.08235979 2.04824266.12491868.54736183.36572145 1.00836814.71076689 1.44594879.15329951.1944118.5713628.64726015.60307236.6875974l.84854343.94062339c.15080214.1358526.25794954.2361946.57590427.5380259.3147558.2987762.4647038.4380078.60308951.555976.05846214.0492474.10784267.1797116.12740685.3736249.01609788.1595565.01049553.3375341-.0090192.5090254-.00674888.0593077-.01325791.1020883-.01698742.1224696-.04189161.228932.13269563.4403386.36541902.4424835.21585671.0019894.38528595.0046546.82216479.0123538.09483476.0016698.09483476.0016698.18993053.0033129 1.16876447.0200186 1.75308289.0147904 2.17807912-.0385723.45429894-.0572869.92650915-.6110188 1.32698393-1.2957591.34289141.6108338.81859723 1.2057867 1.2995685 1.2820532.1510118.0244148.3353555.0322555.548787.0275887.1606725-.0035131.3307029-.0140241.5021961-.0293376.1276907-.0114022.2293359-.0228648.29003-.0307451.2258836-.0293282.373669-.251611.3133108-.4712481-.0130351-.0474332-.0339838-.1345011-.0551094-.2441635-.0245945-.1276687-.0423383-.2523857-.0503381-.365988-.0050217-.0713101-.0059948-.1359317-.0027687-.1918983.0059157-.0980798.0077938-.1530073.0108033-.281125.0010795-.0448938.0010795-.0448938.0024606-.0845172.0054208-.1364475.0233824-.2649146.0815132-.544638.0250088-.1201275.1473169-.352189.3398902-.639435.0571394-.0852302.1195783-.1742239.1864664-.26609712.1272143-.17473362.2641361-.35131772.4011075-.52030772.082051-.10123129.145482-.17695689.1808122-.21807676.2967593-.42378347.612817-1.11823437.7291396-1.52536348.1117407-.39153936.202351-1.12501196.254373-1.81690429.029923-.39968605.0410555-.72381216.0410555-1.23011613.0000742-.09758414.0000742-.09758414.0002975-.17670236.0003569-.11115478.0003569-.11115478.000115-.20711835-.0008934-.15683883-.0055282-.31323355-.0207085-.69507578-.0313109-.81293139-.4771727-1.33911388-1.1344906-1.44058831-.559108-.08631314-1.0586051.08188477-1.2779293.31625977-.0755526.08073733.0036753-.2781823-.2159489-.62316278-.1644465-.25841586-.593184-.58905957-.9209287-.65355552-.335487-.06535532-.73539548-.05811715-1.1017193.00667481-.32093157.05742909-.68608434.33741751-.87176225.64688068-.12411885.20686477.03884667-.00592296-.09368743-.23401341-.18231052-.31422641-.60754287-.59486422-1.01411454-.67799709-.34643562-.07139428-.74182572-.04452925-1.09945614.0633873-.43336319.1291117-1.01795827.61460976-.94899189 1.15552627-.34375-.54091651-1.25026717-.691379-1.97906097-.42111797z",
				fill: "#000"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "m7.31951013 1.62138197c.20710357.04234751.44724204.20083012.51632974.31990811.08404358.1446387.15562749.36413806.21048667.6366124.02933373.14569467.12179446 1.2125285.29383112 1.32370243.41279229.04533731.41279229.04533731.52658055-.12364345.03545705-.07383858.03545705-.07383858.04226523-.1029106.01416796-.06009544.02463332-.12677987.0351322-.21754028l.00854738-.07915386.00047673-.00942804.00327525-.03167185c.01085148-.11424313.04184125-.4312127.05388392-.53034902.03788792-.31189663.08766449-.52757784.13944093-.6138719.0713024-.11883734.31942298-.28274442.43149612-.30279961.2804398-.04960082.58940103-.05519288.82623993-.00905543.1084394.02134018.3709471.22378689.432331.32024744.1291079.20279957.2524316.84889766.3225486 1.4970065-.0102194.04624251-.0102194.04624251.1640069.28984194.5843296-.06677889.5843296-.06677889.5703629-.17490247.0159511-.03856429.0284824-.08294031.045969-.15118961.0423876-.16089067.0697594-.25204451.111066-.35549917.0288558-.07227096.0592914-.13391873.0904889-.18278042.1209187-.19031132.4335712-.319392.7077174-.27707028.2943447.04543991.4816904.26653537.4994912.72869815.0148821.37434892.0193146.5239164.0201469.6700184l-.0004247.37954865c0 .48831141-.0104951.79388164-.0389535 1.17400348-.0480918.63962116-.1348512 1.34192123-.227649 1.66708484-.0946325.33121345-.3766371.95084197-.6003915 1.27298482-.0161892.01580846-.0841508.09694273-.1710333.20413492-.1445842.17838247-.2892181.36491271-.4247891.5511244-.0723398.09936149-.1402862.19620479-.2030964.2898938-.2440054.36396314-.400553.66098894-.4512157.90434304-.0659304.3172546-.0893838.4850003-.0966379.6675968-.0017072.0490782-.0017072.0490782-.002845.096677-.0028064.119476-.004437.1671639-.0097087.2545848-.0052654.091322-.0038193.187354.00332.2887353.0103318.1467182.1058713.3478531.1058713.3478531s-.2321503-.0119819-.3742084-.0088758c-.1718098.0037567-.3147843-.0023244-.4138162-.0183342-.1440353-.0228411-.53014068-.5057331-.7278511-.8821737-.30227042-.5764228-1.03604858-.5484427-1.33684295-.0394061-.26854779.4591613-.65918083.9172326-.7740684.9317199-.37404082.0469647-.94643778.0520862-2.07160079.0328144-.09480875-.0016381-.46003446-.0128683-.64600494-.0157445-.18597048-.0028763.05008807-.1790283.02786486-.399297-.03726222-.36933-.15125405-.6704984-.38877094-.8705429-.12241569-.1043631-.26774964-.2393104-.56509654-.5215613-.33323493-.3163366-.44236499-.4185353-.57290215-.533275l-.80130455-.89071892c-.03955779-.05174211-.45812831-.5051399-.5872217-.6688539-.28069963-.35597842-.47062947-.71959073-.56844755-1.14820437-.18921973-.83150113-.1793328-1.21146622-.00855589-1.49112273.13743587-.2257023.43815377-.4195862.60596039-.45241793.17165981-.03465512.55153059-.01648617.62179422.02229321.09902279.05401056.13357243.07300285.16379074.09097645.03572494.02124891.05965747.03799198.08182912.05708809.03426437.02951139.07235014.07170412.12420211.14044502.03611591.04821025.07806642.1053997.1423779.19304882.06054643.0816627.09183576.12069421.13369221.1590035.28038907.25662728.68391532.03238058.65052057-.32606956-.00567036-.06086415-.02203766-.12694598-.05458621-.23708502-.04356824-.15021272.00433013-.05284275-.26002629-.56642281-.08720664-.16942124-.13955864-.28835362-.17428227-.4046158l-.03412852-.10219113c-.03838756-.11059767-.09558223-.26854489-.12612861-.35199347l-.02009957-.05467087.002.008-.05974804-.17751191c-.09232236-.28807194-.13413567-.51358087-.12645475-.72681781.01040781-.28751553.16037753-.54506871.58790983-.70400047.40142488-.1488616 1.07786076.00117106 1.20581167.27856864.04319814.09369738.08927466.21199471.13900415.35457792l.03930997.11680217c.05539717.16759437.13470873.41493582.13860471.42816881.02724222.08344874.0471839.13860719.06943813.18441246.00217869.06301886.00217869.06301886.35429398.23177937.41699479-.29154152.41699479-.29154152.38019201-.37525838.00571063-.08773482.00758408-.17356287.00965287-.37317647.00242546-.23402898.00423842-.33154773.00994479-.45966208.01316411-.29554918.0437926-.51142116.09291227-.63864415.09160418-.23801371.25279279-.40993649.4432431-.46667832.24458613-.07380253.51465245-.09215236.73323569-.04710649zm1.21356228 4.27672201c-.20710459.00095412-.37422255.16961903-.37326843.37672361l.016 3.473c.00095412.20710459.16961903.37422251.37672361.37326841.20710459-.0009541.37422255-.16961901.37326843-.37672359l-.016-3.473c-.00095412-.20710459-.16961903-.37422255-.37672361-.37326843zm2.03332759.00229602c-.2071068 0-.375.16789322-.375.375v3.459c0 .20710678.1678932.375.375.375s.375-.16789322.375-.375v-3.459c0-.20710678-.1678932-.375-.375-.375zm-4.01399856.02930704c-.20710289.00126946-.37396385.17018863-.3726944.37729152l.021 3.426c.00126946.20710289.17018863.37396384.37729152.37269444.20710289-.0012695.37396385-.17018867.3726944-.37729156l-.021-3.426c-.00126946-.20710289-.17018863-.37396385-.37729152-.3726944z",
				fill: "#fff"
			})]
		})
	});
}
function MacWait() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 20 20",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "10",
			cy: "10",
			r: "8",
			stroke: "rgba(0,0,0,0.15)",
			strokeWidth: "2"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M10 2A8 8 0 0 1 18 10",
			stroke: "black",
			strokeWidth: "2",
			strokeLinecap: "round"
		})]
	});
}
var RESIZE_TIP = "M0-8.4 2.55-3.65H-2.55ZM0 8.4 2.55 3.65H-2.55Z";
function MacResize({ turn }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		width: "21",
		height: "21",
		viewBox: "-14 -14 28 28",
		overflow: "visible",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
			transform: `rotate(${turn})`,
			strokeLinejoin: "round",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: RESIZE_TIP,
				style: {
					fill: "var(--ss-cursor-edge, #fff)",
					stroke: "var(--ss-cursor-edge, #fff)"
				},
				strokeWidth: "3.2"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: RESIZE_TIP,
				style: {
					fill: "var(--ss-cursor-line, #000)",
					stroke: "var(--ss-cursor-line, #000)"
				},
				strokeWidth: "1.2"
			})]
		})
	});
}
var MacResizeNS = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacResize, { turn: 0 });
var MacResizeEW = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacResize, { turn: 90 });
var MacResizeNWSE = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacResize, { turn: -45 });
var MacResizeNESW = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacResize, { turn: 45 });
var GLYPHS = {
	pointer: MacPointer,
	ibeam: MacIbeam,
	crosshair: MacCrosshair,
	hand: MacPointingHand,
	open: MacOpenHand,
	grab: MacGrab,
	wait: MacWait,
	"resize-ns": MacResizeNS,
	"resize-ew": MacResizeEW,
	"resize-nwse": MacResizeNWSE,
	"resize-nesw": MacResizeNESW
};
var HOTSPOT = {
	pointer: {
		x: 7.5,
		y: 5.25
	},
	ibeam: {
		x: 5,
		y: 8
	},
	crosshair: {
		x: 8.5,
		y: 8.5
	},
	hand: {
		x: 9.75,
		y: 3.25
	},
	open: {
		x: 11.7,
		y: 10.4
	},
	grab: {
		x: 12,
		y: 12
	},
	wait: {
		x: 8,
		y: 8
	},
	"resize-ns": {
		x: 10.5,
		y: 10.5
	},
	"resize-ew": {
		x: 10.5,
		y: 10.5
	},
	"resize-nwse": {
		x: 10.5,
		y: 10.5
	},
	"resize-nesw": {
		x: 10.5,
		y: 10.5
	}
};
var ARROW_HOTSPOT = {
	x: 4,
	y: 3
};
function SolidArrow() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		width: "22",
		height: "22",
		viewBox: "0 0 22 22",
		className: "ss-cursor__arrow",
		"aria-hidden": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 3 18.5 9.6 11.8 11.8 9.6 18.5Z" })
	});
}
/** The cursor element. The stage moves it (a transform on cursorRef) and marks it pressed or idle. */
function Cursor({ cursorRef, style = "real", kind }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: cursorRef,
		className: "ss-cursor",
		"data-style": style,
		"data-kind": kind,
		"aria-hidden": true,
		children: [style === "touch" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-cursor__streak" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ss-cursor__press",
			children: [(style === "circle" || style === "touch") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-cursor__dot" }), style !== "circle" && style !== "touch" && Object.keys(GLYPHS).map((k) => {
				const arrow = style === "arrow";
				if (arrow && k !== "pointer" && k !== "ibeam") return null;
				const Glyph = arrow && k === "pointer" ? SolidArrow : GLYPHS[k];
				const hot = arrow && k === "pointer" ? ARROW_HOTSPOT : HOTSPOT[k];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ss-cursor__glyph",
					"data-glyph": k,
					"data-active": k === (arrow && kind !== "ibeam" ? "pointer" : kind),
					style: {
						marginLeft: -hot.x,
						marginTop: -hot.y,
						transformOrigin: `${hot.x}px ${hot.y}px`
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {})
				}, k);
			})]
		})]
	});
}
/** A ring that spreads from the click point and fades, drawn under the cursor. */
function ripple(root, at) {
	const r = document.createElement("span");
	r.className = "ss-ripple";
	r.style.left = `${at.x}px`;
	r.style.top = `${at.y}px`;
	root.appendChild(r);
	r.addEventListener("animationend", () => r.remove());
}
var LookContext = (0, import_react.createContext)({
	theme: "light",
	palette: "accent",
	fidelity: "standard",
	layout: "wide"
});
var useLook = () => (0, import_react.useContext)(LookContext);
var StillContext = (0, import_react.createContext)(false);
/** Whether the viewer asked for reduced motion. A stage shows its still; parts skip their tweens. */
function useReducedMotion() {
	const still = (0, import_react.useContext)(StillContext);
	const [reduced, setReduced] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		const update = () => setReduced(mq.matches);
		update();
		mq.addEventListener("change", update);
		return () => mq.removeEventListener("change", update);
	}, []);
	return still || reduced;
}
/**
* The clock the kit and its scenes read. Each call goes to the page's global
* at call time, so under a recorder it is the virtual clock and otherwise
* the real one.
*/
var clock = {
	now: () => performance.now(),
	raf: (fn) => requestAnimationFrame(fn),
	cancelRaf: (id) => cancelAnimationFrame(id),
	layoutRaf: (fn) => clock.recording?.requestLayoutFrame(fn) ?? requestAnimationFrame(fn),
	cancelLayoutRaf: (id) => {
		const recording = clock.recording;
		if (recording) recording.cancelLayoutFrame(id);
		else cancelAnimationFrame(id);
	},
	timeout: (fn, ms) => window.setTimeout(fn, ms),
	clearTimeout: (id) => window.clearTimeout(id),
	/** The recorder's control while one drives the page, else null. */
	get recording() {
		return typeof window === "undefined" ? null : window.__stageshow?.clock ?? null;
	}
};
var NONE = {};
function Stage({ width, height, initial = NONE, script, poster, cursor, hover, play: playProp = "loop", compact, keys: keysAt = "bottom", palette = "accent", greys, fidelity = "standard", specimen, unframed, speed: speedProp = 1, accent, tokens, ground, fill: fillProp = false, theme: themeProp = "light", className, children }) {
	const play = playProp === "hover" && typeof window !== "undefined" && window.matchMedia("(hover: none)").matches ? "once" : playProp;
	const [layout, setLayout] = (0, import_react.useState)("wide");
	const layoutRef = (0, import_react.useRef)(layout);
	layoutRef.current = layout;
	const restAt = () => {
		const at = cursor.at;
		return typeof at === "object" && "wide" in at ? at[layoutRef.current] : at;
	};
	const [grows, setGrows] = (0, import_react.useState)(false);
	const designW = layout === "compact" && compact ? compact.width : width;
	const designH = layout === "compact" && compact ? compact.height : height;
	const fitRef = (0, import_react.useRef)(null);
	const rootRef = (0, import_react.useRef)(null);
	const cursorRef = (0, import_react.useRef)(null);
	const reduced = useReducedMotion();
	const still = !script || reduced;
	const [state, setState] = (0, import_react.useState)(() => still && poster ? poster : initial);
	const stateRef = (0, import_react.useRef)(state);
	stateRef.current = state;
	const [scale, setScale] = (0, import_react.useState)(1);
	const scaleRef = (0, import_react.useRef)(1);
	scaleRef.current = scale;
	const film = typeof window === "undefined" ? {} : window.__stageshow ?? {};
	const speed = speedProp / (film.slow ?? 1);
	const theme = film.theme ?? themeProp;
	const [kind, setKind] = (0, import_react.useState)(cursor?.kind ?? "pointer");
	const ripple$1 = (at) => {
		const root = rootRef.current;
		if (!root || reduced) return;
		ripple(root, at);
	};
	const kindRef = (0, import_react.useRef)(kind);
	kindRef.current = kind;
	const [keys, setKeys] = (0, import_react.useState)({
		id: 0,
		caps: [],
		show: false,
		down: false
	});
	const [lastKeys, setLastKeys] = (0, import_react.useState)(null);
	const keysRef = (0, import_react.useRef)(keys);
	keysRef.current = keys;
	const pos = (0, import_react.useRef)({
		x: 0,
		y: 0
	});
	const autoRef = (0, import_react.useRef)(null);
	const [inset, setInset] = (0, import_react.useState)(0);
	const autoUsed = (0, import_react.useRef)(false);
	const dragging = (0, import_react.useRef)(false);
	const hovered = (0, import_react.useRef)(null);
	(0, import_react.useLayoutEffect)(() => {
		const fit = fitRef.current;
		if (!fit) return;
		const measure = () => {
			const w = fit.clientWidth;
			const wide = !!fit.parentElement?.closest("[data-ss-wide]");
			const next = compact && !wide && w < compact.below ? "compact" : "wide";
			setLayout(next);
			const grow = fillProp || !!fit.parentElement?.closest("[data-ss-fill]");
			setGrows(grow);
			const dw = next === "compact" ? compact.width : width;
			const s = Math.min(grow ? 2 : 1, w / dw);
			setScale(s);
			setInset(Math.max(0, (w - dw * s) / 2));
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(fit);
		const hosts = new MutationObserver(measure);
		for (let host = fit.parentElement; host; host = host.parentElement) hosts.observe(host, {
			attributes: true,
			attributeFilter: ["data-ss-wide", "data-ss-fill"]
		});
		return () => {
			ro.disconnect();
			hosts.disconnect();
		};
	}, [
		width,
		compact?.below,
		compact?.width,
		fillProp
	]);
	const [rects, setRects] = (0, import_react.useState)({});
	const measureAll = (0, import_react.useCallback)(() => {
		const root = rootRef.current;
		if (!root) return {};
		const out = {};
		const targets = root.querySelectorAll("[data-target]");
		if (!targets.length) return out;
		const space = stageSpace(root, scaleRef.current);
		targets.forEach((el) => {
			out[el.dataset["target"]] = targetRectOf(root, el, scaleRef.current, space);
		});
		return out;
	}, []);
	const passes = (0, import_react.useRef)({
		n: 0,
		frame: 0,
		owed: false
	});
	const remeasure = (0, import_react.useCallback)(() => {
		const p = passes.current;
		if (!p.frame) p.frame = clock.layoutRaf(() => {
			p.n = 0;
			p.frame = 0;
			if (!p.owed) return;
			p.owed = false;
			const next = measureAll();
			setRects((prev) => sameRects(prev, next) ? prev : next);
		});
		if (p.n >= 4) {
			p.owed = true;
			return;
		}
		p.n++;
		const next = measureAll();
		setRects((prev) => sameRects(prev, next) ? prev : next);
	}, [measureAll]);
	(0, import_react.useLayoutEffect)(remeasure);
	(0, import_react.useLayoutEffect)(() => () => {
		clock.cancelLayoutRaf(passes.current.frame);
		passes.current = {
			n: 0,
			frame: 0,
			owed: false
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const root = rootRef.current;
		if (!root) return;
		root.addEventListener("transitionend", remeasure);
		root.addEventListener("animationend", remeasure);
		return () => {
			root.removeEventListener("transitionend", remeasure);
			root.removeEventListener("animationend", remeasure);
		};
	}, [remeasure]);
	const rectFor = (0, import_react.useCallback)((name) => rects[name] ?? EMPTY, [rects]);
	const [settling, setSettling] = (0, import_react.useState)(true);
	(0, import_react.useLayoutEffect)(() => {
		setSettling(true);
		let live = true;
		let frame = 0;
		const release = () => {
			frame = clock.layoutRaf(() => {
				frame = clock.layoutRaf(() => live && setSettling(false));
			});
		};
		if (!document.fonts || document.fonts.status === "loaded") release();
		else document.fonts.ready.then(() => live && release());
		return () => {
			live = false;
			clock.cancelLayoutRaf(frame);
		};
	}, [layout]);
	const active = (0, import_react.useRef)(0);
	const loopAt = (0, import_react.useRef)(0);
	const moved = (0, import_react.useRef)(false);
	const firstMove = (0, import_react.useRef)(null);
	const place = (0, import_react.useCallback)((p) => {
		if (loopAt.current && !moved.current && Math.hypot(p.x - pos.current.x, p.y - pos.current.y) > .5) {
			moved.current = true;
			firstMove.current ??= performance.now() - loopAt.current;
		}
		pos.current = p;
		active.current = performance.now();
		const el = cursorRef.current;
		if (!el) return;
		el.style.transform = `translate(${p.x}px, ${p.y}px)`;
		el.removeAttribute("data-idle");
	}, []);
	const resolve = (0, import_react.useCallback)((t) => {
		if (typeof t === "object" && t !== null && "wide" in t) t = layoutRef.current === "compact" ? t.compact : t.wide;
		const name = nameOf(t);
		if (name === null) return t;
		const root = rootRef.current;
		const el = root?.querySelector(`[data-target="${name}"]`);
		if (!root || !el) {
			warn(`no element with data-target="${name}"`);
			return pos.current;
		}
		const r = rectOf(root, el, scaleRef.current);
		const f = typeof t === "string" ? {
			x: .5,
			y: .5
		} : {
			x: t.x ?? .5,
			y: t.y ?? .5
		};
		return {
			x: r.x + r.width * f.x,
			y: r.y + r.height * f.y
		};
	}, []);
	(0, import_react.useLayoutEffect)(() => {
		if (!still || !hover) return;
		const root = rootRef.current;
		hover.forEach((name) => root?.querySelector(`[data-target="${name}"]`)?.setAttribute("data-hover", ""));
	});
	(0, import_react.useLayoutEffect)(() => {
		if (cursor && !loopAt.current) place(resolve(restAt()));
	}, [scale, layout]);
	const glideId = (0, import_react.useRef)(0);
	const resetFrame = (0, import_react.useRef)(0);
	const cancelReset = (0, import_react.useCallback)(() => {
		++glideId.current;
		cancelAnimationFrame(resetFrame.current);
		resetFrame.current = 0;
		rootRef.current?.removeAttribute("data-settling");
	}, []);
	const reset = (0, import_react.useCallback)((glide = false) => {
		cancelReset();
		const id = glideId.current;
		dragging.current = false;
		setState(initial);
		setKind(cursor?.kind ?? "pointer");
		setKeys((k) => ({
			...k,
			show: false,
			down: false
		}));
		setLastKeys(null);
		rootRef.current?.querySelectorAll("[data-hover],[data-pressed]").forEach((el) => {
			el.removeAttribute("data-hover");
			el.removeAttribute("data-pressed");
		});
		rootRef.current?.removeAttribute("data-mark");
		rootRef.current?.querySelectorAll("[data-scrolled]").forEach((el) => {
			el.scrollTop = 0;
			el.removeAttribute("data-scrolled");
			thumb(el);
		});
		rootRef.current?.querySelectorAll("[data-scrolling]").forEach((el) => el.removeAttribute("data-scrolling"));
		cursorRef.current?.removeAttribute("data-pressed");
		hovered.current = null;
		if (!cursor) return;
		if (!glide) {
			resetFrame.current = requestAnimationFrame(() => {
				resetFrame.current = 0;
				place(resolve(restAt()));
				autoRef.current?.(pos.current);
			});
			return;
		}
		const root = rootRef.current;
		root?.setAttribute("data-settling", "");
		resetFrame.current = requestAnimationFrame(() => {
			const from = { ...pos.current };
			const end = resolve(restAt());
			const ms = clamp(320 + Math.hypot(end.x - from.x, end.y - from.y) * .7, 380, 700);
			const t0 = performance.now();
			const step = () => {
				if (glideId.current !== id) return;
				const t = Math.min(1, (performance.now() - t0) / ms);
				const e = easeInOutCubic(t);
				place({
					x: from.x + (end.x - from.x) * e,
					y: from.y + (end.y - from.y) * e
				});
				if (t < 1) resetFrame.current = requestAnimationFrame(step);
				else {
					resetFrame.current = 0;
					root?.removeAttribute("data-settling");
				}
			};
			step();
		});
	}, [layout]);
	const makeAct = (0, import_react.useMemo)(() => (signal) => createAct(signal, {
		rootRef,
		cursorRef,
		pos,
		hovered,
		kindRef,
		keysRef,
		dragging,
		autoUsed,
		autoRef,
		scaleRef,
		speed,
		layout,
		cursor,
		resolve,
		place,
		remeasure,
		ripple: ripple$1,
		setState,
		setKind,
		setKeys,
		setLastKeys
	}), [
		resolve,
		place,
		speed,
		layout
	]);
	(0, import_react.useEffect)(() => {
		const stage = rootRef.current;
		if (still || !script) {
			reset();
			stage.removeAttribute("data-offscreen");
			setState(poster ?? initial);
			return cancelReset;
		}
		reset();
		const root = fitRef.current;
		let ctrl = null;
		let onScreen = false;
		let hovering = false;
		let done = false;
		const idle = cursor?.idle ?? 4e3;
		const LEAD = 1200;
		let idleTimer = 0;
		let revealTimer = 0;
		const watchIdle = () => {
			window.clearInterval(idleTimer);
			if (!cursor || idle === false) return;
			active.current = performance.now();
			idleTimer = window.setInterval(() => {
				const el = cursorRef.current;
				if (!el) return;
				const now = performance.now();
				if (!moved.current) {
					if (firstMove.current === null && now - active.current > LEAD) el.setAttribute("data-idle", "");
					return;
				}
				if (el.hasAttribute("data-pressed") || rootRef.current?.querySelector("[data-hover]")) active.current = now;
				else if (now - active.current > idle) el.setAttribute("data-idle", "");
			}, 150);
		};
		const beginLoop = () => {
			loopAt.current = performance.now();
			moved.current = false;
			window.clearTimeout(revealTimer);
			const el = cursorRef.current;
			const wait = firstMove.current;
			if (idle === false || !el || wait === null || wait <= LEAD) return;
			el.setAttribute("data-idle", "");
			revealTimer = window.setTimeout(() => el.removeAttribute("data-idle"), wait - 400);
		};
		const unwatchIdle = () => {
			window.clearInterval(idleTimer);
			window.clearTimeout(revealTimer);
			loopAt.current = 0;
			cursorRef.current?.removeAttribute("data-idle");
		};
		const finishIdle = () => {
			window.clearInterval(idleTimer);
			window.clearTimeout(revealTimer);
			const el = cursorRef.current;
			const held = () => el?.hasAttribute("data-pressed") || stage.querySelector("[data-hover]");
			if (!cursor || idle === false || !el || el.hasAttribute("data-idle") || held()) return;
			const delay = (moved.current ? idle : LEAD) - (performance.now() - active.current);
			revealTimer = window.setTimeout(() => {
				if (!held()) el.setAttribute("data-idle", "");
			}, Math.max(0, delay));
		};
		const start = () => {
			if (ctrl || done || !onScreen || document.hidden) return;
			if (play === "hover" && !hovering) return;
			cancelReset();
			if (cursor) place(resolve(restAt()));
			ctrl = new AbortController();
			const signal = ctrl.signal;
			watchIdle();
			const act = makeAct(signal);
			(async () => {
				do {
					beginLoop();
					try {
						await script(act);
					} catch (e) {
						if (e instanceof Stopped) return;
						console.error("[stageshow] script error", e);
						ctrl = null;
						unwatchIdle();
						return;
					}
					if (play === "loop" && isDev()) checkSeam(stateRef.current, initial, pos.current, cursor ? resolve(restAt()) : null);
				} while (play === "loop" && !signal.aborted);
				if (play === "once" && !signal.aborted) {
					done = true;
					finishIdle();
				}
			})();
		};
		const stop = (glide = false) => {
			unwatchIdle();
			if (!ctrl) return;
			ctrl.abort();
			ctrl = null;
			if (!done) reset(glide);
		};
		const markOffscreen = () => stage.toggleAttribute("data-offscreen", !onScreen || document.hidden);
		markOffscreen();
		const io = new IntersectionObserver((entries) => {
			const entry = entries[0];
			if (!entry) return;
			onScreen = entry.isIntersecting;
			markOffscreen();
			onScreen ? start() : stop();
		});
		io.observe(root);
		const onVisibility = () => {
			markOffscreen();
			document.hidden ? stop() : start();
		};
		document.addEventListener("visibilitychange", onVisibility);
		const enter = () => {
			hovering = true;
			start();
		};
		const leave = () => {
			hovering = false;
			stop(true);
		};
		if (play === "hover") {
			root.addEventListener("pointerenter", enter);
			root.addEventListener("pointerleave", leave);
		}
		return () => {
			io.disconnect();
			document.removeEventListener("visibilitychange", onVisibility);
			root.removeEventListener("pointerenter", enter);
			root.removeEventListener("pointerleave", leave);
			unwatchIdle();
			ctrl?.abort();
			ctrl = null;
			autoRef.current = null;
			cancelReset();
		};
	}, [
		still,
		script,
		makeAct,
		play,
		layout
	]);
	(0, import_react.useLayoutEffect)(() => {
		if (cursor && !still && !dragging.current) autoRef.current?.(pos.current);
	}, [state]);
	const look = (0, import_react.useMemo)(() => ({
		theme,
		palette,
		fidelity,
		layout
	}), [
		theme,
		palette,
		fidelity,
		layout
	]);
	const showCursor = cursor && (!script || !still || cursor.still);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: fitRef,
		className: `ss-fit${className ? ` ${className}` : ""}`,
		style: {
			maxWidth: grows ? void 0 : width,
			height: designH * scale
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			ref: rootRef,
			className: "ss-stage",
			"data-specimen": specimen || void 0,
			"data-unframed": unframed || void 0,
			"data-still": still || void 0,
			"data-placing": settling || void 0,
			"data-theme": theme,
			"data-palette": palette,
			"data-greys": greys === "cool" ? "cool" : void 0,
			"data-fidelity": fidelity,
			"data-layout": layout,
			style: {
				width: designW,
				height: designH,
				marginLeft: inset || void 0,
				transform: `scale(${scale})`,
				...tokens,
				...accent ? {
					["--ss-accent"]: accent,
					["--ss-accent-2"]: accent,
					["--ss-accent-soft"]: `color-mix(in srgb, ${accent} 14%, transparent)`
				} : null
			},
			children: [
				ground && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ss-ground",
					"aria-hidden": true,
					style: Array.isArray(ground) ? {
						["--ss-orb-1"]: ground[0],
						["--ss-orb-2"]: ground[1],
						...ground[2] ? { ["--ss-orb-3"]: ground[2] } : null
					} : void 0
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StillContext.Provider, {
					value: still,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LookContext.Provider, {
						value: look,
						children: children(state, rectFor, layout)
					})
				}),
				script && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keycaps, {
					rows: [lastKeys, keys],
					at: typeof keysAt === "string" ? keysAt : keysAt[layout]
				}),
				showCursor && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cursor, {
					cursorRef,
					style: cursor.style,
					kind
				})
			]
		})
	});
}
/** The traffic lights. Every chrome puts them in the same spot: centered in the top 38px, 12px in. */
function Lights() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "ss-window__lights",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-window__dot" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-window__dot" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-window__dot" })
		]
	});
}
function Lock() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: "ss-window__lock",
		width: "7",
		height: "8",
		viewBox: "0 0 7 8",
		"aria-hidden": true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M1.5 3.3V2.4a2 2 0 0 1 4 0v.9",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.1"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: "0",
			y: "3.3",
			width: "7",
			height: "4.7",
			rx: "1.2",
			fill: "currentColor"
		})]
	});
}
function Chevron({ back }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		className: "ss-window__chev",
		width: "10",
		height: "10",
		viewBox: "0 0 10 10",
		"aria-hidden": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: back ? "M6.5 1.5 3 5l3.5 3.5" : "M3.5 1.5 7 5 3.5 8.5",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.4",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})
	});
}
/**
* Window chrome. Three kinds, chosen by props:
* - browser (`url`): address bar, optional `nav` arrows and `tabs` strip
* - app (`title`): a plain title bar with a centered title
* - sidebar app (`sidebar`): the sidebar runs to the top and holds the lights; the content column gets its own toolbar
*/
function Window({ url, urlShape, tabs, nav, title, sidebar, sidebarWidth = 180, sidebarStyle, toolbar, lead, body, className, receded, chrome, lights, lightsSize, barSize, children, ...rest }) {
	const cls = `ss-window ss-recede${className ? ` ${className}` : ""}`;
	const large = lightsSize === "large" ? "large" : void 0;
	const tall = barSize === "tall" ? "tall" : void 0;
	if (chrome === "terminal") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: cls,
		"data-chrome": "terminal",
		"data-lights": lights === "grey" ? "grey" : void 0,
		"data-lights-size": large,
		"data-receded": receded || void 0,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ss-window__bar",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lights, {}), title !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ss-term__title",
				children: title
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			...body,
			className: `ss-window__body ss-term${body?.className ? ` ${body.className}` : ""}`,
			children
		})]
	});
	if (chrome === "glass" || chrome === "card" || chrome === "hairline") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: cls,
		"data-chrome": chrome,
		"data-lights": lights === "color" || lights === "white" ? lights : chrome === "glass" ? "grey" : void 0,
		"data-receded": receded || void 0,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ss-window__bar",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lights, {}),
				url !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "ss-window__url",
					children: [chrome === "glass" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ss-window__url-text",
						children: url
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-window__end",
					children: toolbar
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			...body,
			className: `ss-window__body${body?.className ? ` ${body.className}` : ""}`,
			children
		})]
	});
	const address = url !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [nav && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "ss-window__nav",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chevron, { back: true }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chevron, {})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "ss-window__url",
		children: url
	})] });
	if (sidebar !== void 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: cls,
		"data-kind": "sidebar",
		"data-side": sidebarStyle === "floating" ? "floating" : void 0,
		"data-lights": lights === "grey" ? "grey" : void 0,
		"data-lights-size": large,
		"data-bar": tall,
		"data-receded": receded || void 0,
		"data-url-shape": urlShape,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "ss-window__side",
			style: { width: sidebarWidth },
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ss-window__side-top",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lights, {})
			}), sidebar]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ss-window__main",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ss-window__bar",
				children: [
					title !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ss-window__heading",
						children: title
					}),
					lead,
					address,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-window__spacer" }),
					toolbar
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				...body,
				className: `ss-window__body${body?.className ? ` ${body.className}` : ""}`,
				children
			})]
		})]
	});
	if (tabs?.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: cls,
		"data-kind": "tabs",
		"data-lights": lights === "grey" ? "grey" : void 0,
		"data-lights-size": large,
		"data-receded": receded || void 0,
		"data-url-shape": urlShape,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ss-window__tabs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lights, {}), tabs.map((t, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "ss-window__tab",
					"data-active": i === 0 || void 0,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-window__favicon" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ss-window__tab-label",
						children: t
					})]
				}, i))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ss-window__bar",
				children: [address, toolbar]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				...body,
				className: `ss-window__body${body?.className ? ` ${body.className}` : ""}`,
				children
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: cls,
		"data-receded": receded || void 0,
		"data-url-shape": urlShape,
		"data-lights": lights === "grey" ? "grey" : void 0,
		"data-lights-size": large,
		"data-bar": tall,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ss-window__bar",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lights, {}),
				address,
				title !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-window__title",
					"data-toolbar": toolbar ? true : void 0,
					children: title
				}),
				lead,
				url === void 0 && title === void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-window__spacer" }),
				toolbar
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			...body,
			className: `ss-window__body${body?.className ? ` ${body.className}` : ""}`,
			children
		})]
	});
}
var INK = [
	"var(--ss-ink-1)",
	"var(--ss-ink-2)",
	"var(--ss-ink-3)",
	"var(--ss-ink-4)",
	"var(--ss-ink-5)"
];
/** A placeholder: a line of text, a value, an icon slot or a pill. A line
* gives way in a narrow row as text would; where it fits, it is exactly `w`. */
function Bar({ w, h = 6, tone = 3, r = 2, shrink, className, style, ...rest }) {
	const gives = shrink ?? (typeof w === "number" && w > h * 3);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		...rest,
		className: `ss-bar${className ? ` ${className}` : ""}`,
		"data-shrink": gives || void 0,
		style: {
			width: w,
			height: h,
			borderRadius: r,
			background: INK[tone - 1],
			...style
		}
	});
}
/**
* Text that knows the stage's fidelity: real words normally, a bar of about
* the same width in minimal. Write real copy once and every look follows.
*/
function Text({ children, w, h = 6, tone = 3, wrap, filler, className, style, ...rest }) {
	const { fidelity } = useLook();
	if (fidelity === "minimal" || filler && fidelity !== "realistic") {
		const size = typeof style?.fontSize === "number" ? style.fontSize : 11;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
			...rest,
			w: w ?? Math.round(children.length * size * .52),
			h,
			tone,
			className
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		...rest,
		className: `ss-text${className ? ` ${className}` : ""}`,
		"data-wrap": wrap || void 0,
		style,
		children
	});
}
var IPHONE = {
	w: 402,
	h: 874,
	r: 64
};
var CORNER = {
	a: 71,
	n: 2.31
};
var SOFT = {
	w: 393,
	h: 829,
	r: 42
};
var PIXEL = {
	w: 412,
	h: 915,
	r: 38
};
var FRAMES = {
	pro: {
		band: 3,
		glass: 10
	},
	photo: {
		band: 0,
		glass: 16
	},
	bezel: {
		band: 0,
		glass: 12
	},
	soft: {
		band: 0,
		glass: 12.5
	},
	bare: {
		band: 0,
		glass: 0
	},
	silver: {
		band: 4,
		glass: 9
	},
	clay: {
		band: 0,
		glass: 16
	},
	outline: {
		band: 0,
		glass: 8
	},
	android: {
		band: 2,
		glass: 9
	}
};
var BANDS = {
	pro: [
		[13, "band"],
		[10, "var(--ss-phone-rim)"],
		[9.25, "var(--ss-phone-glass)"]
	],
	silver: [[13, "band"], [9, "var(--ss-phone-glass)"]],
	bezel: [[12, "var(--ss-phone-glass)"]],
	clay: [[16, "clay"], [1, "var(--ss-phone-seam)"]]
};
/** A rounded rectangle with continuous (superellipse) corners, as an SVG
* path: corners `a` across with exponent `n` (2 is a circle). */
function superellipsePath(w, h, a, n) {
	const steps = 32;
	const e = 2 / n;
	const pts = [];
	[
		[
			w - a,
			a,
			1,
			-1
		],
		[
			w - a,
			h - a,
			1,
			1
		],
		[
			a,
			h - a,
			-1,
			1
		],
		[
			a,
			a,
			-1,
			-1
		]
	].forEach(([cx, cy, sx, sy], c) => {
		for (let i = 0; i <= steps; i++) {
			const t = i / steps * (Math.PI / 2);
			const u = c % 2 === 0 ? Math.sin(t) : Math.cos(t);
			const v = c % 2 === 0 ? Math.cos(t) : Math.sin(t);
			pts.push(`${(cx + sx * a * Math.pow(u, e)).toFixed(2)} ${(cy + sy * a * Math.pow(v, e)).toFixed(2)}`);
		}
	});
	return `M${pts.join("L")}Z`;
}
function Phone$1({ width, frame: asked = "pro", time = "9:41", island, status, dark, wallpaper, className, style, children, ...rest }) {
	const photoRef = (0, import_react.useRef)(null);
	const [photoOk, setPhotoOk] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		if (asked !== "photo" || !photoRef.current) return;
		const url = getComputedStyle(photoRef.current).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
		if (!url) return void setPhotoOk(false);
		let live = true;
		const img = new Image();
		img.onerror = () => live && setPhotoOk(false);
		img.src = url;
		return () => {
			live = false;
		};
	}, [asked, dark]);
	const frame = asked === "photo" && !photoOk ? "pro" : asked;
	const { band, glass } = FRAMES[frame];
	const { fidelity } = useLook();
	const SCREEN = frame === "android" ? PIXEL : frame === "soft" ? SOFT : IPHONE;
	const edge = band + glass;
	const s = width / (SCREEN.w + edge * 2);
	const pt = (n) => n * s;
	const id = (0, import_react.useId)().replace(/:/g, "");
	const outline = frame !== "android" && frame !== "soft" ? superellipsePath(pt(SCREEN.w), pt(SCREEN.h), pt(CORNER.a), CORNER.n) : null;
	const bands = BANDS[frame];
	const chrome = frame === "pro" || frame === "photo" || frame === "bezel" || frame === "silver" || frame === "android";
	const showIsland = island ?? (chrome && frame !== "photo");
	const showStatus = status ?? chrome;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: `ss-phone${className ? ` ${className}` : ""}`,
		"data-frame": frame,
		"data-dark": dark || void 0,
		style: {
			width,
			height: pt(SCREEN.h + edge * 2),
			padding: pt(band),
			borderRadius: pt(SCREEN.r + edge),
			["--ps"]: `${s}px`,
			...style
		},
		children: [
			(bands || frame === "outline") && outline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				className: "ss-phone__bands",
				width: "100%",
				height: "100%",
				"aria-hidden": true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("linearGradient", {
						id: `${id}-band`,
						x1: "0.2",
						y1: "0",
						x2: "0.8",
						y2: "1",
						children: [
							0,
							.22,
							.48,
							.74,
							1
						].map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: o,
							style: { stopColor: `var(--ss-phone-band-${i + 1})` }
						}, o))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
						id: `${id}-clay`,
						x1: "0",
						y1: "0",
						x2: "0",
						y2: "1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "0",
							style: { stopColor: "var(--ss-phone-clay-top)" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "1",
							style: { stopColor: "var(--ss-phone-clay-bottom)" }
						})]
					}),
					frame === "outline" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mask", {
						id: `${id}-ring`,
						maskUnits: "userSpaceOnUse",
						x: "-50%",
						y: "-50%",
						width: "200%",
						height: "200%",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: outline,
							fill: "none",
							stroke: "#fff",
							strokeWidth: pt(16)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: outline,
							fill: "none",
							stroke: "#000",
							strokeWidth: pt(16) - 2
						})]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
					transform: `translate(${pt(edge)} ${pt(edge)})`,
					strokeLinejoin: "round",
					children: frame === "outline" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: -pt(9),
						y: -pt(9),
						width: pt(SCREEN.w + 18),
						height: pt(SCREEN.h + 18),
						mask: `url(#${id}-ring)`,
						style: { fill: "var(--ss-phone-line)" }
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: outline,
						fill: "none",
						strokeWidth: "2",
						style: { stroke: "var(--ss-line, rgba(0, 0, 0, 0.06))" }
					})] }) : bands.map(([d, paint]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: outline,
						fill: "none",
						strokeWidth: pt(d * 2),
						stroke: paint === "band" || paint === "clay" ? `url(#${id}-${paint})` : void 0,
						style: paint === "band" || paint === "clay" ? void 0 : { stroke: paint }
					}, d))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ss-phone__glass",
				style: {
					padding: pt(glass),
					borderRadius: pt(SCREEN.r + glass)
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ss-phone__window",
					style: {
						width: pt(SCREEN.w),
						height: pt(SCREEN.h),
						borderRadius: outline ? void 0 : pt(SCREEN.r),
						clipPath: outline ? `path('${outline}')` : void 0
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ss-phone__screen",
						style: {
							width: SCREEN.w,
							height: SCREEN.h,
							transform: `scale(${s})`,
							["--ss-screen-r"]: `${SCREEN.r}px`,
							...wallpaper ? { background: wallpaper } : null
						},
						children: [
							showStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ss-phone__status",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ss-phone__time",
									children: fidelity === "minimal" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-phone__time-bar" }) : time
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "ss-phone__glyphs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Signal, {}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi$1, {}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Battery, {})
									]
								})]
							}),
							showIsland && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-phone__island" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "ss-phone__content",
								"data-status": showStatus || void 0,
								children
							}),
							chrome && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ss-phone__home" })
						]
					})
				})
			}),
			frame === "photo" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				ref: photoRef,
				className: "ss-phone__photo",
				style: {
					left: pt(-8),
					top: pt(-7),
					width: pt(450),
					height: pt(920)
				}
			})
		]
	});
}
/** The default lock screen wallpaper: a soft blue to lilac gradient with a
* faint light at the top, after the iPhone's own defaults. Quiet enough to
* sit behind any demo; white type and frosted banners read on it. */
var WALLPAPER = "radial-gradient(120% 70% at 25% 0%, rgba(255, 255, 255, 0.3), transparent 65%), linear-gradient(172deg, #8ea9d6 0%, #9aa1d4 50%, #aca3cf 100%)";
/** The iOS lock screen: date, large clock, notifications stacked at the bottom. Put it inside a Phone with `dark` and a `wallpaper`. */
function LockScreen({ date = "Tuesday, October 21", time = "9:41", controls = true, stack = "bottom", size = "full", clock = true, className, children, ...rest }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: `ss-lock${className ? ` ${className}` : ""}`,
		"data-size": size,
		"data-clock": clock ? void 0 : "off",
		children: [
			clock && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ss-lock__date",
				children: date
			}),
			clock && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ss-lock__clock",
				children: time
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ss-lock__stack",
				"data-at": stack,
				children
			}),
			controls && size === "full" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ss-lock__controls",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-lock__control",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
						viewBox: "0 0 24 24",
						width: "22",
						height: "22",
						"aria-hidden": true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							fill: "currentColor",
							fillRule: "evenodd",
							d: "M7.6 1.6h8.8a1.6 1.6 0 0 1 1.6 1.6v1.9H6V3.2a1.6 1.6 0 0 1 1.6-1.6ZM6 6h12l-2.6 4v10.4a2 2 0 0 1-2 2h-2.8a2 2 0 0 1-2-2V10ZM10.6 14a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0Z"
						})
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-lock__control",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
						viewBox: "0 0 24 24",
						width: "24",
						height: "24",
						"aria-hidden": true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							fill: "currentColor",
							fillRule: "evenodd",
							d: "M4.6 6.6h3.3l1.2-1.8a1.3 1.3 0 0 1 1.1-.6h3.6a1.3 1.3 0 0 1 1.1.6l1.2 1.8h3.3A2.6 2.6 0 0 1 22 9.2v8.6a2.6 2.6 0 0 1-2.6 2.6H4.6A2.6 2.6 0 0 1 2 17.8V9.2a2.6 2.6 0 0 1 2.6-2.6ZM7.5 13.4a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0ZM9 13.4a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z"
						})
					})
				})]
			})
		]
	});
}
/**
* An iOS notification banner, in points. Place it inside a Phone (or a
* LockScreen). The body wraps to three lines, as iOS shows it. It is native
* width, the screen minus 18pt each side, and nothing narrows it: a phone
* cropped at a side is composed so the banner shows whole.
*/
function Notification({ icon, title, body, time = "now", banner, className, ...rest }) {
	const el = (0, import_react.useRef)(null);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		ref: el,
		className: `ss-notification${className ? ` ${className}` : ""}`,
		"data-banner": banner || void 0,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ss-notification__icon",
			children: icon
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "ss-notification__text",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "ss-notification__head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-notification__title",
					children: title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-notification__time",
					children: time
				})]
			}), body && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ss-notification__body",
				children: body
			})]
		})]
	});
}
function Signal() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 20.33 13.67",
		width: "20.33",
		height: "13.67",
		className: "ss-phone__glyph ss-phone__signal",
		children: [
			6.33,
			8.67,
			11,
			13.67
		].map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: i * 5.667,
			y: 13.67 - h,
			width: 3.333,
			height: h,
			rx: 1.667,
			fill: "currentColor"
		}, i))
	});
}
function Wifi$1() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 19.33 14.33",
		width: "19.33",
		height: "14.33",
		className: "ss-phone__glyph ss-phone__wifi",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			fillRule: "evenodd",
			fill: "currentColor",
			d: "M0.415933 5.54283C0.902185 6.04412 1.66017 5.95818 2.27513 5.41393C4.30595 3.58064 6.83731 2.63535 9.66901 2.63535C12.5007 2.63535 15.0464 3.60928 17.0629 5.41393C17.6636 5.97251 18.4215 6.0298 18.9221 5.54283C19.4226 5.02722 19.4942 4.2538 18.9793 3.70954C16.8341 1.51819 13.3302 0 9.66901 0C6.00783 0 2.48965 1.53251 0.358727 3.72387C-0.156127 4.2538 -0.0989213 5.02722 0.415933 5.55715L0.415933 5.54283ZM3.94841 9.13779C4.50617 9.68205 5.22124 9.62476 5.85051 9.10915C6.88022 8.29276 8.25316 7.73418 9.66901 7.7485C11.0706 7.7485 12.4435 8.29276 13.4875 9.12347C14.1168 9.63908 14.8605 9.66773 15.4039 9.12347C15.9331 8.57921 16.0189 7.7485 15.4611 7.23289C14.0739 5.98683 11.9859 5.11315 9.68332 5.11315C7.38077 5.11315 5.27845 5.98683 3.9055 7.23289C3.41925 7.69121 3.31914 8.47896 3.96271 9.13779L3.94841 9.13779ZM8.72511 13.8929C9.34008 14.4801 9.98365 14.4801 10.5986 13.8929L11.757 12.7757C12.372 12.1742 12.5007 11.4151 11.7999 10.8995C11.2136 10.4841 10.4699 10.212 9.66901 10.212C8.86813 10.212 8.11015 10.4841 7.53809 10.9138C6.83731 11.4151 6.98033 12.1885 7.59529 12.7757L8.73942 13.8929L8.72511 13.8929Z"
		})
	});
}
function Battery() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 29.33 13.67",
		width: "29.33",
		height: "13.67",
		className: "ss-phone__glyph ss-phone__battery",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			fill: "currentColor",
			d: "M0 6.4C0 4.15979 0 3.03969 0.435974 2.18404C0.819467 1.43139 1.43139 0.819467 2.18404 0.435974C3.03969 0 4.15979 0 6.4 0L19.933 0C22.1732 0 23.2933 0 24.149 0.435974C24.9016 0.819467 25.5135 1.43139 25.897 2.18404C26.333 3.03969 26.333 4.15979 26.333 6.4L26.333 7.26666C26.333 9.50687 26.333 10.627 25.897 11.4826C25.5135 12.2353 24.9016 12.8472 24.149 13.2307C23.2933 13.6667 22.1732 13.6667 19.933 13.6667L6.4 13.6667C4.15979 13.6667 3.03969 13.6667 2.18404 13.2307C1.43139 12.8472 0.819467 12.2353 0.435974 11.4826C0 10.627 0 9.50687 0 7.26666L0 6.4Z"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			fillRule: "evenodd",
			fill: "currentColor",
			transform: "translate(27.33 4.33)",
			d: "M0 0L0 5C0.601505 4.8625 2 3.75 2 2.5C2 1.25 0.601505 0.1375 0 0Z"
		})]
	});
}
/**
* Text that rolls when it changes. Only the part that differs moves: in
* "$0.01 per 1,000" to "$0.0098 per 1,000", "$0.0" and " per 1,000" hold still
* while the old digits slide up and out and the new ones rise in one by one.
* Words move whole: "Checking calendars" to "Everyone can make it" rolls word
* by word, and a change never splits a word.
* The changing part eases to its new width, so the text after it moves with it.
* For prices, counts in words, statuses and labels.
*/
function Roll({ delay = 0, children, ...rest }) {
	const reduced = useReducedMotion();
	const [held, setHeld] = (0, import_react.useState)(children);
	(0, import_react.useEffect)(() => {
		if (!delay || reduced) return setHeld(children);
		const id = setTimeout(() => setHeld(children), delay);
		return () => clearTimeout(id);
	}, [
		children,
		delay,
		reduced
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RollNow, {
		...rest,
		children: delay && !reduced ? held : children
	});
}
function RollNow({ children, stagger = 45, variant = "roll", align, className, style }) {
	const reduced = useReducedMotion();
	const [view, setView] = (0, import_react.useState)({
		text: children,
		head: 0,
		tail: 0,
		old: "",
		key: 0,
		numeric: true
	});
	const mid = (0, import_react.useRef)(null);
	const root = (0, import_react.useRef)(null);
	const fromWidth = (0, import_react.useRef)(null);
	const rootWidth = () => {
		if (!root.current || !mid.current) return 0;
		const height = parseFloat(getComputedStyle(mid.current).height);
		const scale = height > 0 ? mid.current.getBoundingClientRect().height / height : 1;
		return root.current.getBoundingClientRect().width / (scale || 1);
	};
	const [side, setSide] = (0, import_react.useState)(align ?? "start");
	(0, import_react.useLayoutEffect)(() => {
		if (align) return setSide(align);
		const el = root.current;
		if (!el?.parentElement) return;
		let box = el;
		while (box.parentElement && box.parentElement.childElementCount === 1 && Math.abs(box.parentElement.getBoundingClientRect().width - box.getBoundingClientRect().width) < 1) box = box.parentElement;
		const parent = box.parentElement;
		if (!parent) return;
		const p = getComputedStyle(parent);
		const flex = /flex/.test(p.display) && p.flexDirection.startsWith("row");
		const pushed = () => {
			const prev = box.previousElementSibling;
			const r = box.getBoundingClientRect();
			const pr = parent.getBoundingClientRect();
			const flush = Math.abs(pr.right - parseFloat(p.paddingRight) - parseFloat(p.borderRightWidth) - r.right) < 1;
			const slack = prev ? r.left - prev.getBoundingClientRect().right - (parseFloat(p.columnGap) || 0) : 0;
			return flush && slack > 1;
		};
		const end = /right|end/.test(getComputedStyle(el).textAlign) || flex && box === parent.lastElementChild && (/space-between|flex-end|^end/.test(p.justifyContent) || pushed());
		setSide(end ? "end" : "start");
	}, [align]);
	(0, import_react.useEffect)(() => {
		if (reduced) {
			setView({
				text: children,
				head: 0,
				tail: 0,
				old: "",
				key: 0,
				numeric: true
			});
			return;
		}
		if (view.text === children) return;
		const a = view.text;
		const b = children;
		let head = 0;
		while (head < a.length && head < b.length && a[head] === b[head]) head++;
		let tail = 0;
		while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
		const numeric = /^[\d.,$€£%+\-−\s]*$/.test(a.slice(head, a.length - tail) + b.slice(head, b.length - tail));
		if (!numeric) {
			const space = (c) => c === void 0 || /\s/.test(c);
			while (head > 0 && !space(b[head - 1]) && !space(b[head])) head--;
			while (tail > 0 && !space(b[b.length - tail - 1]) && !space(b[b.length - tail])) tail--;
		}
		const key = view.key + 1;
		fromWidth.current = rootWidth();
		setView({
			text: b,
			head,
			tail,
			old: a.slice(head, a.length - tail),
			key,
			numeric
		});
		const id = setTimeout(() => setView((v) => v.key === key ? {
			...v,
			old: ""
		} : v), 700);
		return () => clearTimeout(id);
	}, [children, reduced]);
	(0, import_react.useLayoutEffect)(() => {
		const el = mid.current;
		const live = el?.querySelector("[data-live]");
		const out = el?.querySelector("[data-out]");
		if (!el || !live) return;
		const width = (node) => parseFloat(getComputedStyle(node).width) || 0;
		const next = width(live);
		if (reduced || view.key === 0) {
			el.style.transition = "none";
			el.style.width = `${next}px`;
			fromWidth.current = null;
			return;
		}
		const affixes = rootWidth() - width(el);
		const previous = fromWidth.current;
		fromWidth.current = null;
		const start = previous === null ? out ? width(out) : 0 : Math.max(0, previous - affixes);
		el.style.transition = "none";
		el.style.width = `${start}px`;
		el.offsetWidth;
		el.style.transition = "";
		if (variant === "fade") {
			el.style.width = `${next}px`;
			return;
		}
		const widest = Math.max(next, start, out ? width(out) : 0);
		el.style.width = `${widest}px`;
		if (widest === next) return;
		const id = setTimeout(() => el.style.width = `${next}px`, 360);
		return () => clearTimeout(id);
	}, [
		view.key,
		reduced,
		reduced ? children : void 0
	]);
	const { text, head, tail, old, key, numeric } = reduced ? {
		text: children,
		head: 0,
		tail: 0,
		old: "",
		key: 0,
		numeric: true
	} : view;
	const now = text.slice(head, text.length - tail);
	const units = numeric ? now.split("") : now.split(/(?<=\s)/);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		ref: root,
		className: `ss-roll${className ? ` ${className}` : ""}`,
		"data-variant": variant,
		"data-align": side,
		style,
		children: [
			text.slice(0, head),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				ref: mid,
				className: "ss-roll__mid",
				children: [old && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-roll__item",
					"data-out": true,
					children: old
				}, `o${key}`), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ss-roll__item",
					"data-live": true,
					children: key > 0 && variant === "fade" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ss-roll__char",
						children: now
					}) : key > 0 ? units.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ss-roll__char",
						style: { animationDelay: `${i * stagger}ms` },
						children: c
					}, i)) : now
				}, `n${key}`)]
			}),
			text.slice(text.length - tail)
		]
	});
}
/** A round avatar with an initial, or an image from src. In minimal fidelity, or with `plain`, it is a plain disc. */
var PEOPLE = [
	"#c98f6e",
	"#6f9b7d",
	"#7b86c7",
	"#c47a9e",
	"#8c9ab0",
	"#c2a35a"
];
var hue = (name) => {
	let h = 0;
	for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973;
	return PEOPLE[h % PEOPLE.length];
};
function Avatar({ name = "", plain = false, size = 24, tone = name ? "person" : "ink", src, ring, className, style, ...rest }) {
	const { fidelity } = useLook();
	const disc = plain || fidelity === "minimal";
	const person = tone === "person" && !disc ? {
		background: hue(name),
		color: "#fff"
	} : void 0;
	const words = name.trim().split(/\s+/).filter(Boolean);
	const initials = tone === "ios" ? (words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "") : name.trim()[0] ?? "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		...rest,
		className: `ss-avatar${className ? ` ${className}` : ""}`,
		"data-tone": tone,
		"data-ring": ring,
		style: {
			width: size,
			height: size,
			fontSize: Math.round(size * (tone === "ios" ? .4 : size < 24 ? .5 : .42)),
			...person,
			...style
		},
		children: src && !disc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src,
			alt: ""
		}) : disc ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ss-avatar__initial",
			children: initials.toUpperCase()
		})
	});
}
/**
* A usage bar that fills to `value` (0 to 1) with an accent gradient. `tone`
* recolors the fill (a password meter going danger, warning, success); the
* color eases as the fill moves.
*/
function Meter({ value, tone = "accent", className, style, ...rest }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		...rest,
		className: `ss-meter${className ? ` ${className}` : ""}`,
		"data-tone": tone,
		style,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ss-meter__fill",
			style: { clipPath: `inset(0 ${(1 - Math.max(0, Math.min(1, value))) * 100}% 0 0 round 3px)` }
		})
	});
}
/**
* A segmented control: equal segments, one raised thumb that slides to the
* chosen one. `targets` names each segment for the cursor; `cursor` is the
* pointer it shows over them (hand, pointer).
*/
function Segmented({ items, value, targets, cursor, className, style, ...rest }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		...rest,
		className: `ss-seg${className ? ` ${className}` : ""}`,
		style: {
			["--n"]: items.length,
			...style
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ss-seg__thumb",
			style: { transform: `translateX(${value * 100}%)` }
		}), items.map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ss-seg__option",
			"data-on": i === value || void 0,
			"data-target": targets?.[i],
			"data-cursor": cursor,
			children: o
		}, i))]
	});
}
/**
* A push button. Its padding is set once, so a row never squeezes it and both
* ends always read the same: `flex: none`, one line, and the side with an icon
* a few px tighter than the side with words, because a glyph reads as further
* in than text does. The label is trimmed to its letters, so the words center
* on their ink beside an icon. A click from the cursor presses it (the stage
* marks it data-pressed) and hovering marks it data-hover; neither moves the
* label. Put data-target on it to aim the cursor.
*
* A text label changes through Roll's fade: the words crossfade in place and
* the button eases to its new width, so a button beside it moves with it
* instead of jumping (Resolve to Resolved, Comment to Posting). An icon that
* arrives later (a tick once it's done) grows its slot open and fades in, and
* one that leaves closes it, so the width changes as one movement too.
*/
function Button({ variant = "secondary", size = "medium", icon, trailingIcon, children, className, ...rest }) {
	const [last, setLast] = (0, import_react.useState)(icon);
	const [open, setOpen] = (0, import_react.useState)(!!icon);
	const has = !!icon;
	(0, import_react.useLayoutEffect)(() => {
		if (!has) return setOpen(false);
		setLast(icon);
		if (open) return;
		const id = requestAnimationFrame(() => setOpen(true));
		return () => cancelAnimationFrame(id);
	}, [has]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		role: "button",
		"data-cursor": "pointer",
		...rest,
		className: `ss-button${className ? ` ${className}` : ""}`,
		"data-variant": variant,
		"data-size": size,
		"data-leading": open ? "" : void 0,
		"data-trailing": trailingIcon ? "" : void 0,
		children: [
			last != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ss-button__icon ss-button__lead",
				"data-open": open || void 0,
				onTransitionEnd: (e) => {
					if (!has && e.propertyName === "width") setLast(null);
				},
				children: icon ?? last
			}),
			children != null && children !== false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ss-button__label",
				children: typeof children === "string" || typeof children === "number" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Roll, {
					variant: "fade",
					children: String(children)
				}) : children
			}),
			trailingIcon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ss-button__icon",
				children: trailingIcon
			})
		]
	});
}
/**
* Where a Chart with these props draws each point, in its own pixels: a
* line's points (the end dot sits on the last), or the top center of each
* bar. For a tooltip, a marker or a hairline on a point, so nothing repeats
* the chart's maths. Add the chart's offset in its container.
*/
function chartPoints({ data, kind = "line", width, height, dot = true, max }) {
	const top = max ?? Math.max(...data, 1);
	const pad = kind === "line" && dot ? 4 : 1;
	const h = height - pad * 2;
	if (kind === "bars") {
		const gap = Math.max(2, Math.round(width / data.length / 4));
		const bw = (width - gap * (data.length - 1)) / data.length;
		return data.map((v, i) => ({
			x: i * (bw + gap) + bw / 2,
			y: height - Math.max(2, v / top * h)
		}));
	}
	return data.map((v, i) => ({
		x: pad + i / Math.max(1, data.length - 1) * (width - pad * 2),
		y: pad + h - v / top * h
	}));
}
/** A smooth path through the points (Catmull-Rom as cubic Béziers), never overshooting the ends. */
function smooth(p) {
	const first = p[0];
	if (!first) return "";
	let d = `M${first.x} ${first.y}`;
	for (let i = 0; i < p.length - 1; i++) {
		const b = p[i];
		const c = p[i + 1];
		if (!b || !c) continue;
		const a = p[i - 1] ?? b;
		const e = p[i + 2] ?? c;
		d += `C${b.x + (c.x - a.x) / 6} ${b.y + (c.y - a.y) / 6} ${c.x - (e.x - b.x) / 6} ${c.y - (e.y - b.y) / 6} ${c.x} ${c.y}`;
	}
	return d;
}
/**
* The same curve as smooth(), sampled at a fixed number of points. A path
* only eases into another with the same commands, so a line drawn from 8
* points and one from 9 would swap in a frame while the dot traveled.
* Sampling keeps every line the same shape of path, whatever the data's length.
*/
var SAMPLES = 48;
/** The draw-in's timing: the same curve the rest of the kit's travel uses. */
var DRAW_MS = 1200;
function ease(t) {
	const b = (a, c, u) => 3 * a * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + u ** 3;
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 20; i++) {
		const m = (lo + hi) / 2;
		if (b(.45, .2, m) < t) lo = m;
		else hi = m;
	}
	return b(0, 1, (lo + hi) / 2);
}
/** The curve's height at x, from its sampled points. */
function yAt(p, x) {
	let i = 1;
	while (i < p.length - 1 && (p[i]?.x ?? 0) < x) i++;
	const a = p[i - 1];
	const c = p[i];
	if (!a || !c) return a?.y ?? 0;
	const t = c.x === a.x ? 0 : Math.max(0, Math.min(1, (x - a.x) / (c.x - a.x)));
	return a.y + (c.y - a.y) * t;
}
function resample(p) {
	if (p.length < 2) return p;
	const out = [];
	for (let s = 0; s <= SAMPLES; s++) {
		const u = s / SAMPLES * (p.length - 1);
		const i = Math.min(Math.floor(u), p.length - 2);
		const t = u - i;
		const b = p[i];
		const c = p[i + 1];
		if (!b || !c) continue;
		const a = p[i - 1] ?? b;
		const e = p[i + 2] ?? c;
		const c1 = {
			x: b.x + (c.x - a.x) / 6,
			y: b.y + (c.y - a.y) / 6
		};
		const c2 = {
			x: c.x - (e.x - b.x) / 6,
			y: c.y - (e.y - b.y) / 6
		};
		const m = 1 - t;
		const k = (p0, p1, p2, p3) => m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3;
		out.push({
			x: k(b.x, c1.x, c2.x, c.x),
			y: k(b.y, c1.y, c2.y, c.y)
		});
	}
	return out;
}
/**
* A line or bar chart in a fixed box. A sparkline is a small line with no
* area or dot. Values change by easing the shape (the line morphs, bars grow),
* never by redrawing.
*/
function Chart({ data, kind = "line", width, height, show = true, area = true, dot = true, max, className, style }) {
	const reduced = useReducedMotion();
	const id = (0, import_react.useId)().replace(/:/g, "");
	const drawRef = (0, import_react.useRef)(null);
	const wipeRef = (0, import_react.useRef)(null);
	const dotRef = (0, import_react.useRef)(null);
	const samples = (0, import_react.useRef)([]);
	const shown = (0, import_react.useRef)(false);
	(0, import_react.useLayoutEffect)(() => {
		const was = shown.current;
		const g = drawRef.current;
		shown.current = show && data.length > 1 && !!g;
		if (!show || was || !g) return;
		const c = dotRef.current;
		const p = samples.current;
		if (reduced || p.length < 2) return;
		const p0 = p[0];
		const pEnd = p[p.length - 1];
		if (!p0 || !pEnd) return;
		const x0 = p0.x;
		const x1 = pEnd.x;
		const wipe = wipeRef.current;
		if (!wipe) return;
		const at = (e) => {
			const x = x0 + (x1 - x0) * e;
			wipe.setAttribute("width", `${x + 6}`);
			if (c) {
				c.style.setProperty("cx", `${x}px`);
				c.style.setProperty("cy", `${yAt(p, x)}px`);
			}
		};
		g.style.transition = "opacity 0.15s ease";
		if (c) {
			c.style.transition = "opacity 0.2s ease, transform 0.3s cubic-bezier(0.34, 1.4, 0.64, 1)";
			c.style.opacity = "1";
			c.style.transform = "none";
		}
		at(0);
		const t0 = performance.now();
		let drawing = true;
		let raf = requestAnimationFrame(function step(now) {
			const t = Math.min(1, (now - t0) / DRAW_MS);
			at(ease(t));
			if (t < 1) raf = requestAnimationFrame(step);
			else done();
		});
		const done = () => {
			drawing = false;
			wipe.setAttribute("width", `${width + 12}`);
			g.style.removeProperty("transition");
			if (c) for (const k of [
				"cx",
				"cy",
				"transition",
				"opacity",
				"transform"
			]) c.style.removeProperty(k);
		};
		return () => {
			cancelAnimationFrame(raf);
			if (drawing) shown.current = false;
			done();
		};
	}, [
		show,
		reduced,
		kind,
		width,
		data.length > 1
	]);
	const top = max ?? Math.max(...data, 1);
	const h = height - (kind === "line" && dot ? 4 : 1) * 2;
	if (!data.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		className: `ss-chart${className ? ` ${className}` : ""}`,
		"data-kind": kind,
		"data-show": show || void 0,
		width,
		height,
		style,
		"aria-hidden": true
	});
	if (kind === "bars") {
		const gap = Math.max(2, Math.round(width / data.length / 4));
		const bw = (width - gap * (data.length - 1)) / data.length;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
			className: `ss-chart${className ? ` ${className}` : ""}`,
			"data-kind": "bars",
			"data-still": reduced || void 0,
			"data-show": show || void 0,
			width,
			height,
			style,
			"aria-hidden": true,
			children: data.map((v, i) => {
				const bh = Math.max(2, v / top * h);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					className: "ss-chart__bar",
					x: i * (bw + gap),
					width: bw,
					rx: Math.min(2, bw / 2),
					style: {
						y: height - (show ? bh : 0),
						height: show ? bh : 0,
						transitionDelay: `${i * 22}ms`
					}
				}, i);
			})
		});
	}
	const pts = chartPoints({
		data,
		kind,
		width,
		height,
		dot,
		max
	});
	const first = pts[0];
	const end = pts[pts.length - 1];
	if (!first || !end) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		className: `ss-chart${className ? ` ${className}` : ""}`,
		"data-kind": kind,
		"data-show": show || void 0,
		width,
		height,
		style,
		"aria-hidden": true
	});
	const curve = resample(pts);
	samples.current = curve;
	const line = smooth(curve);
	const fill = `${line}L${end.x} ${height}L${first.x} ${height}Z`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: `ss-chart${className ? ` ${className}` : ""}`,
		"data-kind": "line",
		"data-still": reduced || void 0,
		"data-show": show || void 0,
		width,
		height,
		style,
		"aria-hidden": true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
				id: `${id}-fill`,
				x1: "0",
				y1: "0",
				x2: "0",
				y2: "1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
					offset: "0",
					stopColor: "var(--ss-accent)",
					stopOpacity: "0.18"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
					offset: "1",
					stopColor: "var(--ss-accent)",
					stopOpacity: "0"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("clipPath", {
				id: `${id}-wipe`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					ref: wipeRef,
					x: -6,
					y: -6,
					width: width + 12,
					height: height + 12
				})
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				ref: drawRef,
				className: "ss-chart__draw",
				clipPath: `url(#${id}-wipe)`,
				children: [area && pts.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					className: "ss-chart__area",
					d: fill,
					style: { d: `path("${fill}")` },
					fill: `url(#${id}-fill)`
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					className: "ss-chart__line",
					d: line,
					style: { d: `path("${line}")` }
				})]
			}),
			dot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				ref: dotRef,
				className: "ss-chart__dot",
				"data-lead": "",
				cx: end.x,
				cy: end.y,
				r: 3.5,
				style: {
					cx: end.x,
					cy: end.y
				}
			})
		]
	});
}
function PhoneShot() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stage, {
		width: 440,
		height: 560,
		className: "ps-shot",
		accent: "#0071e3",
		fill: true,
		children: () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone$1, {
			className: "ps-frame",
			width: 356,
			dark: true,
			wallpaper: WALLPAPER,
			time: "9:41",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LockScreen, {
				date: "Tuesday, November 25",
				time: "9:41",
				size: "satellite",
				stack: "top",
				controls: false,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notification, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ps-app",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
							size: 18,
							strokeWidth: 2.2
						})
					}),
					title: "Booking won",
					body: "Tushar Mohan confirmed Manali Honeymoon · ₹1,45,000",
					time: "now"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notification, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ps-app ps-app--chat",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
							size: 18,
							strokeWidth: 2.2
						})
					}),
					title: "Priya Sharma",
					body: "Opened the Bali quotation. Reply with the hotel options?",
					time: "2m"
				})]
			})
		})
	});
}
var NAV$1 = [
	{
		label: "Dashboard",
		Icon: LayoutDashboard,
		on: true
	},
	{
		label: "Leads",
		Icon: Users
	},
	{
		label: "Follow Ups",
		Icon: PhoneForwarded
	},
	{
		label: "Meetings",
		Icon: CalendarClock
	},
	{
		label: "Itineraries",
		Icon: Map
	},
	{
		label: "Quotations",
		Icon: FileText
	},
	{
		label: "Invoices",
		Icon: Receipt
	},
	{
		label: "Bookings",
		Icon: Plane
	},
	{
		label: "Reports",
		Icon: ChartColumn
	}
];
var KPIS = [
	{
		label: "Total leads",
		value: "248",
		delta: "+12.4%",
		up: true,
		tone: "blue",
		Icon: Users
	},
	{
		label: "Follow-ups due",
		value: "12",
		delta: "-4.2%",
		up: false,
		tone: "orange",
		Icon: Clock
	},
	{
		label: "Revenue",
		value: "₹18.4L",
		delta: "+8.1%",
		up: true,
		tone: "green",
		Icon: IndianRupee
	},
	{
		label: "Conversion",
		value: "12.2%",
		delta: "+3.3%",
		up: true,
		tone: "violet",
		Icon: TrendingUp
	}
];
var REVENUE = [
	34,
	40,
	37,
	45,
	52,
	48,
	60,
	66,
	62,
	74
];
var MONTHS = [
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov"
];
var PIPELINE = [
	{
		label: "New",
		count: 96
	},
	{
		label: "Contacted",
		count: 62
	},
	{
		label: "Quotation",
		count: 41
	},
	{
		label: "Won",
		count: 31
	}
];
var SCHEDULE = [
	{
		time: "10:30",
		title: "Tushar Mohan · Manali Honeymoon",
		tag: "Follow up",
		tone: "warning"
	},
	{
		time: "12:00",
		title: "Priya Sharma · Bali 5N",
		tag: "Meeting",
		tone: "accent"
	},
	{
		time: "15:15",
		title: "Rohit Yadav · Visa documents",
		tag: "Follow up",
		tone: "warning"
	}
];
function Sidebar() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "tv-side",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-brand",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tv-brand__mark",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
						size: 12,
						strokeWidth: 2.4
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-brand__name",
					children: "Trevion"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
				className: "tv-side__label",
				children: "General"
			}),
			NAV$1.map(({ label, Icon, on }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-nav",
				"data-on": on || void 0,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
					className: "tv-nav__icon",
					size: 14,
					strokeWidth: 1.7
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-nav__label",
					children: label
				})]
			}, label))
		]
	});
}
function Kpi({ compact }) {
	const items = compact ? KPIS.slice(0, 4) : KPIS;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "tv-kpis",
		"data-compact": compact || void 0,
		children: items.map(({ label, value, delta, up, tone, Icon }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "tv-kpi",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "tv-kpi__icon",
				"data-tone": tone,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
					size: 14,
					strokeWidth: 1.9
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-kpi__body",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-kpi__label",
					children: label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "tv-kpi__row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-kpi__value",
						children: value
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tv-kpi__delta",
						"data-up": up || void 0,
						children: delta
					})]
				})]
			})]
		}, label))
	});
}
function Revenue({ compact }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "tv-card tv-revenue",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-card__head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-card__title",
					children: "Revenue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-card__meta",
					children: "Last 8 months"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-revenue__row",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-revenue__value",
					children: "₹18.4L"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tv-revenue__delta",
					children: "+8.1%"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chart, {
				data: REVENUE,
				width: compact ? 320 : 470,
				height: compact ? 56 : 96,
				area: true,
				dot: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "tv-axis",
				"data-compact": compact || void 0,
				children: MONTHS.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: m }, m))
			})
		]
	});
}
function Pipeline() {
	const top = PIPELINE[0]?.count ?? 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "tv-card tv-pipeline",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "tv-card__head",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
				className: "tv-card__title",
				children: "Sales pipeline"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
				className: "tv-card__meta",
				children: "Last 30 days"
			})]
		}), PIPELINE.map((stage) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "tv-stage",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-stage__row",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-stage__label",
					children: stage.label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-stage__count",
					children: String(stage.count)
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, {
				value: stage.count / top,
				tone: stage.label === "Won" ? "success" : "accent"
			})]
		}, stage.label))]
	});
}
function Schedule() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "tv-card tv-schedule",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-card__head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-card__title",
					children: "Today's schedule"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
					className: "tv-card__meta",
					children: "5 meetings"
				})]
			}),
			SCHEDULE.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-appt",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-appt__time",
						children: item.time
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-appt__title",
						children: item.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tv-appt__tag",
						"data-tone": item.tone,
						children: item.tag
					})
				]
			}, item.time)),
			[0, 1].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-appt",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
						w: 26,
						h: 5,
						tone: 2
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
						w: i === 0 ? 168 : 142,
						h: 6,
						tone: 3
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
						w: 54,
						h: 14,
						r: 7,
						tone: 2
					})
				]
			}, `fill-${i}`))
		]
	});
}
function Satellite() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "tv-sat",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-sat__head",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tv-sat__check",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
							size: 10,
							strokeWidth: 3
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-sat__title",
						children: "Booking won"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-sat__time",
						children: "2 min ago"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
				className: "tv-sat__amount",
				children: "₹1,45,000"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
				className: "tv-sat__meta",
				children: "Manali Honeymoon · 4 pax"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "tv-sat__rule" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tv-sat__who",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: "Tushar Mohan",
					tone: "accent",
					size: 22
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "tv-sat__who-text",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-sat__name",
						children: "Tushar Mohan"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
						className: "tv-sat__by",
						children: "Closed by Rahul Sharma"
					})]
				})]
			})
		]
	});
}
function TrevionShowcase({ theme = "light" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stage, {
		theme,
		width: 1080,
		height: 540,
		compact: {
			below: 1024,
			width: 390,
			height: 400
		},
		className: "tv-show",
		fill: true,
		fidelity: "realistic",
		greys: "cool",
		accent: "#0071e3",
		tokens: {
			"--ss-font": "Inter, ui-sans-serif, system-ui, sans-serif",
			"--ss-radius-window": "12px"
		},
		children: (_state, _rect, layout) => {
			const compact = layout === "compact";
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Window, {
				className: compact ? "tv-window tv-window--compact" : "tv-window",
				sidebarWidth: 216,
				sidebar: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sidebar, {}),
				body: { className: "tv-body" },
				lead: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "tv-search",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							size: 12,
							strokeWidth: 2
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
							className: "tv-search__text",
							children: "Search leads, quotes…"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tv-search__kbd",
							children: "⌘K"
						})
					]
				}),
				toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "tv-top",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
						size: 13,
						strokeWidth: 1.8
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
						name: "Rahul Sharma",
						size: 20
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: compact ? "tv-main tv-main--compact" : "tv-main",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "tv-head",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "tv-head__text",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
									className: "tv-head__title",
									children: "CRM Command Centre"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, {
									className: "tv-head__sub",
									children: compact ? "248 leads · 12 due today" : "248 leads · 12 follow-ups due · 5 meetings today"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "tv-head__actions",
								children: [!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Segmented, {
									items: [
										"Today",
										"7D",
										"30D"
									],
									value: 2
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "primary",
									size: "small",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
										size: 12,
										strokeWidth: 2.6
									}),
									children: "New lead"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kpi, { compact }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "tv-cols",
							"data-compact": compact || void 0,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Revenue, { compact }), !compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pipeline, {})]
						}),
						!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Schedule, {})
					]
				})
			}), !compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Satellite, {})] });
		}
	});
}
var Route$1 = createFileRoute("/landing")({
	head: () => ({
		title: "Trevion — The operating system for travel agencies",
		meta: [
			{
				name: "description",
				content: "Leads, itineraries, GST-ready quotations, invoices and operations in one fast workspace built for travel agencies."
			},
			{
				property: "og:title",
				content: "Trevion — The operating system for travel agencies"
			},
			{
				property: "og:description",
				content: "Leads, itineraries, GST-ready quotations, invoices and operations in one fast workspace built for travel agencies."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		]
	}),
	component: LandingPage
});
var NAV = [
	{
		label: "Product",
		href: "#product"
	},
	{
		label: "Why Trevion",
		href: "#why"
	},
	{
		label: "Pricing",
		href: "#pricing"
	},
	{
		label: "FAQ",
		href: "#faq"
	}
];
var CUSTOMERS = [
	"Horizon Travels",
	"Wanderlust Co",
	"Global Journeys",
	"Skyline Tours",
	"Voyage Plus",
	"Elite Escapes"
];
var FEATURES = [
	{
		title: "Leads",
		line: "Every enquiry, routed.",
		copy: "Capture from Meta, WhatsApp, the website or the phone. Score, assign round robin, and see what is due next before it is late."
	},
	{
		title: "Follow-ups",
		line: "Nothing slips a day.",
		copy: "Calls, messages and meetings queue themselves. Overdue items surface first, with the last conversation attached."
	},
	{
		title: "Itineraries",
		line: "Plans in minutes.",
		copy: "Multi-city, multi-country itineraries with live supplier pricing, ready to send as a branded, client-facing PDF."
	},
	{
		title: "Quotations",
		line: "GST-ready, versioned.",
		copy: "Branded quotations with IGST, CGST and SGST worked out automatically. Accept, revise, and convert to a booking in one click."
	},
	{
		title: "Invoices",
		line: "Collected, not chased.",
		copy: "Invoices, payment reminders, vouchers and aging reports, reconciled against the booking they belong to."
	},
	{
		title: "Analytics",
		line: "The whole floor, live.",
		copy: "Revenue, conversion and team performance as the day happens — not a spreadsheet built on Monday."
	}
];
var STATS = [
	{
		value: "50K+",
		label: "leads managed every month"
	},
	{
		value: "₹2.4B",
		label: "revenue processed on Trevion"
	},
	{
		value: "99.9%",
		label: "uptime across the last year"
	},
	{
		value: "3×",
		label: "faster lead-to-quote"
	}
];
var PLANS = [
	{
		name: "Starter",
		price: "₹2,999",
		period: "per month",
		copy: "For a small desk finding its rhythm.",
		features: [
			"Up to 5 team members",
			"2,000 leads a month",
			"Itinerary builder",
			"Quotation templates",
			"Email support"
		],
		cta: "Start free trial",
		featured: false
	},
	{
		name: "Professional",
		price: "₹7,999",
		period: "per month",
		copy: "For agencies running on automation.",
		features: [
			"Up to 20 team members",
			"Unlimited leads",
			"WhatsApp automation",
			"AI lead scoring",
			"Advanced analytics",
			"API access"
		],
		cta: "Start free trial",
		featured: true
	},
	{
		name: "Enterprise",
		price: "Custom",
		period: "annual",
		copy: "For multi-branch operations.",
		features: [
			"Unlimited team members",
			"Custom integrations",
			"Dedicated success manager",
			"SLA guarantee",
			"SSO and advanced security",
			"On-premise option"
		],
		cta: "Talk to sales",
		featured: false
	}
];
var FAQS = [
	{
		q: "How long is the trial?",
		a: "Fourteen days, with every feature on. No card, no automatic charge. If it is not earning its keep by then, let it lapse — your data stays available for 30 days."
	},
	{
		q: "Can we import what we already have?",
		a: "Yes. Leads, clients, bookings and outstanding invoices import from CSV or Excel, and our onboarding team runs the migration for you on Professional and Enterprise plans."
	},
	{
		q: "Is it GST-compliant?",
		a: "Trevion calculates IGST, CGST and SGST from the place of supply, issues e-invoices with IRN, and exports GSTR-1-ready reports built for Indian travel agencies."
	},
	{
		q: "Does it work on phones?",
		a: "The whole workspace runs in a mobile browser, and approvals, booking alerts and WhatsApp replies are designed for one hand and a moving car."
	},
	{
		q: "What happens to our data if we leave?",
		a: "You can export every record — leads, itineraries, invoices, files — at any time, in open formats. Nothing is held hostage."
	}
];
function LandingPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "ap",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "ap-nav",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-nav__inner",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/landing",
							className: "flex items-center gap-2",
							"aria-label": "Trevion home",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
								size: 18,
								strokeWidth: 2.1,
								className: "text-[#0071e3]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[17px] font-semibold tracking-[-0.03em]",
								children: "Trevion"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden items-center gap-9 md:flex",
							children: NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: item.href,
								className: "ap-nav__link",
								children: item.label
							}, item.label))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login",
								className: "ap-nav__link hidden sm:block",
								children: "Sign in"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/signup",
								className: "ap-btn ap-btn--sm",
								children: "Start free trial"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative overflow-hidden pt-[104px] md:pt-[132px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-eyebrow",
							children: "Trevion CRM 2.0"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "ap-display ap-h1 mx-auto mt-5 max-w-[900px]",
							children: "Everything your agency runs on."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-lead mx-auto mt-6 max-w-[620px]",
							children: "Leads, itineraries, GST-ready quotations, invoices and operations — one fast workspace, built for travel."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-7",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/signup",
								className: "ap-btn",
								children: "Start free trial"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: "#product",
								className: "ap-link",
								children: ["See it work ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
									size: 15,
									strokeWidth: 2.4
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-small mt-5",
							children: "14 days free · No card · Cancel anytime"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ap-shot relative mx-auto mt-14 w-full max-w-[1280px] md:mt-20",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrevionShowcase, {})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "ap-hair bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap py-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "ap-eyebrow text-center",
						children: "Trusted by 500+ agencies"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-3",
						children: CUSTOMERS.map((name) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[15px] font-medium tracking-[-0.02em] text-[#86868b]",
							children: name
						}, name))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				id: "product",
				className: "bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap py-[96px] md:py-[140px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "max-w-[760px]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "ap-eyebrow",
								children: "The workspace"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "ap-display ap-h2 mt-4",
								children: "Every step of the sale, in one window."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "ap-lead mt-6 max-w-[600px]",
								children: "No tab-hopping between a spreadsheet, an inbox and a WhatsApp window. The desk is the product."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-16 grid gap-x-14 gap-y-12 md:mt-20 md:grid-cols-2 lg:grid-cols-3",
						children: FEATURES.map((feature) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[12px] font-semibold uppercase tracking-[0.12em] text-[#0071e3]",
								children: feature.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "mt-2 text-[21px] font-semibold tracking-[-0.025em]",
								children: feature.line
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2.5 text-[14px] leading-[1.65] text-[#6e6e73]",
								children: feature.copy
							})
						] }, feature.title))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "why",
				className: "overflow-hidden bg-black text-white",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap pb-16 pt-[96px] text-center md:pb-24 md:pt-[140px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-eyebrow text-[#86868b]",
							children: "Quotations"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "ap-display ap-h2 mx-auto mt-4 max-w-[820px]",
							children: "The quote goes out while the client is still on the phone."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mx-auto mt-6 max-w-[620px] text-[17px] leading-[1.55] text-[#a1a1a6] md:text-[19px]",
							children: "Price the itinerary, apply the tax, send it on WhatsApp — and know the moment it is opened. No exports. No spreadsheets. No “I’ll send it tonight”."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ap-shot relative mx-auto w-full max-w-[1280px]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrevionShowcase, { theme: "dark" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap grid items-center gap-10 py-[96px] md:grid-cols-2 md:gap-16 md:py-[140px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-eyebrow",
							children: "On the road"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "ap-display ap-h2 mt-4 max-w-[420px]",
							children: "Your desk, in your pocket."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-lead mt-6 max-w-[460px]",
							children: "Approvals, replies and money landing — the moment they happen, in a screen built for one hand."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-9 space-y-4",
							children: [
								"Booking and payment alerts as they clear",
								"Reply on WhatsApp without switching apps",
								"Itineraries that open without a signal"
							].map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-start gap-3 text-[15px] leading-[1.5] text-[#424245]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									className: "mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]",
									strokeWidth: 2.6
								}), line]
							}, line))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/signup",
							className: "ap-link mt-8",
							children: ["Try it on your phone ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
								size: 15,
								strokeWidth: 2.4
							})]
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto w-full max-w-[440px]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneShot, {})
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "ap-tint",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ap-wrap py-[80px] md:py-[120px]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-y-12 md:grid-cols-4",
						children: STATS.map((stat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-2 text-center md:px-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "ap-num ap-display text-[clamp(36px,4.4vw,54px)]",
								children: stat.value
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mx-auto mt-2 max-w-[160px] text-[13px] leading-[1.45] text-[#6e6e73]",
								children: stat.label
							})]
						}, stat.value))
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ap-wrap py-[96px] md:py-[150px]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
						className: "mx-auto max-w-[860px] text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("blockquote", {
							className: "ap-display text-[clamp(24px,3.2vw,38px)] leading-[1.25] tracking-[-0.03em]",
							children: "“We stopped losing quotes in WhatsApp threads. Trevion put the whole desk in one window, and our closure rate moved in the first month.”"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figcaption", {
							className: "mt-8 text-[13px] leading-[1.6] text-[#6e6e73]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-[#1d1d1f]",
									children: "Priya Sharma"
								}),
								" — Director, Horizon Travels",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
								"50 agents · Mumbai"
							]
						})]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				id: "pricing",
				className: "ap-tint",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap py-[96px] md:py-[140px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "ap-eyebrow",
								children: "Pricing"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "ap-display ap-h2 mx-auto mt-4 max-w-[720px]",
								children: "Priced for the desk you actually run."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "ap-lead mx-auto mt-6 max-w-[520px]",
								children: "Every plan starts with 14 days free. No card, no setup fee, no annual handcuffs."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-16 grid gap-5 md:grid-cols-3",
						children: PLANS.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: plan.featured ? "ap-card relative flex flex-col p-8 ring-2 ring-[#0071e3]" : "ap-card flex flex-col p-8 ring-1 ring-[#d2d2d7]",
							children: [
								plan.featured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "absolute -top-3 left-8 rounded-full bg-[#0071e3] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white",
									children: "Most popular"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-[19px] font-semibold tracking-[-0.02em]",
									children: plan.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-[13px] text-[#6e6e73]",
									children: plan.copy
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-6 flex items-baseline gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ap-num ap-display text-[38px]",
										children: plan.price
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[13px] text-[#6e6e73]",
										children: plan.period
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-7 flex-1 space-y-3",
									children: plan.features.map((feature) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-start gap-2.5 text-[14px] text-[#424245]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
											className: "mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]",
											strokeWidth: 2.6
										}), feature]
									}, feature))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: plan.cta === "Talk to sales" ? "/login" : "/signup",
									className: plan.featured ? "ap-btn mt-8 w-full" : "ap-btn ap-btn--ghost mt-8 w-full",
									children: plan.cta
								})
							]
						}, plan.name))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				id: "faq",
				className: "bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ap-wrap py-[96px] md:py-[140px]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto max-w-[760px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "ap-display ap-h2",
							children: "Questions, answered."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-10",
							children: FAQS.map((faq) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
								className: "ap-faq",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: faq.q }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "ap-faq__body",
									children: faq.a
								})]
							}, faq.q))
						})]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "bg-black text-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap py-[96px] text-center md:py-[140px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "ap-display ap-h2 mx-auto max-w-[720px]",
							children: "Start the 14-day trial."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mx-auto mt-5 max-w-[520px] text-[17px] leading-[1.55] text-[#a1a1a6]",
							children: "Your workspace is ready in two minutes. Invite the team when you are ready — not before."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/signup",
								className: "ap-btn",
								children: "Create your workspace"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login",
								className: "ap-btn ap-btn--ghost border-white/25 text-white hover:bg-white/10",
								children: "Sign in"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "ap-tint",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ap-wrap py-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, {
								size: 16,
								strokeWidth: 2.1,
								className: "text-[#0071e3]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[15px] font-semibold tracking-[-0.02em]",
								children: "Trevion"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-small mt-3 max-w-[240px]",
							children: "The operating system for travel agencies. Built for the desk, the road and the follow-up."
						})] }), [
							{
								title: "Product",
								links: [
									"Leads",
									"Itineraries",
									"Quotations",
									"Invoices",
									"Analytics"
								]
							},
							{
								title: "Company",
								links: [
									"About",
									"Careers",
									"Press",
									"Contact"
								]
							},
							{
								title: "Resources",
								links: [
									"Help centre",
									"Security",
									"Status",
									"Changelog"
								]
							}
						].map((column) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[12px] font-semibold text-[#1d1d1f]",
							children: column.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-3 space-y-2",
							children: column.links.map((link) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "#",
								className: "text-[12px] text-[#424245] hover:text-[#1d1d1f]",
								children: link
							}) }, link))
						})] }, column.title))]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ap-rule mt-10 flex flex-col gap-3 pt-5 md:flex-row md:items-center md:justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ap-small",
							children: "© 2026 Trevion Technologies Pvt. Ltd. All rights reserved."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-5",
							children: [
								"Privacy Policy",
								"Terms of Use",
								"Cookie Policy",
								"GST compliance"
							].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "#",
								className: "text-[12px] text-[#424245] hover:text-[#1d1d1f]",
								children: item
							}, item))
						})]
					})]
				})
			})
		]
	});
}
//#endregion
export { Route$1 as n, LandingPage as t };
