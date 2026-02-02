export function clamp(v, a, b) {
	return Math.max(a, Math.min(b, v));
}

export function hypot(x, y) {
	return Math.hypot(x, y);
}

export function dist(a, b) {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

export function lerp(a, b, t) {
	return a + (b - a) * t;
}

export function fmtClock(sec) {
	const m = Math.floor(sec / 60);
	const s = Math.floor(sec % 60);
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function inRectPoint(r, x, y) {
	return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
