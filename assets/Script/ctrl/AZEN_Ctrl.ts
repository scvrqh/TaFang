import { propType } from "../common/faceTs";
import { t } from "../Language/LanguageData";
import { ApiService } from "../tg/ApiService";
import { PaymentFrom } from "./Platform_Type";


declare global {

	interface MaskParam {
		index?: any,
		waiting?: number,
		tips?: string,
		time_out?: (index: any) => void
	}

	interface PlayDeck<T = any> {
		method: string;
		value: T;
	}
	interface PayParams {
		/**
		 * 道具使用请求成功后的回调函数，可选参数。
		 */
		successCallback?: Function,
		/**
		 * 充值来源，可选参数。
		 */
		payment_from?: PaymentFrom

		amount?: number
	}

	interface PropParams extends PayParams {
		/**
		 * 道具类型枚举，用于标识不同类型的道具
		 */
		propId?: propType,
		/**
		 * 关卡
		 */
		stage?: number,
	}

	interface SkuParams extends PayParams {
		/**
		 * 商品SKU
		 */
		skuid?: number
	}

	type MessageMethod = 'getUserProfile' | 'share' | 'requestPayment' | 'showAd' | 'openLink' | 'loading';

	interface Profile {
		avatar: string,
		username: string,
		telegramId: number,
		locale: 'en' | 'ru',
		inviterId: number,
	}

	interface SuccessReult {
		success: boolean,
	}

	interface AdRequest {
		adUnitId: string,
	}


	interface PayRequest {
		amount: number,
		description: string,
		photoUrl?: string,
		externalId: string
	}

	interface PayReult {
		status?: 'paid' | 'cancelled' | 'failed' | 'pending';
	}

	interface invoiceClosedReult {
		status: 'paid' | 'cancelled' | 'failed' | 'pending';
	}

	type AdReult =
		| 'rewardedAd'         // 用户观看完奖励广告
		| 'errAd'              // 广告提供商出现错误
		| 'skipAd'             // 用户跳过广告
		| 'notFoundAd'         // 广告提供商未返回任何广告
		| 'startAd'            // 用户开始观看广告
		| 'closedAd';

}

const adUnitId = [
	'ca-app-pub-2921549163760285/6914882731'
]
const adUnitId_ios = [
	'ca-app-pub-2921549163760285/9788581798'
]

export class AZEN_Ctrl {
	private static _ins: AZEN_Ctrl = null;
	static get ins() {
		if (!this._ins) {
			this._ins = new AZEN_Ctrl();
		}
		return this._ins;
	}

	private tempData: Map<string, any> = new Map();

	azenRate: number;

	/**
	 * 从数组中随机选择一个元素，并从数组中删除该元素
	 *
	 * @param arr 待选取元素的数组
	 * @returns 数组中的一个随机元素，如果数组为空则返回undefined
	 */
	getRandomElementAndRemove<T>(arr: T[]): T | undefined {
		if (!arr || arr.length === 0) {
			return undefined;
		}

		const randomIndex = Math.floor(Math.random() * arr.length);
		const [removedElement] = arr.splice(randomIndex, 1);
		return removedElement;
	}

	private pendingRequests: Map<string, { resolve: (value: any) => void, reject: (error: any) => void, timeoutId: number }> = new Map();

	// private requestIdCounter: number = 0;

	private nowPendingMsg: string = '';

	/**
	 * 发送POST消息
	 *
	 * @param message 消息对象，类型需要是Profile或shareReult的扩展类型
	 * @returns 返回一个Promise，解析为发送的消息类型T
	 * @throws 如果请求超时，将抛出Error异常
	 */
	async sendPostMessage(message: 'openLink', value: string): Promise<SuccessReult>;
	async sendPostMessage(message: 'showAd',): Promise<AdReult>;
	async sendPostMessage(message: 'requestPayment', value: PayRequest): Promise<PayReult>;
	async sendPostMessage(message: 'getUserProfile'): Promise<Profile>;
	async sendPostMessage(message: 'share'): Promise<SuccessReult>;
	async sendPostMessage(message: 'loading', value?: number);
	async sendPostMessage(message: MessageMethod, value?: AdRequest | PayRequest | string | number | null): Promise<any> {
		console.log('sendPostMessage:', message);

		this.nowPendingMsg = message;

		const now = Date.now();
		switch (message) {
			case 'openLink':
				this.showLoadingMask({ index: now });
				break;
			case 'showAd':
				// if (CC_DEBUG) {
				// 	return 'rewardedAd'
				// }
				this.showLoadingMask({ index: now });
				let adID = this._getPlatformIsIos() ? adUnitId_ios : adUnitId;
				const adUnitId_arr = adID.map((id) => id);
				const id = this.getRandomElementAndRemove(adUnitId_arr);

				// try {
				// 	console.log('ad', id[id.length - 1]);
				// } catch (error) {

				// }

				value = { adUnitId: id }
				this.tempData.set('showAd', adUnitId_arr)
				break;
			default:
				break;
		}
		const reult = await new Promise<PlayDeck>((resolve, reject) => {
			// const requestId = `req_${this.requestIdCounter++}`;
			const timeoutId = window.setTimeout(() => {
				this.pendingRequests.delete(message);
				reject(new Error('Request timeout'));
			}, 300000); // 超时

			this.pendingRequests.set(message, { resolve, reject, timeoutId });

			// 在消息中附加请求ID
			// message.playdeck.requestId = requestId;
			window.parent.window.postMessage({ playdeck: { method: message, value } }, '*');
		});

		switch (message) {
			// case 'getUserProfile':
			// case 'share':
			// case 'requestPayment':
			case 'showAd':
				this.hideLoadingMask(now);
				return (reult.method as AdReult);
			case 'openLink':
				this.hideLoadingMask(now);
				break;
			default:
				break;
		}

		this.nowPendingMsg = '';

		return reult?.value;

	}

	/**
	 * 初始化
	 */
	init() {
		// const parent = window.parent.window;

		window.addEventListener('message', ({ data }) => {
			const playdeck = data?.playdeck;
			if (!playdeck) {
				console.warn('getUserProfile null');//Profile
				// Global.ins.broadcast.broadcast('azen_login', null);
				return;
			};

			let pending;
			// let method = playdeck.method;
			switch (playdeck.method) {
				case 'invoiceClosed':
					switch ((playdeck.value as invoiceClosedReult).status) {
						case 'paid':
							break;
						case 'cancelled':
							break;
						case 'failed':
							break;
						case 'pending':
							break;
					}
					this.hideLoadingMask();
					console.log('invoiceClosed', playdeck);
					if (this.nowPendingMsg != '') {
						pending = this.pendingRequests.get(this.nowPendingMsg);
					}
					pending.resolve(playdeck);
					return;
				case 'rewardedAd':
					// console.log('rewardedAd', playdeck.value); // user has been watched ad
					pending = this.pendingRequests.get('showAd');
					// method = 'showAd';
					break;
				case 'errAd':
					// console.log('errAd', playdeck.value); // something went wrong at advert provider
					pending = this.pendingRequests.get('showAd');
					// method = 'showAd';
					break;
				case 'skipAd':
					// console.log('skipAd:', playdeck.value); // user has been skip ad
					pending = this.pendingRequests.get('showAd');
					// method = 'showAd';
					break;
				case 'notFoundAd':
					// console.log('notFoundAd:', playdeck); // advert provider doesn't return any ad
					pending = this.pendingRequests.get('showAd');
					// method = 'showAd';
					break;
				case 'closedAd':
					// console.log(playdeck.value); // user has been closed ad
					pending = this.pendingRequests.get('showAd');
					// method = 'showAd';
					break;
				case 'startAd':
					console.log('startAd:', playdeck); // user has been started watching ad
					break;
				default:
					pending = this.pendingRequests.get(playdeck.method);
					break;
			}

			if (!pending) {
				console.warn('not pending', playdeck);
				return;
			};

			clearTimeout(pending.timeoutId);
			this.pendingRequests.delete(playdeck.method);

			if (playdeck.error) {
				console.warn('pending error', playdeck);
				pending.resolve(null);
			}

			console.log('message:', playdeck.method, playdeck);

			// switch (method) {
			// 	// case 'getUserProfile':
			// 	// case 'share':
				// case 'requestPayment':
				// 	break;
			// 	case 'showAd':
			// 		PopMgr.ins.hideLoadingMask();
			// 		pending.resolve(playdeck.method);
			// 		return;
			// 	case 'openLink':
			// 		PopMgr.ins.hideLoadingMask();
			// 		break;
			// 	default:
			// 		break;
			// }
			pending.resolve(playdeck);
		})

		// parent.postMessage({ playdeck: { method: 'getUserProfile' } }, '*');

	}

	/**
	 * 显示奖励视频
	 *
	 * @param callback 回调函数，视频观看完成后调用
	 */
	async show_reward_video(callback: Function) {
		const ad_reult = await this.sendPostMessage('showAd');
		await this.ad_handler(ad_reult, callback);
	}

	ad_mask: cc.Node = null;

	async ad_handler(ad_reult, callback: Function) {
		switch (ad_reult) {
			case 'notFoundAd':
				const ad_id: any[] = this.tempData.get('showAd');
				if (ad_id && ad_id.length > 0) {
					const now = Date.now();
					this.showLoadingMask({ index: now });
					const id = this.getRandomElementAndRemove(ad_id);
					const value = { adUnitId: id }

					const reult = await new Promise<PlayDeck>((resolve, reject) => {
						// const requestId = `req_${this.requestIdCounter++}`;
						const timeoutId = window.setTimeout(() => {
							this.pendingRequests.delete('showAd');
							reject(new Error('Request timeout'));
						}, 300000); // 超时

						this.pendingRequests.set('showAd', { resolve, reject, timeoutId });

						// 在消息中附加请求ID
						window.parent.window.postMessage({ playdeck: { method: 'showAd', value } }, '*');
					});
					// PopMgr.ins.hideLoadingMask();
					if (cc.isValid(this.ad_mask)) {
						this.ad_mask.active = false;
					}
					this.ad_handler(reult, callback);
				}
				else {
					this.tempData.delete('showAd');
					callback(2);
				}
				break;
			case 'rewardedAd':
				this.tempData.delete('showAd');
				callback(1);
				break;
			case 'errAd':
			case 'skipAd':
			case 'closedAd':
			case 'startAd':
			default:
				console.warn(ad_reult); // user has been closed ad
				this.tempData.delete('showAd');
				callback(2);
				break;
		}

	}
	/**
	 * 获取当前得实际运行设备
	 */
	private _getPlatformIsIos() {
		if (window["navigator"] && window["navigator"]["userAgent"]) {
			let info = window["navigator"]["userAgent"];
			info = info.toLowerCase();
			if (info.indexOf("iphone") != -1 || info.indexOf("mac os") != -1) {
				return true;
			}
		}
		return false;
	}


	mask_index_map: Map<string, number[]> = new Map();

	mask_remaining(index: any) {
		this.mask_index_map.delete(index);
		if (this.mask_index_map.size <= 0) {
			this.hideLoadingMask(index);
		}
		return this.mask_index_map.size;
	}

	createMaskNode() {
		this.ad_mask = new cc.Node('ad_mask');
		const canvas = cc.find('Canvas');
		this.ad_mask.parent = canvas;
		const widget = this.ad_mask.addComponent(cc.Widget);
		widget.isAlignTop = true;
		widget.isAlignBottom = true;
		widget.isAlignLeft = true;
		widget.isAlignRight = true;
		widget.top = 0;
		widget.bottom = 0;
		widget.left = 0;
		widget.right = 0;
		widget.updateAlignment();
		this.ad_mask.zIndex = 10086;
	}

	/**
	* 显示加载遮罩层
	*
	* @param index 可选参数，用于指定遮罩层的索引
	* @param waiting 等待时间，默认为30000毫秒
	* @param time_out 可选参数，等待时间结束后执行的回调函数，接收一个index参数,未传入则为关闭遮罩层
	*/
	showLoadingMask(param: MaskParam = {}) {
		let {
			index,
			waiting = 30000,
			// tips,
			time_out
		} = param;

		// 如果提供了index参数
		if (index != undefined) {
			// 未传入time_out回调函数时，默认关闭遮罩层
			if (!time_out) {
				time_out = (index) => {
					this.mask_remaining(index);
				};
			}
			// 设置定时器，等待waiting毫秒后执行回调函数
			const timer = setTimeout(() => {
				// 如果提供了time_out回调函数
				if (time_out) {
					// 调用time_out回调函数，并传入index参数
					time_out(index);
				}
			}, waiting);
			// 从map中获取对应index的定时器数组
			const time_out_arr = this.mask_index_map.get(String(index));
			// 如果该index对应的定时器数组不存在
			if (!time_out_arr) {
				// 将定时器添加到map中，对应index的值为新创建的数组[timer]
				this.mask_index_map.set(String(index), [timer]);
			}
			// 如果该index对应的定时器数组已存在
			else {
				// 将定时器添加到已存在的数组中
				time_out_arr.push(timer);
			}
		}

		// 如果当前没有加载遮罩层的行为
		if (!cc.isValid(this.ad_mask)) {
			this.createMaskNode();
		}

		// 打开加载遮罩层
		this.ad_mask.active = true;
	}

	/**
	* 隐藏加载遮罩层
	*
	* @param index 可选的索引值，用于指定需要隐藏的加载遮罩层
	*/
	hideLoadingMask(index?: any) {
		// 如果提供了索引值
		if (index != undefined) {
			// 根据索引值从 map 中获取对应的定时器数组
			const time_out_arr = this.mask_index_map.get(String(index));
			// 如果存在定时器数组
			if (time_out_arr) {
				// 遍历定时器数组
				for (let i = 0; i < time_out_arr.length; i++) {
					// 获取当前定时器
					const timer = time_out_arr[i];
					// 清除定时器
					clearTimeout(timer);
				}
			}
		}
		else {
			this.mask_index_map.forEach((time_out_arr, index) => {
				for (let i = 0; i < time_out_arr.length; i++) {
					clearTimeout(time_out_arr[i]);
				}
			})
			this.mask_index_map.clear();
		}
		// 如果存在加载遮罩层的关闭动作
		if (cc.isValid(this.ad_mask)) {
			this.ad_mask.active = false;
		}
	}

	/**
	 * 执行AZEN支付
	 * @param order 
	 * @param cb 
	 * @param failcb 
	 */
	async azenPay(order, cb, failcb) {

		const repeat = 5;
		const waiting = 2000;
		const now = Date.now();

		this.showLoadingMask({ index: now, waiting: repeat * waiting + 10000 });
		const checkFun = async (count: number) => {
			// 调用ApiService的checkOrder方法检查订单状态
			const m = await ApiService.ins.checkOrder(order.oid);

			// 如果订单状态为200且响应成功
			if (m.status === 200 && m.response?.success) {
				// 暂时不调用ApiService的getCardDaily方法
				// ApiService.ins.getCardDaily();

				// 显示购买成功的提示
				// PopMgr.ins.popLayer.showLabelTips(i18n.t("tips.buy_success"));

				// 暂时不设置全局用户数据
				// Global.ins.setUserData(m.response.data?.userdata);

				// 如果存在成功回调，则调用成功回调
				if (cb) {
					cb();
				}
				// 隐藏加载中的遮罩层
				this.hideLoadingMask(now);
				// ApiService.ins.home_action.updataPage();
			}
			else {
				// 暂时不显示错误提示
				// PopMgr.ins.popLayer.showLabelTips(m.message);

				// 如果重试次数大于0，则继续重试
				if (--count > 0) {
					console.log('checkOrder again', count);
					// 等待waiting毫秒后再次调用checkFun函数
					await new Promise(resolve => setTimeout(resolve, waiting));
					await checkFun(count);
				}
				else {
					// 显示错误提示
					ApiService.ins.showError(m);
					// 隐藏加载中的遮罩层
					this.hideLoadingMask(now);
					failcb && failcb();
				}
			}

		}

		const payment = await this.sendPostMessage('requestPayment', {
			amount: order.coin,
			externalId: order.oid,
			description: t('tips.pay'),
		});
		console.log('payment', payment);
		if (!payment || payment?.status == 'cancelled' || payment?.status == 'failed') {
			failcb && failcb();
			return;
		}
		//这里处理检查订单，请求checkorder
		await checkFun(repeat);
	}
}