/** @type { importCharacterConfig['character'] } */
const character = {
	// 豆姐（豆包）
	ainiang_doubao: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_shudan"],
	},
	// DeepSeek_鲸鱼娘
	ainiang_deepseek: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_baifan"],
	},
	// Kimi_娘
	ainiang_kimi: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_bidan"],
	},
	// 千问大小姐
	ainiang_qianwen: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_haoya"],
	},
	// GLM_智谱娘
	ainiang_glm: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_lingdan"],
	},
	// Gemini_猫娘
	ainiang_gemini: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_baoqian"],
	},
	// Claude_娘
	ainiang_claude: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_fenghao"],
	},
	// ChatGPT_白龙娘
	ainiang_chatgpt: {
		sex: "female",
		group: "zhi",
		hp: 3,
		skills: ["ainiang_memory", "ainiang_mcp", "ainiang_jiezhu"],
	},
};
for (let i in character) {
	character[i].img = "extension/搬山道士/image/character/ainiang/" + i + ".jpg";
}
export default character;
