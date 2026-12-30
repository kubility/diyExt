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
		characterTitle: {
			wezy_liuhuizhu: "近战单挑王",
			wezy_wujing: "战狼硬汉",
			qun_bujingyun: "不哭死神",
			qun_trump: "魔音建墙",
			qun_leijun: "性价比之王",
			zhuanyelvshi: "法庭辩才",
			nezha_aobing: "魔丸灵珠",
			jiaxuming: "新闻歪报",
			wezy_liuliang: "双面对吼",
			wezy_xueshanjiuhu: "倒反天罡",
			hydemo_caoshaolin: "嗜杀少爷",
			zccsh_chenguilin: "周处除三害",
		},
		characterIntro,
		skill,
		translate,
	};
});
