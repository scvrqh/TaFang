import { AssistCtr } from "../Assist/AssistCtr";
import baseTs from "../base/baseTs";
import TimerMgr from "../common/custon/TimerMgr";
import NameTs from "../common/NameTs";
import { AZEN_Ctrl } from "../ctrl/AZEN_Ctrl";
import { t } from "../Language/LanguageData";
import PageManage from "../PageManage";
import soundController from "../soundController";
import { AdManager } from "../tg/AdManager";
import { ApiService } from "../tg/ApiService";

// import { GameCtrl } from './ctrl/GameCtrl';
const { ccclass, property } = cc._decorator;


/**
 * 获取两个时间点之间的时间差，并格式化为时分秒格式
 *
 * @param diff 时间差（毫秒）
 * @returns 返回格式为"HH:MM:SS"的字符串，如果时间差为负数或零，则返回"00:00:00"
 */
function getTimeHMS(diff: number) {

    console.log('time', diff);

    // 处理过期情况
    if (diff <= 0) {
        return "00:00:00"
    };

    // 计算时分秒
    const hours = Math.floor(diff / (1000 * 60 * 60));
    diff %= (1000 * 60 * 60);
    const minutes = Math.floor(diff / (1000 * 60));
    diff %= (1000 * 60);
    const seconds = Math.floor(diff / 1000);

    // 格式化为两位数
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * 将数字转换为字符串，并根据指定条件格式化数字。
 *
 * @param num 需要转换的数字。
 * @param minFixed 当小数字于10000时，如果小数部分不足此值，则按此值补足小数部分。默认为0。
 * @param fixed 小数点后的固定位数。默认为7。
 * @returns 格式化后的数字字符串。
 */
export function getNumStr(num: number, minFixed: number = 0, fixed: number = 7): string {
    if (num == undefined || isNaN(num)) {
        return '';
    }
    if (num < 10000) {
        // if (minFixed > 0) {
        // 	const str = num.toString();
        // 	const [intPart, decPart = ''] = str.split('.');
        // 	if (decPart.length >= minFixed) {
        // 		return +num.toFixed(fixed) + ''; // 已有足够小数位，直接返回
        // 	}
        // 	num.toFixed(minFixed);
        // }
        return +num.toFixed(fixed) + '';
    }
    return (num / 1000).toFixed(2) + 'k';
}

@ccclass()
export class gameMining extends baseTs {

    // @property({ type: cc.SpriteFrame })
    // pic: cc.SpriteFrame[] = [];
    @property({ type: cc.Node })
    rule_node: cc.Node = null;

    /** 进度条 */
    @property({ type: cc.Sprite })
    bar_sprite: cc.Sprite = null;
    /** 进度 */
    @property({ type: cc.Label })
    progress_label: cc.Label = null;

    @property({ type: cc.Label })
    time_label: cc.Label = null;

    @property({ type: cc.Label })
    time_direct_label: cc.Label = null;

    @property({ type: cc.Label })
    directPrice_label: cc.Label = null;

    @property({ type: cc.Label })
    currentTimes_label: cc.Label = null;

    
    @property(cc.Label)
    private rewardLabel: cc.Label = null;

    // /** 角色动画组件 */
    // @property({ type: sp.Skeleton })
    // role_skeleton: sp.Skeleton = null;

    // @property({ type: cc.Label })
    // reward_label: cc.Label = null;

    // @property({ type: sp.Skeleton })
    // box_skeleton: sp.Skeleton = null;

    // @property({ type: sp.Skeleton })
    // box_skeleton_azen: sp.Skeleton;

    data: MiningInfo;

    onLoad() {
        // super.onLoad();
        // if (Global.ins.isAzen_web) {
        // this.box_skeleton.node.active = false;
        // this.box_skeleton_azen.node.active = true;
        // this.particle_system.spriteFrame = this.pic[1];
        // }
        // else {
        //     this.box_skeleton.node.active = true;
        //     this.box_skeleton_azen.node.active = false;
        //     this.particle_system.spriteFrame = this.pic[0];
        // }
    }

    async init() {
        this.rule_node.active = false;
        const self = this;
        TimerMgr.ins.timer_on('mining', {
            id: this.node.uuid,
            cb: (time: number) => {
                // console.log('time', time);

                self.time_label.string = getTimeHMS(time);
                // if (time <= 0) {
                //     TimerMgr.ins.cancelTimer(this.node.uuid);
                // }
            }
        });
        TimerMgr.ins.timer_on('mining_direct', {
            id: this.node.uuid,
            cb: (time: number) => {
                // console.log('time', time);

                this.time_direct_label.string = getTimeHMS(time);
                // if (time <= 0) {
                //     TimerMgr.ins.cancelTimer(this.node.uuid);
                // }
            }
        });
        // console.log("Mining loadRes");
        await this.updataPage();

        this.node.active = true;

    }

    close(): void {
        soundController.singleton.clickAudio();
        // PageManage.singleton.closePage(this.node.name);
        TimerMgr.ins.timer_off('mining', this.node.uuid);
        TimerMgr.ins.timer_off('mining_direct', this.node.uuid);
        this.closePage();
    }

    async updataPage(data?: MiningInfo) {
        if (!data) {
            const msg = await ApiService.ins.getMineInfo();
            const rsp = msg?.response;
            if (msg.status !== 200 || !rsp.success) {
                AssistCtr.showToastTip(msg.message);
                return;
            }
            data = rsp.data;
        }
        this.data = data;
        this.bar_sprite.fillRange = data.power / data.max_power;

        this.directPrice_label.string = `-${data.direct_collection_price}`;
        this.currentTimes_label.string = `(${data.current_direct_times}/${data.direct_collection_times})`;
        this.rewardLabel.string = `${data.reward_num} $AZEN`;

        // let num;
        // if (data.coin_type == 'azen') {
        //     const azen_rsp = await ApiService.ins.getAzenRate();
        //     if (azen_rsp?.response?.data?.azen_price) {
        //         AZEN_Ctrl.ins.azenRate = azen_rsp.response.data.azen_price;
        //     }
        //     else {
        //         console.warn("getAzenRate error");
        //     }
        //     num = getNumStr(Math.floor(data.reward_num / AZEN_Ctrl.ins.azenRate));
        // }
        // else {
        //     num = data.reward_num;
        // }

        // if (Global.ins.isAzen_web) {
        // this.ton_label.string = `${num} ${t('tips.aZen')}`;
        // }
        // else {
        //     this.ton_label.string = `${num} ${t('tips.coin')}`;
        // }

        // this.time_label.string = `${data.remainTime}s`;
        // if (!data?.ts) {
        //     this.time_label.string = '00:00:00';
        // }
        TimerMgr.ins.startTimer('mining', data.ts * 1000);
        this.progress_label.string = `${(this.bar_sprite.fillRange * 100).toFixed(2)}%`;

        TimerMgr.ins.startTimer('mining_direct', data.direct_collection_interval * 1000);
        // if (this.bar_sprite.fillRange < 1) {
        //     this.double_btn.active = false;
        // }
        // else {
        //     this.double_btn.active = true;
        // }

        // if (Global.ins.isAzen_web) {
        //     this.box_skeleton.node.active = false;
        //     this.box_skeleton_azen.node.active = true;
        // }
        // else {
        //     this.box_skeleton.node.active = true;
        //     this.box_skeleton_azen.node.active = false;
        // }
    }


    /**
     * 设置翻倍奖励
     *
     * @param e 事件对象
     * @param d 需要设置的奖励倍数
     */
    setDouble(e, d) {
        soundController.singleton.clickAudio();

    }

    /**
     * 领取奖励
     */
    async getReward() {
            // cc.game.emit(NameTs.UPDATE_PRODUCT_NUM, 114514);
        soundController.singleton.clickAudio();
        // const boost = this.data.double_status;
        let msg;
        // if (Global.ins.isAzen_web) {
        msg = await ApiService.ins.getMineReward('');
        // return;
        // }
        // else {
        //     const addr = TelegramWebApp.Instance.getWalletAddress();
        //     if (addr) {
        //         msg = await ApiService.ins.getMineReward(addr);
        //     }
        //     else {
        //         AssistCtr.showToastTip(t('tips.connectWalletFirst'));
        //         return;
        //     }
        // }
        const rsp = msg?.response;
        if (msg.status === 200 && rsp.success) {
            await this.updataPage();
            // if (boost) {
            // let num;
            // if (this.data.coin_type == 'usdt') {
            //     const price = await Global.ins.GetTonUsdPrice();
            //     if (price) {
            //         num = getNumStr(rsp.rewardnum / price);
            //     }
            //     else {
            //         num = rsp.rewardnum;
            //     }
            // }
            // else 
            // if (this.data.coin_type == 'azen') {
            // const azen_rsp = await ApiService.ins.getAzenRate();
            // if (azen_rsp?.response?.data?.azen_price) {
            //     AZEN_Ctrl.ins.azenRate = azen_rsp.response.data.azen_price;
            // }
            // else {
            //     console.warn("getAzenRate error");
            // }
            // num = getNumStr(Math.floor(rsp.rewardnum / AZEN_Ctrl.ins.azenRate));
            // }
            // else {
            //     num = rsp.rewardnum;
            // }
            // this.showDoubleReward(rsp.rewardnum);
            // }
            // else {
            //     AssistCtr.showToastTip(t('tips.receive_success'));
            // }

            AssistCtr.showToastTip(t('tips.receive_success'));
        }
        else {
            AssistCtr.showToastTip(msg.message);
        }
    }

    /**
     * 直接使用游戏币购买挖矿奖励
     */
    async getDirectlyMineReward() {
        soundController.singleton.clickAudio();
        if (TimerMgr.ins.isTimer('mining_direct')) {
            AssistCtr.showToastTip(t('tips.cooling'));
            return;
        }
        // const boost = this.data.double_status;
        let msg:ApiMsg<MiningDirectRewardResponse>;
        // if (Global.ins.isAzen_web) {
        msg = await ApiService.ins.getDirectlyMineReward('');
        // return;
        // }
        // else {
        //     const addr = TelegramWebApp.Instance.getWalletAddress();
        //     if (addr) {
        //         msg = await ApiService.ins.getMineReward(addr);
        //     }
        //     else {
        //         AssistCtr.showToastTip(t('tips.connectWalletFirst'));
        //         return;
        //     }
        // }
        const rsp = msg?.response;
        console.log('dmrrsp',rsp);
        
        if (msg.status === 200 && rsp.success) {
            await this.updataPage();
            // if (boost) {
            // let num;
            // if (this.data.coin_type == 'usdt') {
            //     const price = await Global.ins.GetTonUsdPrice();
            //     if (price) {
            //         num = getNumStr(rsp.rewardnum / price);
            //     }
            //     else {
            //         num = rsp.rewardnum;
            //     }
            // }
            // else 
            // if (this.data.coin_type == 'azen') {
            // const azen_rsp = await ApiService.ins.getAzenRate();
            // if (azen_rsp?.response?.data?.azen_price) {
            //     AZEN_Ctrl.ins.azenRate = azen_rsp.response.data.azen_price;
            // }
            // else {
            //     console.warn("getAzenRate error");
            // }
            // num = getNumStr(Math.floor(rsp.rewardnum / AZEN_Ctrl.ins.azenRate));
            
            AssistCtr.showToastTip(t('tips.receive_success'));
            cc.game.emit(NameTs.UPDATE_PRODUCT_NUM, rsp?.game_coin);
            // }
            // else {
            //     num = rsp.rewardnum;
            // }
            // this.showDoubleReward(rsp.rewardnum);
            // }
            // else {
            //     AssistCtr.showToastTip(t('tips.receive_success'));
            // }

        }
        else {
            AssistCtr.showToastTip(msg.message);
        }
    }

    /**
     * 看广告挖矿
     */
    async watchAd() {
        soundController.singleton.clickAudio();
        // if (this.time_label.string != '00:00:00') {
        if (TimerMgr.ins.isTimer('mining')) {
            AssistCtr.showToastTip(t('tips.cooling'));
            return;
        }

        // 显示视频广告
        const msg = await ApiService.ins.reportMineVideo();
        const rsp = msg?.response;
        if (msg.status === 200 && rsp.success) {
            // await this.updataPage();
        }
        else {
            await this.updataPage();
            AssistCtr.showToastTip(msg.message);
        }
        AdManager.showVideoAd(async (data) => {
            console.log("mining 获取奖励成功");
            const msg = await ApiService.ins.mining();
            const rsp = msg?.response;
            if (msg.status === 200 && rsp.success) {
                // this.role_skeleton.setAnimation(0, RoleAnim.d2, false);
                // this.role_skeleton.addAnimation(0, RoleAnim.d1, true);
                await this.updataPage();
                AssistCtr.showToastTip(t('tips.receive_success'));
            } else {
                ApiService.ins.showError(msg);
            }

        }, () => {
            console.log("mining 挖矿广告失败");
        })
    }

    back_home() {
        soundController.singleton.clickAudio();
        // director.loadScene("home");
        this.node.active = false;
        this.close();
    }

    openRule() {
        soundController.singleton.clickAudio();
        this.rule_node.active = true;
    }

    closeRule() {
        soundController.singleton.clickAudio();
        this.rule_node.active = false;
    }
}

