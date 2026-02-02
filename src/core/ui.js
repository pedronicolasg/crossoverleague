export function uiRetro() {
	return {
		screen: "splash",

		get state() {
			return this.screen === "playing"
				? "playing"
				: this.screen === "gameover"
					? "gameover"
					: "menu";
		},

		teams: [],
		teamAId: null,
		teamBId: null,

		mode: "goals",
		goalTarget: 5,
		timeLimitMin: 3,
		cpuLevel: "hard",

		kitA: "A",
		humanPlayerId: null,
		pickLB: null,
		pickRB: null,
		pickDM: null,

		teamA: { name: "Time A", logo: "" },
		teamB: { name: "Time B", logo: "" },
		scoreA: 0,
		scoreB: 0,
		clock: "00:00",
		posseA: 50,
		posseB: 50,

		goalsList: [],
		goalsA: [],
		goalsB: [],
		mvpA: "-",
		mvpB: "-",

		lineupA: [],
		lineupB: [],

		get modeLabel() {
			return this.mode === "goals" ? "Modo: gols" : "Modo: tempo";
		},

		get rosterAFiltered() {
			const t = this.teams.find((x) => x.id === this.teamAId);
			if (!t) return [];
			return t.roster.filter((p) => p.pref !== "GK");
		},

		init() {
			this.teams = window.GAME_TEAMS || [];
			this.teamAId = this.teams[0]?.id ?? null;
			this.teamBId =
				this.teams.find((t) => t.id !== this.teamAId)?.id ??
				this.teams[1]?.id ??
				null;

			this.syncTeamHeaders();
			this.bootstrapRosterA();
		},

		syncTeamHeaders() {
			const ta = this.teams.find((t) => t.id === this.teamAId);
			const tb = this.teams.find((t) => t.id === this.teamBId);
			this.teamA = {
				name: ta?.name ?? "Time A",
				logo: ta?.logo ?? "",
			};
			this.teamB = {
				name: tb?.name ?? "Time B",
				logo: tb?.logo ?? "",
			};
		},

		bootstrapRosterA() {
			const r = this.rosterAFiltered;
			if (!r.length) return;
			this.humanPlayerId = r[0].id;
			this.pickLB = r[1]?.id ?? r[0].id;
			this.pickRB = r[2]?.id ?? r[0].id;
			this.pickDM = r[3]?.id ?? r[0].id;
		},

		selectTeamA(id) {
			this.teamAId = id;
			if (this.teamBId === id) {
				const alt = this.teams.find((t) => t.id !== id);
				this.teamBId = alt?.id ?? this.teamBId;
			}
			this.syncTeamHeaders();
			this.bootstrapRosterA();
		},

		selectTeamB(id) {
			if (id === this.teamAId) return;
			this.teamBId = id;
			this.syncTeamHeaders();
		},

		randomizeA() {
			const r = this.rosterAFiltered;
			if (!r.length) return;
			const pick = () => r[Math.floor(Math.random() * r.length)].id;
			this.humanPlayerId = pick();
			this.pickLB = pick();
			this.pickRB = pick();
			this.pickDM = pick();
			this.kitA = Math.random() < 0.5 ? "A" : "B";
		},

		playerImg(teamId, kit, playerId) {
			return `assets/teams/${teamId}/kit${kit}/${playerId}.jpg`;
		},

		startGame() {
			this.screen = "playing";
			this.syncTeamHeaders();

			window.Game.start({
				mode: this.mode,
				goalTarget: this.goalTarget,
				timeLimitSec: Math.max(10, this.timeLimitMin * 60),
				cpuLevel: this.cpuLevel,

				teamAId: this.teamAId,
				teamBId: this.teamBId,

				kitA: this.kitA,
				humanPlayerId: this.humanPlayerId,
				pickLB: this.pickLB,
				pickRB: this.pickRB,
				pickDM: this.pickDM,

				onHUD: (hud) => {
					this.scoreA = hud.scoreA;
					this.scoreB = hud.scoreB;
					this.clock = hud.clock;
					this.posseA = hud.posseA;
					this.posseB = hud.posseB;
				},

				onGameOver: (result) => {
					try {
						this.lineupA = (window.Game.teamA?.players || []).map((p) => ({
							name: p.name,
							role: p.role,
							img: p.imgSrc,
						}));
						this.lineupB = (window.Game.teamB?.players || []).map((p) => ({
							name: p.name,
							role: p.role,
							img: p.imgSrc,
						}));
					} catch {
						this.lineupA = [];
						this.lineupB = [];
					}

					this.scoreA = result.scoreA;
					this.scoreB = result.scoreB;
					this.mvpA = result.mvpA || "-";
					this.mvpB = result.mvpB || "-";
					this.posseA = result.posseA;
					this.posseB = result.posseB;

					this.goalsList = (result.goals || []).map((g, idx) => ({
						...g,
						idx,
					}));

					const nameA = this.teamA.name;
					const nameB = this.teamB.name;

					this.goalsA = this.goalsList.filter((g) => g.team === nameA);
					this.goalsB = this.goalsList.filter((g) => g.team === nameB);

					this.screen = "gameover";
				},
			});
		},

		goalPlayerImg(side, playerName) {
			const list = side === "A" ? this.lineupA : this.lineupB;
			const found = list.find((p) => p.name === playerName);
			return found?.img;
		},

		isMvp(side, playerName) {
			const mvp = side === "A" ? this.mvpA : this.mvpB;
			if (!mvp || mvp === "-") return false;
			const nameOnly = mvp.split(" (")[0].trim();
			return nameOnly === playerName;
		},

		backToMenuInitial() {
			window.Game.stopToMenu();
			this.screen = "splash";

			this.scoreA = 0;
			this.scoreB = 0;
			this.clock = "00:00";
			this.posseA = 50;
			this.posseB = 50;
		},
	};
}
