import Base from './base.js'

const DEFAULT_AVATAR = "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' rx='120' fill='%2318181c'/%3E%3Ccircle cx='120' cy='120' r='88' fill='%23e53935' fill-opacity='0.2'/%3E%3Ctext x='50%25' y='55%25' text-anchor='middle' font-family='Arial,sans-serif' font-size='72' font-weight='700' fill='%23ff6b6b'%3ENC%3C/text%3E%3C/svg%3E"

function toNumber (value, fallback = 0) {
    const numeric = Number(value)
    return Number.isFinite(numeric) ? numeric : fallback
}

function formatNumber (value) {
    const numeric = toNumber(value, 0)
    return numeric.toLocaleString('zh-CN')
}

function formatDate (value, fallback = '未记录') {
    const numeric = toNumber(value, NaN)
    const date = Number.isFinite(numeric) && numeric > 0 ? new Date(numeric) : new Date(value)
    if (Number.isNaN(date.getTime())) return fallback
    return date.toLocaleString('zh-CN', { hour12: false })
}

function normalizeAvatar (value) {
    const raw = String(value || '').trim()
    if (!raw) return DEFAULT_AVATAR
    const url = raw.startsWith('//') ? `https:${raw}` : raw.replace(/^http:\/\//i, 'https://')
    return url.includes('?') ? `${url}&param=200y200` : `${url}?param=200y200`
}

function normalizeProgress (value) {
    const numeric = toNumber(value, 0)
    const percent = numeric <= 1 ? numeric * 100 : numeric
    return Math.max(0, Math.min(100, Math.round(percent)))
}

function getVipCandidate (vipInfo = {}) {
    const candidates = [
        {
            source: vipInfo.redplus,
            label: '黑胶SVIP',
            quality: 'jymaster（超清母带）'
        },
        {
            source: vipInfo.associator,
            label: '黑胶VIP',
            quality: 'jyeffect（高清环绕声）'
        },
        {
            source: vipInfo.musicPackage,
            label: '音乐包',
            quality: 'exhigh（极高）'
        }
    ]
        .map(item => ({
            ...item,
            vipCode: toNumber(item.source?.vipCode, 0),
            vipLevel: toNumber(item.source?.vipLevel, 0),
            expireTime: toNumber(item.source?.expireTime, 0)
        }))
        .filter(item => item.vipCode !== 0 && item.expireTime > 0)

    const now = Date.now()
    const active = candidates
        .filter(item => item.expireTime > now)
        .sort((a, b) => b.expireTime - a.expireTime)[0]
    const latest = candidates.sort((a, b) => b.expireTime - a.expireTime)[0]
    return {
        active: active || null,
        latest: latest || null
    }
}

/**
 * 将网易云登录、用户详情、等级和会员接口的结果整理为截图模板数据。
 * 不保留 Cookie、Token 或完整接口地址，避免敏感信息进入渲染页面。
 */
export function buildNeteaseStatusCardData ({
    userInfo = {},
    userDetail = {},
    userLevel = {},
    userSubcount = {},
    vipInfo = {},
    cookieName = '网易云'
} = {}) {
    const profile = {
        ...userInfo,
        ...(userDetail?.profile || {})
    }
    const levelData = userLevel?.data || userLevel || {}
    const subcount = userSubcount?.data || userSubcount || {}
    const vip = getVipCandidate(vipInfo)
    const selectedVip = vip.active || vip.latest
    const hasActiveVip = Boolean(vip.active)
    const vipStatus = hasActiveVip ? '有效中' : selectedVip ? '已过期' : '未开通'
    const vipStatusClass = hasActiveVip ? 'active' : selectedVip ? 'expired' : 'inactive'
    const vipTitle = selectedVip
        ? `${selectedVip.label} · V${selectedVip.vipLevel || 0}`
        : '普通用户'
    const expireDate = selectedVip
        ? formatDate(selectedVip.expireTime, hasActiveVip ? '未记录' : '已过期')
        : '未开通'
    const level = toNumber(userDetail?.level ?? levelData.level ?? profile.level, 0)
    const progressPct = normalizeProgress(levelData.progress)
    const uid = String(profile.userId || userInfo.userId || '').trim() || '未知'
    const nickname = String(profile.nickname || userInfo.nickname || '网易云用户').trim() || '网易云用户'
    const signature = String(profile.signature || profile.description || '享受音乐，记录每一次心动。').trim()
    const stats = [
        { label: '累计听歌', value: formatNumber(userDetail?.listenSongs ?? profile.listenSongs) },
        { label: '关注', value: formatNumber(profile.follows) },
        { label: '粉丝', value: formatNumber(profile.followeds) },
        { label: '歌单', value: formatNumber(profile.playlistCount ?? subcount.createdPlaylistCount) }
    ]

    return {
        cookieName,
        avatarUrl: normalizeAvatar(profile.avatarUrl),
        nickname,
        signature,
        uid,
        level,
        levelText: level > 0 ? `Lv.${level}` : '等级未知',
        nextLevelText: level > 0 ? `距离 Lv.${level + 1}` : '等级信息不可用',
        progressPct,
        vipTitle,
        vipLevel: vipTitle,
        vipBadge: hasActiveVip ? selectedVip.label : '网易云',
        vipStatus,
        vipStatusClass,
        musicQuality: selectedVip?.quality || 'standard（标准）',
        expireDate,
        expireDateText: hasActiveVip ? `有效期至 ${expireDate}` : expireDate,
        stats,
        levelInfo: levelData.info || '已登录网易云音乐'
    }
}

export default class NeteaseModel extends Base {
    constructor (e) {
        super(e)
        this.model = 'netease'
    }

    /** 生成版本信息图片 */
    async getData (neteaseData = {}) {
        let data = {
            ...this.screenData,
            saveId: 'netease',
            neteaseData: {
                cookieName: '网易云',
                avatarUrl: DEFAULT_AVATAR,
                nickname: '网易云用户',
                signature: '享受音乐，记录每一次心动。',
                uid: '未知',
                level: 0,
                levelText: '等级未知',
                nextLevelText: '等级信息不可用',
                progressPct: 0,
                vipTitle: '普通用户',
                vipLevel: '普通用户',
                vipBadge: '网易云',
                vipStatus: '未开通',
                vipStatusClass: 'inactive',
                musicQuality: 'standard（标准）',
                expireDate: '未开通',
                expireDateText: '未开通',
                stats: [
                    { label: '累计听歌', value: '0' },
                    { label: '关注', value: '0' },
                    { label: '粉丝', value: '0' },
                    { label: '歌单', value: '0' }
                ],
                levelInfo: '已登录网易云音乐',
                ...neteaseData
            },
        }
        if (neteaseData.cookieName) {
            data.neteaseData.cookieName = neteaseData.cookieName
        }
        return data;
    }
}
