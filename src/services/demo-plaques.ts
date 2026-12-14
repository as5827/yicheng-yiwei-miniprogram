/**
 * 香牌 Demo 数据。
 *
 * UID 规则：HN-城市拼音首字母-序号，牌背与包装盒印同一串，客服凭这串溯源。
 * 现在只在郑州、驻马店两市上架，和 demo-data 里的城市保持一致；
 * 接真后端后本文件删掉，换成 /plaques 接口返回。
 */

import type { IncensePlaque } from './types'

export const plaques: IncensePlaque[] = [
  {
    uid: 'HN-ZZ-0001',
    cityId: 1,
    cityName: '郑州',
    name: '嵩岳',
    scent: '檀香',
    note: '开头是干燥的木香，尾调转成一点炒谷物的暖味。',
    care: '避光避潮，别贴着暖气放；香面淡了用软布干擦，不要水洗。',
    unlocks: ['郑州城事讲解 · 12 段', '嵩山与商都的冷知识彩蛋', '按郑州范围提问的 AI 问答'],
    illo: 'mountain',
    tone: 'clay',
    batch: 'B2026-03-ZZ01'
  },
  {
    uid: 'HN-ZZ-0002',
    cityId: 1,
    cityName: '郑州',
    name: '商都',
    scent: '柏木',
    note: '清冽的柏木味，像刚锯开的旧梁。',
    care: '通风处平放，避免和香料、樟脑丸放在一起。',
    unlocks: ['商代都邑讲解 · 8 段', '二七塔与铁路的冷知识彩蛋', '按郑州范围提问的 AI 问答'],
    illo: 'tower',
    tone: 'ochre',
    batch: 'B2026-03-ZZ02'
  },
  {
    uid: 'HN-ZMD-0001',
    cityId: 2,
    cityName: '驻马店',
    name: '天中',
    scent: '艾草',
    note: '干艾的清苦打头，慢慢透出一点日晒过的草香。',
    care: '怕潮，梅雨季收进密封袋；不要放车里暴晒。',
    unlocks: ['天中往事讲解 · 9 段', '嵖岈山花岗岩的冷知识彩蛋', '按驻马店范围提问的 AI 问答'],
    illo: 'gate',
    tone: 'celadon',
    batch: 'B2026-03-ZMD01'
  },
  {
    uid: 'HN-ZMD-0002',
    cityId: 2,
    cityName: '驻马店',
    name: '汝水',
    scent: '草木香',
    note: '像雨后河岸的青草，前调有点湿。',
    care: '阴干后再收起来，别用吹风机吹，容易裂。',
    unlocks: ['汝南古城讲解 · 7 段', '汝河渡口的冷知识彩蛋', '按驻马店范围提问的 AI 问答'],
    illo: 'vessel',
    tone: 'plum',
    batch: 'B2026-03-ZMD02'
  }
]
