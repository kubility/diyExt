import { game } from "../../main/utils.js";
import character from "./character.js";
import characterIntro from "./intro.js";
import skill from "./skill.js";
import translate from "./translate.js";

game.import("character", function () {
	return {
		name: "tv",
		character,
		characterIntro,
		characterTitle: {
			th_sunwukong: "齐天大圣",
			dqzw_linzhengying: "九叔降魔",
			cxyChenHe: "好男人",
			cxyChuYunFei: "晋绥虎将",
			dxjtz_jiagui: "侦缉队长",
			dxjtz_shiqingshan: "百变神枪",
			dxjtz_caishuigen: "鼎香楼卧底",
			liuhuaqiang: "一刀封喉",
			chuanshanjia: "潜伏炊事员",
			bigownerofmelonstall: "保熟瓜王",
			hyxc_liyunlong: "独立团团长",
			hyxc_linzhiqiang: "骂阵舌战",
			weixiaobao: "扬州鹿鼎公",
			fdb_fandebiao: "辽北狠人",
			qf_wzj_wujingzhong: "天津站金句王",
		},
		skill,
		translate,
	};
});
