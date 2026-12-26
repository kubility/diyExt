/** @type { importCharacterConfig['character'] } */
const character = {

	// 马保国
	mabaoguo: {
		sex: "male",
		group: "shu",
		hp: 3,
		skills: ["lightningwhip", "wude", "neigong", "neigong2"],
	},

	// 超商劫匪
	lyg_jiefei: {
		sex: "male",
		group: "wu",
		hp: 4,
		skills: ["lyg_yinxiang", "lyg_yaoqiang", "lyg_saodang", "qiangjie65", "zhanlan659", "pofang224"],
	},

	// 花鼓郎 · 一步生风（安徽花鼓灯·鼓架子）
	huagulang: {
		sex: "male",
		group: "qun",
		hp: 3,
		skills: ["huagulang_shanshen", "huagulang_tiqiu"],
	},

	// 鼓子郎 · 抖落风尘（山东鼓子秧歌·鼓子）
	guzilang: {
		sex: "male",
		group: "qun",
		hp: 4,
		skills: ["guzilang_duosuo", "guzilang_yatou"],
	},
};
for (let i in character) {
	character[i].img = "extension/搬山道士/image/character/net/" + i + ".jpg";
}
// 花鼓郎 / 鼓子郎使用 PNG 卡面立绘
character.huagulang.img = "extension/搬山道士/image/character/net/huagulang.png";
character.guzilang.img = "extension/搬山道士/image/character/net/guzilang.png";

export default character;