import { lib, game, ui, get, ai, _status } from "../../main/utils.js";
import { skillVideo } from "../../main/skillVideo.js";

// 辅助函数统一挂到 lib.netDance，避免 StepCompiler 反编译同步 filter/filterTarget 时丢失模块闭包
if (!lib.netDance) lib.netDance = {};
const ND = lib.netDance;

/** 播放技能视频：播放期间暂停游戏，结束后自动恢复（路径相对 lib.assetURL） */
ND.playVideo = function (path) {
	return skillVideo.playSkillVideoPromise({
		path: "extension/搬山道士/video/" + path,
		toDiv: ui.window,
	});
};

/** 是否由 AI 托管（人类玩家不受态度限制） */
ND.isAI = function (player) {
	return !!(player && player.isUnderControl && player.isUnderControl());
};

/** AI 态度筛选：positive=true 排除明确敌人，false 排除明确队友（normal 未明身份时 att 可为 0） */
ND.attitudeOK = function (player, target, positive) {
	if (!ND.isAI(player)) return true;
	const att = get.attitude(player, target);
	return positive ? att >= 0 : att <= 0;
};

/** 当前正在被【摇头】处理的延时锦囊（供 chooseTarget 的 filterTarget 反编译读取） */
ND.yatouCard = null;

/** 【哆嗦】角色抖动：劲传到谁，谁的角色牌就顿挫地抖一下（本机+联机广播，自动恢复） */
ND.shakePlayer = function (target) {
	if (!target || !target.isIn || !target.isIn()) return;
	game.broadcastAll(function (p) {
		if (!p || !p.node || !p.node.avatar || !p.node.avatar2) return;
		const isMobile = get.is.mobileMe(p);
		const nodes = isMobile ? [p.node.avatar, p.node.avatar2] : [p];
		const suffix = !isMobile && p.classList.contains("linked") && get.is.newLayout() ? " rotate(-90deg)" : "";
		const frames = [[-10, 0], [10, 2], [-8, -2], [7, 2], [-5, -1], [3, 1], [0, 0]];
		for (let i = 0; i < frames.length; i++) {
			setTimeout(function () {
				const f = frames[i];
				for (let j = 0; j < nodes.length; j++) {
					nodes[j].style.transform = "translate(" + f[0] + "px," + f[1] + "px)" + suffix;
				}
				p.queue(900);
			}, i * 85);
		}
	}, target);
};

/** 【闪身】候选：沿座次取最近的上家/下家存活角色，排除伤害来源与自身 */
ND.shanshenCandidates = function (player, source) {
	const res = [];
	for (const dir of ["next", "previous"]) {
		let cur = player[dir];
		let guard = 0;
		while (cur && cur !== player && guard++ < 30) {
			if (cur.isIn() && !cur.hasSkill("undist")) {
				if (cur !== source && !res.includes(cur)) res.push(cur);
				break;
			}
			cur = cur[dir];
		}
	}
	return res;
};

/** @type { importCharacterConfig['skill'] } */
const skill = {
	// 马保国 - 闪电鞭
	lightningwhip: {
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		filter: function (event, player) {
			var num = player.getAttackRange();
			if ((player.getStat().skill.lightningwhip || 0) >= num) return false;
			return player.countCards('he', { color: 'black' }) > 0;
		},
		filterTarget: true,
		position: "he",
		filterCard: {
			color: "black",
		},
		selectTarget: 1,
		content: async function (event, trigger, player) {
			const target = event.targets[0];
			await target.damage(1, 'thunder');
			if (!target.isLinked()) {
				await target.link(true);
			}
		},
	},
	// 马保国 - 武德
	wude: {
		audio: "ext:搬山道士/audio/skill:3",
		trigger: {
			global: "phaseBegin",
		},
		direct: true,
		filter: function (event, player) {
			return event.player != player && _status.currentPhase.countCards('hej');
		},
		content: async function (event, trigger, player) {
			const result = await player.chooseBool(get.prompt("wude"), "是否发动\"武德\"，视为对其使用一张【过河拆桥】", function (card, player, target) {
				return true;
			}).forResult();

			if (result.bool) {
				player.logSkill('wude');
				await player.useCard({ name: 'guohe', isCard: true }, _status.currentPhase, false);
			}
		},
		ai: {
			result: {
				player: 0.8,
			},
		},
	},

	// 马保国 - 内功
	neigong: {
		audio: "ext:搬山道士/audio/skill:2",
		frequent: true,
		locked: true,
		forced: true,
		trigger: {
			player: "damageEnd",
		},
		logTarget: "source",
		preHidden: true,
		filter: function (event, player) {
			return (event.source && event.source.countGainableCards(player, 'hej') && event.num > 0 && _status.currentPhase != player);
		},
		content: async function (event, trigger, player) {
			await player.gainPlayerCard(trigger.source, true, 'hej', trigger.source.countCards('hej'));
		},
	},

	// 马保国 - 内功2
	neigong2: {
		audio: "ext:搬山道士/audio/skill:3",
		frequent: true,
		locked: true,
		forced: true,
		trigger: {
			player: "damageEnd",
		},
		logTarget: "source",
		preHidden: true,
		filter: function (event, player) {
			return (event.source && event.source.countGainableCards(player, 'hej') && event.num > 0 && _status.currentPhase == player);
		},
		content: async function (event, trigger, player) {
			await player.chooseToDiscard(player.countCards('hej'), true).forResult();
		},
	},

	// 超商劫匪 - 音响
	lyg_yinxiang: {
		trigger: {
			player: 'phaseBegin',
		},
		forced: true,
		juexingji: true,
		skillAnimation: true,
		animationColor: 'thunder',
		filter: function (event, player) {
			return true;
		},
		content: async function (event, trigger, player) {
			player.awakenSkill('lyg_yinxiang');
			const path = 'extension/搬山道士/audio/skill/bgm.mp3';
			ui.backgroundMusic.src = path;
			ui.backgroundMusic.addEventListener('ended', function () {
				ui.backgroundMusic.src = path;
			});
		}
	},

	// 超商劫匪 - 摇枪
	lyg_yaoqiang: {
		mod: {
			targetEnabled: function (card, player, target) {
				var name = get.name(card);
				if (name == 'sha' && target.getEquip(1) && target.inRange(player)) {
					return false;
				}
			},
		}
	},

	// 超商劫匪 - 扫荡
	lyg_saodang: {
		enable: ['chooseToUse'],
		filterCard: function (card) {
			return true;
		},
		mod: {
			cardEnabled2: function (card, player) {
				if (get.itemtype(card) == 'card' && card.hasGaintag('lyg_saodang')) return false;
			},
			ignoredHandcard: function (card, player) {
				if (get.itemtype(card) == 'card' && card.hasGaintag('lyg_saodang')) return true;
			},
			cardDiscardable: function (card, player, name) {
				if (name == 'phaseDiscard' && get.itemtype(card) == 'card' && card.hasGaintag('lyg_saodang')) return false;
			}
		},
		position: 'hes',
		viewAs: {
			name: 'shunshou'
		},
		viewAsFilter: function (player) {
			return player.countCards('h');
		},
		prompt: '将一张牌当【顺手牵羊】使用。',
		check: function (card) {
			return 7 - get.value(card);
		},
		init: function (player) {
			player.addSkill('lyg_saodang_begin');
			player.addSkill('lyg_saodang_end');
		},
		group: ['lyg_saodang_use', 'lyg_saodang_gain'],
		subSkill: {
			end: {
				sub: true,
				charlotte: true,
				priority: 25,
				direct: true,
				trigger: {
					player: 'phaseAfter',
				},
				filter: function (event, player) {
					return true;
				},
				content: async function (event, trigger, player) {
					player.removeGaintag('lyg_saodang');
				}
			},
			begin: {
				sub: true,
				priority: 23,
				popup: false,
				charlotte: true,
				forced: true,
				trigger: {
					player: ['phaseZhunbeiBegin', 'phaseJieshuEnd'],
				},
				filter: function (event, player) {
					return true;
				},
				content: async function (event, trigger, player) {
					if (trigger.name === 'phaseZhunbei') {
						player.node.avatar.setBackgroundImage('extension/搬山道士/image/character/net/lyg_jiefei2.jpg');
					} else {
						player.node.avatar.setBackgroundImage('extension/搬山道士/image/character/net/lyg_jiefei.jpg');
					}
				}
			},
			use: {
				sub: true,
				forced: true,
				trigger: {
					player: 'useCardAfter',
				},
				filter: function (event, player) {
					return event.card.name == 'shunshou';
				},
				content: async function (event, trigger, player) {
					trigger.cards.forEach(card => card.addGaintag('lyg_saodang'));
				}
			},
			gain: {
				sub: true,
				forced: true,
				trigger: {
					player: 'gainEnd',
				},
				filter: function (event, player) {
					return event.getParent().name == 'useCard' && event.getParent(2).name == 'lyg_saodang';
				},
				content: async function (event, trigger, player) {
					trigger.cards.forEach(card => card.addGaintag('lyg_saodang'));
				}
			},
		},
	},

	// 超商劫匪 - 抢劫
	qiangjie65: {
		enable: "phaseUse",
		usable: 1,
		filterTarget: function (card, player, target) {
			return target != player && target.countCards('he') > 0;
		},
		content: async function (event, trigger, player) {
			const target = event.targets[0];
			await player.loseHp();
			const hs = target.getCards('he');
			await player.gain(hs, target);
			await target.$giveAuto(hs, player);

			let damage = (target.hp >= player.hp && get.damageEffect(target, player, player) > 0);
			if (damage && target.hp > 1) {
				for (let i = 0; i < hs.length; i++) {
					if (get.value(hs[i], player, 'raw') >= 8) {
						damage = false;
						break;
					}
				}
			}
			if (player.hp > target.hp) {
				await target.damage();
			}
			const chat = ['可爱的羊巴鲁，刚刚拿下印度！'].randomGet();
			player.say(chat);
		},
		ai: {
			order: 11,
			result: {
				target: function (player, target) {
					return -target.countCards('he');
				},
			},
		}
	},

	// 超商劫匪 - 展览
	zhanlan659: {
		trigger: {
			target: "shaBegin",
		},
		forced: true,
		content: async function (event, trigger, player) {
			player.changeHujia(3);
			const chat = ['正在向所有人展示军火。'].randomGet();
			player.say(chat);
		},
	},

	// 超商劫匪 - 破防
	pofang224: {
		trigger: {
			target: ["shaBefore"],
		},
		forced: true,
		frequent: true,
		priority: 10,
		filter: function (event, player) {
			return player.hp <= 3;
		},
		content: async function (event, trigger, player) {
			if (player.hp <= 3) {
				player.removeSkill('zhanlan659');
				await player.loseHp();
				await player.draw(2);
				player.removeSkill('pofang224');
			}
		},
	},

	// ==================== 花鼓郎 · 一步生风（安徽花鼓灯） ====================

	// 闪身：闪身步视频；即将受伤时弃1牌，与随机存活上/下家换位并把伤害转给对方
	huagulang_shanshen: {
		trigger: { player: "damageBegin4" },
		filter(event, player) {
			// 带 cost 的触发技不走 info.check / info.ai.check，AI 态度必须在 filter 里拦截
			return event.num > 0 && player.countCards("he") > 0 &&
				(!event.source || lib.netDance.attitudeOK(player, event.source, false)) &&
				lib.netDance.shanshenCandidates(player, event.source).length > 0;
		},
		async cost(event, trigger, player) {
			const cand = lib.netDance.shanshenCandidates(player, trigger.source);
			if (!cand.length) {
				event.result = { bool: false };
				return;
			}
			// 弃牌前锁定换位目标，避免异步弹框期间座次/存活变化导致重新随机
			const target = cand.randomGet();
			// 非 forced：由玩家自己决定是否发动、弃哪张牌；仅剩 1 张牌时也不会被引擎自动弃掉
			const res = await player
				.chooseToDiscard("he", get.prompt(event.skill) + "：是否弃置一张牌发动【闪身】？")
				.set("ai", card => 7 - get.value(card))
				.forResult();
			// 保留真弃牌校验，防止空牌/取消被误判为发动成功
			if (!res || !res.bool || !res.cards || !res.cards.length) {
				event.result = { bool: false };
				return;
			}
			event.result = { bool: true, cost_data: target };
		},
		async content(event, trigger, player) {
			const locked = event.cost_data;
			let target = locked && locked.isIn() && locked !== player && locked !== trigger.source ? locked : null;
			if (!target) {
				// 锁定目标在弃牌期间失效时，改从实时候选中补选，仍严禁伤害来源
				const cand = lib.netDance.shanshenCandidates(player, trigger.source);
				if (!cand.length) return;
				target = cand.randomGet();
			}
			game.swapSeat(player, target);
			trigger.player = target;
			player.say(["您呐，砍偏了。", "腰一拧，影就散了。"].randomGet());
			await lib.netDance.playVideo("huagulang/shanshen.mp4");
		},
	},

	// 踢球：浪子踢球视频；顶球博弈，顶不住则摸2并横置对方
	huagulang_tiqiu: {
		enable: "phaseUse",
		usable: 1,
		filter(event, player) {
			return player.countCards("h") > 0 &&
				game.hasPlayer(cur => cur !== player && cur.isIn() &&
					lib.netDance.attitudeOK(player, cur, false));
		},
		position: "h",
		selectCard: 1,
		filterCard: true,
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target !== player && target.isIn() &&
				lib.netDance.attitudeOK(player, target, false);
		},
		check(card) {
			return 7 - get.value(card);
		},
		// 踢出的球由 content 显式弃置，不让引擎自动弃牌
		lose: false,
		discard: false,
		async content(event, trigger, player) {
			const target = event.targets && event.targets[0];
			const ball = event.cards && event.cards[0];
			if (!target || !target.isIn() || !ball || target === player) return;
			let curNum = get.number(ball);
			let blockedCount = 0;
			let hit = false;
			// 踢出的球先置入弃牌堆；对方顶回的牌由 respond 自动置入弃牌堆
			await player.discard(ball);
			while (true) {
				let blocked = false;
				if (target.isIn() && target.countCards("h") > 0) {
					const res = await target
						.chooseToRespond({
							prompt: "踢球：请打出一张点数大于" + curNum + "的手牌顶回去",
							position: "h",
							forced: true,
							filterCard: c => get.position(c) === "h" && get.number(c) > curNum,
							ai: c => get.number(c) - curNum,
						})
						.forResult();
					if (res && res.bool && res.cards && res.cards.length) {
						curNum = get.number(res.cards[0]);
						blockedCount++;
						blocked = true;
					}
				}
				if (!blocked) {
					hit = true;
					break;
				}
				// 我方补射：必须持有更大点数手牌，且可主动收脚
				if (!player.getCards("h").some(c => get.position(c) === "h" && get.number(c) > curNum)) break;
				const choice = await player
					.chooseControl(["补射", "收脚"], () => "补射")
					.set("prompt", "踢球：是否以点数更大的手牌补射？")
					.forResult();
				if (!choice || choice.control !== "补射") break;
				const res = await player
					.chooseCard({
						position: "h",
						selectCard: 1,
						forced: true,
						filterCard: c => get.position(c) === "h" && get.number(c) > curNum,
						ai: c => -get.number(c),
						prompt: "踢球：选择一张点数大于" + curNum + "的手牌补射",
					})
					.forResult();
				const nextBall = res && res.cards && res.cards[0];
				if (!nextBall || get.position(nextBall) !== "h" || get.number(nextBall) <= curNum) break;
				curNum = get.number(nextBall);
				await player.discard(nextBall);
			}
			if (hit) {
				await player.draw(2 + (2 + blockedCount));
				if (target.isIn() && target !== player) {
					await target.link(true);
					await target.turnOver();
				}
				player.say("接住——这球可不认主。");
			} else {
				player.say("顶得住就顶，顶不住就趴下！");
			}
			await lib.netDance.playVideo("huagulang/tiqiu.mp4");
		},
		ai: {
			order: 5,
			result: {
				target(player, target) {
					return get.attitude(player, target) < 0 ? 1 : 0;
				},
			},
		},
	},

	// ==================== 鼓子郎 · 抖落风尘（山东鼓子秧歌） ====================

	// 哆嗦：狗熊哆嗦毛视频；指定花色沿座次传劲，传到谁谁抖一下
	guzilang_duosuo: {
		enable: "phaseUse",
		usable: 1,
		async content(event, trigger, player) {
			const suitResult = await player
				.chooseControl(lib.suit.slice(), () => lib.suit[Math.floor(Math.random() * lib.suit.length)])
				.set("prompt", get.prompt(event.skill) + "：选择一种花色起劲")
				.forResult();
			const suit = suitResult && suitResult.control;
			if (!suit) return;
			await lib.netDance.playVideo("guzilang/duosuo.mp4");
			player.say(["踩住，沉下去……起来！", "隆咚哐，传劲！"].randomGet());

			let cur = player.next;
			let guard = 0;
			let count = 0;
			let broken = false;
			let brokenTarget = null;
			while (cur && cur !== player && guard++ < 30) {
				if (cur.isIn()) {
					lib.netDance.shakePlayer(cur);
					await game.delay(0, 420);
					const res = await cur
						.chooseToRespond(
							"h",
							true,
							card => get.suit(card) === suit,
							get.prompt(event.skill) + "：打出一张" + get.translation(suit) + "牌跟着抖"
						)
						.set("position", "h")
						.forResult();
					if (res && res.cards && res.cards.length) {
						await cur.respond(res.cards);
						count++;
					} else {
						broken = true;
						brokenTarget = cur;
						break;
					}
				}
				cur = cur.next;
			}
			if (brokenTarget && brokenTarget.isIn()) {
				await brokenTarget.damage(1, player);
			}
			if (player.isIn()) await player.draw(count + (broken ? 1 : 2));
			game.log(
				player,
				"起劲",
				get.translation(suit),
				"，",
				count,
				"名角色跟着抖",
				brokenTarget ? "，劲断在" + get.translation(brokenTarget.name) + "身上" : "，全场抖透"
			);
			if (!broken) player.say("隆咚哐——！");
		},
		ai: {
			order: 3,
		},
	},

	// 摇头：摇头晃脑视频
	guzilang_yatou: {
		trigger: { target: "useCardToTarget" },
		filter(event, player) {
			return event.player !== player &&
				get.type2(event.card) === "trick" &&
				player.countCards("he") > 0 &&
				lib.netDance.attitudeOK(player, event.player, false);
		},
		async cost(event, trigger, player) {
			// 非 forced：由玩家自己决定是否发动、弃哪张牌；仅剩 1 张牌时也不会被引擎自动弃掉
			const res = await player
				.chooseToDiscard("he", get.prompt(event.skill) + "：是否弃置一张牌令此牌对你无效？")
				.set("ai", card => 7 - get.value(card))
				.forResult();
			event.result = res && res.bool && res.cards && res.cards.length ? res : { bool: false };
		},
		async content(event, trigger, player) {
			const evt = trigger.getParent();
			if (!evt) return;
			// 先完成所有选择（延时锦囊的处理方式与目标），再播视频，最后统一结算
			const isDelay = get.type(trigger.card) === "delay";
			let moveTarget = null;
			if (isDelay) {
				// 延时锦囊：可改为转移至另一名其他角色的判定区
				const cand = game.filterPlayer(cur => cur !== player && cur.isIn() && cur.canAddJudge(trigger.card) &&
					lib.netDance.attitudeOK(player, cur, false));
				if (cand.length) {
					lib.netDance.yatouCard = trigger.card;
					const choice = await player.chooseControl("令此牌无效", "改置于其他角色判定区")
						.set("prompt", "摇头：选择处理方式")
						.set("ai", () => "改置于其他角色判定区").forResult();
					if (choice && choice.control === "改置于其他角色判定区") {
						const res = await player.chooseTarget({
							prompt: "摇头：选择一名其他角色",
							selectTarget: 1,
							forced: true,
							filterTarget(card, p, target) {
								return target !== p && target.isIn() &&
									target.canAddJudge(lib.netDance.yatouCard) &&
									lib.netDance.attitudeOK(p, target, false);
							},
						}).forResult();
						const target = res && res.targets && res.targets[0];
						if (target && target.isIn()) moveTarget = target;
					}
					lib.netDance.yatouCard = null;
				}
			}
			if (isDelay) {
				evt.triggeredTargets2.remove(player);
				evt.targets.remove(player);
				if (moveTarget) {
					evt.targets.push(moveTarget);
				}
				// 单纯令延时锦囊无效：从目标列表移除自己，引擎不会将其置入自己判定区
			} else {
				// 即时锦囊：只对自己无效，不影响同牌其他目标（引擎 excluded 为数组）
				evt.excluded.push(player);
			}
			await lib.netDance.playVideo("guzilang/yatou.mp4");
			player.say(["我不听，你也别想留。", "这鼓点，你打你的。"].randomGet());
		},
	},

};

export default skill;