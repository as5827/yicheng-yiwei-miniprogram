/**
 * 平台适配层出口。
 *
 * 页面和业务代码只从这里取平台能力，不直接写 uni.getLocation / uni.login 之类的调用。
 * 好处是换端、加端时只改 platform 目录。
 */

export * from './auth'
export * from './location'
export * from './media'
export * from './share'
export * from './storage'
