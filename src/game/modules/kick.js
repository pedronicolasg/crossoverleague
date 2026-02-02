import { clamp, dist, hypot, lerp } from "../../core/utils.js";

export function applyKick(Game) {
	Object.assign(Game, {
		getCharge01(p) {
			if (!p.charge.active) return 0;
			const dt = performance.now() - p.charge.t0;
			return clamp(dt / this.CHARGE_MAX_MS, 0, 1);
		},

		powerFrom01(t01, isPassHint) {
			if (isPassHint) return lerp(360, 820, t01);
			return lerp(this.POWER_MIN, this.POWER_MAX, t01);
		},

		limitBallSpeed() {
			const sp = hypot(this.ball.vx, this.ball.vy);
			if (sp > this.ball.maxSpeed) {
				this.ball.vx = (this.ball.vx / sp) * this.ball.maxSpeed;
				this.ball.vy = (this.ball.vy / sp) * this.ball.maxSpeed;
			}
		},

		kickPhysics(from, power) {
			const d = dist(from, this.ball);
			if (d > from.r + this.ball.r + 12) return false;

			const nx = (this.ball.x - from.x) / (d || 1);
			const ny = (this.ball.y - from.y) / (d || 1);

			this.ball.vx += nx * power;
			this.ball.vy += ny * power;
			this.limitBallSpeed();
			return true;
		},

		attemptKick(p, power01, isPassHint, passTarget) {
			if (!p.isHuman) {
				if (this.clockSec - p.ai.lastKickAtSec < 0.14) return false;
			} else {
				if (this.clockSec - (p._lastKickAtSec || -999) < 0.12) return false;
			}

			const power = this.powerFrom01(power01, isPassHint);
			const ok = this.kickPhysics(p, power);
			if (!ok) return false;

			this.playKick(power01);

			this.ball.lastTouchKey = p.key;
			this.ball.lastTouchTeam = p.teamKey;

			this.ball.lastKickKey = p.key;
			this.ball.lastKickTeam = p.teamKey;
			this.ball.lastTeamTouchKey[p.teamKey] = p.key;

			this.ball.kickHistory.push({
				t: this.clockSec,
				teamKey: p.teamKey,
				playerKey: p.key,
			});
			if (this.ball.kickHistory.length > 12) this.ball.kickHistory.shift();

			if (p.isHuman) p._lastKickAtSec = this.clockSec;
			else p.ai.lastKickAtSec = this.clockSec;

			if (!p.isHuman && passTarget) {
				this.registerCpuPass(p, passTarget);
			}

			return true;
		},

		registerCpuPass(cpu, target) {
			if (cpu.ai.lastPassTo === target.key) {
				cpu.ai.passRepeatCount++;
			} else {
				cpu.ai.lastPassTo = target.key;
				cpu.ai.passRepeatCount = 1;
			}

			if (cpu.ai.passRepeatCount >= 3) {
				cpu.ai.passCooldowns.set(target.key, this.clockSec + 2.5);
				cpu.ai.passRepeatCount = 0;
				cpu.ai.lastPassTo = null;
			}
		},
	});
}
