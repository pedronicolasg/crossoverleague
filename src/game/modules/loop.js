import { fmtClock, lerp } from "../../core/utils.js";

export function applyLoop(Game) {
	Object.assign(Game, {
		pushHUD() {
			if (!this.config || typeof this.config.onHUD !== "function") return;
			const posse = this.getPossessionPerc();
			this.config.onHUD({
				scoreA: this.scoreA,
				scoreB: this.scoreB,
				clock: fmtClock(this.clockSec),
				posseA: posse.a,
				posseB: posse.b,
			});
		},

		loopStart() {
			this.lastT = performance.now();
			const step = async (t) => {
				if (this.state !== "playing") return;

				const dt = Math.min(0.033, (t - this.lastT) / 1000);
				this.lastT = t;

				this.clockSec += dt;

				this.updateHuman(dt);

				const updateTeamAI = (teamKey) => {
					const team = this.teamObj(teamKey);
					const other = this.otherTeamObj(teamKey);

					const chaser = this.chooseChaser(team);

					for (const p of team.players) {
						if (p.isHuman) continue;

						const { x, y, wantSprint } = this.aiTarget(p, team, other, chaser);

						const sprinting = wantSprint && p.stamina.v > 0.03;
						this.staminaTick(p, dt, sprinting);

						this.moveToward(p, x, y, dt, sprinting);

						this.updateStuck(p, dt);

						this.cpuWithBallDecision(p, team, other, dt);

						p.charge.value01 = lerp(p.charge.value01 || 0, 0, dt * 6);
					}
				};

				updateTeamAI("A");
				updateTeamAI("B");

				this.ball.x += this.ball.vx * dt;
				this.ball.y += this.ball.vy * dt;

				this.applyFriction(dt);
				this.resolveBallWalls();
				this.limitBallSpeed();

				for (const p of this.all) this.resolvePlayerBall(p);
				this.resolvePlayersInterpenetration(this.all);

				this.updatePossession(dt);

				this.checkGoal(dt);

				if (this.shouldEndGame()) {
					this.endGame();
					return;
				}

				await this.draw();
				this.pushHUD();

				requestAnimationFrame(step);
			};

			requestAnimationFrame(step);
		},
	});
}
