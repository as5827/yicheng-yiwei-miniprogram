/**
 * 香友会 Demo 数据。
 *
 * 三张表对应三个接口：帖子、评论、点赞/收藏记录。
 * 记录表里存的是「谁对哪条做了什么」，计数在 mock 层由记录算出，
 * 所以这里不需要维护 likes / collects 这类数字，避免两边对不上。
 *
 * 接真后端后本文件删掉。
 */

import type { InteractionRecord, Post, PostComment } from './types'

export const posts: Post[] = [
  {
    id: 'p1001',
    authorName: '陈砚秋',
    authorSeal: '陈',
    cityName: '郑州',
    tag: '香事',
    title: '在郑州买到一块带嵩山纹的香牌',
    body:
      '周末在嵩山路的老店里看到这块牌，正面刻着山形，背面是一串 UID，店主说这串号能在小程序里查来历。\n\n回来试了一下，绑定之后能问郑州的事，问「嵩阳书院什么时候建的」答得挺准，还给了一段讲解，比自己翻资料省事。\n\n唯一想吐槽的是店里只剩最后两块，想要的香友可能要等下一批。',
    illo: 'mountain',
    tone: 'clay',
    createdAt: '2026-12-13T10:24:00+08:00'
  },
  {
    id: 'p1002',
    authorName: '小满',
    authorSeal: '满',
    cityName: '驻马店',
    tag: '见闻',
    title: '嵖岈山的石头为什么一块一块的',
    body:
      '爬嵖岈山的时候一直好奇，山上的石头像被人码过一样，一块叠一块，圆滚滚的。\n\n回来查了才知道是花岗岩球状风化：岩体先裂成方块，边角先被风化掉，剩下的芯就越磨越圆。所以看着像人工堆的，其实是风和水干的活。\n\n顺手在小程序里问了牌牌，配图和讲解比我自己搜的清楚，推荐给准备去的香友。',
    illo: 'mountain',
    tone: 'celadon',
    createdAt: '2026-12-12T18:02:00+08:00'
  },
  {
    id: 'p1003',
    authorName: '老周',
    authorSeal: '周',
    cityName: '郑州',
    tag: '提问',
    title: '第一次绑香牌，UID 在哪个位置？',
    body:
      '包装盒翻了两遍，只看到一排版次号，没找到 UID。是印在牌背面还是贴纸下面？\n\n有经验的朋友说一下，我怕刮花了。',
    illo: 'vessel',
    tone: 'ochre',
    createdAt: '2026-12-12T09:15:00+08:00'
  },
  {
    id: 'p1004',
    authorName: '阿禾',
    authorSeal: '禾',
    cityName: '驻马店',
    tag: '香事',
    title: '汝河边的艾草，晒干以后味道完全不一样',
    body:
      '端午前去汝河边采了一把艾，阴干了两周，今天点上一小段，跟新鲜时完全是两种味道：鲜艾是冲的青草气，干艾是温和的苦香。\n\n听说老辈人会把艾和陈皮放在一起存，我试了半个月，确实柔和了一点。有兴趣的香友可以试试。',
    illo: 'grain',
    tone: 'plum',
    createdAt: '2026-12-11T20:40:00+08:00'
  },
  {
    id: 'p1005',
    authorName: '何一白',
    authorSeal: '何',
    cityName: '郑州',
    tag: '见闻',
    title: '二七塔下的旧书店，还在',
    body:
      '路过二七广场，地下通道口那家旧书店还开着，老板说摆了二十多年。\n\n书不算多，但河南地方志和旧画册有一整个架子，翻到一本 1980 年代的郑州地图，街道和现在完全对不上。喜欢老城的人值得去转转。',
    illo: 'tower',
    tone: 'paper',
    createdAt: '2026-12-10T16:08:00+08:00'
  }
]

/** 种子评论：作者 id 用 seed 前缀，和真实用户的 id 不会撞 */
export const seedComments: PostComment[] = [
  {
    id: 'c2001',
    postId: 'p1001',
    postTitle: '在郑州买到一块带嵩山纹的香牌',
    userId: 'seed_a',
    userName: '青禾',
    text: '同款！我那块是「商都」，香型是柏木，放在书桌上很稳。',
    at: '2026-12-13T11:06:00+08:00'
  },
  {
    id: 'c2002',
    postId: 'p1001',
    postTitle: '在郑州买到一块带嵩山纹的香牌',
    userId: 'seed_b',
    userName: '半山',
    text: '问一下店里还有驻马店的牌吗？想凑一对。',
    at: '2026-12-13T12:31:00+08:00'
  },
  {
    id: 'c2003',
    postId: 'p1003',
    postTitle: '第一次绑香牌，UID 在哪个位置？',
    userId: 'seed_c',
    userName: '阿禾',
    text: '在牌背面下方，刻得很浅，侧着光看就看到了。包装盒侧面也印了一串，两处是一样的。',
    at: '2026-12-12T09:48:00+08:00'
  },
  {
    id: 'c2004',
    postId: 'p1003',
    postTitle: '第一次绑香牌，UID 在哪个位置？',
    userId: 'seed_d',
    userName: '小满',
    text: '别用指甲刮，用手机扫一下就出来了，绑定页右上角有扫码。',
    at: '2026-12-12T10:12:00+08:00'
  },
  {
    id: 'c2005',
    postId: 'p1002',
    postTitle: '嵖岈山的石头为什么一块一块的',
    userId: 'seed_e',
    userName: '何一白',
    text: '球状风化这个说法第一次听到，长知识了。',
    at: '2026-12-12T19:20:00+08:00'
  },
  {
    id: 'c2006',
    postId: 'p1004',
    postTitle: '汝河边的艾草，晒干以后味道完全不一样',
    userId: 'seed_a',
    userName: '青禾',
    text: '陈皮这个办法好，我拿橘子皮试试。',
    at: '2026-12-11T21:15:00+08:00'
  }
]

/** 种子互动：给列表一点初始数字，新记录从这里往后加 */
export const seedInteractions: InteractionRecord[] = [
  {
    id: 'lk3001',
    kind: 'like',
    postId: 'p1001',
    postTitle: '在郑州买到一块带嵩山纹的香牌',
    userId: 'seed_a',
    userName: '青禾',
    at: '2026-12-13T11:07:00+08:00'
  },
  {
    id: 'lk3002',
    kind: 'like',
    postId: 'p1001',
    postTitle: '在郑州买到一块带嵩山纹的香牌',
    userId: 'seed_b',
    userName: '半山',
    at: '2026-12-13T12:32:00+08:00'
  },
  {
    id: 'lk3003',
    kind: 'like',
    postId: 'p1002',
    postTitle: '嵖岈山的石头为什么一块一块的',
    userId: 'seed_c',
    userName: '阿禾',
    at: '2026-12-12T19:21:00+08:00'
  },
  {
    id: 'cl3004',
    kind: 'collect',
    postId: 'p1001',
    postTitle: '在郑州买到一块带嵩山纹的香牌',
    userId: 'seed_d',
    userName: '小满',
    at: '2026-12-13T14:02:00+08:00'
  },
  {
    id: 'cl3005',
    kind: 'collect',
    postId: 'p1004',
    postTitle: '汝河边的艾草，晒干以后味道完全不一样',
    userId: 'seed_e',
    userName: '何一白',
    at: '2026-12-11T22:04:00+08:00'
  }
]
