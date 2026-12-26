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
			huagulang: "一步生风",
			guzilang: "抖落风尘",
		},
	};
});
