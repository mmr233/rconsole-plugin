import Base from "./base.js";

export default class KugouStatusModel extends Base {
    constructor(e) {
        super(e);
        this.model = "kugou-status";
    }
    
    async getData(kugouStatusData) {
        return {
            ...this.screenData,
            saveId: "kugou-status",
            kugouStatusData: {
                nickname: "酷狗用户",
                avatarUrl: "",
                uid: "未知",
                loginTime: "未知",
                hasActiveVip: false,
                vipTitle: "未开通",
                vipSubtitle: "当前未检测到有效酷狗会员",
                vipExpireText: "到期时间：未开通",
                vipStateText: "未开通",
                stats: [],
                ...kugouStatusData,
                stats: Array.isArray(kugouStatusData?.stats) ? kugouStatusData.stats : [],
            },
        };
    }
}
