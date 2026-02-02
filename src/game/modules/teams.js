import { assetLogo, assetPlayer } from "../../core/assets.js";

export function applyTeams(Game) {
	Object.assign(Game, {
		setupTeams(cfg) {
			const tA = window.GAME_TEAMS.find((t) => t.id === cfg.teamAId);
			const tB = window.GAME_TEAMS.find((t) => t.id === cfg.teamBId);

			const kitA = cfg.kitA; // 'A'|'B'
			const kitB = Math.random() < 0.5 ? "A" : "B";

			this.teamA = this.makeTeam("A", "left", tA, kitA);
			this.teamB = this.makeTeam("B", "right", tB, kitB);

			this.applyUserLineup(cfg);
			this.applyCpuLineupRandom(this.teamB);

			this.all = [...this.teamA.players, ...this.teamB.players];
			this.human = this.teamA.players.find((p) => p.isHuman);
		},

		makeTeam(key, side, teamData, kit) {
			return {
				key,
				side,
				data: teamData,
				kit,
				logoSrc: teamData?.logo || assetLogo(teamData?.id),
				players: [],
			};
		},

		makePlayer(teamKey, role, isHuman, displayName, imgSrc, kitUsed) {
			const r = Math.max(14, Math.min(this.W, this.H) * 0.017);
			const cpuInsane = this.config.cpuLevel === "insane";

			const baseSpeedHuman = 315;
			const baseSpeedCPU = cpuInsane ? 315 : 295;

			return {
				teamKey,
				role,
				isHuman,
				name: displayName,
				kit: kitUsed,

				x: 0,
				y: 0,
				r,
				baseSpeed: isHuman ? baseSpeedHuman : baseSpeedCPU,
				sprintMult: 1.22,

				stamina: { v: 1, drain: 0.55, regen: 0.3 },
				charge: { active: false, t0: 0, value01: 0 },

				ai: {
					target: { x: 0, y: 0 },
					wantSprint: false,

					lastPassTo: null,
					passRepeatCount: 0,
					passCooldowns: new Map(),

					stuck: { t: 0, x: 0, y: 0 },

					lastKickAtSec: -999,
				},

				imgSrc,
				img: null,

				key: `${teamKey}:${role}:${displayName}:${Math.random().toString(16).slice(2)}`,
			};
		},

		createEmptyLineup(team) {
			const roles = ["GK", "LB", "RB", "DM", "ST"];
			for (const role of roles) {
				team.players.push(
					this.makePlayer(team.key, role, false, role, "", team.kit),
				);
			}
		},

		applyUserLineup(cfg) {
			this.createEmptyLineup(this.teamA);
			this.createEmptyLineup(this.teamB);

			const teamData = this.teamA.data;
			const roster = teamData.roster;

			const pickSafe = (id, fallbackIdx) =>
				roster.find((p) => p.id === id) || roster[fallbackIdx] || roster[0];

			const human = pickSafe(cfg.humanPlayerId, 0);
			const lb = pickSafe(cfg.pickLB, 1);
			const rb = pickSafe(cfg.pickRB, 2);
			const dm = pickSafe(cfg.pickDM, 3);

			const used = new Set([human.id]);
			const fix = (p) => {
				if (!used.has(p.id)) {
					used.add(p.id);
					return p;
				}
				const alt = roster.find((x) => x.pref !== "GK" && !used.has(x.id)) || p;
				used.add(alt.id);
				return alt;
			};
			const lb2 = fix(lb);
			const rb2 = fix(rb);
			const dm2 = fix(dm);

			const kitTeam = this.teamA.kit;
			const kitGK = kitTeam === "A" ? "B" : "A";

			for (const pl of this.teamA.players) {
				let chosen = null;
				let kitUsed = kitTeam;

				if (pl.role === "GK") {
					chosen = roster.find((p) => p.pref === "GK") || {
						id: "gk",
						name: "GK",
					};
					kitUsed = kitGK;
				}
				if (pl.role === "LB") chosen = lb2;
				if (pl.role === "RB") chosen = rb2;
				if (pl.role === "DM") chosen = dm2;
				if (pl.role === "ST") chosen = human;

				const isHuman = pl.role === "ST";
				pl.isHuman = isHuman;
				pl.name = chosen.name;
				pl.kit = kitUsed;
				pl.imgSrc = assetPlayer(teamData.id, kitUsed, chosen.id);
			}

			this.teamA.players.forEach((p) => this.loadPlayerImage(p));
		},

		applyCpuLineupRandom(team) {
			const roster = team.data.roster;
			const kitTeam = team.kit;
			const kitGK = kitTeam === "A" ? "B" : "A";

			const nonGK = roster.filter((p) => p.pref !== "GK");
			const gk = roster.find((p) => p.pref === "GK") || {
				id: "gk",
				name: "GK",
			};

			const pickRand = () => nonGK[Math.floor(Math.random() * nonGK.length)];
			const picks = [pickRand(), pickRand(), pickRand(), pickRand()];

			const used = new Set();
			const uniq = (p) => {
				if (!used.has(p.id)) {
					used.add(p.id);
					return p;
				}
				const alt = nonGK.find((x) => !used.has(x.id)) || p;
				used.add(alt.id);
				return alt;
			};
			const lb = uniq(picks[0]);
			const rb = uniq(picks[1]);
			const dm = uniq(picks[2]);
			const st = uniq(picks[3]);

			for (const pl of team.players) {
				let chosen = null;
				let kitUsed = kitTeam;

				if (pl.role === "GK") {
					chosen = gk;
					kitUsed = kitGK;
				}
				if (pl.role === "LB") chosen = lb;
				if (pl.role === "RB") chosen = rb;
				if (pl.role === "DM") chosen = dm;
				if (pl.role === "ST") chosen = st;

				pl.isHuman = false;
				pl.name = chosen.name;
				pl.kit = kitUsed;
				pl.imgSrc = assetPlayer(team.data.id, kitUsed, chosen.id);
			}

			team.players.forEach((p) => this.loadPlayerImage(p));
		},
	});
}
