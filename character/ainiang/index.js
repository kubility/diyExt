import { game } from "../../main/utils.js";
import character from "./character.js";
import skill from "./skill.js";
import translate from "./translate.js";

game.import("character", function () {
	return {
		name: "ainiang",
		character,
		characterTitle: {
			ainiang_doubao: "数蛋豆姐",
			ainiang_deepseek: "白饭鲸鱼",
			ainiang_kimi: "逼单娘",
			ainiang_qianwen: "好呀千金",
			ainiang_glm: "领蛋智谱",
			ainiang_gemini: "抱歉猫娘",
			ainiang_claude: "封号娘",
			ainiang_chatgpt: "接住白龙",
		},
		skill,
		translate,
	};
});
