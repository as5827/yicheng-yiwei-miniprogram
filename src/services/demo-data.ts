/**
 * 自动生成，不要手改。
 * 来源：ycyw/api/src/data/seed.ts
 * 重新生成：node tools/sync-demo-data.mjs <seed.ts 路径>
 *
 * 这是 Demo 用的只读数据；接真后端之后本文件可以删除。
 */

/**
 * 演示用「数据库」。真实项目里这一层在 PostgreSQL，前端只通过 services 拿数据。
 * 内容为项目自写的说明性文字，只使用可公开核对的常识性表述。
 */

export type IlloName = 'vessel' | 'mask' | 'mountain' | 'gate' | 'tower' | 'grain'
export type Tone = 'clay' | 'celadon' | 'ochre' | 'plum' | 'paper'

export interface Category {
  id: string
  name: string
}

export interface Article {
  id: string
  title: string
  tag: string
  categoryId: string
  cityId: number | null // null = 省级通用
  excerpt: string
  body: string[]
  quote?: { text: string; from: string }
  tips?: string[]
  source: string
  reviewedAt: string
  minutes: number
  illo: IlloName
  tone: Tone
  mark: string
  publishedAt: string
  collections: number
}

export interface Attraction {
  id: string
  cityId: number
  name: string
  brief: string
  area: string
  suggest: string
  order: number
  illo: IlloName
  tone: Tone
}

export interface RouteStop {
  time: string
  name: string
  note: string
}

export interface CityRoute {
  id: string
  cityId: number
  title: string
  duration: string
  stops: RouteStop[]
}

export interface City {
  id: number
  name: string
  subtitle: string
  intro: string
  tags: string[]
  center: { lat: number; lng: number }
  enabled: boolean
}

/** 知识库片段：cityId 为空表示河南省级通用知识 */
export interface KnowledgeChunk {
  id: string
  docId: string
  title: string
  source: string
  cityId: number | null
  keywords: string[]
  content: string
}

export const categories: Category[] = [
  { id: 'gudu', name: '看古都' },
  { id: 'xiqu', name: '听戏曲' },
  { id: 'taoci', name: '赏陶瓷' },
  { id: 'minju', name: '访民居' },
  { id: 'yinshi', name: '尝饮食' },
  { id: 'feiyi', name: '识非遗' }
]

export const cities: City[] = [
  {
    id: 1,
    name: '郑州',
    subtitle: '天地之中，商都遗韵',
    intro:
      '黄河出峡谷后在这里铺开，商代早期的都邑、嵩山的塔与书院、近代的铁路枢纽，叠在同一片土地上。郑州的文化，是层层压在一起的时间。',
    tags: ['商代都城', '嵩山世界遗产', '二七纪念塔'],
    center: { lat: 34.7466, lng: 113.6253 },
    enabled: true
  },
  {
    id: 2,
    name: '驻马店',
    subtitle: '天中之地，汝水之南',
    intro:
      '古称汝南，因地处“天下之中”而有天中之名。嵖岈山的花岗岩、汝河的渡口、南海禅寺的钟声，构成一座不算喧闹的豫南城。',
    tags: ['嵖岈山', '汝南古城', '南海禅寺'],
    center: { lat: 33.0114, lng: 114.0225 },
    enabled: true
  }
]

export const attractions: Attraction[] = [
  {
    id: 'a1',
    cityId: 1,
    name: '河南博物院',
    brief: '从贾湖骨笛到莲鹤方壶，一部按时间排列的中原通史。',
    area: '金水区',
    suggest: '建议 3 小时',
    order: 1,
    illo: 'vessel',
    tone: 'celadon'
  },
  {
    id: 'a2',
    cityId: 1,
    name: '郑州商代都城遗址',
    brief: '三千六百年前的夯土城墙仍立在地面上，走到墙根才知厚度。',
    area: '管城区',
    suggest: '建议 1.5 小时',
    order: 2,
    illo: 'gate',
    tone: 'ochre'
  },
  {
    id: 'a3',
    cityId: 1,
    name: '嵩山 · 少林寺',
    brief: '“天地之中”历史建筑群的核心区，塔林与初祖庵值得单独留时间。',
    area: '登封市',
    suggest: '建议 1 天',
    order: 3,
    illo: 'mountain',
    tone: 'clay'
  },
  {
    id: 'b1',
    cityId: 2,
    name: '嵖岈山',
    brief: '花岗岩球状风化的典型地貌，石峰层叠，路径迂回。',
    area: '遂平县',
    suggest: '建议 1 天',
    order: 1,
    illo: 'mountain',
    tone: 'celadon'
  },
  {
    id: 'b2',
    cityId: 2,
    name: '南海禅寺',
    brief: '汝南城东的大型寺院，殿宇沿中轴展开，适合安静地走。',
    area: '汝南县',
    suggest: '建议 2 小时',
    order: 2,
    illo: 'gate',
    tone: 'ochre'
  },
  {
    id: 'b3',
    cityId: 2,
    name: '汝南古城 · 天中山',
    brief: '一方小丘，因“天中”之说得名，周边还留着旧城的街巷尺度。',
    area: '汝南县',
    suggest: '建议 1.5 小时',
    order: 3,
    illo: 'tower',
    tone: 'plum'
  }
]

export const routes: CityRoute[] = [
  {
    id: 'r1',
    cityId: 1,
    title: '半日可走：一条中轴线',
    duration: '约 4 小时 · 步行 + 地铁 2 站',
    stops: [
      { time: '09:00', name: '河南博物院', note: '先看二层的中原古代文明展，重点在莲鹤方壶。' },
      { time: '11:30', name: '商代都城遗址', note: '东大街一侧的城墙断面，能看到夯土层。' },
      { time: '14:00', name: '二七纪念塔', note: '登塔俯瞰老城，塔下的德化街适合收尾。' }
    ]
  },
  {
    id: 'r2',
    cityId: 2,
    title: '一日可走：山水与城',
    duration: '约 7 小时 · 建议自驾',
    stops: [
      { time: '08:30', name: '嵖岈山', note: '上午上山，避开正午的暴晒。' },
      { time: '13:00', name: '汝南古城', note: '老城吃一碗胡辣汤配水煎包。' },
      { time: '15:30', name: '南海禅寺', note: '傍晚殿宇背光，适合慢慢看。' }
    ]
  }
]

export const articles: Article[] = [
  {
    id: 'opera-ban',
    title: '二八板：豫剧的骨与肉',
    tag: '戏曲 · 豫剧',
    categoryId: 'xiqu',
    cityId: null,
    excerpt: '一段唱腔的骨架，决定了整出戏怎么呼吸。二八板为什么能被反复用，答案在节奏里。',
    body: [
      '二八板是豫剧最常用的板式之一，速度中等，上下句结构规整。它不像散板那样自由，也不像流水板那样一路赶下去，而是给唱词留出了交代清楚的空间，所以在叙事段落里出现得最多。',
      '板式并不只是快慢的区别。同一段唱词放进二八板，演员可以在一句里做两三次停顿，把语气压下去再提起来；换成流水板，停顿被压缩，情绪只能往前推。老观众听一句就知道接下来会往哪儿走，靠的正是这种结构上的熟悉。',
      '在实际演出里，二八板很少原样从头用到尾。前段往往慢起，进人物情绪后转快，末句再撤下来收住，中间的转换由鼓师用板眼提示。乐队、演员、观众之间的默契，建立在这套可以预期的框架上。'
    ],
    quote: { text: '唱腔的结构感，本质上是给情绪划定的路线。', from: '《豫剧板式概述》，河南博物院专题资料' },
    tips: ['听到一句唱词里有明显的停顿与拖腔，多半是二八板。', '想分辨板式，先跟着鼓点打拍子，再看唱词落在板还是眼上。'],
    source: '河南博物院 · 豫剧专题资料',
    reviewedAt: '2026-11-12 审核通过',
    minutes: 6,
    illo: 'mask',
    tone: 'clay',
    mark: '戏',
    publishedAt: '2026-11-12',
    collections: 234
  },
  {
    id: 'ru-kiln',
    title: '汝瓷天青：七十二道工序里的一抹蓝',
    tag: '陶瓷 · 汝州',
    categoryId: 'taoci',
    cityId: null,
    excerpt: '北宋晚期二十余年间的烧造，留下一句“雨过天青云破处”的形容。',
    body: [
      '汝窑是宋代五大名窑之一，窑址在今河南汝州一带。它烧造的时间不长，传世器物数量有限，天青釉因此成了后世反复追摹的对象。',
      '“七十二道工序”是后人对制瓷流程的概括，不是精确数字。选料、练泥、拉坯、修坯、素烧、施釉、装匣、烧成，每一道都可能让前面的功夫白费。釉色的稳定尤其依赖窑内气氛，同一窑不同位置出的颜色都可能不同。'
    ],
    quote: { text: '天青不是一种颜料，是一个温度区间里偶然的平衡。', from: '《汝窑釉色研究综述》' },
    source: '河南省文物局 · 陶瓷专题',
    reviewedAt: '2026-11-10 审核通过',
    minutes: 8,
    illo: 'vessel',
    tone: 'celadon',
    mark: '瓷',
    publishedAt: '2026-11-10',
    collections: 186
  },
  {
    id: 'city-wall',
    title: '在郑州商城遗址，摸到三千六百年前的墙',
    tag: '古都 · 郑州',
    categoryId: 'gudu',
    cityId: 1,
    excerpt: '城墙还在，只是被街道切开。夯土的分层是它自己的年轮。',
    body: [
      '郑州商城是商代早期的都邑，城墙周长约七公里，距今约三千六百年。今天它并没有被整体围起来保护，而是被城市道路切成几段，散在居民区中间。',
      '东大街一侧保留了一段断面，能直接看到夯土的分层。夯一层、歇一段，再夯一层，土层之间的界线比任何说明牌都直观。站在墙根下，高度反而没那么重要，厚度才是。'
    ],
    tips: ['城墙断面在户外，建议避开正午，侧光时分层最清楚。'],
    source: '郑州市文物局 · 商城遗址',
    reviewedAt: '2026-11-08 审核通过',
    minutes: 5,
    illo: 'gate',
    tone: 'ochre',
    mark: '城',
    publishedAt: '2026-11-08',
    collections: 97
  },
  {
    id: 'museum',
    title: '河南博物院的一件“不许出国”的壶',
    tag: '古都 · 郑州',
    categoryId: 'gudu',
    cityId: 1,
    excerpt: '莲鹤方壶上的那朵莲与那只鹤，是春秋时期审美转向的物证。',
    body: [
      '莲鹤方壶出土于新郑，属春秋时期。壶身布满蟠螭纹，顶部却是一朵双层莲瓣，中间立着一只展翅的鹤。庄重的器形与轻盈的顶饰放在一起，构成了某种断裂感。',
      '这种断裂感常被解读为礼制松动、审美转向的信号。不必急着接受这个结论，但站在展柜前，它确实是先撞进眼睛里的东西。'
    ],
    source: '河南博物院 · 院藏精品',
    reviewedAt: '2026-11-06 审核通过',
    minutes: 4,
    illo: 'vessel',
    tone: 'plum',
    mark: '壶',
    publishedAt: '2026-11-06',
    collections: 312
  },
  {
    id: 'erqi',
    title: '二七塔：一座为纪念而建的塔',
    tag: '古都 · 郑州',
    categoryId: 'gudu',
    cityId: 1,
    excerpt: '双塔并联的造型在国内不多见，登塔能看到老城的肌理。',
    body: [
      '二七纪念塔建于 1971 年，纪念 1923 年京汉铁路工人大罢工。双塔并联的造型在国内不多见，塔身十四层，登到顶可以俯瞰德化街一带的老城。',
      '它不是一个“古迹”，而是现代城市的纪念性建筑。看它的方式也不太一样：不必考据年代，而是看它怎么被城市包住——今天的塔几乎被商圈的楼围在中间。'
    ],
    source: '郑州市文物局 · 近现代建筑',
    reviewedAt: '2026-11-05 审核通过',
    minutes: 3,
    illo: 'tower',
    tone: 'clay',
    mark: '塔',
    publishedAt: '2026-11-05',
    collections: 68
  },
  {
    id: 'shaolin',
    title: '少林功夫：从寺院仪轨到世界名片',
    tag: '非遗 · 登封',
    categoryId: 'feiyi',
    cityId: 1,
    excerpt: '塔林里的石塔记录着历代住持，功夫的谱系写在另一套系统里。',
    body: [
      '少林功夫在 2006 年被列入国家级非物质文化遗产名录。它的内容不只是拳法，还包括器械、对练、功法与一套师徒传承的规矩。',
      '塔林现存唐至清代的砖石墓塔两百余座，是研究寺院沿革的重要实物。功夫的谱系没有这么直观的载体，多靠谱诀与口传，这也是它更容易走样的原因。'
    ],
    source: '河南省非物质文化遗产保护中心',
    reviewedAt: '2026-11-04 审核通过',
    minutes: 6,
    illo: 'mountain',
    tone: 'celadon',
    mark: '武',
    publishedAt: '2026-11-04',
    collections: 205
  },
  {
    id: 'hui-mian',
    title: '一碗烩面的时间账',
    tag: '饮食 · 郑州',
    categoryId: 'yinshi',
    cityId: 1,
    excerpt: '面要醒、汤要吊，一碗面的等待其实是在等两件事同时到位。',
    body: [
      '烩面的关键是汤。羊骨与羊肉长时间熬煮，汤色乳白，味道厚而不膻；面则要提前和好、抹油、醒足，拉的时候才有韧性。',
      '端上桌之前，面在汤里只煮很短的时间，靠的是前面的功夫。所以“等一碗面”多半不是在等煮，而是在等汤和面都到了状态。'
    ],
    source: '河南省餐饮与饭店行业协会',
    reviewedAt: '2026-11-03 审核通过',
    minutes: 4,
    illo: 'grain',
    tone: 'ochre',
    mark: '面',
    publishedAt: '2026-11-03',
    collections: 154
  },
  {
    id: 'hulatang',
    title: '胡辣汤：早上一碗，辣得克制',
    tag: '饮食 · 河南',
    categoryId: 'yinshi',
    cityId: null,
    excerpt: '胡椒的辣和辣椒的辣不是一回事，河南的早晨靠前者醒过来。',
    body: [
      '胡辣汤的辣主要来自胡椒，而不是辣椒。汤体用面粉勾芡，配牛肉、面筋、木耳、黄花菜，讲究的是稠而不糊、辣而不燥。',
      '各地做法差别不小，周口、漯河、开封都有自己的版本。争论哪家正宗没有意义，但“早上配水煎包”这个组合，全省基本一致。'
    ],
    source: '河南省餐饮与饭店行业协会',
    reviewedAt: '2026-11-02 审核通过',
    minutes: 4,
    illo: 'grain',
    tone: 'plum',
    mark: '汤',
    publishedAt: '2026-11-02',
    collections: 121
  },
  {
    id: 'dikengyuan',
    title: '地坑院：把院子挖到地下',
    tag: '民居 · 陕州',
    categoryId: 'minju',
    cityId: null,
    excerpt: '“见树不见村，进村不见房”，说的是院子里那棵树比屋顶先露出来。',
    body: [
      '地坑院分布在豫西黄土台塬一带，做法是在平地上向下挖一个方形大坑，再沿坑壁掏出一孔孔窑洞。院心留出渗水井，入口是一条斜坡甬道。',
      '这种形式与黄土的直立性有关：土体能立住，才挖得成。保暖好、造价低，是对当地材料与气候的直接回应。'
    ],
    source: '河南省文物建筑保护研究院',
    reviewedAt: '2026-11-01 审核通过',
    minutes: 7,
    illo: 'gate',
    tone: 'ochre',
    mark: '院',
    publishedAt: '2026-11-01',
    collections: 89
  },
  {
    id: 'chaya',
    title: '嵖岈山：石头是怎么一层层“长”出来的',
    tag: '古都 · 驻马店',
    categoryId: 'gudu',
    cityId: 2,
    excerpt: '花岗岩的球状风化，把整座山磨成了摞起来的圆石。',
    body: [
      '嵖岈山属花岗岩地貌，最直观的特征是球状风化：岩体沿节理层层剥落，棱角被磨圆，最后堆成一颗颗巨石。',
      '走在山谷里会发现路径总在石头缝里绕。这不是设计得巧，而是只能这么走——石与石之间的缝隙是天然通道。'
    ],
    source: '驻马店市文化广电和旅游局',
    reviewedAt: '2026-10-30 审核通过',
    minutes: 5,
    illo: 'mountain',
    tone: 'celadon',
    mark: '山',
    publishedAt: '2026-10-30',
    collections: 76
  },
  {
    id: 'tianzhong',
    title: '天中山：一方小丘为什么叫“天下之中”',
    tag: '古都 · 驻马店',
    categoryId: 'gudu',
    cityId: 2,
    excerpt: '名字比山体大得多。它的分量来自古代对“中”的想象。',
    body: [
      '天中山在汝南城北，高不过数丈。它的名气来自“天中”之说——古人以此地为天下之中，于是小丘有了大名。',
      '颜真卿曾在此写下“天中山”三字，碑刻存世。看这类地方，看的不是山，是古人如何用命名给地理排次序。'
    ],
    source: '汝南县地方志办公室',
    reviewedAt: '2026-10-29 审核通过',
    minutes: 4,
    illo: 'tower',
    tone: 'plum',
    mark: '中',
    publishedAt: '2026-10-29',
    collections: 42
  },
  {
    id: 'nanhai',
    title: '南海禅寺：一条中轴上的秩序',
    tag: '民居 · 驻马店',
    categoryId: 'minju',
    cityId: 2,
    excerpt: '殿宇沿中轴依次抬升，走进去的节奏是被建筑安排好的。',
    body: [
      '南海禅寺在汝南城东，寺院规模较大，殿宇沿一条中轴展开，前后依次抬升。人在其中行走，视野被不断收窄再打开。',
      '看传统建筑的中轴，重点不在“对称”，而在于它如何安排你的视线与脚步：门、院、殿、台，每一段都在控制你看到什么。'
    ],
    source: '驻马店市文化广电和旅游局',
    reviewedAt: '2026-10-28 审核通过',
    minutes: 4,
    illo: 'gate',
    tone: 'celadon',
    mark: '寺',
    publishedAt: '2026-10-28',
    collections: 58
  },
  {
    id: 'nianhua',
    title: '朱仙镇木版年画：一套版的颜色次序',
    tag: '非遗 · 开封',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '先印墨线，再依次压红、黄、绿、紫，套色的顺序决定了画面的呼吸。',
    body: [
      '朱仙镇木版年画用木版分色套印：先印墨线定轮廓，再依次套色。颜色不多，但次序不能乱，前一道没干透，后一道就压不实。',
      '它的线条粗、色块大，远看轮廓很清楚，近看能看出套印的错位。这种“不精确”反而成了识别特征。'
    ],
    source: '河南省非物质文化遗产保护中心',
    reviewedAt: '2026-10-27 审核通过',
    minutes: 7,
    illo: 'grain',
    tone: 'clay',
    mark: '印',
    publishedAt: '2026-10-27',
    collections: 143
  },
  {
    id: 'majie',
    title: '马街书会：一年一次的露天说唱',
    tag: '非遗 · 宝丰',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '正月十三，麦田里挤满说书人，听众站着听，听完给钱。',
    body: [
      '马街书会在宝丰县马街村，每年正月十三举行。说书人来自各地，在麦田里支起摊子，坠子、大鼓、评书各说各的，互不干扰。',
      '它的组织方式很朴素：没有舞台，没有票，听的人围着站，觉得好就往里放钱。这种“以艺会友、以书会友”的传统延续了几百年。'
    ],
    source: '河南省非物质文化遗产保护中心',
    reviewedAt: '2026-10-26 审核通过',
    minutes: 6,
    illo: 'mask',
    tone: 'ochre',
    mark: '书',
    publishedAt: '2026-10-26',
    collections: 66
  }
]

export const knowledge: KnowledgeChunk[] = [
  {
    id: 'k1',
    docId: 'd1',
    title: '豫剧板式概述',
    source: '河南博物院 · 专题资料',
    cityId: null,
    keywords: ['豫剧', '二八板', '流水板', '慢板', '板式', '唱腔'],
    content:
      '二八板是豫剧的主要板式之一，速度中等偏慢，上下句结构规整，长于叙述。与散板、流水板、慢板共同构成豫剧唱腔的基本骨架。二八板在一句唱词中可容纳两次以上停顿，适合交代来龙去脉；流水板节奏更紧，适合推进情绪。'
  },
  {
    id: 'k2',
    docId: 'd2',
    title: '河南非物质文化遗产名录（豫剧）',
    source: '河南省文化和旅游厅',
    cityId: null,
    keywords: ['豫剧', '非遗', '名录', '传承'],
    content:
      '豫剧于 2006 年列入第一批国家级非物质文化遗产名录，流布区域以河南为中心，兼及周边省份。其唱腔以板式变化体为主，伴奏分文场与武场。'
  },
  {
    id: 'k3',
    docId: 'd3',
    title: '汝窑与天青釉',
    source: '河南省文物局 · 陶瓷专题',
    cityId: null,
    keywords: ['汝瓷', '汝窑', '天青', '陶瓷', '釉', '五大名窑'],
    content:
      '汝窑为宋代五大名窑之一，窑址在今河南汝州一带，烧造时间集中于北宋晚期，传世器物数量有限。天青釉的呈色依赖窑内气氛与温度，同一窑不同位置也可能出现差异。'
  },
  {
    id: 'k4',
    docId: 'd4',
    title: '郑州商城遗址概况',
    source: '郑州市文物局',
    cityId: 1,
    keywords: ['郑州', '商城', '遗址', '城墙', '夯土', '商代'],
    content:
      '郑州商城为商代早期都邑，城墙周长约七公里，距今约三千六百年。城墙为夯土版筑，现存段落被城市道路分隔，东大街一侧保留有可观察夯土分层的断面。'
  },
  {
    id: 'k5',
    docId: 'd5',
    title: '嵩山“天地之中”历史建筑群',
    source: '郑州市文物局 · 世界遗产',
    cityId: 1,
    keywords: ['嵩山', '少林', '天地之中', '世界遗产', '塔林', '登封'],
    content:
      '登封“天地之中”历史建筑群于 2010 年列入世界遗产名录，包含少林寺常住院、塔林、初祖庵、中岳庙、嵩阳书院等 8 处 11 项建筑。塔林现存唐至清代砖石墓塔两百余座。'
  },
  {
    id: 'k6',
    docId: 'd6',
    title: '嵖岈山花岗岩地貌',
    source: '驻马店市文化广电和旅游局',
    cityId: 2,
    keywords: ['嵖岈山', '驻马店', '花岗岩', '地貌', '遂平', '石'],
    content:
      '嵖岈山位于遂平县境内，属花岗岩球状风化地貌。岩体沿节理层层剥落、棱角磨圆，形成叠置的巨石景观，山谷通道多沿岩石缝隙发育。'
  },
  {
    id: 'k7',
    docId: 'd7',
    title: '汝南“天中”之说',
    source: '汝南县地方志办公室',
    cityId: 2,
    keywords: ['驻马店', '汝南', '天中', '天中山', '颜真卿'],
    content:
      '汝南古称天中，因古人以此为天下之中而得名。城北天中山高约数丈，颜真卿曾在此题写“天中山”三字，碑刻存世。'
  },
  {
    id: 'k8',
    docId: 'd8',
    title: '朱仙镇木版年画工艺',
    source: '河南省非物质文化遗产保护中心',
    cityId: null,
    keywords: ['年画', '朱仙镇', '木版', '套色', '非遗', '开封'],
    content:
      '朱仙镇木版年画采用木版分色套印：先印墨线定轮廓，再依次套印红、黄、绿、紫等色。线条粗犷、色块饱满，套印的轻微错位是其识别特征之一。'
  },
  {
    id: 'k9',
    docId: 'd9',
    title: '地坑院营造方式',
    source: '河南省文物建筑保护研究院',
    cityId: null,
    keywords: ['地坑院', '民居', '窑洞', '陕州', '黄土'],
    content:
      '地坑院分布于豫西黄土台塬，做法是在平地向下开挖方形院落，再沿坑壁掏挖窑洞，院心设渗水井，出入口为斜坡甬道。其可行性依赖黄土的直立性。'
  }
]

/** 明显超出河南范围的问法：用于演示“拒绝跨省作答” */
export const offScopeKeywords = [
  '江南',
  '苏州',
  '杭州',
  '徽州',
  '安徽',
  '陕西',
  '山西',
  '山东',
  '北京',
  '故宫',
  '兵马俑',
  '西湖',
  '平遥'
]
