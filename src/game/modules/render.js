import { ctx } from "../../core/canvas.js";

export function applyRender(Game) {
	Object.assign(Game, {
		async loadImage(src) {
			if (this.imgCache.has(src)) return this.imgCache.get(src);
			const img = new Image();
			img.src = src;
			await new Promise((res) => {
				img.onload = res;
				img.onerror = res;
			});
			this.imgCache.set(src, img);
			return img;
		},

		async loadPlayerImage(p) {
			try {
				p.img = await this.loadImage(p.imgSrc);
			} catch {
				p.img = null;
			}
		},

		drawCircleImage(img, x, y, r, fallback) {
			ctx.save();
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.closePath();
			ctx.clip();

			if (img?.complete && img.naturalWidth) {
				const d = r * 2;
				ctx.drawImage(img, x - r, y - r, d, d);
			} else {
				ctx.fillStyle = fallback;
				ctx.fillRect(x - r, y - r, r * 2, r * 2);
			}
			ctx.restore();

			ctx.strokeStyle = "rgba(0,0,0,0.25)";
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.stroke();
		},

		drawField() {
			ctx.fillStyle = "#0b6";
			ctx.fillRect(0, 0, this.W, this.H);

			ctx.strokeStyle = "rgba(255,255,255,0.90)";
			ctx.lineWidth = 3;
			ctx.strokeRect(this.field.x, this.field.y, this.field.w, this.field.h);

			ctx.beginPath();
			ctx.moveTo(this.field.x + this.field.w / 2, this.field.y);
			ctx.lineTo(this.field.x + this.field.w / 2, this.field.y + this.field.h);
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(
				this.field.x + this.field.w / 2,
				this.field.y + this.field.h / 2,
				Math.min(this.field.w, this.field.h) * 0.1,
				0,
				Math.PI * 2,
			);
			ctx.stroke();

			ctx.fillStyle = "rgba(255,255,255,0.85)";
			ctx.fillRect(this.field.x - 10, this.goal.y1, 10, this.goal.mouthH);
			ctx.fillRect(
				this.field.x + this.field.w,
				this.goal.y1,
				10,
				this.goal.mouthH,
			);

			ctx.strokeStyle = "rgba(255,255,255,0.55)";
			ctx.lineWidth = 2;
			ctx.strokeRect(
				this.area.left.x,
				this.area.left.y,
				this.area.left.w,
				this.area.left.h,
			);
			ctx.strokeRect(
				this.area.right.x,
				this.area.right.y,
				this.area.right.w,
				this.area.right.h,
			);
		},

		drawBars(p) {
			const w = p.r * 2 + 10;
			const h = 5;
			const x = p.x - w / 2;
			const y = p.y - p.r - 16;

			ctx.fillStyle = "rgba(0,0,0,0.35)";
			ctx.fillRect(x, y, w, h);

			ctx.fillStyle = "rgba(60,220,110,0.95)";
			ctx.fillRect(x, y, w * p.stamina.v, h);

			const y2 = y - 8;
			ctx.fillStyle = "rgba(0,0,0,0.35)";
			ctx.fillRect(x, y2, w, h);

			const c = p.charge.active ? this.getCharge01(p) : p.charge.value01 || 0;
			ctx.fillStyle = "rgba(255,175,55,0.95)";
			ctx.fillRect(x, y2, w * c, h);
		},

		async draw() {
			this.drawField();

			for (const p of this.teamB.players) {
				this.drawCircleImage(p.img, p.x, p.y, p.r, "#f33");
				this.drawBars(p);
			}
			for (const p of this.teamA.players) {
				this.drawCircleImage(p.img, p.x, p.y, p.r, "#0af");
				this.drawBars(p);
			}

			if (!this.ballImg) {
				this.ballImg = await this.loadImage(
					"assets/images/elements/ball.png",
				).catch(() => null);
			}
			this.drawCircleImage(
				this.ballImg,
				this.ball.x,
				this.ball.y,
				this.ball.r,
				"#f5f5f5",
			);
		},
	});
}
