/**
 * 会话种子数据。
 *
 * 两条单聊（林知味、苏砚秋）各留未读；一个四人群「香牌纹样考」最后两条未读；
 * 另有一个三人群「安阳香事」全部已读，用来对比角标的有无。
 * 时间用「多少分钟前」写，避免写死日期后排序错乱。
 */

export interface SeedMessage {
  seq: number
  senderId: string
  senderName: string
  text: string
  minutesAgo: number
}

export interface SeedRoom {
  id: string
  type: 'single' | 'group'
  /** 单聊不存名字，展示时按对方昵称算 */
  name: string
  memberIds: string[]
  ownerId: string
  messages: SeedMessage[]
  /** 各身份已读到第几条，缺省 0 表示全部未读 */
  readSeq: Record<string, number>
}

export const SEED_ROOMS: SeedRoom[] = [
  {
    id: 'single_u_100000_u_100001',
    type: 'single',
    name: '',
    memberIds: ['u_100000', 'u_100001'],
    ownerId: '',
    messages: [
      {
        seq: 1,
        senderId: 'u_100001',
        senderName: '林知味',
        text: '知味，开封这边到了一批牡丹纹的香牌，压模比上一批细。',
        minutesAgo: 150
      },
      {
        seq: 2,
        senderId: 'u_100000',
        senderName: '白龙吟',
        text: '正好周六过去，上午能到。',
        minutesAgo: 146
      },
      {
        seq: 3,
        senderId: 'u_100001',
        senderName: '林知味',
        text: '那我把上午的体验课给你留个位置，九点半开始。',
        minutesAgo: 132
      },
      {
        seq: 4,
        senderId: 'u_100001',
        senderName: '林知味',
        text: '记得带上你的牌，现场能对着讲纹样。',
        minutesAgo: 40
      }
    ],
    readSeq: { u_100000: 2, u_100001: 4 }
  },
  {
    id: 'single_u_100000_u_100002',
    type: 'single',
    name: '',
    memberIds: ['u_100000', 'u_100002'],
    ownerId: '',
    messages: [
      {
        seq: 1,
        senderId: 'u_100002',
        senderName: '苏砚秋',
        text: '白老师，洛阳新到一批牡丹纹香牌，釉色比上一批稳。',
        minutesAgo: 120
      },
      {
        seq: 2,
        senderId: 'u_100000',
        senderName: '白龙吟',
        text: '周六过去看，顺便把上次的模还你。',
        minutesAgo: 110
      },
      {
        seq: 3,
        senderId: 'u_100002',
        senderName: '苏砚秋',
        text: '那我给你留个体验课的位置。',
        minutesAgo: 75
      }
    ],
    readSeq: { u_100000: 2, u_100002: 3 }
  },
  {
    id: 'group_seed_wenyang',
    type: 'group',
    name: '香牌纹样考',
    memberIds: ['u_100000', 'u_100001', 'u_100002', 'u_100003'],
    ownerId: 'u_100000',
    messages: [
      {
        seq: 1,
        senderId: 'u_100003',
        senderName: '陈香渡',
        text: '安阳这边翻出一批老香模，纹样是缠枝莲，线条比新模深。',
        minutesAgo: 300
      },
      {
        seq: 2,
        senderId: 'u_100001',
        senderName: '林知味',
        text: '缠枝莲在开封的宋式器物上也常见，可以放在一起对照。',
        minutesAgo: 280
      },
      {
        seq: 3,
        senderId: 'u_100002',
        senderName: '苏砚秋',
        text: '洛阳的唐三彩里也有类似的缠枝，不过线条更粗。',
        minutesAgo: 240
      },
      {
        seq: 4,
        senderId: 'u_100000',
        senderName: '白龙吟',
        text: '那我整理一张纹样对照表，群里一起校对。',
        minutesAgo: 210
      },
      {
        seq: 5,
        senderId: 'u_100003',
        senderName: '陈香渡',
        text: '我把安阳那批模的照片拍了拍，晚点传你。',
        minutesAgo: 150
      },
      {
        seq: 6,
        senderId: 'u_100001',
        senderName: '林知味',
        text: '对照表里记得标上模的年份，不然容易混。',
        minutesAgo: 90
      },
      {
        seq: 7,
        senderId: 'u_100002',
        senderName: '苏砚秋',
        text: '下周郑州的分享会，我把洛阳那几块也带上。',
        minutesAgo: 40
      },
      {
        seq: 8,
        senderId: 'u_100003',
        senderName: '陈香渡',
        text: '好，我提前一天到，先去仓库挑模。',
        minutesAgo: 15
      }
    ],
    readSeq: { u_100000: 6, u_100001: 8, u_100002: 8, u_100003: 8 }
  },
  {
    id: 'group_seed_anyang',
    type: 'group',
    name: '安阳香事',
    memberIds: ['u_100000', 'u_100003', 'u_100004'],
    ownerId: 'u_100003',
    messages: [
      {
        seq: 1,
        senderId: 'u_100003',
        senderName: '陈香渡',
        text: '这个小群先建着，专门聊安阳的香牌和老模。',
        minutesAgo: 180
      },
      {
        seq: 2,
        senderId: 'u_100000',
        senderName: '白龙吟',
        text: '收到，下次去安阳提前在群里说一声。',
        minutesAgo: 130
      }
    ],
    readSeq: { u_100000: 2, u_100003: 2, u_100004: 2 }
  }
]
