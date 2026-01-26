

export enum PlatformType {
    tg,
    azen,
}
cc.Enum(PlatformType);

/**
 * 支付渠道枚举
 */
export enum PaymentFrom {
    azen = 'azen',
    playdeck = 'playdeck',
    tgstar = 'tgstar',
    azen_app = 'azen-app',
}

declare global {
    interface Window {
        platform_type: PlatformType;
    }
}

export const PLATFORM_TYPE = PlatformType.azen;
(window as any).platform_type = PLATFORM_TYPE;

export const TEST_OPEN = false;

export function getPlatformType():PaymentFrom {
	//@ts-ignore
    return (PLATFORM_TYPE == PlatformType.azen ? PaymentFrom.azen_app : "");
}

