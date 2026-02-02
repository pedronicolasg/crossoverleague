import { clamp, lerp } from "../../core/utils.js";

export function applyAudio(Game) {
	Object.assign(Game, {
		goalSound: new Audio("assets/sfx/goal.mp3"),
		kickSound: new Audio("assets/sfx/kick.wav"),
		audioUnlocked: false,

		unlockAudio() {
			if (this.audioUnlocked) return;

			this.goalSound.volume = 0.01;
			this.goalSound
				.play()
				.then(() => {
					this.goalSound.pause();
					this.goalSound.currentTime = 0;
					this.kickSound.volume = 0.01;
					return this.kickSound.play();
				})
				.then(() => {
					this.kickSound.pause();
					this.kickSound.currentTime = 0;
					this.audioUnlocked = true;
					this.goalSound.volume = 0.85;
				})
				.catch(() => {});
		},

		playGoal() {
			if (!this.audioUnlocked) return;
			try {
				this.goalSound.currentTime = 0;
				this.goalSound.volume = 0.85;
				this.goalSound.play();
			} catch {}
		},

		playKick(vol01) {
			if (!this.audioUnlocked) return;
			try {
				const s = this.kickSound.cloneNode(true);
				s.volume = clamp(lerp(0.15, 0.95, vol01), 0, 1);
				s.play();
			} catch {}
		},
	});
}
