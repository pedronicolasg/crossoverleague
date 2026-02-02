import { keys } from "./keys.js";

export function bindKeyboard(Game) {
	let spaceHeld = false;

	window.addEventListener("keydown", (e) => {
		const k = e.key.toLowerCase();
		keys.add(k);

		if (k === " " && !spaceHeld && Game.state === "playing") {
			spaceHeld = true;
			const me = Game.human;
			me.charge.active = true;
			me.charge.t0 = performance.now();
		}

		if (k === "r" && Game.state === "playing") {
			Game.resetBallAndTeams(true);
		}

		Game.unlockAudio();
	});

	window.addEventListener("keyup", (e) => {
		const k = e.key.toLowerCase();
		keys.delete(k);

		if (k === " " && Game.state === "playing") {
			spaceHeld = false;
			const me = Game.human;
			if (me.charge.active) {
				const power01 = Game.getCharge01(me);
				me.charge.active = false;
				me.charge.value01 = 0;
				Game.attemptKick(me, power01, false, null);
			}
		}
	});
}
