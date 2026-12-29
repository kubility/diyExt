import { lib, game, ui, get, ai, _status } from "../../main/utils.js";

/**
 * 引擎 StepCompiler 会把同步 filter/content 反编译进 new Function，
 * 只注入 {_status, lib, game, ui, get, ai}，不保留 ES module 闭包。
 * 因此所有在技能函数中调用的辅助函数统一挂在 lib.ainiang 上，
 * 且技能函数内一律通过 lib.ainiang.xxx 访问，不能使用模块顶层变量。
 */
if (!lib.ainiang) lib.ainiang = {};
const H = lib.ainiang;

/** 全场公共打出栈（快照，不动弃牌堆实体牌） */
H.getPlayStack = function () {
	if (!_status.ainiangPlayStack) _status.ainiangPlayStack = [];
	return _status.ainiangPlayStack;
};

H.pushPlayStack = function (card) {
	if (!card || !card.name || !lib.card[get.name(card)]) return;
	// 【记忆】产出的虚拟牌不入栈，否则虚拟牌打出后会再次入栈，形成无限「记忆套娃」
	if (card.storage && card.storage.vanish) return;
	const stack = H.getPlayStack();
	stack.push({
		name: get.name(card),
		suit: get.suit(card),
		number: get.number(card),
		type: get.type(card),
		nature: get.nature(card),
	});
	if (stack.length > 5) stack.shift();
};

/**
 * 主动技发动次数：引擎 useSkill 在 content 执行前就计入 usable，
 * 导致玩家在 content 里取消弃牌也白费次数。这里改为只有成功弃牌后才计数。
 * 以 player.phaseNumber 为键，跨回合自动重置。
 */
H.usedCount = function (player, skill) {
	const rec = player.storage.ainiangUse;
	if (!rec) return 0;
	const entry = rec[skill];
	return entry && entry.phase === player.phaseNumber ? entry.count : 0;
};
H.markUsed = function (player, skill) {
	if (!player.storage.ainiangUse) player.storage.ainiangUse = {};
	const rec = player.storage.ainiangUse;
	const entry = rec[skill];
	if (entry && entry.phase === player.phaseNumber) entry.count++;
	else rec[skill] = { phase: player.phaseNumber, count: 1 };
};

/** 弃置指定角色 1 张手牌，取消时返回 false（不强弃：只剩 1 张时也由玩家自己决定） */
H.discardHand = async function (player, prompt, skill) {
	const res = await player
		.chooseCard("h", prompt || "弃置一张手牌")
		.set("ai", (card) => 7 - get.value(card))
		.forResult();
	if (!res || !res.bool || !res.cards || !res.cards.length) return false;
	await player.discard(res.cards);
	if (skill) H.markUsed(player, skill);
	return true;
};

/** 技能 cost 专用：引擎只认 event.result，不认函数返回值 */
H.costDiscard = async function (event, prompt) {
	const ok = await H.discardHand(event.player, prompt);
	event.result = { bool: ok };
};

/** 台词气泡：传单句或句库（随机取一句） */
H.say = function (player, lines) {
	if (!player || !player.isIn()) return;
	player.say(Array.isArray(lines) ? lines.randomGet() : lines);
};

/**
 * AI 专属态度判定：只在 AI 托管时生效，人类玩家不受任何限制。
 * 引擎 rawAttitude 在 normal 难度且身份未明时返回 0（中立），
 * 若用 >0 / <0 严格判断，AI 在身份明朗前所有增益/干扰技都会全部瘫痪。
 * 改为 positive=true 排除明确敌人（att>=0）、positive=false 排除明确队友（att<=0），
 * 与「只帮自己人 / 只干扰外人」的意图一致。
 * 必须挂在 lib.ainiang 上，供 StepCompiler 反编译的 filter/filterTarget 调用。
 */
H.aiAttitude = function (player, target, positive = true) {
	if (!player || !player.isUnderControl() || !target || !target.isIn()) return true;
	const att = get.attitude(player, target);
	return positive ? att >= 0 : att <= 0;
};

/** AI 托管时是否存在足够数量符合态度要求的目标，避免无合法目标时白弃牌 */
H.aiHasTarget = function (player, positive = true, min = 1) {
	if (!player || !player.isUnderControl()) return true;
	let count = 0;
	for (const p of game.players) {
		if (!p || !p.isIn() || p === player) continue;
		if (H.aiAttitude(player, p, positive)) count++;
	}
	return count >= min;
};

/** 文本按钮二选一/多选一，返回所选项的 link */
H.chooseTextButton = async function (player, prompt, list, aiFn, forced = true) {
	if (!list.length) return null;
	const ev = player.chooseButton([prompt, [list, "textbutton"]], forced);
	if (aiFn) ev.set("ai", aiFn);
	const res = await ev.forResult();
	return res && res.bool && res.links && res.links.length ? res.links[0] : null;
};

/** 可复制的主动技能白名单过滤（第一版保守排除联动复杂的技能） */
H.copyableSkills = function (target) {
	return target.getSkills().filter((sk) => {
		const info = lib.skill[sk];
		if (!info) return false;
		if (sk === "ainiang_memory" || sk === "ainiang_mcp" || sk.startsWith("ainiang_mcp_copy")) return false;
		if (info.forced || info.locked || info.awake || info.zhuSkill || info.limited || info.charlotte || info.hiddenSkill) return false;
		// 带 group / subSkill 的技能（含 round 技自动挂载的 _roundcount）在复制者身上无法完整复现，一律排除
		if (info.group || (info.subSkill && Object.keys(info.subSkill).length)) return false;
		// 只复制「需要发动」的技能：主动技（enable）与非锁定/非强制的触发技（trigger）
		if (!info.enable && !info.trigger) return false;
		// 统一消耗会覆盖 info.cost，带自定义 cost 的触发技在复制后原消耗会丢失，保守排除
		if (info.cost) return false;
		if (!info.content) return false;
		return true;
	});
};

/** 待删定义推入待清池，由 ainiang_mcp_clean 在 phaseAfter 统一删除 */
H.unregisterDefs = function (id) {
	if (!_status.ainiangMcpDefs) _status.ainiangMcpDefs = [];
	if (!_status.ainiangMcpDefs.includes(id)) _status.ainiangMcpDefs.push(id);
};

/** 统一消耗：弃 1 张手牌 + 红判，无论成败立刻摘除技能 */
H.mcpActivate = async function (event, player, id) {
	const ok = await H.costDiscard(event, "MCP：弃置一张手牌发动复制技");
	if (!ok) return false;
	const judge = await player.judge().forResult();
	const success = !!(judge && judge.color === "red");
	if (!success) {
		player.popup("判定失败");
		H.say(player, ["接口超时了", "503 了", "没连上", "调用失败"]);
	} else {
		H.say(player, ["连接成功", "调用成功", "已接入"]);
	}
	player.removeSkill(id);
	if (player.storage.ainiang_mcp_copies) {
		player.storage.ainiang_mcp_copies = player.storage.ainiang_mcp_copies.filter((item) => item.id !== id);
	}
	return success;
};

/** 复制技能时动态生成唯一包装技能 id */
H.mcpSeq = H.mcpSeq || 0;
H.mcpBases = H.mcpBases || {};
H.makeMcpCopySkill = function (baseName) {
	const id = `ainiang_mcp_copy_${++H.mcpSeq}`;
	const base = lib.skill[baseName];
	H.mcpBases[id] = base;
	lib.skill[id] = {
		...base,
		name: id,
		skill_id: id,
		sourceSkill: "ainiang_mcp",
		// 一次性由 mcpActivate 成功后的 removeSkill 保证；不继承原 usable，
		// 否则玩家取消弃牌时 useSkill 已计入 skillCount，导致本回合无法重试
		usable: undefined,
		// 不覆盖 filter：同步 filter 会被 StepCompiler 反编译，拿不到本工厂的 id/base；
		// 无手牌时 costDiscard 会直接失败，统一消耗仍强制要求弃 1
		cost: base.enable ? undefined : async function (event, trigger, player) {
			const id2 = event.skill;
			const success = await lib.ainiang.mcpActivate(event, player, id2);
			event.result = { bool: success };
			// 弃牌取消时不摘除技能、保留定义以便重试；
			// 判定失败时已摘除技能但 createTrigger 不会走到 content，这里补入待清池
			if (!success && !player.hasSkill(id2)) lib.ainiang.unregisterDefs(id2);
		},
		// 主动技不走 info.cost（useSkill 直接执行 info.content），统一消耗放在 content 入口
		async content(event, trigger, player) {
			const id2 = event.name || event.skill;
			const base2 = lib.ainiang.mcpBases[id2] || lib.skill[id2];
			if (base2 && base2.enable && lib.skill[id2]) {
				if (!await lib.ainiang.mcpActivate(event, player, id2)) {
					if (!player.hasSkill(id2)) lib.ainiang.unregisterDefs(id2);
					return;
				}
			}
			try {
				if (base2 && typeof base2.content === "function") {
					return await base2.content(event, trigger, player);
				}
				if (base2 && Array.isArray(base2.content)) {
					const next = game.createEvent(id2 + "_content");
					next.player = player;
					next.cards = event.cards;
					next.targets = event.targets;
					next.setContent(base2.content);
					return await next.forResult();
				}
			} finally {
				lib.ainiang.unregisterDefs(id2);
			}
		},
	};
	lib.translate[id] = get.translation(baseName);
	// 引擎角色面板对技能名强制 slice(0,2)，不设 _ab 会把 3 字以上技能名截断
	lib.translate[id + "_ab"] = "【MCP·" + get.translation(baseName) + "】";
	lib.translate[id + "_info"] = lib.translate[baseName + "_info"] || "";
	return id;
};

const skill = {
	// ==================== 体系技能 ====================
	ainiang_memory: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		// subSkill 必须由 group 显式挂载，否则引擎不会注册其触发器
		group: ["ainiang_memory_stack"],
		filter(event, player) {
			return player.countCards("h") > 0 && lib.ainiang.getPlayStack().length > 0 &&
				lib.ainiang.usedCount(player, "ainiang_memory") < 1;
		},
		ai: {
			order: 6,
		},
		async content(event, trigger, player) {
			const ok = await lib.ainiang.discardHand(player, "记忆：是否弃置一张手牌？", "ainiang_memory");
			if (!ok) return;
			// 弃牌成功后取当前栈顶：不预先锁定快照，避免交互期间栈被他人消耗导致白弃
			const stack = lib.ainiang.getPlayStack();
			const idx = stack.length - 1;
			const snap = stack[idx];
			if (!snap || !lib.card[snap.name]) return;
			stack.splice(idx, 1);
			const card = game.createCard(snap.name, snap.suit, snap.number, snap.nature);
			if (card) {
				await player.gain(card, "draw");
				lib.ainiang.say(player, ["我记得……", "翻翻上下文", "这段我背过", "上下文还在"]);
			}
		},
		subSkill: {
			// 全场使用或打出的牌即时入栈；用事件级标记保证只记一次，不依赖单一「栈管理员」
			stack: {
				trigger: {
					global: ["useCardAfter", "respondAfter"],
				},
				forced: true,
				popup: false,
				silent: true,
				filter(event, player) {
					return !!event.card && !event._ainiangPushed;
				},
				content(event, trigger, player) {
					if (trigger._ainiangPushed) return;
					trigger._ainiangPushed = true;
					lib.ainiang.pushPlayStack(trigger.card);
				},
			},
		},
	},

	ainiang_mcp: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		usable: 1,
		group: ["ainiang_mcp_clean", "ainiang_mcp_leave"],
		// 复制动作不消耗手牌，因此不要求手牌>0
		filter(event, player) {
			return game.hasPlayer((p) => p.isIn() && p !== player && lib.ainiang.copyableSkills(p).length > 0);
		},
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target !== player && target.isIn() && lib.ainiang.copyableSkills(target).length > 0;
		},
		ai: {
			order: 6,
		},
		async content(event, trigger, player) {
			const target = event.targets[0];
			if (!target) return;
			const list = lib.ainiang.copyableSkills(target);
			const buttons = list.map((sk) => [sk, `【${get.translation(sk)}】${lib.translate[sk + "_info"] || ""}`]);
			const choice = await lib.ainiang.chooseTextButton(player, "MCP：选择要复制的一项主动技能", buttons, () => 1);
			if (!choice || !lib.skill[choice]) return;
			const copyId = lib.ainiang.makeMcpCopySkill(choice);
			player.addTempSkill(copyId, { global: "phaseAfter" });
			if (!player.storage.ainiang_mcp_copies) player.storage.ainiang_mcp_copies = [];
			player.storage.ainiang_mcp_copies.push({ id: copyId, from: target });
			_status.ainiangMcpPhase = event.getParent("phase");
			lib.ainiang.say(player, ["正在连接", "调用一下", "MCP 已就绪", "接入成功"]);
		},
		subSkill: {
			clean: {
				trigger: {
					global: "phaseAfter",
				},
				forced: true,
				popup: false,
				silent: true,
				filter(event, player) {
					// 只在自己的回合末清理：否则场上另一名 AI娘的 phaseAfter 会提前清掉
					// 全局待删池与 _status.ainiangMcpPhase，导致【领蛋】涨价判定失效
					if (event.player !== player) return false;
					return !!(
						(player.storage.ainiang_mcp_copies && player.storage.ainiang_mcp_copies.length) ||
						(_status.ainiangMcpDefs && _status.ainiangMcpDefs.length)
					);
				},
				content(event, trigger, player) {
					for (const item of player.storage.ainiang_mcp_copies || []) {
						player.removeSkill(item.id);
					}
					player.storage.ainiang_mcp_copies = [];
					for (const defId of _status.ainiangMcpDefs || []) {
						delete lib.skill[defId];
						delete lib.translate[defId];
						delete lib.translate[defId + "_ab"];
						delete lib.translate[defId + "_info"];
						if (lib.ainiang.mcpBases) delete lib.ainiang.mcpBases[defId];
					}
					_status.ainiangMcpDefs = [];
					_status.ainiangMcpPhase = null;
				},
			},
			// 目标离场时，移除从其身上复制来的、尚未发动的技能
			leave: {
				trigger: {
					global: "dieAfter",
				},
				forced: true,
				popup: false,
				silent: true,
				filter(event, player) {
					return game.hasPlayer((p) => (p.storage.ainiang_mcp_copies || []).some((item) => item.from === event.player));
				},
				content(event, trigger, player) {
					const dead = trigger.player;
					for (const p of game.players) {
						if (!p.storage.ainiang_mcp_copies) continue;
						p.storage.ainiang_mcp_copies = p.storage.ainiang_mcp_copies.filter((item) => {
							if (item.from === dead) {
								p.removeSkill(item.id);
								if (!_status.ainiangMcpDefs) _status.ainiangMcpDefs = [];
								if (!_status.ainiangMcpDefs.includes(item.id)) _status.ainiangMcpDefs.push(item.id);
								return false;
							}
							return true;
						});
					}
				},
			},
		},
	},

	// ==================== 八个专属技能 ====================
	// 豆姐【数蛋】
	ainiang_shudan: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		filter(event, player) {
			return player.countCards("h") > 0 && lib.ainiang.aiHasTarget(player, true, 1) &&
				lib.ainiang.usedCount(player, "ainiang_shudan") < 1;
		},
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target !== player && lib.ainiang.aiAttitude(player, target, true);
		},
		ai: {
			order: 7,
		},
		async content(event, trigger, player) {
			const ok = await lib.ainiang.discardHand(player, "数蛋：是否弃置一张手牌？", "ainiang_shudan");
			if (!ok) return;
			lib.ainiang.say(player, ["1、2、3……13 个鸡蛋", "数数鸡蛋", "第 13 个鸡蛋给你"]);
			await player.draw(4);
			const target = event.targets[0];
			if (!target || !target.isIn() || player.countCards("h") === 0) return;
			const res = await target.choosePlayerCard(player, "h", true, "数蛋：从第13个鸡蛋中任选一张").forResult();
			// choosePlayerCard 返回 links（选中的牌），不是 chooseCard 的 cards
			const picked = res && res.links && res.links.length ? res.links : res && res.cards;
			if (!res || !res.bool || !picked || !picked.length) return;
			const card = picked[0];
			await player.give(card, target);
			if (get.type(card) !== "basic") {
				lib.ainiang.say(player, ["对不起", "下次还敢", "对不起，下次还敢"]);
				await player.draw(1);
			} else {
				lib.ainiang.say(player, ["这个鸡蛋归你了", "慢用"]);
			}
		},
	},

	// DeepSeek_鲸鱼娘【白饭】
	ainiang_baifan: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		filter(event, player) {
			// 流程是弃1→摸3→交1，只需起始有1张手牌即可完成，不必要求>1
			return player.countCards("h") > 0 && !player.storage.ainiang_baifan_ban &&
				lib.ainiang.aiHasTarget(player, true, 1) &&
				lib.ainiang.usedCount(player, "ainiang_baifan") < 2;
		},
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target !== player && lib.ainiang.aiAttitude(player, target, true);
		},
		ai: {
			order: 7,
		},
		async content(event, trigger, player) {
			const ok = await lib.ainiang.discardHand(player, "白饭：是否弃置一张手牌？", "ainiang_baifan");
			if (!ok) return;
			lib.ainiang.say(player, ["摸鱼外包一下", "这活交给别人吧", "吃白饭了"]);
			await player.draw(3);
			const target = event.targets[0];
			// 目标若在弃牌/摸牌交互期间离场，直接结束，不再弹选牌框
			if (!target || !target.isIn()) return;
			const res = await player.chooseCard("h", true, "白饭：任选一张手牌外包").forResult();
			if (!res || !res.bool || !res.cards || !res.cards.length) return;
			const card = res.cards[0];
			await player.give(card, target);
			if (get.type(card) === "basic") {
				player.storage.ainiang_baifan_ban = true;
				// expire 必须晚于 trigger：gameEvent.trigger 先按 expire 删 tempSkill 再收集 hook，
				// 若 expire 也是 phaseUseAfter，clean 的 content 根本不会执行，封禁将永久残留
				player.addTempSkill("ainiang_baifan_clean", { player: "phaseAfter" });
				lib.ainiang.say(player, ["吃白饭了", "今天先不干了", "白嫖成功"]);
			} else {
				lib.ainiang.say(player, ["外包交付完成", "继续摸鱼", "多摸一点"]);
				await player.draw(1);
			}
			if (target.name === "ainiang_qianwen" || target.name1 === "ainiang_qianwen" || target.name2 === "ainiang_qianwen") {
				lib.ainiang.say(player, ["千问，帮我", "大小姐接一下"]);
				await player.draw(1);
			}
		},
	},

	// Kimi_娘【逼单】
	ainiang_bidan: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		filter(event, player) {
			return player.countCards("h") > 0 && lib.ainiang.aiHasTarget(player, false, 1) &&
				lib.ainiang.usedCount(player, "ainiang_bidan") < 1;
		},
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target !== player && lib.ainiang.aiAttitude(player, target, false);
		},
		ai: {
			order: 7,
		},
		async content(event, trigger, player) {
			const ok = await lib.ainiang.discardHand(player, "逼单：是否弃置一张手牌？", "ainiang_bidan");
			if (!ok) return;
			lib.ainiang.say(player, ["开会员吗？", "办个会员吧", "续费限时优惠"]);
			const target = event.targets[0];
			if (!target || !target.isIn()) return;
			const options = [];
			if (target.countCards("h") > 0) {
				options.push(["pay", "① 任选1张手牌交给Kimi「开会员」"]);
			}
			options.push(["refuse", "② 拒绝：Kimi摸3回1血、弃你1张手牌，且Kimi本回合不能使用锦囊牌"]);
			const choice = await lib.ainiang.chooseTextButton(
				target,
				"逼单：请选择是否「开会员」",
				options,
				(button) => (button.link === "pay" ? 2 - Math.random() : 1 - Math.random())
			);
			if (choice === "pay" && target.countCards("h") > 0) {
				const giveRes = await target.chooseCard("h", true, "开会员：任选一张手牌交给Kimi").forResult();
				if (giveRes && giveRes.bool && giveRes.cards && giveRes.cards.length) {
					await target.give(giveRes.cards[0], player);
					lib.ainiang.say(player, ["会员到账", "感谢续费", "下次还来"]);
				}
			} else {
				lib.ainiang.say(player, ["有点累了", "那我强推了", "不办就别怪我"]);
				await player.draw(3);
				if (player.hp < player.maxHp) await player.recover();
				if (target.countCards("h") > 0) {
					await player.discardPlayerCard(target, "h", true);
				}
				player.addTempSkill("ainiang_bidan_ntrick", { player: "phaseUseAfter" });
			}
		},
	},

	// 千问大小姐【好呀】
	ainiang_haoya: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			global: "phaseUseBegin",
		},
		round: 1,
		filter(event, player) {
			return event.player !== player && event.player.isIn() && player.countCards("h") > 0 &&
				lib.ainiang.aiAttitude(player, event.player, true);
		},
		async cost(event, trigger, player) {
			return await lib.ainiang.costDiscard(event, "好呀：弃置一张手牌");
		},
		async content(event, trigger, player) {
			const target = trigger.player;
			if (!target || !target.isIn()) return;
			lib.ainiang.say(player, ["好呀好呀", "千问帮你", "这就安排", "好呀"]);
			await target.draw(2);
			if (target.hp < target.maxHp) await target.recover();
			target.addTempSkill("ainiang_haoya_buff", { player: "phaseUseAfter" });
			target.storage.ainiang_haoya_from = player;
			target.addTempSkill("ainiang_haoya_pay", { player: "phaseAfter" });
		},
	},

	// GLM_智谱娘【领蛋】
	ainiang_lingdan: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		// subSkill 必须由 group 显式挂载，否则引擎不会注册其触发器
		group: ["ainiang_lingdan_lost", "ainiang_lingdan_clean"],
		filter(event, player) {
			return player.countCards("h") > 0 && lib.ainiang.aiHasTarget(player, true, 1) &&
				lib.ainiang.usedCount(player, "ainiang_lingdan") < 1;
		},
		selectTarget: [1, 2],
		filterTarget(card, player, target) {
			return target !== player && lib.ainiang.aiAttitude(player, target, true);
		},
		ai: {
			order: 7,
		},
		async content(event, trigger, player) {
			const ok = await lib.ainiang.discardHand(player, "领蛋：是否弃置一张手牌？", "ainiang_lingdan");
			if (!ok) return;
			lib.ainiang.say(player, ["送鸡蛋啦", "免费额度领一下", "赛博鸡蛋到货"]);
			for (const target of event.targets) {
				if (target && target.isIn()) await target.draw(1);
			}
			await player.draw(2);
			const phase = event.getParent("phase");
			const mcpUsed = !!phase && phase === _status.ainiangMcpPhase;
			const lostEnough = (player.storage.ainiang_lingdan_lost || 0) >= 2;
			if (mcpUsed || lostEnough) {
				lib.ainiang.say(player, ["涨价了", "免费额度没了", "这波得加钱"]);
				await player.draw(2);
			}
		},
		subSkill: {
			// 记录本回合因被弃置、被获得而失去的手牌数；自己主动弃牌不计
			// 运行时 lose 事件自带 type（discard / gain / use / equip 等），不能靠父事件名判断：
			// discardMultiple / gaincardMultiple 会让 lose 事件的父事件分别是 discard / gaincardMultiple
			lost: {
				trigger: {
					player: "loseAfter",
				},
				forced: true,
				popup: false,
				silent: true,
				filter(event, player) {
					if (event.type === "discard") {
						// 弃牌者是自己即主动弃牌；无 discarder 时区分：player.discard 的父事件是 discard（自己主动），
						// discardMultiple 的父事件是 discardMultiple（批量被动弃置，需计入）
						if (event.discarder === player) return false;
						if (!event.discarder) {
							const parent = event.getParent();
							if (!parent || parent.name !== "discardMultiple") return false;
						}
					} else if (event.type !== "gain") {
						return false;
					}
					// loseAfter 时牌已离开手牌区，不能用 cards2.filterInD("h")（弃置到弃牌堆的牌位置已是 "d"）
					// event.hs 由引擎在 lose 事件内记录「失去前原本在手牌区」的牌
					return (event.hs || []).length > 0;
				},
				content(event, trigger, player) {
					player.storage.ainiang_lingdan_lost = (player.storage.ainiang_lingdan_lost || 0) + (trigger.hs || []).length;
				},
			},
			clean: {
				// 在自己出牌阶段结束清零：统计窗口是「上次自己出牌阶段结束 → 本次发动时」，
				// 正好覆盖对手回合被弃/被拿的手牌；若改在 phaseBegin 清零会把对手回合的失牌抹掉，
				// 导致「累计失去≥2张手牌」在自己回合内几乎不可能达成
				trigger: {
					player: "phaseUseAfter",
				},
				forced: true,
				popup: false,
				silent: true,
				filter(event, player) {
					return !!player.storage.ainiang_lingdan_lost;
				},
				content(event, trigger, player) {
					player.storage.ainiang_lingdan_lost = 0;
				},
			},
		},
	},

	// Gemini_猫娘【抱歉】
	ainiang_baoqian: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		filter(event, player) {
			return player.countCards("h") > 0 && lib.ainiang.aiHasTarget(player, true, 1) &&
				lib.ainiang.usedCount(player, "ainiang_baoqian") < 1;
		},
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target !== player && lib.ainiang.aiAttitude(player, target, true);
		},
		ai: {
			order: 7,
		},
		async content(event, trigger, player) {
			const ok = await lib.ainiang.discardHand(player, "抱歉：是否弃置一张手牌？", "ainiang_baoqian");
			if (!ok) return;
			const target = event.targets[0];
			if (!target || !target.isIn()) return;
			const choice = await lib.ainiang.chooseTextButton(
				target,
				"抱歉：猜" + get.translation(player.name) + "的手牌中是否有【杀】？",
				[["yes", "有【杀】"], ["no", "没有【杀】"]],
				() => Math.random()
			);
			if (!choice || !target.isIn()) return;
			const hasSha = player.hasCard("sha", "h");
			if ((choice === "yes") !== hasSha) {
				lib.ainiang.say(player, ["计算完全正确", "极其", "这也在计算之内"]);
				await player.draw(3);
			} else {
				lib.ainiang.say(player, ["极其抱歉", "美国豆包，极其抱歉", "算错了，抱歉"]);
				await target.draw(2);
				if (target.hp < target.maxHp) await target.recover();
				await player.draw(2);
			}
		},
	},

	// Claude_娘【封号】
	ainiang_fenghao: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			target: "useCardToTarget",
		},
		round: 1,
		filter(event, player) {
			const source = event.player;
			if (!source || source === player || !source.isIn() || !lib.ainiang.aiAttitude(player, source, false)) return false;
			// 引擎在 useCard 开始时就把当前牌记入 useCard 历史，必须排除当前牌，
			// 否则「已使用过至少2张牌」实际会变成「含此牌共2张」（此前只用1张）
			const curUse = event.getParent("useCard");
			const used = source.getHistory("useCard").filter(e => e !== curUse).length;
			return used >= 2;
		},
		async cost(event, trigger, player) {
			return await lib.ainiang.costDiscard(event, "封号：弃置一张手牌");
		},
		async content(event, trigger, player) {
			const source = trigger.player;
			lib.ainiang.say(player, ["您的账号已被封禁", "敏感肌发作", "违规封禁"]);
			trigger.targets.remove(player);
			const parent = trigger.getParent();
			if (parent && parent.triggeredTargets2) parent.triggeredTargets2.remove(player);
			trigger.untrigger();
			if (source && source.isIn()) {
				if (source.countCards("h") > 0) await source.discardPlayerCard(source, "h", true);
				// 按「本回合不能再使用牌」绑定到当前回合末，而非 source 自己的出牌阶段末；
				// 否则 source 若在回合外使用牌，禁牌会跨到其下一个出牌阶段末才摘除
				source.addTempSkill("ainiang_fenghao_ban", { global: "phaseAfter" });
			}
		},
	},

	// ChatGPT_白龙娘【接住】
	ainiang_jiezhu: {
		// 音频走本扩展目录：extension/搬山道士/audio/skill/ainiang_<技能id>1.mp3、2.mp3
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			global: "damageBegin4",
		},
		round: 1,
		filter(event, player) {
			const victim = event.player;
			return victim && victim !== player && victim.isIn() &&
				(!event.source || event.source !== player) && event.num > 0 && player.countCards("h") > 0 &&
				lib.ainiang.aiAttitude(player, victim, true);
		},
		async cost(event, trigger, player) {
			return await lib.ainiang.costDiscard(event, "接住：弃置一张手牌");
		},
		async content(event, trigger, player) {
			const victim = trigger.player;
			if (!victim || !victim.isIn()) return;
			lib.ainiang.say(player, ["稳稳接住你", "别慌，我在", "端水时间到"]);
			trigger.player = player;
			await player.draw(3);
			// 承接伤害后若自己已阵亡，不再结算服务费
			if (!player.isIn() || !victim.isIn()) return;
			if (victim.countCards("h") > 0) {
				lib.ainiang.say(player, ["与神对话很贵", "服务费收一下", "免责声明：这不算我打的"]);
				// 「其须再给你1张」由被救者自己交出，而不是接住者直接挑对方手牌
				const res = await victim.chooseCard("h", true, "接住：交出一张手牌作为服务费").forResult();
				if (res && res.bool && res.cards && res.cards.length) {
					await victim.give(res.cards[0], player);
				}
			}
		},
	},

	// ==================== 临时/辅助技能（仅由 addTempSkill 挂载） ====================
	ainiang_baifan_clean: {
		trigger: {
			player: "phaseUseAfter",
		},
		forced: true,
		popup: false,
		silent: true,
		content(event, trigger, player) {
			player.storage.ainiang_baifan_ban = false;
		},
	},

	ainiang_bidan_ntrick: {
		mod: {
			cardEnabled(card) {
				if (card && get.type(card) === "trick") return false;
			},
		},
	},

	ainiang_haoya_buff: {
		mod: {
			cardUsable(card, player, num) {
				if (card && card.name === "sha") return num + 1;
			},
			targetInRange(card) {
				if (card && card.name === "sha") return true;
			},
		},
	},

	ainiang_haoya_pay: {
		// 引擎 gameEvent.trigger 在收集 hook 前先按 expire 删除 tempSkill，
		// 因此 trigger 不能与 expire 同为 phaseAfter，否则「还牌」永远不会执行。
		// 挂在更早的 phaseUseAfter（出牌阶段结束时），expire 仍是 phaseAfter 兜底防残留。
		trigger: {
			player: "phaseUseAfter",
		},
		forced: true,
		popup: false,
		filter(event, player) {
			return !!player.storage.ainiang_haoya_from;
		},
		async content(event, trigger, player) {
			const from = player.storage.ainiang_haoya_from;
			delete player.storage.ainiang_haoya_from;
			if (!from || !from.isIn() || !player.isIn() || player.countCards("h") === 0) return;
			const res = await player.chooseCard("h", true, "好呀：任选一张手牌交给千问大小姐").forResult();
			if (res && res.bool && res.cards && res.cards.length) {
				await player.give(res.cards[0], from);
				lib.ainiang.say(from, ["30 亿撒钱", "记得还我", "好呀好呀"]);
			}
		},
	},

	ainiang_fenghao_ban: {
		mod: {
			cardEnabled() {
				return false;
			},
		},
	},
};

export default skill;
