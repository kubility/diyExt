/**
 * 「除害」觉醒技的武将随机移动特效工具函数
 * 来源：寰宇星城《周处除三害》扩展 precontent
 * 由 wezy/index.js 在分组加载时注册，仅在开启万恶之源分组时挂到 game/lib 上。
 */
import { lib, game, ui, get, ai, _status } from "../../main/utils.js";

export function initShousu() {
	game.sss_handleRect = function (rect) {
		if (lib.config.extensions && lib.config.extensions.contains("十周年UI") && lib.config["extension_十周年UI_enable"]) {
			return rect;
		}
		return {
			width: rect.width / game.documentZoom,
			height: rect.height / game.documentZoom,
			left: rect.left / game.documentZoom,
			top: rect.top / game.documentZoom,
			bottom: rect.bottom / game.documentZoom,
			right: rect.right / game.documentZoom,
		};
	};

	lib.sss_relativePos = function (pos1, pos2) {
		return {
			x: pos2.x - pos1.x,
			y: pos2.y - pos1.y,
		};
	};

	game.endShousuKill = function () {
		delete _status.shousu_started;
		if (_status.shousuTimer) {
			clearTimeout(_status.shousuTimer);
			delete _status.shousuTimer;
		}
		for (let p of game.players) {
			if (p !== game.me) {
				delete p.style.transition;
				delete p.style.left;
				delete p.style.top;
			}
		}
		ui.updatePlayerPositions();
		game.arrangePlayers();
	};

	game.startShousuKill = function () {
		_status.shousu_started = true;
		for (let p of game.players) {
			if (p !== game.me) {
				p.style.transition = "transform 0s";
			}
		}
		let diff = 2;
		let pls = game.players.slice(0);
		pls.addArray(game.dead);
		for (let player of pls) {
			if (player !== game.me) {
				let rect = game.sss_handleRect(player.getBoundingClientRect());
				let rectArena = game.sss_handleRect(ui.arena.getBoundingClientRect());
				let rpos = lib.sss_relativePos({ x: rectArena.left, y: rectArena.top }, { x: rect.left, y: rect.top });
				if (player.storage.sss_mdu === 5 || player.storage.sss_mdu === undefined) {
					player.storage.sss_mdu = 0;
					player.storage.moveDirection = [
						{ x: 1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 },
						{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 },
					].randomGet();
				} else {
					player.storage.sss_mdu++;
				}
				let moveDirection = player.storage.moveDirection;
				rpos.x = rpos.x + moveDirection.x * 10;
				if (rpos.x < 0) {
					rpos.x = 0;
					moveDirection.x = -moveDirection.x;
				}
				if (rpos.x > rectArena.width - rect.width) {
					rpos.x = rectArena.width - rect.width;
					moveDirection.x = -moveDirection.x;
				}
				rpos.y = rpos.y + moveDirection.y * 10;
				if (rpos.y < 0) {
					rpos.y = 0;
					moveDirection.y = -moveDirection.y;
				}
				if (rpos.y > rectArena.height - rect.height) {
					rpos.y = rectArena.height - rect.height;
					moveDirection.y = -moveDirection.y;
				}
				player.style.left = rpos.x.toFixed(2) + "px";
				player.style.top = rpos.y.toFixed(2) + "px";
			}
		}
		_status.shousuTimer = function () {
			if (_status.shousu_started) game.startShousuKill();
		};
		setTimeout(_status.shousuTimer, (6 - diff) * 10);
	};
}
