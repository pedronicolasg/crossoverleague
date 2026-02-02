import { clamp } from "../../core/utils.js";

export function applyStamina(Game) {
	Object.assign(Game, {
		staminaTick(p, dt, sprinting) {
			if (sprinting && p.stamina.v > 0) {
				p.stamina.v = clamp(p.stamina.v - p.stamina.drain * dt, 0, 1);
			} else {
				p.stamina.v = clamp(p.stamina.v + p.stamina.regen * dt, 0, 1);
			}
		},

		currentSpeed(p, sprinting) {
			if (!sprinting) return p.baseSpeed;
			if (p.stamina.v <= 0.03) return p.baseSpeed;
			return p.baseSpeed * p.sprintMult;
		},
	});
}
