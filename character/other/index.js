import { game } from "../../main/utils.js";
import character from "./character.js";
import characterIntro from "./intro.js";
import skill from "./skill.js";
import translate from "./translate.js";

game.import("character", function () {
	return {
		name: "other",
		character,
		characterTitle: {
			heiyiren: "无名黑衣",
			guanlidashi: "时间管理",
			"yldb": "闹够了没",
			"毒刘备": "毒枭皇叔",
		},
		characterIntro,
		skill,
		translate,
	};
});
