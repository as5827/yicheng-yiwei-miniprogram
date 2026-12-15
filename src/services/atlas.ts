// 取自项目计划书表 3.1–3.3。图鉴独立于服务端已开放的导览城市。
export interface Folio {
  name: string
  symbol: string
  story: string
  art?: string
  formula?: { material: string; note: string; hue: string }
  color: string
}

export const atlas: Folio[] = [
  {
    name: '郑州',
    symbol: '少林寺',
    story:
      '山门的屋檐向两头挑起，几道折线就勾出嵩山脚下的寺院。郑州的两款香牌，分别取了檀香和柏木的木香。',
    art: 'shaolin',
    color: '#eed4aa'
  },
  {
    name: '洛阳',
    formula: { material: '牡丹花', note: '雍容华贵', hue: '淡紫' },
    symbol: '牡丹',
    story: '洛阳的牡丹开在牌面上。花瓣一层层向外翻卷，花心收得紧，到了边缘，只剩下几笔飘动的细线。',
    art: 'peony',
    color: '#ded3fa'
  },
  {
    name: '开封',
    formula: { material: '菊花', note: '清甜淡雅', hue: '淡黄' },
    symbol: '菊花',
    story: '开封的秋天，藏在这一朵菊里。细长的菊瓣从花心舒展开来，线条绕了几圈，又往上扬起。',
    art: 'mum',
    color: '#f9e19c'
  },
  {
    name: '驻马店',
    formula: { material: '蝴蝶兰', note: '柔和浪漫', hue: '淡粉' },
    symbol: '梁祝化蝶',
    story:
      '把梁祝的故事藏进一对蝶翼，用蝴蝶兰呼应化蝶的传说。粉色流苏随身轻摆，牌上的蝶也跟着飞了起来。',
    art: 'butterfly',
    color: '#ffcad6'
  },
  {
    name: '南阳',
    formula: { material: '艾草', note: '清苦温润', hue: '草绿' },
    symbol: '艾草',
    story: '沿着一道叶脉，把艾叶的锯齿和弯折细细描出来。南阳款取艾草的清苦与草绿色。',
    art: 'mugwort',
    color: '#cadfc9'
  },
  {
    name: '信阳',
    formula: { material: '毛尖茶', note: '茶香弥漫', hue: '茶绿' },
    symbol: '毛尖茶',
    story: '从鸡公山想到一杯毛尖，信阳的香方选用茶叶，让一抹茶绿留在牌面上。',
    color: '#c3dfba'
  },
  {
    name: '安阳',
    formula: { material: '薄荷', note: '清凉醒神', hue: '浅绿' },
    symbol: '甲骨文',
    story: '从殷墟的甲骨刻辞取材，想象刀刻的转折落在香泥上，配一缕清凉的薄荷香。',
    color: '#cde4cd'
  },
  {
    name: '焦作',
    formula: { material: '怀山药、怀地黄', note: '甘甜醇厚', hue: '土黄' },
    symbol: '云台山',
    story: '山崖的峭直与太极拳的圆转，一刚一柔。怀山药和怀地黄为这座城添了一抹土黄。',
    color: '#edd19c'
  },
  {
    name: '许昌',
    symbol: '钧瓷',
    story: '从一件钧瓷的弧线开始，沿着器口看到足底，想一想釉色和器形，哪一样最让你记住许昌？',
    color: '#c5d7e7'
  },
  {
    name: '新乡',
    symbol: '太行山',
    story: '把太行山远近相叠的轮廓压进方寸之间。山脊转折处，留一道空隙给山谷。',
    color: '#bed8d1'
  },
  {
    name: '濮阳',
    symbol: '中华龙乡',
    story: '龙身的起伏与杂技演员腾跃时的弧线，可以在同一枚香牌上相遇。',
    color: '#f8c8ac'
  },
  {
    name: '鹤壁',
    symbol: '淇河',
    story: '从淇河的一道水纹出发，顺着河岸的弯曲，把朝歌的故事带到眼前。',
    color: '#c0dcd6'
  },
  {
    name: '漯河',
    symbol: '许慎',
    story: '想起许慎，便想起汉字。一笔一画之间，哪一个字最能代表你记忆里的漯河？',
    color: '#efdcb2'
  },
  {
    name: '商丘',
    symbol: '燧皇陵',
    story: '用跃动的火苗记住燧人取火的传说。把火光收进掌心，想象一枚暖色的香牌。',
    color: '#efb899'
  },
  {
    name: '周口',
    symbol: '伏羲',
    story: '从伏羲到老子，周口有许多古老的故事。若只留几笔，你会选哪一个故事刻在牌面？',
    color: '#dfd1b9'
  },
  {
    name: '济源',
    symbol: '王屋山',
    story: '一座王屋山，一只装满碎石的箩筐。愚公移山的故事，从这两样东西就能讲起。',
    color: '#bfdbcb'
  },
  {
    name: '平顶山',
    symbol: '汝瓷',
    story: '把尧山的轮廓放在汝瓷的天青色里，看山脊的曲线怎样与瓷器的口沿相接。',
    color: '#b9deda'
  },
  {
    name: '三门峡',
    symbol: '天鹅湖',
    story: '用天鹅颈项的弧线衬着函谷关的城墙，在一柔一刚之间记住三门峡。',
    color: '#c2d6e4'
  }
]

export const craft = [
  ['研粉', '将处理好的香材研成细粉，颗粒越匀，细小的纹路就越容易显出来。'],
  ['和泥', '香粉和植物粘粉拌匀，加水揉合成能压出纹样的香泥。'],
  ['压模', '将香泥按入模具，压实翅尖与花瓣的边角，再轻轻脱模。'],
  ['晾干', '让刚脱模的香牌自然晾干，待形状稳定后再装挂绳和流苏。']
]
