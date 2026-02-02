import { dist } from "../../core/utils.js";

export function applyPossession(Game) {
	Object.assign(Game, {
		updatePossession(dt) {
			const radius = (p) => p.r + this.ball.r + this.POSSESSION_RADIUS_PAD;

			let best = null;
			let bestD = Infinity;
			for (const p of this.all) {
				const d = dist(p, this.ball);
				if (d < bestD) {
					bestD = d;
					best = p;
				}
			}

			if (!best) return;

			if (bestD <= radius(best)) {
				if (best.teamKey === "A") this.possessionSecA += dt;
				else this.possessionSecB += dt;
			}
		},

		getPossessionPerc() {
			const total = this.possessionSecA + this.possessionSecB;
			if (total <= 0.001) return { a: 50, b: 50 };
			const a = Math.round((this.possessionSecA / total) * 100);
			const b = 100 - a;
			return { a, b };
		},
	});
}
