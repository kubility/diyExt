import { game } from "../../main/utils.js";
import character from "./character.js";
import characterIntro from "./intro.js";
import skill from "./skill.js";
import translate from "./translate.js";

game.import("character", function () {
	return {
		name: "huluwa",
		character,
		characterTitle: {
			"大娃": "力拔山河",
			"二娃": "眼观千里",
			"三娃": "钢筋铁骨",
			"四娃": "烈火焚天",
			"五娃": "甘露润物",
			"六娃": "来去无踪",
			"七娃": "收妖葫芦",
			"金刚葫芦妹": "七彩葫芦",
			"葫芦小金刚": "七心归一",
			"老爷子": "葫芦老匠",
		},
		characterIntro,
		skill,
		translate,
	};
});
