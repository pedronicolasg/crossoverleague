import { applyAI } from "./modules/ai.js";
import { applyAudio } from "./modules/audio.js";
import { applyCollisions } from "./modules/collisions.js";
import { applyFormation } from "./modules/formation.js";
import { applyGoals } from "./modules/goals.js";
import { applyHuman } from "./modules/human.js";
import { applyKick } from "./modules/kick.js";
import { applyLoop } from "./modules/loop.js";
import { applyPhysics } from "./modules/physics.js";
import { applyPossession } from "./modules/possession.js";
import { applyRender } from "./modules/render.js";
import { applyStamina } from "./modules/stamina.js";
import { applyTeams } from "./modules/teams.js";
import { applyWorld } from "./modules/world.js";

export const Game = {
	state: "menu",

	W: 0,
	H: 0,
	field: null,
	goal: null,
	area: null,

	imgCache: new Map(),

	config: null,

	clockSec: 0,
	scoreA: 0,
	scoreB: 0,

	goals: [],
	goalsByPlayer: new Map(),
	possessionSecA: 0,
	possessionSecB: 0,

	ball: {
		x: 0,
		y: 0,
		r: 10,
		vx: 0,
		vy: 0,
		friction: 0.986,
		maxSpeed: 980,

		lastKickKey: null,
		lastKickTeam: null,

		lastTeamTouchKey: { A: null, B: null },

		kickHistory: [],

		lastTouchKey: null,
		lastTouchTeam: null,
	},

	teamA: null,
	teamB: null,
	all: [],
	human: null,

	POSSESSION_RADIUS_PAD: 18,

	CHARGE_MAX_MS: 150,
	POWER_MIN: 420,
	POWER_MAX: 1150,

	insetFactor: 0.055,

	goalCooldown: 0,

	lastT: performance.now(),

	start(cfg) {
		this.config = cfg;
		this.state = "playing";
		this.resize();

		this.setupTeams(cfg);
		this.resetMatchState();
		this.loopStart();
	},

	stopToMenu() {
		this.state = "menu";
	},

	resetMatchState() {
		this.clockSec = 0;
		this.scoreA = 0;
		this.scoreB = 0;
		this.goals = [];
		this.goalsByPlayer = new Map();
		this.possessionSecA = 0;
		this.possessionSecB = 0;

		this.resetBallAndTeams(true);
	},
};

applyAudio(Game);
applyWorld(Game);
applyTeams(Game);
applyFormation(Game);
applyStamina(Game);
applyKick(Game);
applyPossession(Game);
applyGoals(Game);
applyPhysics(Game);
applyCollisions(Game);
applyAI(Game);
applyHuman(Game);
applyRender(Game);
applyLoop(Game);
