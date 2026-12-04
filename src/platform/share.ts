/**
 * 分享适配。
 *
 * 方案 4.4 的要求是「有则用、无则降」：先探测能力，不可用就把按钮藏起来，
 * 不要弹一个必然失败的提示。支付宝端部分转发渠道受版本限制，H5 没有小程序转发。
 */

export interface ShareCapability {
  /** 转发给好友 / 会话 */
  appMessage: boolean
  /** 分享到朋友圈（仅微信） */
  timeline: boolean
  /** 复制链接或口令兜底 */
  copyLink: boolean
}

export function shareCapability(): ShareCapability {
  // #ifdef MP-WEIXIN
  return { appMessage: true, timeline: true, copyLink: true }
  // #endif
  // #ifdef MP-ALIPAY
  return { appMessage: true, timeline: false, copyLink: true }
  // #endif
  // #ifdef H5
  return { appMessage: false, timeline: false, copyLink: true }
  // #endif
  // #ifndef MP-WEIXIN || MP-ALIPAY || H5
  return { appMessage: false, timeline: false, copyLink: true }
  // #endif
}

/** 无转发能力时的兜底：复制页面信息，用户自己粘到聊天里 */
export function copyShareText(text: string) {
  uni.setClipboardData({
    data: text,
    success: () => uni.showToast({ title: '内容已复制', icon: 'none' })
  })
}
