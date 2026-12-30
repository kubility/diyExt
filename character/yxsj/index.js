import { game } from "../../main/utils.js";
import character from "./character.js";
import characterIntro from "./intro.js";
import skill from "./skill.js";
import translate from "./translate.js";

game.import("character", function () {
	return {
		name: "yxsj",
		character,
		characterTitle: {
			baolian: "宿命注孕",
			yixing: "破体而出",
			yixing2: "成熟期",
		},
		characterIntro,
		skill,
		translate,
	};
});