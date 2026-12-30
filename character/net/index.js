import { game } from "../../main/utils.js";
import character from "./character.js";
import characterIntro from "./intro.js";
import skill from "./skill.js";
import translate from "./translate.js";

game.import("character", function () {
	return {
		name: "net",
		character,
		characterIntro,
		skill,
		translate,
		characterTitle: {
			mabaoguo: "闪电五连鞭",
			lyg_jiefei: "扫荡超商",
			huagulang: "一步生风",
			guzilang: "抖落风尘",
		},
	};
});
