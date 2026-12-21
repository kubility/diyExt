import { game } from "../../main/utils.js";
import { initShousu } from "./shousu.js";
import character from "./character.js";
import characterIntro from "./intro.js";
import skill from "./skill.js";
import translate from "./translate.js";

// 注册「除害」觉醒技的武将移动特效函数（随 wezy 分组加载）
initShousu();

game.import("character", function () {
	return {
		name: "wezy",
		character,
		characterIntro,
		skill,
		translate,
	};
});
