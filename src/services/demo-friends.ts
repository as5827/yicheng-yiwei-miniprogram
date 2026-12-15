/**
 * 好友种子数据。
 *
 * 主账号与其余五位香友全部互为好友（双向两份列表都要写，切换身份才看得到对方）。
 * 六个人两两都是好友，所以申请一律是「已通过」的历史记录：
 * 留一条别人发来的、一条我发出的，用来看两种方向的状态文案。
 */

import type { Friend, FriendRequest } from './types'

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString()

export const SEED_FRIENDS: Record<string, Friend[]> = {
  u_100000: [
    {
      id: 'u_100001',
      name: '林知味',
      serial: 'YC-100001',
      cityName: '开封',
      seal: '林',
      addedAt: daysAgo(9)
    },
    {
      id: 'u_100002',
      name: '苏砚秋',
      serial: 'YC-100002',
      cityName: '洛阳',
      seal: '苏',
      addedAt: daysAgo(7)
    },
    {
      id: 'u_100003',
      name: '陈香渡',
      serial: 'YC-100003',
      cityName: '安阳',
      seal: '陈',
      addedAt: daysAgo(5)
    },
    {
      id: 'u_100004',
      name: '河洛生',
      serial: 'YC-100004',
      cityName: '南阳',
      seal: '洛',
      addedAt: daysAgo(3)
    },
    {
      id: 'u_100005',
      name: '郑小满',
      serial: 'YC-100005',
      cityName: '郑州',
      seal: '满',
      addedAt: daysAgo(1)
    }
  ],
  u_100001: [
    {
      id: 'u_100000',
      name: '白龙吟',
      serial: 'YC-100000',
      cityName: '郑州',
      seal: '白',
      addedAt: daysAgo(9)
    }
  ],
  u_100002: [
    {
      id: 'u_100000',
      name: '白龙吟',
      serial: 'YC-100000',
      cityName: '郑州',
      seal: '白',
      addedAt: daysAgo(7)
    }
  ],
  u_100003: [
    {
      id: 'u_100000',
      name: '白龙吟',
      serial: 'YC-100000',
      cityName: '郑州',
      seal: '白',
      addedAt: daysAgo(5)
    }
  ],
  u_100004: [
    {
      id: 'u_100000',
      name: '白龙吟',
      serial: 'YC-100000',
      cityName: '郑州',
      seal: '白',
      addedAt: daysAgo(3)
    }
  ],
  u_100005: [
    {
      id: 'u_100000',
      name: '白龙吟',
      serial: 'YC-100000',
      cityName: '郑州',
      seal: '白',
      addedAt: daysAgo(1)
    }
  ]
}

export const SEED_REQUESTS: FriendRequest[] = [
  {
    id: 'fr_seed_in_1',
    fromId: 'u_100003',
    fromName: '陈香渡',
    fromSerial: 'YC-100003',
    toId: 'u_100000',
    toName: '白龙吟',
    toSerial: 'YC-100000',
    note: '在安阳的香模作坊见过，加个香友',
    status: 'accepted',
    createdAt: daysAgo(6),
    handledAt: daysAgo(5)
  },
  {
    id: 'fr_seed_out_1',
    fromId: 'u_100000',
    fromName: '白龙吟',
    fromSerial: 'YC-100000',
    toId: 'u_100005',
    toName: '郑小满',
    toSerial: 'YC-100005',
    note: '下次去郑州一起看看新到的香牌',
    status: 'accepted',
    createdAt: daysAgo(2),
    handledAt: daysAgo(1)
  }
]
