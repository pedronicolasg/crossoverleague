import { clamp, dist, inRectPoint, lerp } from "../../core/utils.js";

export function applyAI(Game) {
	Object.assign(Game, {
		teamObj(teamKey) {
			return teamKey === "A" ? this.teamA : this.teamB;
		},
		otherTeamObj(teamKey) {
			return teamKey === "A" ? this.teamB : this.teamA;
		},
		isHumanPlayer(p) {
			return !!this.human && p === this.human;
		},

		goalCenterFor(team) {
			if (team.side === "left")
				return { x: this.goal.rightLineX, y: this.field.y + this.field.h / 2 };
			return { x: this.goal.leftLineX, y: this.field.y + this.field.h / 2 };
		},

		ballInKeeperArea(team) {
			const rect = this.keeperRect(team);
			return inRectPoint(rect, this.ball.x, this.ball.y);
		},

		smartClampTarget(tx, ty) {
			const inset = Math.max(
				40,
				Math.min(this.field.w, this.field.h) * this.insetFactor,
			);
			tx = clamp(tx, this.field.x + inset, this.field.x + this.field.w - inset);
			ty = clamp(ty, this.field.y + inset, this.field.y + this.field.h - inset);
			return { tx, ty };
		},

		predictBallPoint(leadSec, ballLike = null) {
			const b = ballLike || this.ball;
			return { x: b.x + b.vx * leadSec, y: b.y + b.vy * leadSec };
		},

		separationVector(p, radius = 46) {
			let ax = 0,
				ay = 0;
			for (const q of this.all) {
				if (q === p) continue;
				const dx = p.x - q.x;
				const dy = p.y - q.y;
				const d = Math.hypot(dx, dy);
				if (d > 0.001 && d < radius) {
					const w = (radius - d) / radius;
					ax += (dx / d) * w;
					ay += (dy / d) * w;
				}
			}
			return { x: ax, y: ay };
		},

		distPointToSegment(px, py, ax, ay, bx, by) {
			const abx = bx - ax,
				aby = by - ay;
			const apx = px - ax,
				apy = py - ay;
			const ab2 = abx * abx + aby * aby;
			if (ab2 < 0.0001) return Math.hypot(px - ax, py - ay);
			let t = (apx * abx + apy * aby) / ab2;
			t = clamp(t, 0, 1);
			const cx = ax + abx * t,
				cy = ay + aby * t;
			return Math.hypot(px - cx, py - cy);
		},

		localPressureAt(x, y, otherTeam) {
			let pr = 0;
			for (const opp of otherTeam.players) {
				const d = Math.hypot(opp.x - x, opp.y - y);
				if (d < 140) pr += (140 - d) / 140;
			}
			return pr;
		},

		isPassLaneSafe(fromX, fromY, toX, toY, otherTeam, laneRadius = 26) {
			for (const opp of otherTeam.players) {
				if (opp.role === "GK") continue;
				const d = this.distPointToSegment(opp.x, opp.y, fromX, fromY, toX, toY);
				if (d < laneRadius) return false;
			}
			return true;
		},

		ensureAIState(p) {
			if (!p.ai) p.ai = {};
			if (!p.ai.stuck) p.ai.stuck = { t: 0, x: p.x, y: p.y };

			if (p.ai.reactDelay == null)
				p.ai.reactDelay = 0.12 + Math.random() * 0.18;
			if (p.ai.nextThinkAt == null) p.ai.nextThinkAt = 0;
			if (!p.ai.seenBall)
				p.ai.seenBall = { x: this.ball.x, y: this.ball.y, vx: 0, vy: 0 };
			if (p.ai.ballNoise == null) p.ai.ballNoise = 4 + Math.random() * 6;

			if (p.ai.bravery == null) p.ai.bravery = 0.35 + Math.random() * 0.5;
			if (p.ai.vision == null) p.ai.vision = 0.35 + Math.random() * 0.5;
			if (p.ai.error == null) p.ai.error = 0.06 + Math.random() * 0.1;

			if (p.ai.holdUntil == null) p.ai.holdUntil = 0;
			if (!p.ai.passCooldowns) p.ai.passCooldowns = new Map();
		},

		perceivedBall(p) {
			this.ensureAIState(p);

			if (this.clockSec >= p.ai.nextThinkAt) {
				p.ai.nextThinkAt = this.clockSec + p.ai.reactDelay;

				const n = p.ai.ballNoise;
				p.ai.seenBall.x = this.ball.x + (Math.random() * 2 - 1) * n;
				p.ai.seenBall.y = this.ball.y + (Math.random() * 2 - 1) * n;

				const vv = 0.92 + Math.random() * 0.16;
				p.ai.seenBall.vx = this.ball.vx * vv;
				p.ai.seenBall.vy = this.ball.vy * vv;
			}

			return p.ai.seenBall;
		},

		ensureTeamAI(team) {
			if (!team.ai) team.ai = { chaserKey: null, lockUntil: 0 };
		},

		chooseChaser(team) {
			this.ensureTeamAI(team);

			const teamAI = team.ai;
			const now = this.clockSec;

			if (teamAI.chaserKey && now < teamAI.lockUntil) {
				const keep = team.players.find((p) => p.key === teamAI.chaserKey);
				if (keep && keep.role !== "GK" && !this.isHumanPlayer(keep))
					return keep;
			}

			let best = null;
			let bestScore = Infinity;

			for (const p of team.players) {
				if (p.role === "GK") continue;
				if (this.isHumanPlayer(p)) continue;

				this.ensureAIState(p);
				const b = this.perceivedBall(p);

				const lead = this.config.cpuLevel === "insane" ? 0.14 : 0.11;
				const pred = this.predictBallPoint(lead, b);

				const dPred = Math.hypot(p.x - pred.x, p.y - pred.y);

				const rolePenalty =
					p.role === "DM" ? 28 : p.role === "LB" || p.role === "RB" ? 14 : 0;

				const a = this.anchor(team, p.role);
				const breakShape = Math.hypot(p.x - a.x, p.y - a.y) * 0.15;

				const staminaPenalty = (1 - (p.stamina?.v ?? 1)) * 45;

				const score = dPred + rolePenalty + breakShape + staminaPenalty;

				if (score < bestScore) {
					bestScore = score;
					best = p;
				}
			}

			const current =
				teamAI.chaserKey &&
				team.players.find((p) => p.key === teamAI.chaserKey);
			if (
				current &&
				current.role !== "GK" &&
				!this.isHumanPlayer(current) &&
				best &&
				best !== current
			) {
				const b = this.perceivedBall(current);
				const lead = this.config.cpuLevel === "insane" ? 0.14 : 0.11;
				const pred = this.predictBallPoint(lead, b);
				const dCur = Math.hypot(current.x - pred.x, current.y - pred.y);
				const dBest = Math.hypot(best.x - pred.x, best.y - pred.y);

				if (dCur <= dBest + 18) best = current;
			}

			if (best) {
				teamAI.chaserKey = best.key;
				teamAI.lockUntil = now + 0.35 + Math.random() * 0.25;
			}

			return best;
		},

		ballCarrier(team) {
			let best = null;
			let bd = Infinity;
			for (const p of team.players) {
				const d = dist(p, this.ball);
				if (d < bd) {
					bd = d;
					best = p;
				}
			}
			const thresh = (best?.r ?? 18) + this.ball.r + 18;
			return best && bd <= thresh ? best : null;
		},

		updateStuck(p, dt) {
			this.ensureAIState(p);
			const moved = Math.hypot(p.x - p.ai.stuck.x, p.y - p.ai.stuck.y);
			if (moved < 2.0) p.ai.stuck.t += dt;
			else {
				p.ai.stuck.t = 0;
				p.ai.stuck.x = p.x;
				p.ai.stuck.y = p.y;
			}
		},

		isCornerScrum() {
			const inset = Math.max(40, Math.min(this.field.w, this.field.h) * 0.07);
			const nearLeft = this.ball.x < this.field.x + inset;
			const nearRight = this.ball.x > this.field.x + this.field.w - inset;
			const nearTop = this.ball.y < this.field.y + inset;
			const nearBot = this.ball.y > this.field.y + this.field.h - inset;

			if (!((nearLeft || nearRight) && (nearTop || nearBot))) return false;

			let close = 0;
			for (const p of this.all) {
				if (Math.hypot(p.x - this.ball.x, p.y - this.ball.y) < 44) close++;
			}
			return close >= 3;
		},

		humanIsAdvanced() {
			if (!this.human) return false;
			const team = this.teamObj(this.human.teamKey);
			const fx = this.field.x,
				fw = this.field.w;

			if (team.side === "left") return this.human.x > fx + fw * 0.67;
			return this.human.x < fx + fw * 0.33;
		},

		aiTarget(p, team, other, chaser) {
			this.ensureAIState(p);

			if (this.isHumanPlayer(p)) return { x: p.x, y: p.y, wantSprint: false };

			const b = this.perceivedBall(p);

			if (p.role === "GK") {
				const rect = this.keeperRect(team);
				const base = this.anchor(team, "GK");
				const ty = clamp(b.y, rect.y + 18, rect.y + rect.h - 18);

				if (this.ballInKeeperArea(team)) {
					const tx = clamp(this.ball.x, rect.x + 18, rect.x + rect.w - 18);
					const yy = clamp(this.ball.y, rect.y + 18, rect.y + rect.h - 18);
					return {
						x: tx,
						y: yy,
						wantSprint: p.stamina.v > 0.35 && dist(p, this.ball) > 55,
					};
				}

				const x = clamp(base.x, rect.x + 18, rect.x + rect.w - 18);

				let targetY = ty;
				const bx = this.ball.x,
					by = this.ball.y;
				const vx = this.ball.vx,
					vy = this.ball.vy;

				const defendX = x;
				const t = Math.abs(vx) < 0.001 ? null : (defendX - bx) / vx;

				if (t !== null && t > 0 && t < 1.2) {
					const py = by + vy * t;
					targetY = clamp(py, rect.y + 18, rect.y + rect.h - 18);
				}

				const incoming = team.side === "left" ? vx < -40 : vx > 40;
				const wantSprint =
					incoming && p.stamina.v > 0.3 && Math.abs(targetY - p.y) > 26;

				return { x, y: targetY, wantSprint };
			}

			const a = this.anchor(team, p.role);
			const dir = team.side === "left" ? 1 : -1;
			const isChaser = p === chaser;

			const otherCarrier = this.ballCarrier(other);
			const myCarrier = this.ballCarrier(team);

			const ballOnMyHalf =
				team.side === "left"
					? b.x < this.field.x + this.field.w * 0.55
					: b.x > this.field.x + this.field.w * 0.45;

			let tx = a.x;
			let ty = a.y;

			const w = 8;
			const tW = (this.clockSec * 1.7 + (p.key?.charCodeAt?.(0) ?? 0)) % 10;
			const wanderY = (Math.sin(tW) * w * 0.35) | 0;

			if (isChaser) {
				const lead = this.config.cpuLevel === "insane" ? 0.14 : 0.11;
				const pred = this.predictBallPoint(lead, b);

				tx = pred.x;
				ty = pred.y + wanderY;

				if (this.isCornerScrum()) {
					const bias =
						p.role === "LB"
							? -36
							: p.role === "RB"
								? 36
								: p.role === "DM"
									? 18
									: -18;
					ty += bias;
				}
			} else {
				ty = lerp(a.y, b.y, 0.14) + wanderY;

				if (otherCarrier && !myCarrier) {
					const g = this.goalCenterFor(team);
					const midX = lerp(otherCarrier.x, g.x, 0.58);
					const midY = lerp(otherCarrier.y, g.y, 0.58);

					if (p.role === "DM") {
						tx = clamp(
							midX,
							this.field.x + this.field.w * 0.35,
							this.field.x + this.field.w * 0.65,
						);
						ty = clamp(
							midY,
							this.field.y + this.field.h * 0.35,
							this.field.y + this.field.h * 0.65,
						);
					}

					if (p.role === "LB") {
						tx = lerp(a.x, midX, 0.35);
						ty = lerp(this.field.y + this.field.h * 0.26, midY, 0.35);
					}

					if (p.role === "RB") {
						tx = lerp(a.x, midX, 0.35);
						ty = lerp(this.field.y + this.field.h * 0.74, midY, 0.35);
					}
				}

				if (myCarrier && myCarrier.teamKey === team.key) {
					if (p.role === "LB") {
						tx = a.x + dir * this.field.w * 0.09;
						ty = this.field.y + this.field.h * 0.26;
					}
					if (p.role === "RB") {
						tx = a.x + dir * this.field.w * 0.09;
						ty = this.field.y + this.field.h * 0.74;
					}
					if (p.role === "DM") {
						tx = lerp(a.x, myCarrier.x - dir * 75, 0.55);
						ty = lerp(a.y, myCarrier.y, 0.22);
					}
				} else {
					if (!ballOnMyHalf) {
						if (p.role === "LB") {
							tx = a.x + dir * this.field.w * 0.08;
							ty = this.field.y + this.field.h * 0.26;
						}
						if (p.role === "RB") {
							tx = a.x + dir * this.field.w * 0.08;
							ty = this.field.y + this.field.h * 0.74;
						}
						if (p.role === "DM") {
							tx = clamp(
								b.x - dir * this.field.w * 0.1,
								this.field.x + this.field.w * 0.35,
								this.field.x + this.field.w * 0.65,
							);
							ty = lerp(a.y, b.y, 0.24);
						}
						if (p.role === "ST") {
							tx = clamp(
								b.x + dir * 90,
								this.field.x + this.field.w * 0.3,
								this.field.x + this.field.w * 0.7,
							);
							ty = lerp(a.y, b.y, 0.32);
						}
					} else {
						if (p.role === "DM") {
							tx = lerp(a.x, b.x, 0.16);
							ty = clamp(
								lerp(a.y, b.y, 0.26),
								this.field.y + this.field.h * 0.35,
								this.field.y + this.field.h * 0.65,
							);
						}
					}
				}
			}

			if (team.key === "A" && this.humanIsAdvanced() && !isChaser) {
				if (p.role === "LB") {
					tx = this.ball.x + dir * 90;
					ty = this.field.y + this.field.h * 0.28;
				}
				if (p.role === "RB") {
					tx = this.ball.x + dir * 90;
					ty = this.field.y + this.field.h * 0.72;
				}
				if (p.role === "DM") {
					tx = this.field.x + this.field.w * 0.5;
					ty = lerp(this.field.y + this.field.h * 0.5, this.ball.y, 0.12);
				}
			}

			let { tx: cx, ty: cy } = this.smartClampTarget(tx, ty);

			if (p.ai.stuck.t > 0.65) {
				cx = lerp(cx, this.field.x + this.field.w * 0.5, 0.35);
				cy = lerp(cy, this.field.y + this.field.h * 0.5, 0.35);
			}

			const dBall = dist(p, this.ball);

			const wantSprint =
				(isChaser && p.stamina.v > 0.42 && dBall > 85) ||
				(!isChaser && p.stamina.v > 0.6 && dist(p, { x: cx, y: cy }) > 120);

			return { x: cx, y: cy, wantSprint };
		},

		moveToward(p, tx, ty, dt, sprinting) {
			const sep = this.separationVector(p, 48);
			const sx = tx + sep.x * 42;
			const sy = ty + sep.y * 42;

			const dx = sx - p.x,
				dy = sy - p.y;
			const d = Math.hypot(dx, dy);
			if (d < 1) return;

			const nx = dx / d,
				ny = dy / d;
			const sp = this.currentSpeed(p, sprinting);

			p.x += nx * sp * dt;
			p.y += ny * sp * dt;

			if (p.role === "GK") {
				const rect =
					p.teamKey === "A"
						? this.keeperRect(this.teamA)
						: this.keeperRect(this.teamB);
				this.clampToRect(p, rect);
			} else {
				p.x = clamp(p.x, this.field.x + p.r, this.field.x + this.field.w - p.r);
				p.y = clamp(p.y, this.field.y + p.r, this.field.y + this.field.h - p.r);
			}
		},

		isGoodShot(team) {
			const g = this.goalCenterFor(team);
			const d = Math.hypot(g.x - this.ball.x, g.y - this.ball.y);
			const yPenalty = Math.abs(
				this.ball.y - (this.field.y + this.field.h / 2),
			);
			return d < this.field.w * 0.38 && yPenalty < this.field.h * 0.26;
		},

		aimWithError(cpu, baseX, baseY, pressure01 = 0) {
			this.ensureAIState(cpu);

			const lvlMul = this.config.cpuLevel === "insane" ? 0.55 : 1.0;

			const e = cpu.ai.error * lvlMul;
			const pr = clamp(pressure01, 0, 1);

			const visionMul = 1.15 - cpu.ai.vision * 0.65;

			const mag = (8 + pr * 18) * e * visionMul;
			const ox = (Math.random() * 2 - 1) * mag;
			const oy = (Math.random() * 2 - 1) * mag;

			return { x: baseX + ox, y: baseY + oy };
		},

		choosePassTarget(cpu, team, other) {
			const g = this.goalCenterFor(team);
			const nowSec = this.clockSec;

			let best = null;
			let bestScore = -Infinity;

			const fromX = this.ball.x;
			const fromY = this.ball.y;

			const cpuPressure = this.localPressureAt(cpu.x, cpu.y, other);
			const pressure01 = clamp(cpuPressure / 2.5, 0, 1);

			for (const mate of team.players) {
				if (mate === cpu) continue;
				if (mate.role === "GK") continue;

				const until = cpu.ai.passCooldowns.get(mate.key);
				if (until && until > nowSec) continue;

				const laneR = 24 + (1 - cpu.ai.vision) * 14;
				const safe = this.isPassLaneSafe(
					fromX,
					fromY,
					mate.x,
					mate.y,
					other,
					laneR,
				);
				if (!safe && pressure01 < 0.55) continue;

				const prog = -Math.hypot(g.x - mate.x, g.y - mate.y);

				let nearest = Infinity;
				for (const opp of other.players) {
					const d = Math.hypot(opp.x - mate.x, opp.y - mate.y);
					if (d < nearest) nearest = d;
				}
				const open = clamp(nearest / 140, 0, 1);

				let danger = 0;
				for (const opp of other.players) {
					const d = Math.hypot(opp.x - mate.x, opp.y - mate.y);
					if (d < 95) danger += (95 - d) / 95;
				}

				const passLen = Math.hypot(mate.x - fromX, mate.y - fromY);

				const shortBias = lerp(1.0, 0.7, pressure01);

				const score =
					prog * 0.9 + open * 120 - danger * 110 - passLen * (0.22 / shortBias);

				if (score > bestScore) {
					bestScore = score;
					best = mate;
				}
			}

			if (!best) {
				for (const mate of team.players) {
					if (mate === cpu) continue;
					if (mate.role === "GK") continue;

					const passLen = Math.hypot(mate.x - fromX, mate.y - fromY);
					const prog = -Math.hypot(g.x - mate.x, g.y - mate.y);

					const score = prog * 0.8 - passLen * 0.35;
					if (score > bestScore) {
						bestScore = score;
						best = mate;
					}
				}
			}

			return best;
		},

		cpuWithBallDecision(cpu, team, other, dt) {
			if (this.isHumanPlayer(cpu)) return;

			this.ensureAIState(cpu);

			const d = dist(cpu, this.ball);
			if (d > cpu.r + this.ball.r + 14) return;

			if (cpu.ai.holdUntil > this.clockSec) return;

			const pressure = this.localPressureAt(cpu.x, cpu.y, other);
			const pressure01 = clamp(pressure / 2.5, 0, 1);

			const holdBase = this.config.cpuLevel === "insane" ? 0.12 : 0.18;
			if (
				Math.random() <
				holdBase * (1 - pressure01) * (0.9 - cpu.ai.bravery * 0.4)
			) {
				cpu.ai.holdUntil = this.clockSec + 0.1 + Math.random() * 0.18;
				return;
			}

			if (cpu.role === "GK") {
				this.attemptKick(cpu, 1.0, false, null);
				cpu.charge.value01 = 1.0;
				cpu.ai.holdUntil = this.clockSec + 0.08;
				return;
			}

			if (this.isGoodShot(team) && pressure01 < 0.85) {
				const g = this.goalCenterFor(team);
				const dg = Math.hypot(g.x - this.ball.x, g.y - this.ball.y);
				let t01 = clamp(1 - dg / (this.field.w * 0.45), 0.35, 1.0);
				t01 = clamp(t01 + (Math.random() * 2 - 1) * 0.06, 0.32, 1.0);

				this.attemptKick(cpu, t01, false, null);
				cpu.charge.value01 = t01;

				cpu.ai.holdUntil = this.clockSec + 0.1 + Math.random() * 0.12;
				return;
			}

			const target = this.choosePassTarget(cpu, team, other);
			if (target) {
				const passLen = Math.hypot(
					target.x - this.ball.x,
					target.y - this.ball.y,
				);

				let t01 = clamp(passLen / (this.field.w * 0.45), 0.22, 0.88);

				t01 = clamp(t01 + pressure01 * 0.1, 0.22, 0.95);

				const aimed = this.aimWithError(cpu, target.x, target.y, pressure01);
				const aimTarget = {
					x: aimed.x,
					y: aimed.y,
					key: target.key,
					role: target.role,
					teamKey: target.teamKey,
				};

				cpu.ai.passCooldowns.set(
					target.key,
					this.clockSec + 0.85 + Math.random() * 0.55,
				);

				this.attemptKick(cpu, t01, true, aimTarget);
				cpu.charge.value01 = t01;

				cpu.ai.holdUntil = this.clockSec + 0.08 + Math.random() * 0.14;
				return;
			}

			const clearPow = clamp(0.28 + pressure01 * 0.22, 0.25, 0.6);
			this.attemptKick(cpu, clearPow, true, null);
			cpu.charge.value01 = clearPow;

			cpu.ai.holdUntil = this.clockSec + 0.08 + Math.random() * 0.16;
		},
	});
}
