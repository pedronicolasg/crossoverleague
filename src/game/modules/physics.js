export function applyPhysics(Game) {
	Object.assign(Game, {
		applyFriction(dt) {
			const f = this.ball.friction ** (dt * 60);
			this.ball.vx *= f;
			this.ball.vy *= f;
		},

		resolveBallWalls() {
			const minY = this.field.y + this.ball.r;
			const maxY = this.field.y + this.field.h - this.ball.r;

			if (this.ball.y < minY) {
				this.ball.y = minY;
				this.ball.vy *= -0.82;
			}
			if (this.ball.y > maxY) {
				this.ball.y = maxY;
				this.ball.vy *= -0.82;
			}

			const minX = this.field.x + this.ball.r;
			const maxX = this.field.x + this.field.w - this.ball.r;

			const inMouth = this.inMouth(this.ball.y);

			if (!inMouth) {
				if (this.ball.x < minX) {
					this.ball.x = minX;
					this.ball.vx *= -0.82;
				}
				if (this.ball.x > maxX) {
					this.ball.x = maxX;
					this.ball.vx *= -0.82;
				}
			}
		},
	});
}
