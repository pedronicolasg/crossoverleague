import { keys } from "../../core/keys.js";
import { clamp, hypot } from "../../core/utils.js";

export function applyHuman(Game) {
	Object.assign(Game, {
		updateHuman(dt) {
			const p = this.human;

			const up = keys.has("w") || keys.has("arrowup");
			const down = keys.has("s") || keys.has("arrowdown");
			const left = keys.has("a") || keys.has("arrowleft");
			const right = keys.has("d") || keys.has("arrowright");

			let vx = 0,
				vy = 0;
			if (up) vy -= 1;
			if (down) vy += 1;
			if (left) vx -= 1;
			if (right) vx += 1;

			const m = hypot(vx, vy);
			if (m > 0) {
				vx /= m;
				vy /= m;
			}

			const wantSprint =
				keys.has("shift") || keys.has("shiftleft") || keys.has("shiftright");
			const sprinting = wantSprint && p.stamina.v > 0.03 && m > 0;

			this.staminaTick(p, dt, sprinting);

			const sp = this.currentSpeed(p, sprinting);
			p.x += vx * sp * dt;
			p.y += vy * sp * dt;

			p.x = clamp(p.x, this.field.x + p.r, this.field.x + this.field.w - p.r);
			p.y = clamp(p.y, this.field.y + p.r, this.field.y + this.field.h - p.r);

			if (p.charge.active) p.charge.value01 = this.getCharge01(p);
		},
	});
}
