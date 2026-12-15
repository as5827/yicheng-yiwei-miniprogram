/**
 * 演示账号。
 *
 * 后台还没有，一台手机上只会有一个人说话；本机存六个固定账号，
 * 切换身份即切换视角，一个人也能把「加好友 / 通过 / 建群 / 回消息」演完。
 * 编号写死，好友搜索按编号精确匹配，扩到六个是为了建群时够人可勾。
 */

export interface DemoUser {
  id: string
  nickname: string
  /** 香友编号：对外展示，也是加好友的唯一入口 */
  serial: string
  cityName: string
  /** 头像兜底用的印章字 */
  seal: string
  isGuest: false
}

export const DEMO_USERS: DemoUser[] = [
  { id: 'u_100000', nickname: '白龙吟', serial: 'YC-100000', cityName: '郑州', seal: '白', isGuest: false },
  { id: 'u_100001', nickname: '林知味', serial: 'YC-100001', cityName: '开封', seal: '林', isGuest: false },
  { id: 'u_100002', nickname: '苏砚秋', serial: 'YC-100002', cityName: '洛阳', seal: '苏', isGuest: false },
  { id: 'u_100003', nickname: '陈香渡', serial: 'YC-100003', cityName: '安阳', seal: '陈', isGuest: false },
  { id: 'u_100004', nickname: '河洛生', serial: 'YC-100004', cityName: '南阳', seal: '洛', isGuest: false },
  { id: 'u_100005', nickname: '郑小满', serial: 'YC-100005', cityName: '郑州', seal: '满', isGuest: false }
]

/** 主账号：设置页里排第一，也是缺省身份 */
export const PRIMARY_USER = DEMO_USERS[0]

export function findDemoUser(id: string): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.id === id)
}

export function findDemoUserBySerial(serial: string): DemoUser | undefined {
  const target = serial.trim().toUpperCase()
  return DEMO_USERS.find((u) => u.serial.toUpperCase() === target)
}
