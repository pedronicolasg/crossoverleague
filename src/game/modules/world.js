import { canvas } from "../../core/canvas.js";

export function applyWorld(Game) {
	Object.assign(Game, {
		resize() {
			this.W = Math.max(900, window.innerWidth);
			this.H = Math.max(520, window.innerHeight);
			canvas.width = this.W;
			canvas.height = this.H;

			const m = Math.max(24, Math.min(this.W, this.H) * 0.035);
			this.field = { x: m, y: m, w: this.W - 2 * m, h: this.H - 2 * m };

			const mouthH = Math.max(160, this.field.h * 0.28);
			const mouthY1 = this.field.y + this.field.h / 2 - mouthH / 2;
			const mouthY2 = mouthY1 + mouthH;

			this.goal = {
				mouthH,
				y1: mouthY1,
				y2: mouthY2,
				leftLineX: this.field.x,
				rightLineX: this.field.x + this.field.w,
			};

			const areaW = Math.max(150, this.field.w * 0.16);
			const areaH = Math.max(220, this.field.h * 0.44);
			const areaY = this.field.y + this.field.h / 2 - areaH / 2;

			this.area = {
				left: { x: this.field.x, y: areaY, w: areaW, h: areaH },
				right: {
					x: this.field.x + this.field.w - areaW,
					y: areaY,
					w: areaW,
					h: areaH,
				},
			};

			if (this.state === "playing" && this.teamA && this.teamB) {
				this.resetBallAndTeams(false);
			}
		},
	});
}
