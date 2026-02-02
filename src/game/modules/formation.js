import { clamp } from "../../core/utils.js";

export function applyFormation(Game) {
	Object.assign(Game, {
		anchor(team, role) {
			const fx = this.field.x,
				fy = this.field.y,
				fw = this.field.w,
				fh = this.field.h;
			const left = team.side === "left";

			if (left) {
				if (role === "GK") return { x: fx + fw * 0.06, y: fy + fh * 0.5 };
				if (role === "DM") return { x: fx + fw * 0.23, y: fy + fh * 0.5 };
				if (role === "LB") return { x: fx + fw * 0.23, y: fy + fh * 0.3 };
				if (role === "RB") return { x: fx + fw * 0.23, y: fy + fh * 0.7 };
				if (role === "ST") return { x: fx + fw * 0.42, y: fy + fh * 0.5 };
			} else {
				if (role === "GK") return { x: fx + fw * 0.94, y: fy + fh * 0.5 };
				if (role === "DM") return { x: fx + fw * 0.77, y: fy + fh * 0.5 };
				if (role === "LB") return { x: fx + fw * 0.77, y: fy + fh * 0.3 };
				if (role === "RB") return { x: fx + fw * 0.77, y: fy + fh * 0.7 };
				if (role === "ST") return { x: fx + fw * 0.58, y: fy + fh * 0.5 };
			}
			return { x: fx + fw * 0.5, y: fy + fh * 0.5 };
		},

		keeperRect(team) {
			return team.side === "left" ? this.area.left : this.area.right;
		},

		clampToRect(p, rect) {
			p.x = clamp(p.x, rect.x + p.r, rect.x + rect.w - p.r);
			p.y = clamp(p.y, rect.y + p.r, rect.y + rect.h - p.r);
		},

		resetBallAndTeams(resetBall = true) {
			const placeTeam = (team) => {
				for (const p of team.players) {
					const a = this.anchor(team, p.role);
					p.x = a.x;
					p.y = a.y;
					p.stamina.v = 1;
					p.charge.active = false;
					p.charge.value01 = 0;
					p.ai.lastPassTo = null;
					p.ai.passRepeatCount = 0;
					p.ai.passCooldowns = new Map();
					p.ai.stuck = { t: 0, x: p.x, y: p.y };
				}
				const gk = team.players.find((x) => x.role === "GK");
				if (gk) this.clampToRect(gk, this.keeperRect(team));
			};

			placeTeam(this.teamA);
			placeTeam(this.teamB);

			if (resetBall) {
				this.ball.x = this.field.x + this.field.w / 2;
				this.ball.y = this.field.y + this.field.h / 2;
				this.ball.vx = 0;
				this.ball.vy = 0;
				this.ball.lastTouchKey = null;
				this.ball.lastTouchTeam = null;

				this.ball.lastKickKey = null;
				this.ball.lastKickTeam = null;
				this.ball.lastTeamTouchKey = { A: null, B: null };
				this.ball.kickHistory = [];
			}
		},
	});
}
