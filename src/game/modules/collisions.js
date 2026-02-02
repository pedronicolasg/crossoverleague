import { clamp, dist, hypot } from "../../core/utils.js";

export function applyCollisions(Game) {
	Object.assign(Game, {
		circlePushOut(a) {
			const dx = this.ball.x - a.x;
			const dy = this.ball.y - a.y;
			const d = hypot(dx, dy);
			const minD = a.r + this.ball.r;
			if (d === 0 || d >= minD) return;

			const overlap = minD - d;
			const nx = dx / d,
				ny = dy / d;
			this.ball.x += nx * overlap;
			this.ball.y += ny * overlap;
		},

		resolvePlayerBall(p) {
			this.circlePushOut(p);

			const d = dist(p, this.ball);
			if (d < p.r + this.ball.r + 1) {
				const nx = (this.ball.x - p.x) / (d || 1);
				const ny = (this.ball.y - p.y) / (d || 1);
				const push = p.isHuman ? 155 : 175;
				this.ball.vx += nx * push;
				this.ball.vy += ny * push;
				this.limitBallSpeed();
			}
		},

		resolvePlayersInterpenetration(players) {
			for (let i = 0; i < players.length; i++) {
				for (let j = i + 1; j < players.length; j++) {
					const a = players[i],
						b = players[j];
					const dx = b.x - a.x,
						dy = b.y - a.y;
					const d = hypot(dx, dy);
					const minD = a.r + b.r;
					if (d === 0 || d >= minD) continue;

					const overlap = (minD - d) * 0.5;
					const nx = dx / d,
						ny = dy / d;

					a.x -= nx * overlap;
					a.y -= ny * overlap;
					b.x += nx * overlap;
					b.y += ny * overlap;

					if (a.role === "GK")
						this.clampToRect(
							a,
							a.teamKey === "A"
								? this.keeperRect(this.teamA)
								: this.keeperRect(this.teamB),
						);
					else {
						a.x = clamp(
							a.x,
							this.field.x + a.r,
							this.field.x + this.field.w - a.r,
						);
						a.y = clamp(
							a.y,
							this.field.y + a.r,
							this.field.y + this.field.h - a.r,
						);
					}

					if (b.role === "GK")
						this.clampToRect(
							b,
							b.teamKey === "A"
								? this.keeperRect(this.teamA)
								: this.keeperRect(this.teamB),
						);
					else {
						b.x = clamp(
							b.x,
							this.field.x + b.r,
							this.field.x + this.field.w - b.r,
						);
						b.y = clamp(
							b.y,
							this.field.y + b.r,
							this.field.y + this.field.h - b.r,
						);
					}
				}
			}
		},
	});
}
