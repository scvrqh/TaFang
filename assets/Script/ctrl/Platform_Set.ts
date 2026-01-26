import { PlatformType } from "./Platform_Type";

const { ccclass, property, menu } = cc._decorator;

/**  */
@ccclass()
@menu('Custom/平台设置')
export class Platform_Set extends cc.Component {
	@property({ type: PlatformType })
	platform_type: PlatformType = PlatformType.tg;

	@property({ tooltip: '一致时激活/隐藏' })
	consistent_active: boolean = true;
	@property({ type: cc.Node, tooltip: '一致时操作的节点' })
	consistent_node: cc.Node[] = [];

	@property({ tooltip: '不一致时激活/隐藏' })
	inconsistent_active: boolean = false;
	@property({ type: cc.Node, tooltip: '不一致时操作的节点' })
	inconsistent_node: cc.Node[] = [];

	// resetInEditor(didResetToDefault?: boolean): void {
	// 	this.consistent_node = [this.node];
	// 	this.inconsistent_node = [this.node];
	// }

	onLoad() {
		// console.log("一致",window?.platform_type == this.platform_type,this.node.name);
		if (window?.platform_type == this.platform_type) {

			// this.node.active = this.consistent_active;
			for (let i = 0; i < this.consistent_node.length; i++) {
				const node = this.consistent_node[i];
				if (node) {
					node.active = this.consistent_active;
				}
			}
			for (let i = 0; i < this.inconsistent_node.length; i++) {
				const node = this.inconsistent_node[i];
				if (node) {
					node.active = this.inconsistent_active;
				}
			}
		}
		else {
			for (let i = 0; i < this.consistent_node.length; i++) {
				const node = this.consistent_node[i];
				if (node) {
					node.active = !this.consistent_active;
				}
			}
			for (let i = 0; i < this.inconsistent_node.length; i++) {
				const node = this.inconsistent_node[i];
				if (node) {
					node.active = !this.inconsistent_active;
				}
			}
		}
	}

}


