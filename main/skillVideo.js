/**
 * 技能视频播放工具
 * 原作者：寰宇星城（曹少璘扩展 lib/skillVideo.js）
 * 迁移至搬山道士后改用项目统一的 utils.js 导入，并整理为项目代码风格。
 *
 * playSkillVideoPromise 返回一个可 await 的事件：
 * 播放期间暂停游戏，视频结束自动恢复，技能结算在视频结束后继续。
 */
import { lib, game, ui, get, ai, _status } from "./utils.js";

const skillVideo = {
	/**
	 * 为技能播放视频（返回可 await 的事件）
	 * @param {object} param
	 * @param {string} param.path 相对 lib.assetURL 的视频路径
	 * @param {HTMLElement} [param.toDiv] 播放容器，默认 ui.window
	 * @param {object} [param.style] 覆盖样式
	 * @param {boolean} [param.voice] 是否播放声音，默认 true
	 * @param {Function} [param.callback] 播放结束回调
	 */
	playSkillVideoPromise(param) {
		let event = game.createEvent("playSkillVideoPromise");
		event.setContent(async function () {
			"step 0";
			let param = event.param;
			let callback = param.callback;
			const pause = game.pause();
			param.callback = function () {
				if (callback) callback();
				game.resume();
			};
			event.skillVideo.playSkillVideo(param);
			// 等待视频结束（或播放失败）恢复游戏后，本事件才完成，技能结算才会继续
			await pause;
		})
			.set("skillVideo", skillVideo)
			.set("param", param);
		event._args = Array.from(arguments);
		return event;
	},

	/**
	 * 在指定容器中播放视频
	 */
	playSkillVideo(param) {
		let path = lib.assetURL + param.path;
		let parent = param.toDiv ? param.toDiv : ui.window;
		let style = {
			width: "100%",
			height: "100%",
			left: "0px",
			top: "0px",
		};
		if (param.style) {
			Object.keys(param.style).forEach(key => (style[key] = param.style[key]));
		}

		let video = document.createElement("video");
		video.src = path;
		video.controls = false;
		video.muted = param.voice === false;
		video.style.objectFit = "fill";
		video.style.width = "100%";
		video.style.height = "100%";
		video.style.left = "0px";
		video.style.top = "0px";

		let div = ui.create.div();
		div.appendChild(video);
		Object.keys(style).forEach(key => (div.style[key] = style[key]));
		parent.appendChild(div);

		let finished = false;
		let finish = function () {
			if (finished) return;
			finished = true;
			if (typeof param.callback === "function") param.callback();
			div.delete();
			if (ui.backgroundMusic) ui.backgroundMusic.play();
		};
		video.addEventListener("ended", finish);
		// 视频加载/解码失败时也要恢复游戏，避免永久暂停
		video.addEventListener("error", finish);
		// 浏览器可能因自动播放策略拒绝有声播放：先静音重试，仍失败则立即恢复游戏，避免永久暂停
		let playing = video.play();
		if (playing && typeof playing.catch === "function") {
			playing.catch(() => {
				video.muted = true;
				const retry = video.play();
				if (retry && typeof retry.catch === "function") {
					retry.catch(() => finish());
				}
			});
		}
		if (ui.backgroundMusic) ui.backgroundMusic.pause();
	},
};

export { skillVideo };
export default skillVideo;
