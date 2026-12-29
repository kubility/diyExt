const translate = {
	// 势力
	zhi: "智",
	zhiColor: "#66CCFF",

	// 角色翻译
	ainiang_doubao: "豆姐",
	ainiang_deepseek: "DeepSeek_鲸鱼娘",
	ainiang_kimi: "Kimi_娘",
	ainiang_qianwen: "千问大小姐",
	ainiang_glm: "GLM_智谱娘",
	ainiang_gemini: "Gemini_猫娘",
	ainiang_claude: "Claude_娘",
	ainiang_chatgpt: "ChatGPT_白龙娘",

	// 体系技能
	ainiang_memory: "记忆",
	ainiang_memory_info: "出牌阶段每回合限一次，全场打出栈非空时，你可以弃置1张手牌，移去其中最近一张牌的记录，获得一张与其同名的虚拟牌（虚拟牌打出后消失，不再入栈；手牌数净变化为0）",

	ainiang_mcp: "MCP",
	ainiang_mcp_ab: "【MCP】",
	ainiang_mcp_info: "每回合限一次，选择场上一名其他角色，复制其一项需要主动发动的技能（含主动技与触发技）进入临时技能池（锁定技、觉醒技、限定技、主公技、带子技能/技能组或自定义消耗的技能不可复制）。复制不消耗手牌；当你发动复制技时，统一弃置1张手牌并判定：红色成功、黑色不生效，无论成败该技能立刻移除；回合结束时清空未发动的复制技",

	// 专属技能
	ainiang_shudan: "数蛋",
	ainiang_shudan_info: "出牌阶段限一次，你可以弃1张手牌，摸4张，然后令一名其他角色从你的手牌中任选1张获得；若其拿走的是非基本牌，你「对不起」并再摸1张",

	ainiang_baifan: "白饭",
	ainiang_baifan_info: "出牌阶段，你可以弃1张手牌，摸3张，再任选1张手牌交给一名其他角色「外包」（每回合至多2次）；若交出的是基本牌，你「吃白饭」且本回合不能再发动此技能；若交出的是非基本牌，你再摸1张；若外包对象为千问大小姐，你额外摸1张",

	ainiang_bidan: "逼单",
	ainiang_bidan_info: "出牌阶段限一次，你可以弃1张手牌，令一名其他角色选择：①任选1张手牌交给你「开会员」（其无手牌时不可选）；②拒绝，则你摸3张并回复1点体力、弃置其1张手牌（若有），但你本回合不能使用锦囊牌",

	ainiang_haoya: "好呀",
	ainiang_haoya_info: "一名其他角色的出牌阶段开始时，你可以弃1张手牌说「好呀」，令其摸2张、回复1点体力，且其本回合【杀】使用次数+1、使用【杀】无距离限制；其出牌阶段结束时若有手牌，须任选1张交给你（每轮限一次）",

	ainiang_lingdan: "领蛋",
	ainiang_lingdan_info: "出牌阶段限一次，你可以弃1张手牌，令一至两名其他角色各摸1张「免费鸡蛋」，然后你摸2张；若本回合有角色发动过【MCP】，或自你上次出牌阶段结束后你因被弃置、被获得而累计失去至少2张手牌，你再摸2张（「额度涨价」）",

	ainiang_baoqian: "抱歉",
	ainiang_baoqian_info: "出牌阶段限一次，你可以弃1张手牌，令一名其他角色选择「有」或「没有」，猜你的手牌中是否有【杀】：其猜错，你宣称「计算完全正确」并摸3张；其猜对，你「极其抱歉」，令其摸2张并回复1点体力，然后你摸2张",

	ainiang_fenghao: "封号",
	ainiang_fenghao_info: "你成为其他角色使用的牌的目标时，若其本回合已使用过至少2张牌（不含此牌），你可以弃1张手牌，令该牌对你无效、弃置其1张手牌（若有），并令其本回合不能再使用牌（每轮限一次）",

	ainiang_jiezhu: "接住",
	ainiang_jiezhu_info: "当一名其他角色即将受到非你造成的伤害时，你可以弃1张手牌，令该伤害转移给你（伤害来源不变）并摸3张；若该角色有手牌，其须再给你1张作为「服务费」（每轮限一次）",

	// 内部临时技标记
	ainiang_bidan_ntrick: "逼单·禁锦囊",
	ainiang_haoya_buff: "好呀·加刀",
	ainiang_haoya_pay: "好呀·还牌",
	ainiang_fenghao_ban: "封号·禁牌",
	ainiang_baifan_clean: "白饭·封禁",
	ainiang_mcp_copy: "MCP·复制",
};
export default translate;
