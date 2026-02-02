import Alpine from "alpinejs";
import { bindKeyboard } from "./core/input.js";
import { uiRetro } from "./core/ui.js";
import { Game } from "./game/Game.js";

window.Game = Game;

window.Alpine = Alpine;

Alpine.data("uiRetro", uiRetro);

Alpine.start();

bindKeyboard(Game);
window.addEventListener("resize", () => Game.resize());
Game.resize();
