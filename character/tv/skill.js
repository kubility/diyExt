import { lib, game, ui, get, ai, _status } from "../../main/utils.js";

// 吴敬中装备分类辅助（equip3/4/6 为坐骑，equip2 为防具，equip5 为宝物）
const WZJ_HORSE = ["equip3", "equip4", "equip6"];
const WZJ_ARMOR = ["equip2"];
const WZJ_TREASURE = ["equip5"];
const isWzjHorse = (card) => get.subtypes(card).some((s) => WZJ_HORSE.includes(s));
const isWzjArmorOrTreasure = (card) =>
	get.subtypes(card).some((s) => WZJ_ARMOR.includes(s) || WZJ_TREASURE.includes(s));

/** @type { importCharacterConfig['skill'] } */
const skill = {
	//孙悟空
	th_jinjing: {
		trigger: {
			global: "phaseBefore",
		},
		silent: true,
		locked: true,
		direct: true,
		filter: function (event, player) {
			return game.hasPlayer((c) => c != player && !c.hasSkill('th_jinjing2'));
		},
		content: function () {
			game.countPlayer(function (current) {
				if (!current.hasSkill('th_jinjing2') || current != player) current.addSkill('th_jinjing2');
			})
		},
		ai: {
			viewHandcard: true,
			skillTagFilter: function (player, tag, arg) {
				if (player == arg) return false;
			},
		},
	},
	th_jinjing2: {
		charlotte: true,
		mark: true,
		locked: true,
		marktext: "金睛",
		intro: {
			name: "金睛",
			mark: function (dialog, content, player) {
				if (player.hasSkill('th_cibei_cancel')) dialog.addText('我佛慈悲，本回合不能再对' + get.translation(player) + '发动【慈悲】');
				var cards = player.getCards('h');
				if (game.me.hasSkillTag('viewHandcard', true, player)) {
					if (cards && cards.length) {
						dialog.addText('手牌区');
						dialog.addSmall(cards);
					}
				} else dialog.addText('你没有火眼金睛哦');
			},
		},
	},
	th_cibei: {
		trigger: {
			source: "damageBegin2",
		},
		filter: function (event, player) {
			return !event.player.hasSkill('th_cibei_cancel');
		},
		check: function (event, player) {
			if (get.damageEffect(event.player, player, player) < 0) return true;
			if (get.attitude(player, event.player) > 0) return true;
			var att = get.attitude(player, event.player);
			if (att > 0) return true;
			if (event.num > 1) {
				if (att < 0) return false;
				if (att > 0) return true;
			}
			return false;
		},
		content: function () {
			trigger.cancel();
			trigger.player.addTempSkill('th_cibei_cancel');
			player.draw(5);
		},
		subSkill: {
			cancel: { charlotte: true, },
		},
	},
	th_ruyi: {
		trigger: {
			global: "phaseBefore",
			player: ["enterGame", "loseBefore", "equipBefore", "disableEquipBefore"],
		},
		filter: function (event, player) {
			if (event.name == 'lose') {
				while (event.cards) {
					for (var i = 0; i < event.cards.length; i++) {
						if (event.cards[i].name == 'th_ruyijingubang') {
							event.cards.splice(i--, 1);
						}
					}
					if (event.getParent) event = event.getParent();
					else break;
				}
			}
			else if (event.name == 'equip') return get.subtype(event.card) == 'equip1' && event.card.name != 'th_ruyijingubang';
			else if (event.name == 'disableEquip') return player.getEquip('th_ruyijingubang') && event.pos == 'equip1';
			else if (['phase', 'enterGame'].includes(event.name)) return game.phaseNumber == 0;
			return false;
		},
		content: function () {
			if (trigger.name == 'phase' || trigger.name == 'enterGame') {
				if (!lib.inpile.includes('th_ruyijingubang')) {
					lib.inpile.push('th_ruyijingubang');
					player.equip(game.createCard('th_ruyijingubang', 'heart', 9));
				}
				else {
					var card = get.cardPile(function (card) {
						return card.name == 'th_ruyijingubang';
					}, 'field');
					if (card) player.equip(card);
				}
			} else {
				if (trigger.name == 'equip' && trigger.card) player.gain(trigger.card, 'gain2');
				trigger.cancel();
			}
		},
		locked: true,
		direct: true,
		unique: true,
		mod: {
			canBeDiscarded: function (card) {
				if (get.position(card) == 'e' && card.name == 'th_ruyijingubang') return false;
			},
			canBeGained: function (card) {
				if (get.position(card) == 'e' && card.name == 'th_ruyijingubang') return false;
			},
			cardDiscardable: function (card) {
				if (get.position(card) == 'e' && card.name == 'th_ruyijingubang') return false;
			},
			cardEnabled: function (card) {
				if (get.itemtype(card) == 'card' && get.position(card) == 'e' && card.name == 'th_ruyijingubang') return false;
			},
			"cardEnabled2": function (card) {
				if (get.itemtype(card) == 'card' && get.position(card) == 'e' && card.name == 'th_ruyijingubang') return false;
			},
			cardname: function (card) {
				if (card.name == 'th_ruyijingubang') return;
				if (lib.card[card.name].subtype == 'equip1') return 'sha';
			},
		},
	},
	// 孙悟空——无生（原误用官方武圣id，污染全局武圣翻译，改为独立id）
	th_wusheng: {
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			player: "damageBegin2",
		},
		locked: true,
		forced: true,
		filter: function (event, player) {
			return true;
		},
		content: function () {
			player.logSkill("th_wusheng");
			trigger.cancel();
		},
	},
	// 林正英
	dqzw_fengguan: {
		subSkill: {
			effect: {
				intro: {
					content: "expansion",
					markcount: "expansion",
					onunmark: function (player) {
						if (player.hasSkill('dqzw_fengguan_effect')) player.removeSkill('dqzw_fengguan_effect')
					},
				},
				onremove: function (player, skill) {
					var cards = player.getExpansions(skill);
					if (cards.length) player.loseToDiscardpile(cards);
				},
				marktext: "棺",
				trigger: {
					player: "useCardToPlayered",
				},
				silent: true,
				filter: function (event, player) {
					if (!event.isFirstTarget) return false;
					if (event.noai) return false;
					return player.getExpansions('dqzw_fengguan_effect').length
				},
				content: async function (event, trigger, player) {
					const result = await player.chooseCardButton('获得一张"棺"', true).forResult();
					trigger.getParent().cancel();
					if (result.bool && result.links) {
						await player.gain(result.links, player, 'give');
					}
				},
				sub: true,
				forced: true,
				popup: false,
				"_priority": 1,
			},
		},
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			global: "phaseEnd",
		},
		frequent: true,
		filter: function (event, player) {
			return player.getExpansions('dqzw_fuzhen').length
		},
		content: async function (event, trigger, player) {
			const cards = player.getExpansions('dqzw_fuzhen');
			const choice = ['cancel2'];
			const bool1 = game.hasPlayer(function (c) {
				return player.canUse(get.autoViewAs({ name: 'sha' }, cards), c);
			});
			const bool2 = game.hasPlayer(function (c) {
				return !c.hasSkill('dqzw_fengguan_effect');
			});
			const list = ['将' + get.translation(cards) + '当做一张【杀】使用', '将' + get.translation(cards) + '顺序打乱然后作为"棺"置于一名没有"棺"的角色上'];
			if (bool1) choice.push('选项一');
			if (bool2) choice.push('选项二');
			const result = await player.chooseControl(choice).set('choiceList', list).set('ai', function () {
				if (bool1 && bool2) {
					if (game.hasPlayer(function (c) {
						return get.attitude(c, player) < 0 && player.canUse('sha', c);
					})) return 0;
					return 1;
				}
				if (bool1 && !bool2) return 0;
				if (bool2 && !bool1) return 1;
				return 'cancel2';
			}).forResult();
			if (result.control == 'cancel2') return;
			if (result.control == '选项一') {
				await player.chooseUseTarget({ name: 'sha' }, player.getExpansions('dqzw_fuzhen')).forResult();
				return;
			}
			if (result.control == '选项二') {
				const targetResult = await player.chooseTarget('将' + get.translation(cards) + '顺序打乱然后作为"棺"置于一名没有"棺"的角色上', lib.filter.notMe, true).set('ai', function (target) {
					return get.attitude(player, target);
				}).forResult();
				if (targetResult.bool) {
					const targetCards = player.getExpansions('dqzw_fuzhen');
					targetCards.randomSort();
					targetResult.targets[0].addToExpansion(targetCards, player, 'give').gaintag.add('dqzw_fengguan_effect');
					targetResult.targets[0].addSkill('dqzw_fengguan_effect');
				}
			}
		},
		"_priority": 0,
	},

	dqzw_fuzhen: {
		intro: {
			content: "expansion",
			markcount: "expansion",
		},
		onremove: function (player, skill) {
			var cards = player.getExpansions(skill);
			if (cards.length) player.loseToDiscardpile(cards);
		},
		marktext: "符",
		subSkill: {
			effect: {
				onremove: true,
				trigger: {
					global: ["useCard", "respond"],
				},
				forced: true,
				mark: true,
				intro: {
					content: "其他角色每回合第一次使用或打出的$牌时你将该牌置于武将牌且你可令该牌无效",
				},
				filter: function (event, player) {
					if (event.player == player) return false
					var history = event.player.getHistory('useCard', function (evt) {
						return get.suit(evt.card) == player.storage.dqzw_fuzhen_effect;
					}).concat(event.player.getHistory('respond', function (evt) {
						return get.suit(evt.card) == player.storage.dqzw_fuzhen_effect;
					}));
					return history[0] == event;
				},
				content: async function (event, trigger, player) {
					player.addToExpansion(trigger.cards, player, 'give').gaintag.add('dqzw_fuzhen');
					const str = event.triggername == 'useCard' ? '使用' : '打出';
					const result = await player.chooseBool('是否令' + get.translation(trigger.player) + '' + str + '的' + get.translation(trigger.card) + '无效').set('ai', function () {
						if (get.attitude(_status.event.player, _status.event.trigger.player) < 0) return true;
						return false;
					}).forResult();
					if (result.bool) trigger.cancel();
				},
				sub: true,
				"_priority": 0,
			},
		},
		trigger: {
			global: "roundStart",
		},
		forced: true,
		content: async function (event, trigger, player) {
			const result = await player.chooseControl(lib.suit).set('prompt', '请选择一种花色').set('ai', function () {
				return lib.suit.randomGet();
			}).forResult();
			const suit = result.control;
			player.chat(get.translation(suit + 2));
			game.log(player, '选择了', '#y' + get.translation(suit + 2));
			player.addTempSkill(event.name + '_effect', 'roundStart');
			player.storage.dqzw_fuzhen_effect = suit;
		},
		"_priority": 0,
	},

	dqzw_xiangmo: {
		trigger: {
			source: "damageBegin",
		},
		filter: function (event, player) {
			return event.player.getExpansions('dqzw_fengguan_effect').length && player.getExpansions('dqzw_fuzhen').length
		},
		check: function (event, player) {
			return get.attitude(event.player, player) < 0
		},
		content: async function (event, trigger, player) {
			const result = await player.chooseCardButton('弃置一张"符"', player.getExpansions('dqzw_fuzhen'), true).forResult();
			if (result.bool) {
				const card = result.links[0];
				if (get.color(card) == 'black') trigger.num++;
				else trigger.nature = 'fire';
				player.loseToDiscardpile(card);
			}
		},
		"_priority": 0,
	},
	// 曾小贤
	cxyTianCai: {
		trigger: { global: "phaseUseBegin" },
		filter: function (event, player) {
			return event.player != player;
		},
		forced: true,
		content: async function (event, trigger, player) {
			await player.draw();

			const targets = game.filterPlayer(function (current) {
				return current != player && current.num('h');
			});
			const num = Math.min(3, targets.length);
			const result = await player.chooseTarget("选择弃置其他" + num + "名角色的各一张手牌", num, function (card, player, target) {
				return target != player && target.num('h');
			}, true)
				.set('ai', function (target) {
					return 12 - get.attitude(player, target);
				})
				.forResult();

			if (result.bool) {
				result.targets.sort(lib.sort.seat);
				player.line(result.targets);
				for (const target of result.targets) {
					await player.discardPlayerCard(target, "h", true);
				}
			}

			if (trigger.player.isAlive()) {
				await trigger.player.damage(player);
				trigger.player.addTempSkill("cxyTianCai_delay", { player: "phaseBefore" });
			}
		},
		subSkill: {
			delay: {
				onremove: function (player) {
					player.addSkill("cxyTianCai_ban");
				},
			},
			ban: {
				mod: {
					playerEnabled: function (card, player, target) {
						if (["basic", "trick"].includes(get.type(card)) && get.distance(player, target) > 1) {
							return false;
						}
					},
				},
				mark: true,
				marktext: "禁",
				intro: {
					name: "天才",
					content: "你不能对距离1以外的角色使用基本牌和非延时锦囊牌",
				},
				temp: true,
			},
		},
	},
	// 楚云飞
	cxyXiaoXiong: {
		trigger: { target: "useCardToBefore" },
		filter: function (event, player) {
			return event.player != player && _status.currentPhase != player && ["basic", "trick"].includes(get.type(event.card));
		},
		forced: true,
		content: async function (event, trigger, player) {
			await player.draw();
			player.loseHp();

			const result = await player.chooseTarget("选择两名角色", 2, true)
				.set('ai', function (target) {
					return 12 - get.attitude(player, target);
				})
				.forResult();

			if (result.bool) {
				result.targets.sort(lib.sort.seat);
				player.line(result.targets);
				for (const target of result.targets) {
					target.addSkill("cxyXiaoXiong_buff1");
					target.storage.cxyXiaoXiong_buff1 = player;
					target.markSkillCharacter("cxyXiaoXiong", player, "枭雄", "你替" + get.translation(player) + "承受除体力流失和闪电以外所有伤害");
				}
			}

			trigger.player.addSkill("cxyXiaoXiong_buff2");
			trigger.player.markSkillCharacter('cxyXiaoXiong', player, '枭雄', '出牌阶段结束时，你失去1点体力');
		},
		subSkill: {
			buff1: {
				temp: true,
				trigger: { global: "damageBegin" },
				filter: function (event, player) {
					return event.player == player.storage.cxyXiaoXiong_buff1;
				},
				onremove: function (player) {
					player.unmarkSkill("cxyXiaoXiong");
					delete player.storage.cxyXiaoXiong_buff1;
				},
				logTarget: 'player',
				forced: true,
				content: function () {
					trigger.player = player;
				},
			},
			buff2: {
				temp: true,
				trigger: { player: "phaseUseAfter" },
				forced: true,
				content: function () {
					player.loseHp();
				},
			},
		},
	},
	// 贾贵
	dxjtz_jugong: {
		forced: true,
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			player: 'damageBegin',
		},
		priority: 100,
		group: ['dxjtz_jugong_ju'],
		filter: function (event, player) {
			return event.source && event.source.hp > player.hp && player.countGainableCards(event.source, 'he') >= 2;
		},
		content: async function (event, trigger, player) {
			trigger.cancel();
			await trigger.source.gainPlayerCard('he', player, 2, true);
			trigger.source.line(player, 'green');
			
		},
		subSkill: {
			ju: {
				audio: "ext:搬山道士/audio/skill:3",
				forced: true,
				sub: true,
				trigger: {
					source: 'damageAfter',
				},
				filter: function (event, player) {
					if (!event.player) return false;
					if (event.player.hp >= player.hp) return false;
					if (event.player.countGainableCards('he') < 1) return false;
					return true;
				},
				content: async function (event, trigger, player) {
					await player.gainPlayerCard(1, 'he', trigger.player, true);
					player.line(trigger.player, 'green');
				}
			},
		},
	},
	dxjtz_shili: {
		usable: 1,
		enable: "phaseUse",
		audio: "ext:搬山道士/audio/skill:3",
		group: ['dxjtz_shili_damage'],
		check: function (event, player) {
			return true;
		},
		ai: {
			order: 10,
			result: {
				player: function () {
					return 3;
				},
			}
		},
		filter: function (event, player) {
			return game.hasPlayer(function (current) {
				return current != player && current.countCards('h') > player.countCards('h');
			});
		},
		content: async function (event, trigger, player) {
			const maxHandPlayers = game.filterPlayer(function (current) {
				return !game.hasPlayer(function (cur) {
					return cur.countCards('h') > current.countCards('h');
				});
			});
			if (maxHandPlayers.length) {
				const num = maxHandPlayers[0].countCards('h');
				await player.draw(num - player.countCards('h'));
				const originMarks = game.filterPlayer(function (current) {
					return current.hasSkill('dxjtz_shili_mark');
				});
				if (originMarks.length) {
					for (const markPlayer of originMarks) {
						markPlayer.removeSkill('dxjtz_shili_mark');
					}
				}
				for (const maxHandPlayer of maxHandPlayers) {
					maxHandPlayer.addSkill('dxjtz_shili_mark');
				}
			}
		},
		subSkill: {
			mark: {
				sub: true,
				mark: true,
				marktext: "势",
				intro: {
					name: "势利",
					content: "你对贾贵造成的伤害+1。",
				},
			},
			damage: {
				sub: true,
				priority: 120,
				trigger: {
					player: 'damageBegin',
				},
				forced: true,
				filter: function (event, player) {
					return event.source && event.source.hasSkill('dxjtz_shili_mark');
				},
				content: async function (event, trigger, player) {
					player.say(["好汉，好汉饶命！", "八路爷爷，我贾贵给您陪不是了！"].randomGet());
					trigger.num++;
				}
			},
		},
	},
	// 石青山
	dxjtz_baibian: {
		audio: "ext:搬山道士/audio/skill:3",
		forced: true,
		mark: true,
		marktext: "妆",
		intro: {
			name: "百变",
			content: "card",
			onunmark: function (storage, player) {
				if (storage) {
					player.$throw(storage, 1000);
					game.cardsDiscard(storage);
					game.log(storage, '被置入了弃牌堆');
				}
			},
		},
		trigger: {
			player: ["damageEnd", "phaseZhunbeiBegin"],
			source: ["damageEnd"],
		},
		filter: function () {
			return true;
		},
		content: async function (event, trigger, player) {
			const result = await player.judge("百变", function (card) {
				return get.value(card);
			}).forResult();

			if (!result.card) {
				return;
			} else {
				let foundName = false;
				if (player.storage.dxjtz_baibian) {
					for (const card of player.storage.dxjtz_baibian) {
						if (card.name === result.card.name) {
							if (result.card.name === 'sha') {
								if (result.card.nature === card.nature) {
									foundName = true;
									break;
								}
							} else {
								foundName = true;
								break;
							}
						}
					}
				}
				if ((get.type(result.card) === 'basic' || get.type(result.card) === 'trick') && !foundName) {
					if (!player.storage.dxjtz_baibian) {
						player.storage.dxjtz_baibian = [];
					} else if (player.storage.dxjtz_baibian.length >= 4) {
						const discardCard = player.storage.dxjtz_baibian[0];
						player.storage.dxjtz_baibian.remove(discardCard);
						await game.cardsDiscard([discardCard]);
						player.$throw([discardCard], 1000);
						game.log(player, '弃置了', discardCard);
						const skills = player.getSkills();
						if (skills.length) {
							for (const sk of skills) {
								const card = player.storage.dxjtz_baibian_map[sk];
								if (card && card === discardCard) {
									player.removeSkill(sk);
									player.storage.dxjtz_baibian_map[sk] = undefined;
								}
							}
						}
					}
					player.storage.dxjtz_baibian.add(result.card);
					player.lose(result.card, ui.special, 'toStorage');
					let skillName = 'dxjtz_baibian';
					let skillNameTrans = "";
					const skillCard = result.card;
					skillName = skillName + "_" + skillCard.name;
					skillName = skillName + "_" + get.suit(skillCard);
					skillNameTrans = skillNameTrans + get.translation(skillCard);
					if (skillCard.nature) {
						skillName = skillName + "_" + skillCard.nature;
					}
					skillName = skillName + Math.floor(100000000 + Math.random() * 9999999);
					if (!player.storage.dxjtz_baibian_map) {
						player.storage.dxjtz_baibian_map = {};
					}
					player.storage.dxjtz_baibian_map[skillName] = skillCard;
					const prompt0 = function () {
						return get.translation(get.suit(skillCard)) + "牌当作" + get.translation(skillCard.name) + "使用。";
					};
					const filterCard0 = function (card) {
						return get.suit(skillCard) === get.suit(card);
					};
					const filter0 = function (event, player) {
						const sit = get.suit(skillCard);
						return player.countCards('he', { suit: sit }) > 0;
					};
					const tempSkillInfo = {
						filter: filter0,
						audio: "ext:搬山道士/audio/skill:2",
						viewAs: {
							name: skillCard.name,
						},
						position: "he",
						selectCard: 1,
						enable: ["chooseToUse", "chooseToRespond"],
						filterCard: filterCard0,
						prompt: prompt0,
						precontent: function () {
							game.playAudio('..', 'extension', '搬山道士', 'audio', 'skill', 'dxjtz_baibian3');

						},
						ai: get.info(skillCard).ai,
					};
					if (skillCard.name === 'tao') {
						tempSkillInfo.ai.save = true;
					}
					if (skillCard.name === 'sha') {
						tempSkillInfo.ai.respondSha = true;
					}
					if (skillCard.nature) {
						tempSkillInfo.viewAs.nature = skillCard.nature;
					}
					lib.skill[skillName] = tempSkillInfo;
					lib.translate[skillName] = skillNameTrans;
					player.addSkill(skillName);
					player.syncStorage("dxjtz_baibian");
				} else {
					await player.gain(result.card);
				}
			}
		},
	},
	dxjtz_shenqiang: {
		audio: "ext:搬山道士/audio/skill:3",
		trigger: {
			player: "shaBegin",
		},
		check: function (event, player) {
			return get.attitude(player, event.target) < 0;
		},
		filter: function (event, player) {
			return event.target && get.distance(player, event.target) >= player.hp;
		},
		content: async function (event, trigger, player) {
			if (!trigger.directHit) {
				trigger.directHit = [];
			}
			trigger.directHit.add(trigger.target);
			player.line(trigger.target, 'green');
		}
	},
	// 蔡水根
	dxjtz_fengyuan: {
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		filter: function (event, player) {
			return player.countCards('he', { color: 'black' }) > 0;
		},
		filterCard: function (card) {
			return get.color(card) == 'black';
		},
		selectCard: [1, 1],
		selectTarget: 1,
		discard: false,
		lose: false,
		position: 'he',
		filterTarget: function (card, player, target) {
			return !target.hasSkill('dxjtz_fengyuan_off') && target != player;
		},
		content: async function (event, trigger, player) {
			const target = event.targets[0];
			const cards = event.cards;
			await target.gain(cards, player, 'giveAuto');
			target.addTempSkill('dxjtz_fengyuan_off', 'phaseUseEnd');
			await player.draw();
		},
		check: function (card) {
			return get.value(card);
		},
		subSkill: {
			off: {
				sub: true,
				mark: true,
				marktext: "源",
				intro: {
					name: "逢源",
					content: "本回合已被发动过逢源。",
				}
			}
		},
		ai: {
			order: 15,
			result: {
				player: function (player, target) {
					if (!ui.selected.cards) {
						return -3;
					}
					if (ui.selected.cards.length < 1) {
						return -3;
					}
					return 1 - get.value(ui.selected.cards[0], player);
				},
				target: function (player, target) {
					if (!ui.selected.cards) {
						return -3;
					}
					if (ui.selected.cards.length < 1) {
						return -3;
					}
					return get.value(ui.selected.cards[0], target);
				}
			}
		}
	},

	dxjtz_qiaoshi: {
		audio: "ext:搬山道士/audio/skill:3",
		trigger: {
			player: "useCard",
		},
		filter: function (event, player) {
			return get.type(event.card) == 'trick' || event.card.name == 'sha';
		},
		check: function (event, player) {
			return game.hasPlayer(function (current) {
				if (!event.targets) {
					return false;
				}
				var targetsExceptCurrent = game.filterPlayer(function (cur2) {
					return cur2 != current && event.targets.includes(cur2);
				});
				if (!event.targets.includes(player)) {
					var maxDamageEffect = -1000;
					for (var i = 0; i < targetsExceptCurrent.length; i++) {
						var p = targetsExceptCurrent[i];
						var eff = get.damageEffect(current, p, player);
						if (eff > maxDamageEffect) {
							maxDamageEffect = eff;
						}
					}
					var myEffect = get.effect(player, event.card, current, player);
					if (maxDamageEffect > myEffect) {
						return true;
					}
				}
				var effUseSum = 0;
				for (var i = 0; i < targetsExceptCurrent.length; i++) {
					var p = targetsExceptCurrent[i];
					effUseSum += get.effect(p, event.card, current, player);
				}
				var effUseSumOrigin = 0;
				for (var i = 0; i < event.targets.length; i++) {
					var p = event.targets[i];
					effUseSumOrigin += get.effect(p, event.card, player, player);
				}
				return effUseSum > effUseSumOrigin;
			});
		},
		content: async function (event, trigger, player) {
			const tri = trigger;
			const firstResult = await player.chooseTarget(1, true, '请选择一名其他角色成为此牌的使用者', function (card, player, target) {
				return target != player;
			})
				.set('ai', function (target) {
					if (!tri.targets) {
						return -1;
					}
					const targetsExceptCurrent = game.filterPlayer(function (cur2) {
						return cur2 != target && tri.targets.includes(cur2);
					});
					if (!tri.targets.includes(player)) {
						let maxDamageEffect = -1000;
						for (const p of targetsExceptCurrent) {
							const eff = get.damageEffect(target, p, player);
							if (eff > maxDamageEffect) {
								maxDamageEffect = eff;
							}
						}
						const myEffect = get.effect(player, tri.card, target, player);
						if (maxDamageEffect - myEffect > 0) {
							return maxDamageEffect - myEffect;
						}
					}
					let effUseSum = 0;
					for (const p of targetsExceptCurrent) {
						effUseSum += get.effect(p, tri.card, target, player);
					}
					let effUseSumOrigin = 0;
					for (const p of tri.targets) {
						effUseSumOrigin += get.effect(p, tri.card, player, player);
					}
					return effUseSum - effUseSumOrigin;
				})
				.forResult();

			if (!firstResult.bool) {
				return;
			}

			event.cplayer = player;
			trigger.player = firstResult.targets[0];
			player.line(trigger.player, 'green');
			game.log(trigger.player, '代替', event.cplayer, '成为了', trigger.card, '的使用者。');

			if (!trigger.targets || !trigger.targets.includes(trigger.player)) {
				return;
			}

			if (!game.hasPlayer(function (current) {
				return !trigger.targets.includes(current);
			})) {
				return;
			}

			const tri2 = trigger;
			const cp = event.cplayer;
			const secondResult = await event.cplayer.chooseTarget(1, true, "请为此牌选择一个额外目标。", function (card, player, target) {
				return !tri2.targets.includes(target);
			})
				.set('ai', function (target) {
					return get.effect(target, tri2.card, tri2.player, cp);
				})
				.forResult();

			if (!secondResult.bool) {
				return;
			}

			const newTarget = secondResult.targets[0];
			trigger.targets.push(newTarget);
			trigger.targets.remove(trigger.player);
			game.log(newTarget, '替代了', trigger.player, '成为', trigger.card, '的目标。');

			if (newTarget != event.cplayer) {
				return;
			}

			const tri3 = trigger;
			const thirdResult = await event.cplayer.chooseTarget(1, true, "请选择对" + get.translation(trigger.player) + "造成伤害的角色。", function (card, player, target) {
				return tri3.targets.includes(target);
			})
				.set('ai', function (target) {
					return get.damageEffect(tri3.player, target, cp);
				})
				.forResult();

			if (thirdResult.bool) {
				await trigger.player.damage(1, thirdResult.targets[0]);
				event.cplayer.line(thirdResult.targets[0], 'green');
				thirdResult.targets[0].line(trigger.player, 'green');
			}
		},
	},

	dxjtz_qingbao: {
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			global: "judgeBegin",
		},
		check: function () {
			return true;
		},
		filter: function (event, player) {
			return !player.hasSkill('dxjtz_qingbao_off');
		},
		content: async function (event, trigger, player) {
			await player.draw(2);

			const result = await player.chooseCard('he', "请将一张牌放在牌堆顶", true)
				.set('ai', function (card) {
					const result = trigger.judge(card);
					const attitude = get.attitude(event.target, trigger.player);
					if (attitude === 0) return -get.value(card);
					if (attitude > 0) {
						return (30 - get.value(card)) * result;
					} else {
						return (30 - get.value(card)) * (-result);
					}
				})
				.forResult();

			if (result.bool) {
				const card = result.cards[0];
				player.lose(card, ui.special);
				game.log(player, '将', card, '置于牌堆顶');
				ui.cardPile.insertBefore(card, ui.cardPile.firstChild);
				player.addTempSkill('dxjtz_qingbao_off');
			}
		},
		subSkill: {
			off: {
				sub: true,
			}
		},
		ai: {
			expose: 0.1,
			tag: {
				rejudge: 0.6,
			},
		},
	},
	// 刘华强
	bigdao: {
		audio: "ext:搬山道士/audio/skill:3",
		shaRelated: true,
		trigger: {
			player: "useCardToPlayered",
		},
		filter: function (event, player) {
			return event.card.name == 'sha';
		},
		logTarget: "target",
		preHidden: true,
		content: async function (event, trigger, player) {
			const target = trigger.target;
			if (!target.hasSkill("liuxue")) {
				target.addSkill("liuxue");
			}
			target.addMark("liuxue");
		},
	},
	liuxue: {
		trigger: {
			global: "useCardAfter",
		},
		marktext: "💧",
		forced: true,
		locked: true,
		popup: false,
		charlotte: true,
		filter: function (event, player) {
			return player.countMark('liuxue') > 0;;
		},
		content: function () {
			player.logSkill("liuxue");
			player.loseHp(player.countMark('liuxue'))
		},
		intro: {
			content: function (storage, player, skill) {
				return '当前有' + storage + '个“流血”标记';
			},
		},
	},
	yingbian: {
		audio: "yingbian_1",
		mark: true,
		locked: false,
		forced: true,
		zhuanhuanji: true,
		marktext: "☯",
		intro: {
			content: function (storage, player, skill) {
				if (player.storage.yingbian == true) return '【阴】：若你没有【闪】，防止此伤害';
				return '【阳】：若你没有【杀】，防止此伤害';
			},
		},
		group: ["yingbian_1", "yingbian_2"],
		subSkill: {
			"1": {
				audio: "2",
				forced: true,
				trigger: {
					player: "damageBegin4",
				},
				filter: function (event, player) {
					return !player.countCards('h', 'sha') && !player.storage.yingbian;
				},
				content: async function (event, trigger, player) {
					const ask = await player.chooseBool(get.prompt("yingbian"), "是否发动“应变【阳】”，制衡所有手牌，免疫此次伤害").forResult();
					if (!ask.bool) return;
					trigger.cancel();
					player.logSkill("yingbian_1");
					const discarded = await player.chooseToDiscard(player.countCards('h'), true).forResult();
					const count = discarded.cards ? discarded.cards.length : 0;
					if (count) await player.draw(count);
					player.changeZhuanhuanji('yingbian');
				},
				sub: true,
			},
			"2": {
				audio: 2,
				forced: true,
				trigger: {
					player: "damageBegin4",
				},
				filter: function (event, player) {
					return !player.countCards('h', 'shan') && player.storage.yingbian == true;
				},
				content: async function (event, trigger, player) {
					const ask = await player.chooseBool(get.prompt("yingbian"), "是否发动“应变【阴】”，制衡所有手牌，免疫此次伤害").forResult();
					if (!ask.bool) return;
					trigger.cancel();
					player.logSkill("yingbian_2");
					const discarded = await player.chooseToDiscard(player.countCards('h'), true).forResult();
					const count = discarded.cards ? discarded.cards.length : 0;
					if (count) await player.draw(count);
					player.changeZhuanhuanji('yingbian');
				},
				sub: true,
			},
		},
	},
	dianlv: {
		audio: "ext:搬山道士/audio/skill:2",
		locked: true,
		forced: true,
		mod: {
			cardname: function (card, player) {
				var type = get.subtype(card, false);
				if (type == 'equip3' || type == 'equip4' || type == 'equip6') { return 'jiu' }
			},
			globalFrom: function (from, to, distance) {
				return distance - 2;
			},
		},
	},
	yidao228: {
		trigger: {
			player: "shaBegin",
		},
		audio: "ext:搬山道士/audio/skill:3",
		forced: true,
		content: async function (event, trigger, player) {
			if (!trigger.directHit) {
				trigger.directHit = [];
			}
			trigger.directHit.add(trigger.target);
		},
		group: ["yidao228_1"],
		subSkill: {
			"1": {
				trigger: {
					source: "damageBegin",
				},
				forced: true,
				unique: true,
				filter: function (event, player) {
					return event.card.name == 'sha';
				},
				content: async function (event, trigger, player) {
					trigger.num++;
				},
				sub: true,
			},
		},
	},
	zhaocha3399: {
		audio: "ext:搬山道士/audio/skill:4",
		enable: "phaseUse",
		usable: 1,
		unique: true,
		filterCard: true,
		discard: false,
		prepare: "give",
		position: "h",
		filter: function (event, player) {
			return player.countCards('h') > 0;
		},
		filterTarget: function (card, player, target) {
			return player != target;
		},
		check: function (card) {
			return 6 - ai.get.value(card);
		},
		content: async function (event, trigger, player) {
			const target = event.target;  // 修正：获取目标
			const cards = event.cards;    // 修正：获取选择的牌
			player.showCards(cards[0]);
			await target.gain(cards[0], player);

			const damageEffect = Math.max(...game.filterPlayer(c => c != player).map(c => get.damageEffect(c, target, target)));
			const givenNumber = get.number(cards[0]);
			const result = await target.chooseCard('交给' + get.translation(player) + '一张大于' + givenNumber + '的牌然后弃置一张牌或者对' + get.translation(player) + '以外的一名角色造成1点伤害', function (card) {
				return get.number(card) > givenNumber;
			}).set('ai', function (card) {
				return -damageEffect - get.value(card);
			}).forResult();

			if (result.bool) {
				await target.give(result.cards, player);
				await target.chooseToDiscard('he', true).forResult();
			} else {
				target.addSkill('zhaocha3400');
				await target.chooseToDiscard('h', true).forResult();
			}
		},
		ai: {
			order: 6,
			result: {
				target: function (player, target) {
					return ai.get.attitude(player, target);
				},
				player: -1,
			},
		},
	},
	zhaocha3400: {
		audio: "ext:搬山道士:3",
		trigger: {
			player: "loseBegin",
		},
		frequent: true,
		content: function () {
			player.removeSkill('zhaocha3400');
		},
	},

	// 穿山甲
	csj_baolu: {
		audio: "ext:搬山道士/audio/skill:8",
		trigger: {
			player: "phaseBegin",
		},
		filter: function (event, player) {
			return player.countMark("dpoioned") >= 3;
		},
		content: async function (event, trigger, player) {
			player.logSkill("csj_baolu");
			// 暴露技能：当蓄力点达到3时，获得额外摸牌机会
			await player.draw(2);
			// 但会暴露身份，受到1点伤害
			await player.loseHp(1);
		},
	},

	csj_dutang: {
		audio: "ext:搬山道士/audio/skill:8",
		trigger: {
			player: "phaseUse",
		},
		enable: "phaseUse",
		filter: function (event, player) {
			return player.countCards("h") > 0;
		},
		content: async function (event, trigger, player) {
			player.logSkill("csj_dutang");
			// 毒汤技能：将一张手牌视为【毒】使用
			const result = await player.chooseCard("选择一张牌制作毒汤", "h", 1, true).forResult();
			if (result.bool) {
				const card = result.cards[0];
				await player.useCard({ name: "du" }, null, [card]);
			}
		},
	},

	csj_zhending: {
		audio: "ext:搬山道士/audio/skill:8",
		trigger: {
			player: "damageBegin",
		},
		filter: function (event, player) {
			// damage 事件中受伤者是 player，无 target 字段
			return event.player === player;
		},
		content: async function (event, trigger, player) {
			player.logSkill("csj_zhending");
			// 镇定技能：受到伤害时，有机会减少伤害
			const result = await player.chooseBool("是否使用镇定技能减少伤害？").forResult();
			if (result.bool) {
				trigger.num = Math.max(0, trigger.num - 1);
				// 消耗一个蓄力点
				if (player.countMark("dpoioned") > 0) {
					player.removeMark("dpoioned");
					player.syncStorage("dpoioned");
				}
			}
		},
	},
	doubleagent: {
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			global: "phaseEnd",
		},
		forced: true,
		zhuanhuanji: "doubleagent",
		filter: function (event, player) {
			return true;
		},
		content: async function (event, trigger, player) {
			let list;
			if (player.hasSkill("chshu")) {
				list = ["魏势力", "吴势力", "群势力"];
			} else if (player.hasSkill("chwei")) {
				list = ["蜀势力", "吴势力", "群势力"];
			} else if (player.hasSkill("chwu")) {
				list = ["蜀势力", "魏势力", "群势力"];
			} else if (player.hasSkill("chqun")) {
				list = ["蜀势力", "魏势力", "吴势力"];
			} else {
				list = ["蜀势力", "魏势力", "吴势力", "群势力"];
			}
			const result = await player.chooseControl(list).set("prompt", "选择一个势力").forResult();
			// 先移除旧势力技能，避免多个势力技能累积
			player.removeSkill("chshu");
			player.removeSkill("chwei");
			player.removeSkill("chwu");
			player.removeSkill("chqun");
			if (result.control == "吴势力") {
				player.changeGroup("wu");
				player.addSkill("chwu");
			} else if (result.control == "蜀势力") {
				player.changeGroup("shu");
				player.addSkill("chshu");
			} else if (result.control == "魏势力") {
				player.changeGroup("wei");
				player.addSkill("chwei");
			} else if (result.control == "群势力") {
				player.changeGroup("qun");
				player.addSkill("chqun");
			}
			player.changeZhuanhuanji('doubleagent');
		},
		mod: {},
		mark: true,
		marktext: "☣",
		intro: {
			content: function (storage, player) {
				return '当前势力：' + get.translation(player.group);
			},
		},
	},
	// 特工附属技能：按势力修正拼点牌点数
	chshu: {
		trigger: { player: "compare", target: "compare" },
		forced: true,
		filter: function (event, player) {
			return game.countPlayer(function (c) { return c.group == 'shu'; }) > 0;
		},
		content: function (event, trigger, player) {
			var num = game.countPlayer(function (c) { return c.group == 'shu'; });
			if (player === trigger.player) trigger.num1 = Math.min(13, trigger.num1 + num);
			else trigger.num2 = Math.min(13, trigger.num2 + num);
			game.log(player, "的拼点牌点数+", num);
		},
	},
	chwei: {
		trigger: { player: "compare", target: "compare" },
		forced: true,
		filter: function (event, player) {
			return game.countPlayer(function (c) { return c.group == 'wei'; }) > 0;
		},
		content: function (event, trigger, player) {
			var num = game.countPlayer(function (c) { return c.group == 'wei'; });
			if (player === trigger.player) trigger.num1 = Math.max(1, trigger.num1 - num);
			else trigger.num2 = Math.max(1, trigger.num2 - num);
			game.log(player, "的拼点牌点数-", num);
		},
	},
	chwu: {
		trigger: { player: "compare", target: "compare" },
		forced: true,
		content: function (event, trigger, player) {
			if (player === trigger.player) trigger.num1 = 1;
			else trigger.num2 = 1;
			game.log(player, "的拼点牌点数视为", "#yA");
		},
	},
	chqun: {
		trigger: { player: "compare", target: "compare" },
		forced: true,
		content: function (event, trigger, player) {
			if (player === trigger.player) trigger.num1 = 13;
			else trigger.num2 = 13;
			game.log(player, "的拼点牌点数视为", "#yK");
		},
	},

	dpoioned: {
		audio: "ext:搬山道士/audio/skill:2",
		unique: true,
		dutySkill: true,
		forced: true,
		locked: true,
		mark: true,
		marktext: "☢",
		intro: {
			name: "蓄力点",
			content: function (storage, player, skill) {
				return "蓄力点数量：（" + player.storage.dpoioned + "/7）";
			},
		},
		init: function (player) {
			player.storage.dpoioned = 3;
		},
		trigger: {
			global: "phaseBegin",
		},
		filter: function (event, player) {
			return event.player != player && _status.currentPhase.countCards('h');
		},
		content: async function (event, trigger, player) {
			await player.loseMaxHp(1);
			await player.draw(1);
			const compareResult = await player.chooseToCompare(trigger.player).forResult();
			if (compareResult.num1 == compareResult.num2) {
				const minc = Math.max(1, Math.floor(compareResult.num1 / 2));
				if (player.countMark("dpoioned") < 7) {
					player.addMark("dpoioned", 1);
					player.syncStorage("dpoioned");
				}
				await player.loseHp(minc);
				await trigger.player.loseHp(minc);
			}
			if (compareResult.num1 < compareResult.num2) {
				if (player.countMark("dpoioned") < 7) {
					player.addMark("dpoioned", 1);
					player.syncStorage("dpoioned");
				}
				const damage1 = Math.max(1, Math.floor(compareResult.num1 / 2));
				await player.loseHp(damage1);
			}
			if (compareResult.num1 > compareResult.num2) {
				player.removeMark("dpoioned", 1);
				const damage2 = Math.max(1, Math.floor(compareResult.num2 / 2));
				await trigger.player.loseHp(damage2);
			}
		},
		derivation: "selfbang",
		group: ["dpoioned_achieve", "dpoioned_fail"],
		subSkill: {
			achieve: {
				trigger: {
					global: "dieBegin",
				},
				forced: true,
				skillAnimation: true,
				animationColor: "metal",
				filter: function (event, player) {
					if (game.dead.length >= game.countPlayer() / 2) {
						return true;
					}
					return false;
				},
				content: async function (event, trigger, player) {
					game.log(player, '成功完成使命');
					player.awakenSkill('dpoioned');
					player.removeSkill('selfbang');
				},
				sub: true,
			},
			fail: {
				trigger: {
					player: "dying",
				},
				forced: true,
				content: async function (event, trigger, player) {
					game.log(player, '使命失败');
					player.awakenSkill('dpoioned');
					player.addSkillLog('selfbang');
					await player.die();
				},
				sub: true,
			},
		},
	},
	selfbang: {
		audio: "ext:搬山道士/audio/skill:2",
		forced: true,
		locked: true,
		trigger: {
			player: "dieBegin",
		},
		filter: function (event, player) {
			return true;
		},
		content: async function (event, trigger, player) {
			const macks = player.countMark("dpoioned");
			for (const i of game.players) {
				await i.damage(macks, "fire");
			}
		},
	},
	dutang233: {
		audio: "ext:搬山道士/audio/skill:8",
		trigger: {
			global: "phaseZhunbeiBegin",
		},
		filter: function (event, player) {
			return event.player != player;
		},
		subSkill: {
			mark: {
				sub: true,
				charlotte: true,
				forced: true,
				firstDo: true,
				popup: false,
				trigger: {
					player: "g_du_giveBefore",
				},
				filter: function (event, player) {
					return true;
				},
				content: async function (event, trigger, player) {
					trigger.cancel();
				},
			},
		},
		content: async function (event, trigger, player) {
			player.addMark('qianfu233', 1);
			const cards = get.cards(5);
			trigger.player.addTempSkill('dutang233_mark');
			player.addTempSkill('dutang233_mark');

			const result = await player.chooseCardButton("请选择一张牌将其替换为毒。", cards, 1)
				.set('ai', function (button) {
					if (get.attitude(player, trigger.player) >= 0) {
						return -2;
					}
					return get.value(button.link);
				}).forResult();

			if (result.bool && result.links && result.links.length) {
				for (let i = 0; i < 5; i++) {
					if (cards[i] === result.links[0]) {
						const rc = cards[i];
						cards.splice(i, 1, game.createCard('du', 'spade', 2));
						cards.remove(rc);
						await game.cardsDiscard([rc]);
						break;
					}
				}
			}

			for (let i = 4; i >= 0; i--) {
				cards[i].fix();
				ui.cardPile.insertBefore(cards[i], ui.cardPile.firstChild);
			}
		},
	},
	qianfu233: {
		audio: "ext:搬山道士/audio/skill:2",
		marktext: "暴",
		unique: true,
		trigger: {
			player: "phaseBefore",
		},
		forced: true,
		content: async function (event, trigger, player) {
			player.addMark('qianfu233', trigger.name === 'damage' ? trigger.num : 1);
		},
		intro: {
			name: "暴露",
			content: "mark",
		},
		group: ["qianfu233_1"],
		subSkill: {
			"1": {
				audio: "ext:搬山道士/audio/skill:1",
				trigger: {
					player: "phaseBefore",
				},
				frequent: true,
				filter: function (event, player) {
					return player.countMark('qianfu233') >= 16;
				},
				content: async function (event, trigger, player) {
					player.loseMaxHp(3);
					await player.draw();
					for (var i = 0; i < 4; i++) await player.gain(game.createCard({ name: 'du' }));
					player.removeSkill('qianfu233');
					player.removeSkill('dutang233');
				},
				sub: true,
			},
		},
	},
	// 瓜摊老板
	melonscalesgacheng: {
		mark: true,
		locked: false,
		zhuanhuanji: true,
		marktext: "↕∆",
		intro: {
			content: function (storage, player, skill) {
				if (player.storage.melonscalesgacheng == true) return '【阳】：将' + (player.countMark("melonstallgatan") + 1) + '张牌置于牌堆底，摸一张牌';
				return '【阴】：将1张牌置于牌堆底，摸' + (player.countMark("melonstallgatan") + 1) + '张牌';
			},
		},
		enable: "phaseUse",
		audio: "ext:搬山道士/audio/skill:2",
		init: function (player) {
			player.storage.melonscalesgacheng = false;
		},
		filter: function (event, player) {
			if (player.countCards('he') <= player.countMark("melonstallgatan") && player.storage.melonscalesgacheng == true) { return false };
			if (player.countCards('he') <= 1 && !player.storage.melonscalesgacheng == true) { return false };
			const num = player.countMark("melonstallgatan");
			if ((player.getStat().skill.melonscalesgacheng || 0) >= num) return false;
			return true;
		},
		content: async function (event, trigger, player) {
			player.logSkill("melonscalesgacheng");
			await player.loseHp();
			let cardResult;
			if (!player.storage.melonscalesgacheng == true) {
				cardResult = await player.chooseCard('将一张牌置于牌堆底', "he", 1, true).set("ai", function (card) {
					return get.value(card);
				}).forResult();
			}
			if (player.storage.melonscalesgacheng == true) {
				cardResult = await player.chooseCard('将' + player.countMark("melonstallgatan") + '张牌置于牌堆底', "he", player.countMark("melonstallgatan"), true).set("ai", function (card) {
					return get.value(card);
				}).forResult();
			}
			for (const i of cardResult.cards) {
				i.fix();
				ui.cardPile.appendChild(i);
			}
			if (!player.storage.melonscalesgacheng == true) {
				await player.draw(player.countMark("melonstallgatan"));
				player.changeZhuanhuanji('melonscalesgacheng');
			} else if (player.countCards('he') >= player.countMark("melonstallgatan") && player.storage.melonscalesgacheng == true) {
				await player.draw(1);
				player.changeZhuanhuanji('melonscalesgacheng');
			}
		},
	},

	melonsellersfanga: {
		audio: "ext:搬山道士/audio/skill:2",
		trigger: {
			player: "useCardAfter",
		},
		forced: true,
		locked: true,
		filter: function (event, player) {
			if (player.countMark("melonstallgatan") == 0) return false;
			if (event.parent.name == 'melonsellersfanga') return false;
			if (!event.targets || !event.card) return false;
			if (event.card && event.card.name == 'wuxie') return false;
			var type = get.type(event.card);
			if (type != 'trick') return false;
			var card = game.createCard(event.card.name, event.card.suit, event.card.number);
			var targets = event._targets || event.targets;
			for (var i = 0; i < event.targets.length; i++) {
				if (!event.targets[i].isAlive()) return false;
				if (!targets[i].isIn()) return false;
				if (!player.canUse({ name: event.card.name }, event.targets[i], false, false)) {
					return false;
				}
			}
			return true;
		},
		content: function (event, trigger, player) {
			player.logSkill("melonsellersfanga");
			var cm = player.countMark("melonstallgatan");
			var targets = event._targets || event.targets;
			var card = game.createCard(event.card.name, event.card.suit, event.card.number, event.card.nature);
			for (var i = 0; i < cm; i++) {
				if (!targets[0].isIn()) { break; }
				if (!event.targets[0].isAlive()) { break; }
				if (!player.canUse({ name: event.card.name }, event.targets[0], false, false)) {
					break;
				}
				player.useCard(card, (event._targets || event.targets).slice(0));
			}
		},
	},

	melonstallgatan: {
		audio: "ext:搬山道士/audio/skill:2",
		marktext: "瓜",
		locked: true,
		forced: true,
		unique: true,
		trigger: {
			player: "phaseBegin",
		},
		filter: function (event, player) {
			return true;
		},
		content: async function (event, trigger, player) {
			const gamarkmax = 4;
			for (let i = 0; i < player.getDamagedHp(); i++) {
				if (player.countMark("melonstallgatan") != gamarkmax) {
					player.addMark("melonstallgatan");
					player.syncStorage("melonstallgatan");
				}
			}
		},
		intro: {
			name: "瓜标记",
			content: function (storage, player, skill) {
				return "你使用的普通锦囊牌额外结算" + player.countMark("melonstallgatan") + "次";
			},
		},
		group: ["melonstallgatan_1", "melonstallgatan_2"],
		subSkill: {
			"1": {
				audio: 2,
				locked: true,
				forced: true,
				trigger: {
					player: "loseHpBegin",
				},
				content: async function (event, trigger, player) {
					player.logSkill("melonstallgatan_1");
					const gamarkmax = 4;
					await player.draw(trigger.num);
					for (let i = 0; i < trigger.num; i++) {
						if (player.countMark("melonstallgatan") != gamarkmax) {
							player.addMark("melonstallgatan");
							player.syncStorage("melonstallgatan");
						}
					}
				},
				sub: true,
			},
			"2": {
				audio: 2,
				locked: true,
				forced: true,
				trigger: {
					player: "phaseEnd",
				},
				filter: function (event, player) {
					return player.countMark("melonstallgatan") > 0;
				},
				content: async function (event, trigger, player) {
					player.logSkill("melonstallgatan_2");
					await player.loseHp(player.countMark("melonstallgatan"));
				},
				sub: true,
			},
		},
	},
	// 李云龙
	hyxc_duozi: {
		trigger: {
			player: "loseEnd",
		},
		audio: "ext:搬山道士/audio/skill:4",
		check: function (event, player) {
			return player.hp > 2 && event.cards && event.cards.length >= game.countPlayer(function (current) { return get.attitude(player, current) <= 0; });
		},
		filter: function (event, player) {
			if (!event.cards) return false;
			if (event.cards.length == 0) return false;
			let hasHandcard = false;
			for (let i = 0; i < event.cards.length; i++) {
				if (event.cards[i].original == 'h') {
					hasHandcard = true;
					break;
				}
			}
			if (!hasHandcard) {
				return false;
			}
			if (player.countCards('h')) {
				return false;
			}
			return true;
		},
		content: async function (event, trigger, player) {
			let hcount = 0;
			for (let i = 0; i < trigger.cards.length; i++) {
				if (trigger.cards[i].original == 'h') {
					hcount = hcount + 1;
				}
			}
			const result = await player.chooseTarget([0, hcount], true, "请选择最多" + hcount + "名角色各获得他们一张牌", function (card, player, target) {
				return target != player && target.countGainableCards(player, 'he') > 0;
			}).set('ai', function (current) {
				return -get.attitude(player, current);
			}).forResult();
			if (result.targets && result.targets.length) {
				result.targets.sortBySeat();
				for (let i = 0; i < result.targets.length; i++) {
					await player.gainPlayerCard('he', result.targets[i], true);
					player.line(result.targets[i], 'green');
				}
			}
			await player.loseHp();
		},
	},
	hyxc_liangjian: {
		trigger: {
			player: "damageEnd",
		},
		audio: "ext:搬山道士/audio/skill:5",
		forced: true,
		filter: function (event, player) {
			return event.source && event.source != player;
		},
		content: async function (event, trigger, player) {
			await player.draw(2);
			await player.useCard({ name: 'juedou' }, trigger.source);
		},
	},
	hyxc_paoxi: {
		enable: "phaseUse",
		usable: 3,
		audio: "ext:搬山道士/audio/skill:1",
		selectTarget: 1,
		filterTarget: function (card, player, target) {
			if (target == player) return false;
			if (!game.hasPlayer(function (current) {
				return get.distance(player, current) > get.distance(player, target);
			})) {
				return true;
			}
			if (!game.hasPlayer(function (current) {
				return current.hp > target.hp;
			})) {
				return true;
			}
			return false;
		},
		filter: function (event, player) {
			return player.countCards('h') && player.countDiscardableCards(player, 'h') == player.countCards('h');
		},
		content: async function (event, trigger, player) {
			await player.chooseToDiscard('h', player.countDiscardableCards(player, 'h'), true).forResult();
			const target = event.targets[0];
			const result = await target.judge("炮袭", function (card) {
				if (get.suit(card) == 'heart') {
					return -4;
				}
				return 0;
			}).forResult();
			if (result.bool === false) {
				await target.damage(2, 'fire', player);
			} else {
				await target.damage(1, 'fire', player);
			}
		},
		ai: {
			order: 6,
			result: {
				player: function (player, target) {
					return -player.countCards('h') + 2;
				},
				target: -5,
			}
		}
	},
	// 林志强
	hyxc_mazhen: {
		audio: "ext:搬山道士/audio/skill:2",
		usable: 3,
		enable: 'phaseUse',
		selectTarget: 1,
		filterTarget: function (card, player, target) {
			return player.canCompare(target);
		},
		filter: function (event, player) {
			return game.hasPlayer(function (current) {
				return player.canCompare(current);
			});
		},
		content: async function (event, trigger, player) {
			const target = event.targets[0];
			const compareResult = await player.chooseToCompare(target).forResult();
			if (compareResult.bool && target.countCards('he')) {
				const cardResult = await target.chooseCard(true, 'he', function (card) {
					return true;
				}).set('ai', function (card) {
					return -get.value(card);
				}).forResult();
				if (cardResult && cardResult.cards && cardResult.cards.length) {
					await target.give(cardResult.cards, player);
				}
			}
		},
		ai: {
			order: 22,
			result: {
				target: -2,
			}
		}
	},
	// 韦小宝
	fengyuan: {
		audio: "ext:搬山道士/audio/skill:2",
		group: ["fengyuan_swap"],
		trigger: {
			global: "recoverEnd",
		},
		filter: function (event, player) {
			return event.player.sex == 'female' && event.num > 0;
		},
		content: async function (event, trigger, player) {
			if (player.hp < player.maxHp) {
				await player.recover();
				game.log(player, '发动', '【逢源】', '回复1点体力');
			} else {
				await player.draw();
				game.log(player, '发动', '【逢源】', '摸了1张牌');
			}
		},
		subSkill: {
			// 男性角色的回合，其可以与你交换一张手牌
			swap: {
				trigger: { global: "phaseUseBegin" },
				filter: function (event, player) {
					var male = event.player;
					return male && male != player && male.isIn() && male.sex == 'male'
						&& male.countCards('h') > 0 && player.countCards('h') > 0;
				},
				content: async function (event, trigger, player) {
					var male = trigger.player;
					var res = await male.chooseBool(get.prompt('fengyuan', player),
						`是否与${get.translation(player)}交换一张手牌？`).set('ai', () => get.attitude(male, player) > 0).forResult();
					if (!res.bool) return;
					player.logSkill('fengyuan', male);
					var mCard = await male.chooseCard({
						position: 'h', selectCard: 1, prompt: '选择一张手牌交给'+get.translation(player),
						ai: (c) => 8 - get.value(c),
					}).forResult();
					var pCard = await player.chooseCard({
						position: 'h', selectCard: 1, prompt: '选择一张手牌交给'+get.translation(male),
						ai: (c) => 8 - get.value(c),
					}).forResult();
					if (mCard.cards && mCard.cards.length && pCard.cards && pCard.cards.length) {
						await male.swapHandcards(player, mCard.cards, pCard.cards);
					}
				},
			},
		},
	},

	haodu: {
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		usable: 1,
		async content(event, trigger, player) {
			// 1. 你声明押大/押小
			const selfChoice = await player.chooseControl(['押大', '押小'])
				.set('prompt', '豪赌：请声明押大（8~K）还是押小（A~6）')
				.set('ai', () => '押大')
				.forResult();
			const selfBet = selfChoice.control;
			player.logSkill('豪赌', selfBet);

			// 2. 其他角色依次声明
			const bets = new Map();
			bets.set(player, selfBet);
			for (const target of game.filterPlayer(function (current) { return current != player; })) {
				const res = await target.chooseControl(['押大', '押小'])
					.set('prompt', `豪赌：${get.translation(player)}押了「${selfBet}」，请声明押大还是押小`)
					.set('ai', () => '押大')
					.forResult();
				bets.set(target, res.control);
			}

			// 3. 亮出牌堆顶的七张牌（get.cards 第二参 true：展示后放回，参考官方"再起"）
			const cards = get.cards(7, true);
			const shown = await player.showCards(cards, `${get.translation(player)}发动了【豪赌】`).forResult();
			const big = shown.cards.filter((card) => get.number(card) >= 8);
			const small = shown.cards.filter((card) => get.number(card) <= 6);
			// 点数为7的不计
			let winner;
			if (big.length > small.length) winner = '押大';
			else if (small.length > big.length) winner = '押小';
			game.log(`${get.translation(player)}的【豪赌】：押大${big.length}张、押小${small.length}张（7不计）`);

			// 4. 猜对摸牌，猜错弃牌
			for (const [p, bet] of bets) {
				if (!p.isIn()) continue;
				if (winner && bet == winner) {
					await p.draw();
					game.log(p, '猜对', `【豪赌】摸一张牌`);
				} else if (winner) {
					if (p.countCards('he') > 0) {
						const dres = await p.chooseCard({
							position: 'he',
							selectCard: 1,
							forced: true,
							prompt: '豪赌：请弃置一张牌',
							ai: (card) => 8 - get.value(card),
						}).forResult();
						if (dres.cards && dres.cards.length) await p.discard(dres.cards);
					}
					game.log(p, '猜错', `【豪赌】弃置一张牌`);
				}
			}

			// 5. 你获得数量较少的牌并弃置其余；数量一致则获得所有这些牌
			let gainCards;
			if (!winner) {
				gainCards = big.concat(small);
			} else if (winner == '押大') {
				gainCards = small.slice();
			} else {
				gainCards = big.slice();
			}
			if (gainCards.length) {
				await player.gain(gainCards, 'gain2');
				game.log(player, '获得', `【豪赌】${gainCards.length}张牌`);
			}
			// 其余牌已在 showCards 后放回牌堆（get.cards(7,true)），无需再弃置
		},
	},

	// 范德彪
	fdb_yingzhao: {
		audio: "ext:搬山道士/audio/skill:1",
		enable: "phaseUse",
		usable: 1,
		group: ['fdb_yingzhao_clear'],
		filterCard: true,
		position: "h",
		selectCard: 1,
		selectTarget: 1,
		filter(event, player) {
			return player.countCards('h') > 0;
		},
		filterTarget(card, player, target) {
			return player !== target;
		},
		check(card) {
			return 6 - get.value(card);
		},
		mod: {
			cardEnabled(card, player) {
				if (card.name === 'sha' && player.storage.fdb_yingzhao_ban === true) return false;
			},
		},
		async content(event, trigger, player) {
			const target = event.target;
			// 以技能发动时的体力判断对方是不是“硬茬”：体力不大于你=没见过世面，唬得住
			const targetHpBefore = target.hp;
			const playerHpBefore = player.hp;
			await target.damage(1, player);
			player.say(['左青龙，右白虎！', '鹰爪挠！'].randomGet());
			if (targetHpBefore <= playerHpBefore) {
				await player.draw();
				game.log(player, '鹰爪唬住了，摸一张牌');
			} else {
				player.storage.fdb_yingzhao_ban = true;
				game.log(player, '鹰爪碰上硬茬，白瞎了，本回合不能再使用【杀】');
			}
		},
		subSkill: {
			clear: {
				sub: true,
				trigger: { player: 'phaseEnd' },
				forced: true,
				content(event, trigger, player) {
					player.storage.fdb_yingzhao_ban = false;
				},
			},
		},
		ai: {
			order: 6,
			result: {
				target(p, target) {
					return get.attitude(p, target);
				},
				player: -1,
			},
		},
	},

	fdb_jiemeng: {
		audio: "ext:搬山道士/audio/skill:1",
		// 判定牌被置入 judging[0] 后才触发 judge 事件，此时方能读取到原判定牌
		trigger: { global: 'judge' },
		filter(event, player) {
			return player.countCards('h') > 0;
		},
		check(event, player) {
			return player.countCards('h') > 0;
		},
		async content(event, trigger, player) {
			const judgeTarget = trigger.player;
			const oldCard = judgeTarget && judgeTarget.judging && judgeTarget.judging[0];
			if (!oldCard || typeof trigger.judge !== 'function') return;
			const oldResult = trigger.judge(oldCard);
			const result = await player.chooseCard({
				position: 'h',
				prompt: `解梦：打出一张手牌替换${get.translation(judgeTarget)}的判定牌`,
				selectCard: 1,
				forced: false,
			}).forResult();
			if (!result.bool || !result.cards || !result.cards.length) return;
			const newCard = result.cards[0];
			const newResult = trigger.judge(newCard);
			// 用引擎标准的 respond 打出手牌，避免牌停留在特殊区
			const respond = player.respond(result.cards, event.name, 'highlight', 'noOrdering');
			judgeTarget.judging[0] = newCard;
			if (trigger.orderingCards) trigger.orderingCards.addArray(result.cards);
			await respond;
			game.log(player, '打出', newCard, '替换了判定牌');
			player.say(['梦，是现实的映射！', '我给你剖析剖析！'].randomGet());
			if (newResult === oldResult) {
				await player.draw(2);
				game.log(player, '解梦：梦是现实的映射，摸两张牌');
			} else {
				await player.loseHp();
				game.log(player, '解梦：梦与现实不符，失去1点体力');
			}
		},
		ai: {
			expose: 0.1,
			tag: { rejudge: 0.5 },
		},
	},

	fdb_mianzi: {
		audio: "ext:搬山道士/audio/skill:1",
		locked: true,
		trigger: { player: 'damageEnd' },
		filter(event, player) {
			return event.source && event.source !== player && player.countCards('h') > 0;
		},
		async content(event, trigger, player) {
			const result = await player.chooseCard({
				position: 'h',
				prompt: '面子：展示一张手牌',
				selectCard: 1,
				forced: false,
			}).forResult();
			if (!result.bool || !result.cards || !result.cards.length) return;
			const card = result.cards[0];
			player.showCards(card);
			player.say(['我辽北狠人还能怕你？', '苍天啊大地啊！'].randomGet());
			if (card.name === 'sha') {
				// 觉醒·豪迈：展示【杀】的反伤由 1 点提升为 2 点
				const damageNum = player.storage.fdb_haomai === true ? 2 : 1;
				await trigger.source.damage(damageNum, player);
				game.log(player, `面子：展示【杀】，对伤害来源造成${damageNum}点伤害`);
			} else {
				await player.chooseToDiscard({
					position: 'he',
					prompt: '面子：展示的不是【杀】，须弃置一张牌',
					forced: true,
				}).forResult();
				game.log(player, '面子：展示的不是【杀】，弃置一张牌');
			}
		},
		ai: {
			expose: 0.1,
		},
	},

	fdb_tundeng: {
		audio: "ext:搬山道士/audio/skill:1",
		limited: true,
		enable: 'phaseUse',
		usable: 1,
		filterCard: true,
		position: 'h',
		selectCard: 1,
		selectTarget: 1,
		filter(event, player) {
			return player.countCards('h') > 0;
		},
		filterTarget(card, player, target) {
			return !target.hasSkill('fdb_dengpao');
		},
		check(card) {
			return 6 - get.value(card);
		},
		async content(event, trigger, player) {
			const target = event.target;
			const card = event.cards[0];
			// 标准限定技：awakenSkill 会禁用本技能（每局一次），重开时引擎自动复位
			player.awakenSkill(event.name);
			player.lose(card, ui.special);
			target.storage.fdb_dengpao = [card];
			target.addSkill('fdb_dengpao');
			game.log(player, '将', card, '置于', target, '的武将牌上，称为“灯泡”');
			player.say(['这不就是个灯泡吗，放进去拿不出来？', '我试试！'].randomGet());
		},
		ai: {
			order: 5,
			result: {
				target(p, target) {
					return get.attitude(p, target);
				},
				player: -1,
			},
		},
	},

	// 范德彪·觉醒技：豪迈（同一技能用标记切换形态，技能栏始终只有一个）
	fdb_haomai: {
		juexingji: true,
		skillAnimation: true,
		animationColor: 'fire',
		group: ['fdb_haomai_draw'],
		trigger: { player: 'phaseZhunbeiBegin' },
		filter(event, player) {
			return !player.storage.fdb_haomai && player.hp <= 2;
		},
		// 觉醒后用标记放开杀的次数（官方“咆哮”写法）
		mod: {
			cardUsable(card, player, num) {
				if (player.storage.fdb_haomai === true && card.name === 'sha') return Infinity;
			},
		},
		async content(event, trigger, player) {
			// 不禁用本技能：mod 与子技能都挂在它身上，禁用会导致强化失效；靠标记防止重复觉醒
			player.storage.fdb_haomai = true;
			await player.recover();
			player.popup('豪迈', 'fire');
			player.say(['论成败，人生豪迈，大不了从头再来！', '小树不倒，我就不倒！'].randomGet());
			game.log(player, '觉醒·豪迈：回复1点体力，此后使用【杀】无次数限制，失去体力后摸牌，【面子】反伤+1');
		},
		subSkill: {
			draw: {
				sub: true,
				trigger: { player: 'loseHpEnd' },
				forced: true,
				filter(event, player) {
					return player.storage.fdb_haomai === true;
				},
				async content(event, trigger, player) {
					await player.draw();
					game.log(player, '豪迈：失去体力，摸一张牌');
				},
			},
		},
		ai: {
			expose: 0.1,
		},
	},

	// 灯泡：置于目标武将牌上的附加技能（使用或打出牌须额外弃牌否则无效 + 回合开始可弃置，合为一个技能只显示一次）
	fdb_dengpao: {
		mark: true,
		marktext: '灯泡',
		intro: {
			name: '灯泡',
			content: 'card',
		},
		forced: true,
		trigger: { player: ['phaseBegin', 'useCard', 'respond'] },
		filter(event, player) {
			if (event.name === 'phaseBegin') {
				return player.storage.fdb_dengpao && player.storage.fdb_dengpao.length > 0;
			}
			// 任何使用或打出的牌都要为“灯泡”额外付出代价
			return !!event.card;
		},
		async content(event, trigger, player) {
			if (trigger.name === 'phaseBegin') {
				// AI 评估（牌价值口径：get.value，1点体力≈2）：
				//   移除成本 = 弃光手牌装备（摸牌阶段会补两张，旧牌约可补回两张价值）+ 失去1点体力（残血时更贵）
				//   保留成本 = 灯泡存续期间（别人的回合）自己每用/打一张牌都要多弃1张牌，按平均多弃2张估算
				const ownCards = player.getCards('he');
				const dengCard = player.storage.fdb_dengpao[0];
				let sumValue = ownCards.reduce((s, c) => s + get.value(c, player), 0);
				if (dengCard) sumValue += get.value(dengCard, player);
				const avgValue = ownCards.length ? sumValue / ownCards.length : 2;
				const discardCost = Math.max(0, sumValue - 2 * avgValue); // 弃牌后摸两张补回两张的价值
				const hpCost = player.hp <= 1 ? 99 : player.hp === 2 ? 4 : 2; // 体力≤2时掉1血有濒死风险
				const keepCost = 2 * avgValue;
				const aiChoice = discardCost + hpCost <= keepCost ? '弃置所有牌并失去1点体力' : '保留灯泡';
				const choice = await player.chooseControl(['弃置所有牌并失去1点体力', '保留灯泡'])
					.set('prompt', '灯泡：回合开始时，你可以弃置所有牌并失去1点体力，然后移除“灯泡”效果')
					.set('ai', () => aiChoice)
					.forResult();
				if (choice.control !== '弃置所有牌并失去1点体力') return;
				const dengCards = player.storage.fdb_dengpao.slice();
				delete player.storage.fdb_dengpao;
				if (ownCards.length) await player.discard(ownCards);
				if (dengCards.length) await game.cardsDiscard(dengCards);
				await player.loseHp();
				player.removeSkill('fdb_dengpao');
				game.log(player, '弃置了所有牌并失去1点体力，移除了“灯泡”效果');
				return;
			}
			// 使用或打出的牌：须额外弃置一张手牌
			if (player.countCards('h') > 0) {
				const result = await player.chooseToDiscard({
					position: 'h',
					prompt: `灯泡：${trigger.name === 'respond' ? '打出' : '使用'}${get.translation(trigger.card)}须额外弃置一张手牌`,
					forced: true,
				}).forResult();
				if (result && result.bool) {
					game.log(player, '灯泡：额外弃置一张手牌，此牌生效');
					return;
				}
			}
			// 无法额外弃牌 → 此牌无效
			if (trigger.name === 'respond') {
				// 打出牌：把对应的“询问打出”结果判为未打出（南蛮/决斗/万箭齐发等据此判定失效）
				const parent = trigger.getParent();
				if (parent && parent.name === 'chooseToRespond' && parent.result && parent.result.bool) {
					parent.result.bool = false;
				}
			} else {
				// 使用牌：官方 shanxie 写法，结算时直接跳过（content.js useCard 各步均判断 all_excluded）
				trigger.all_excluded = true;
			}
			game.log(player, '灯泡：未额外弃牌，此牌无效');
		},
	},

	// 吴敬中
	qf_wzj_duzhao: {
		audio: "ext:搬山道士/audio/skill:2",
		trigger: { target: "useCardToTargeted" },
		filter(event, player) {
			return event.player !== player && player.countDiscardableCards(player, "he") > 0;
		},
		async cost(event, trigger, player) {
			// 引擎在定义了 cost 时不会走 chooseBool/check，须由 chooseToDiscard 自身允许取消
			// 注意：不能加 chooseonly，否则 chooseToDiscard 会跳过 player.discard，牌根本没弃掉
			event.result = await player.chooseToDiscard({
				prompt: get.prompt("qf_wzj_duzhao"),
				position: "he",
			}).set("ai", (card) =>
				get.effect(player, trigger.card, trigger.player, player) < 0 ? 6 - get.value(card) : -1
			).forResult();
		},
		async content(event, trigger, player) {
			const source = trigger.player;
			// 官方「令此牌对自己无效」写法：从父 useCard 事件的目标列表与待触发目标列表中移除
			const evt = trigger.getParent();
			if (!evt) return;
			evt.targets.remove(player);
			evt.triggeredTargets4?.remove(player);
			trigger.untrigger();
			player.say("峨眉峰，还他妈独照，颇具浪漫主义气质啊！");
			game.log(player, "发动【独照】，令", source, "使用的", trigger.card, "对自己无效");
			const hand = source.getCards("h");
			if (!hand.length) return;
			await player.viewCards(`${get.translation(source)}的手牌`, hand);
			// get.type2 将延时锦囊（type:"delay"）一并归入锦囊
			if (!hand.some((card) => get.type2(card) === "trick")) return;
			const pick = await player.choosePlayerCard({
				target: source,
				position: "h",
				visible: true,
				forced: false,
				prompt: "独照：选择一张锦囊牌，交给除该角色外的一名角色",
				filterButton(button) {
					return get.type2(button.link) === "trick";
				},
				ai(button) {
					return get.value(button.link, player);
				},
			}).forResult();
			if (!pick.bool || !pick.cards?.length) return;
			const card = pick.cards[0];
			const targetRes = await player.chooseTarget({
				prompt: "独照：选择除该角色外的一名角色，将锦囊牌交给其",
				filterTarget(card2, p, target) {
					return target !== source;
				},
				ai(target) {
					return get.attitude(player, target);
				},
			}).forResult();
			if (!targetRes.bool || !targetRes.targets?.length) return;
			const receiver = targetRes.targets[0];
			await source.give(card, receiver, true);
			game.log(player, "将", card, "交给", receiver);
		},
		ai: {
			expose: 0.1,
		},
	},

	qf_wzj_pangke: {
		audio: "ext:搬山道士/audio/skill:2",
		enable: "phaseUse",
		usable: 1,
		filterCard() {
			return false;
		},
		selectCard: -1,
		selectTarget: 1,
		filter(event, player) {
			return game.hasPlayer((t) => t !== player && t.getCards("e", isWzjHorse).length > 0);
		},
		filterTarget(card, player, target) {
			return target !== player && target.getCards("e", isWzjHorse).length > 0;
		},
		async content(event, trigger, player) {
			const target = event.target;
			const res = await player.choosePlayerCard({
				target,
				position: "e",
				visible: true,
				forced: true,
				prompt: `庞克：选择${get.translation(target)}的一张坐骑牌转移给你`,
				filterButton(button) {
					return isWzjHorse(button.link);
				},
				ai(button) {
					return get.value(button.link, player);
				},
			}).forResult();
			const card = res.cards?.[0];
			if (!card) return;
			await target.give(card, player, true);
			game.log(player, "庞克：获得", target, "的", card);
			player.say("你连这个都不懂？就是陈纳德坐的那种啊！");
			// canEquip 第二参传 true 才允许替换已装备的同类装备
			if (player.canEquip(card, true)) {
				const choice = await player.chooseControl(["装备此坐骑", "收入手牌"])
					.set("prompt", "庞克：是否将获得的坐骑牌装备到装备区？")
					.set("ai", () => "装备此坐骑")
					.forResult();
				if (choice.control === "装备此坐骑") {
					await player.equip(card);
				}
			}
		},
		ai: {
			order: 6,
			result: {
				target(p, target) {
					return get.attitude(p, target);
				},
				player: 1,
			},
		},
	},

	qf_wzj_liulu: {
		audio: "ext:搬山道士/audio/skill:1",
		enable: "phaseUse",
		usable: 1,
		filterCard() {
			return false;
		},
		selectCard: -1,
		selectTarget: 1,
		filter(event, player) {
			return game.hasPlayer((t) => t !== player && t.getCards("e", isWzjArmorOrTreasure).length > 0);
		},
		filterTarget(card, player, target) {
			return target !== player && target.getCards("e", isWzjArmorOrTreasure).length > 0;
		},
		async content(event, trigger, player) {
			const target = event.target;
			player.say("总是要解甲归田的，得给自己留条后路。");
			await player.useSkill("qf_wzj_jiejia", [target]).set("addCount", false);
		},
		ai: {
			order: 6,
			result: {
				target(p, target) {
					return get.attitude(p, target);
				},
				player: 1,
			},
		},
	},
	// 由【留路】发动的子技能，对应描述中的「发动【解甲归田】」
	qf_wzj_jiejia: {
		sourceSkill: "qf_wzj_liulu",
		filterTarget(card, player, target) {
			return target !== player && target.getCards("e", isWzjArmorOrTreasure).length > 0;
		},
		async content(event, trigger, player) {
			const target = event.target;
			const cards = target.getCards("e", isWzjArmorOrTreasure);
			if (!cards.length) return;
			for (const card of cards) {
				await target.give(card, player, true);
				if (player.canEquip(card, true)) await player.equip(card);
			}
			game.log(player, "转移并装备了", target, "的防具牌和宝物牌");
		},
	},

	qf_wzj_wuwang: {
		audio: "ext:搬山道士/audio/skill:1",
		enable: "phaseUse",
		usable: 1,
		filterCard() {
			return false;
		},
		selectCard: -1,
		selectTarget: 0,
		filter(event, player) {
			return game.hasPlayer((t) => t !== player && t.countCards("h") > 0);
		},
		async content(event, trigger, player) {
			const others = game.filterPlayer((t) => t !== player && t.countCards("h") > 0);
			const discarded = [];
			for (const t of others) {
				const res = await t.chooseToDiscard({
					position: "h",
					prompt: `无望：${get.translation(player)}令你弃置一张手牌`,
					forced: true,
				}).forResult();
				if (res?.cards) discarded.push(...res.cards);
			}
			player.say("天津没希望了，江北没希望了！");
			if (!discarded.length) return;
			const pick = await player.chooseCardButton("无望：获得其中一张牌", true, discarded)
				.set("ai", (button) => get.buttonValue(button)).forResult();
			const card = pick.links?.[0];
			if (!card) return;
			await player.gain(card, "gain2");
			game.log(player, "无望：获得", card);
			const choice = await player.chooseControl(["当作【无中生有】使用", "不使用"])
				.set("prompt", "无望：是否将获得的牌当作【无中生有】使用？")
				.set("ai", () => "当作【无中生有】使用")
				.forResult();
			if (choice.control !== "当作【无中生有】使用") return;
			// useCard 参数依次是 card / cards / targets / skill：
			// 必须把 [player] 作为 targets 传入，否则 useCard 在 step12 因 targets 为空直接 return，无中生有完全不生效；
			// 同时显式传 [card] 作为 cards，确保获得的那张实体牌被正常弃置消费。
			await player.useCard(
				get.autoViewAs({ name: "wuzhong", isCard: true }, [card]),
				[card],
				[player],
				"qf_wzj_wuwang"
			);
		},
		ai: {
			order: 5,
			result: {
				player: 2,
			},
		},
	},

	// 野驴：主公技，参照官方「激将」的 useCardBegin/respondBegin 架构
	// 覆盖 chooseToUse/chooseToRespond 两个时机：自己回合使用【杀】，以及非自己回合（决斗/南蛮等）打出【杀】
	qf_wzj_yelu: {
		audio: "ext:搬山道士/audio/skill:2",
		zhuSkill: true,
		enable: ["chooseToUse", "chooseToRespond"],
		viewAs: { name: "sha" },
		filterCard() {
			return false;
		},
		// 覆盖 chooseToUse 默认的 lib.filter.filterTarget，跳过 targetInRange 的距离/攻击范围判定，
		// 野驴视为的【杀】全场角色均可指定为目标（仅保留目标合法性校验）
		filterTarget(card, player, target) {
			return lib.filter.targetEnabledx(card, player, target);
		},
		selectCard: -1,
		group: ["qf_wzj_yelu_force", "qf_wzj_yelu_after"],
		filter(event, player) {
			if (!player.hasZhuSkill("qf_wzj_yelu") || event.qf_wzj_yelu) return false;
			return game.hasPlayer((t) =>
				t !== player && t.group !== player.group && t.storage.qf_wzj_yelu_forced !== game.phaseNumber
			);
		},
		ai: {
			order() {
				return get.order({ name: "sha" }) + 0.3;
			},
			respondSha: true,
			skillTagFilter(player) {
				if (!player.hasZhuSkill("qf_wzj_yelu")) return false;
				return game.hasPlayer((t) =>
					t !== player && t.group !== player.group && t.storage.qf_wzj_yelu_forced !== game.phaseNumber
				);
			},
		},
	},
	qf_wzj_yelu_force: {
		sub: true,
		sourceSkill: "qf_wzj_yelu",
		trigger: { player: ["useCardBegin", "respondBegin"] },
		filter(event, player) {
			return event.skill === "qf_wzj_yelu";
		},
		forced: true,
		async content(event, trigger, player) {
			delete trigger.skill;
			const parent = trigger.getParent();
			if (!parent) return;
			// 官方「激将」同款防重入标记，挂在本次 chooseToUse/chooseToRespond 事件上，
			// 不会锁定整个回合（不像上一版 addTempSkill 那样锁死出牌阶段）
			parent.set("qf_wzj_yelu", true);
			const choice = await player.chooseTarget({
				prompt: "野驴：选择一名其他势力角色替你使用或打出【杀】",
				filterTarget(card, p, target) {
					return target !== p && target.group !== p.group && target.storage.qf_wzj_yelu_forced !== game.phaseNumber;
				},
				ai(target) {
					return get.attitude(player, target) < 0 ? 2 : -2;
				},
			}).forResult();
			if (!choice.bool || !choice.targets?.length) {
				trigger.cancel();
				return;
			}
			const target = choice.targets[0];
			// 每回合每名角色至多被强制一次；game.phaseNumber 在每个角色的回合开始时递增，
			// 因此非自己回合发动野驴时也按当前回合单独计数
			target.storage.qf_wzj_yelu_forced = game.phaseNumber;
			player.popup("野驴");
			player.say("时间像一头野驴啊，跑起来就不停！");
			// 描述为「强制」：只有确实无法替你使用或打出【杀】（无可用杀，与引擎 autoRespondSha 同口径）
			// 才受到 1 点伤害；手里有杀则必须打出，不能主动放弃来躲避
			if (!target.hasSha("respond")) {
				await target.damage({ num: 1, nosource: true, nocard: true });
				game.log(target, "野驴：无法替", player, "使用或打出【杀】，受到1点伤害");
				// 「受到1点伤害」即为本次强制的完整结算；取消本次视为杀，
				// 让上层 chooseToUse/chooseToRespond 自然回到正常出牌/响应流程，
				// 不再额外塞一个 chooseToRespond 替吴敬中补出杀
				trigger.cancel();
				return;
			}
			const next = target.chooseToRespond({
				prompt: `野驴：请替${get.translation(player)}使用或打出一张【杀】`,
				filterCard(card2, p2) {
					return get.name(card2) === "sha" && lib.filter.cardRespondable(card2, p2);
				},
				ai(card2) {
					return get.name(card2) === "sha" ? 5 : -1;
				},
			});
			next.set("source", player);
			next.set("qf_wzj_yelu", true);
			next.set("skillwarn", `替${get.translation(player)}打出一张【杀】`);
			next.noOrdering = true;
			next.autochoose = lib.filter.autoRespondSha;
			next.forced = true;
			const { bool, card, cards: cards2 } = await next.forResult();
			if (!bool) {
				// 异常情况下（如被禁止出杀）仍按「无法替你使用或打出」处理
				await target.damage({ num: 1, nosource: true, nocard: true });
				game.log(target, "野驴：无法替", player, "使用或打出【杀】，受到1点伤害");
				trigger.cancel();
				return;
			}
			trigger.card = card;
			trigger.cards = cards2;
			trigger.throw = false;
			trigger.qf_wzj_yeluDamaged = false;
			trigger.qf_wzj_yeluSettled = false;
			// 结算宿主：
			// - 使用【杀】（含自己回合、借刀杀人等非自己回合的使用）：挂在 useCard 之后，伤害已结算完；
			// - 打出【杀】（决斗 juedou / 南蛮入侵等）：挂在 chooseToRespond 的上层事件之后。
			//   注意 respond.parent 是 chooseToRespond，不是 juedou/useCard，必须再取一层 parent。
			const settleHost = trigger.name === "useCard" ? trigger : parent.getParent();
			if (settleHost) {
				if (!Array.isArray(settleHost.qf_wzj_yeluPending)) {
					settleHost.qf_wzj_yeluPending = [];
				}
				settleHost.qf_wzj_yeluPending.push(trigger);
				// 引擎 insertAfter(content, map) 的 map 无默认值，必须传 {}，
				// 否则 Object.entries(undefined) 抛 Cannot convert undefined or null to object
				settleHost.insertAfter(async () => {
					trigger.qf_wzj_yeluSettled = true;
					if (Array.isArray(settleHost.qf_wzj_yeluPending)) {
						settleHost.qf_wzj_yeluPending.remove(trigger);
					}
					if (trigger.qf_wzj_yeluDamaged) {
						if (player.isAlive()) {
							await player.draw();
							game.log(player, "野驴：此【杀】造成伤害，摸一张牌");
						}
					} else if (target.isAlive()) {
						if (target.countCards("h") > 0) {
							await target.chooseToDiscard({
								position: "h",
								prompt: "野驴：此【杀】未造成伤害，须弃置一张手牌",
								forced: true,
							}).forResult();
							game.log(target, "野驴：弃置一张手牌");
						} else {
							// 横置是 link(true)，turnOver(true) 是翻面
							await target.link(true);
							game.log(target, "野驴：没有手牌，武将牌横置");
						}
					}
				}, {});
			}
		},
	},
	qf_wzj_yelu_after: {
		sub: true,
		sourceSkill: "qf_wzj_yelu",
		trigger: { global: "damageEnd" },
		forced: true,
		filter(event, player) {
			const host = event.getParent((e) => Array.isArray(e.qf_wzj_yeluPending) && e.qf_wzj_yeluPending.length > 0);
			if (!host || !Array.isArray(host.qf_wzj_yeluPending)) return false;
			return host.qf_wzj_yeluPending.some((forceEvt) =>
				!!forceEvt && !forceEvt.qf_wzj_yeluSettled && !forceEvt.qf_wzj_yeluDamaged &&
				forceEvt.name === "useCard" && event.getParent("useCard") === forceEvt
			);
		},
		content(event, trigger, player) {
			const host = trigger.getParent((e) => Array.isArray(e.qf_wzj_yeluPending) && e.qf_wzj_yeluPending.length > 0);
			if (!host || !Array.isArray(host.qf_wzj_yeluPending)) return;
			for (const forceEvt of host.qf_wzj_yeluPending) {
				if (forceEvt && forceEvt.name === "useCard" && trigger.getParent("useCard") === forceEvt) {
					forceEvt.qf_wzj_yeluDamaged = true;
				}
			}
		},
	},

};

export default skill;
