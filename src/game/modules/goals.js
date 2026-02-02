import { fmtClock } from "../../core/utils.js";

export function applyGoals(Game) {
	Object.assign(Game, {
		inMouth(y) {
			return y >= this.goal.y1 && y <= this.goal.y2;
		},

		checkGoal(dt) {
			if (this.goalCooldown > 0) {
				this.goalCooldown -= dt;
				return;
			}

			if (
				this.ball.x - this.ball.r <= this.goal.leftLineX &&
				this.inMouth(this.ball.y)
			) {
				this.scoreB++;
				this.goalCooldown = 0.35;
				this.playGoal();
				this.recordGoal("B");
				this.resetBallAndTeams(true);
				return;
			}

			if (
				this.ball.x + this.ball.r >= this.goal.rightLineX &&
				this.inMouth(this.ball.y)
			) {
				this.scoreA++;
				this.goalCooldown = 0.35;
				this.playGoal();
				this.recordGoal("A");
				this.resetBallAndTeams(true);
				return;
			}
		},

		recordGoal(teamKey) {
			const scorerKey =
				(this.ball.lastKickTeam === teamKey && this.ball.lastKickKey) ||
				this.ball.lastTeamTouchKey?.[teamKey] ||
				this.ball.lastTouchKey;

			const scorer = this.all.find((p) => p.key === scorerKey);

			const timeSec = this.clockSec;
			this.goals.push({
				timeSec,
				team: teamKey,
				playerKey: scorer ? scorer.key : null,
			});

			if (scorer) {
				const cur = this.goalsByPlayer.get(scorer.key) || 0;
				this.goalsByPlayer.set(scorer.key, cur + 1);
			}
		},

		shouldEndGame() {
			const cfg = this.config;
			if (!cfg) return false;

			if (cfg.mode === "goals") {
				return this.scoreA >= cfg.goalTarget || this.scoreB >= cfg.goalTarget;
			}
			if (cfg.mode === "time") {
				return this.clockSec >= cfg.timeLimitSec;
			}
			return false;
		},

		endGame() {
			const topByTeam = (teamKey) => {
				let best = null;
				let bestG = -1;
				for (const p of this.all.filter((x) => x.teamKey === teamKey)) {
					const g = this.goalsByPlayer.get(p.key) || 0;
					if (g > bestG) {
						bestG = g;
						best = p;
					}
				}
				return best ? `${best.name} (${bestG})` : "-";
			};

			const posse = this.getPossessionPerc();

			const winner =
				this.scoreA > this.scoreB
					? this.teamA.data.name
					: this.scoreB > this.scoreA
						? this.teamB.data.name
						: "Empate";

			const goalsFmt = this.goals.map((g) => {
				const p = this.all.find((x) => x.key === g.playerKey);
				return {
					time: fmtClock(g.timeSec),
					team: g.team === "A" ? this.teamA.data.name : this.teamB.data.name,
					player: p ? p.name : "(desconhecido)",
				};
			});

			const result = {
				scoreA: this.scoreA,
				scoreB: this.scoreB,
				winner,
				mvpA: topByTeam("A"),
				mvpB: topByTeam("B"),
				posseA: posse.a,
				posseB: posse.b,
				goals: goalsFmt,
			};

			this.state = "menu";

			if (typeof this.config.onGameOver === "function") {
				this.config.onGameOver(result);
			}
		},
	});
}
