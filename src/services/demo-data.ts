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
  },
  {
    id: 3,
    name: '洛阳',
    subtitle: '牡丹倾城，一城富贵',
    intro:
      '十三朝古都，牡丹名扬天下。龙门石窟、白马寺与城南的牡丹园，把一千多年的叠压收在同一座城里。',
    tags: ['牡丹', '龙门石窟', '白马寺'],
    center: { lat: 34.6197, lng: 112.454 },
    enabled: true
  },
  {
    id: 4,
    name: '开封',
    subtitle: '汴京秋深，菊黄满城',
    intro:
      '北宋东京城所在，地下叠着六座城。大相国寺、清明上河园与秋天的菊展，记下这座城的市井与雅致。',
    tags: ['菊花', '清明上河园', '大相国寺'],
    center: { lat: 34.7973, lng: 114.3076 },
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
  },
  {
    id: 'c1',
    cityId: 3,
    name: '龙门石窟',
    brief: '伊河两岸崖壁上凿出七百余龛，卢舍那大佛是整条视线的落点。',
    area: '洛龙区',
    suggest: '建议 3 小时',
    order: 1,
    illo: 'mountain',
    tone: 'ochre'
  },
  {
    id: 'c2',
    cityId: 3,
    name: '白马寺',
    brief: '东汉始建的释源祖庭，除了古刹，还有几座异国风格的佛殿。',
    area: '瀍河回族区',
    suggest: '建议 2 小时',
    order: 2,
    illo: 'gate',
    tone: 'celadon'
  },
  {
    id: 'c3',
    cityId: 3,
    name: '王城公园 · 牡丹园',
    brief: '城中心的老牌牡丹园，四月前后姚黄魏紫次第而开。',
    area: '西工区',
    suggest: '建议 1.5 小时',
    order: 3,
    illo: 'grain',
    tone: 'plum'
  },
  {
    id: 'd1',
    cityId: 4,
    name: '清明上河园',
    brief: '照《清明上河图》还原的宋风园囿，街巷瓦舍沿街排开。',
    area: '龙亭区',
    suggest: '建议半天',
    order: 1,
    illo: 'tower',
    tone: 'ochre'
  },
  {
    id: 'd2',
    cityId: 4,
    name: '大相国寺',
    brief: '北宋名寺，山门到大殿之间还留着古寺的从容尺度。',
    area: '鼓楼区',
    suggest: '建议 1.5 小时',
    order: 2,
    illo: 'gate',
    tone: 'celadon'
  },
  {
    id: 'd3',
    cityId: 4,
    name: '开封府',
    brief: '依北宋府衙复建，顺着中轴线看六进院落的布局。',
    area: '鼓楼区',
    suggest: '建议 1.5 小时',
    order: 3,
    illo: 'vessel',
    tone: 'clay'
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
  },
  {
    id: 'r3',
    cityId: 3,
    title: '半日可走：石窟与古刹',
    duration: '约 5 小时 · 公交 + 打车',
    stops: [
      { time: '09:00', name: '龙门石窟', note: '伊河两岸看西山石窟，重点是卢舍那大佛。' },
      { time: '13:30', name: '白马寺', note: '午后东行，看古刹与几座异国佛殿。' },
      { time: '16:00', name: '王城公园', note: '傍晚在牡丹园散步，四月前后看花最盛。' }
    ]
  },
  {
    id: 'r4',
    cityId: 4,
    title: '半日可走：宋都街巷',
    duration: '约 5 小时 · 步行 + 公交 1 站',
    stops: [
      { time: '09:00', name: '清明上河园', note: '先入园走市井街巷，看宋风市井表演。' },
      { time: '13:30', name: '大相国寺', note: '老城往东，看名寺的殿宇与钟鼓楼。' },
      { time: '16:00', name: '开封府', note: '沿中轴线走完府衙，收尾吃一笼灌汤包。' }
    ]
  }
]

export const articles: Article[] = [
  {
    id: 'opera-ban',
    title: '沉香：一块香材的层次从哪来',
    tag: '香材 · 沉香',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '沉、温、甜、凉，一块沉香的气味不是平的，而是几层先后松开。',
    body: [
      '沉香是香树受创后结出的香材，质地密实，入水则沉，因此得这个名字。它的气味不是单一的一种香，凑近先是温润的甜，尾调里透出一点凉，久闻不腻。',
      '看沉香不只讲"香不香"，更多看层次是否清楚、回甘是否干净。合香时它常作主香，把其他香材的气味托住，用量却不用多。'
    ],
    source: '一城一味 · 香材资料',
    reviewedAt: '2026-12-19 审核通过',
    minutes: 5,
    illo: 'vessel',
    tone: 'clay',
    mark: '沉',
    publishedAt: '2026-12-19',
    collections: 86
  },
  {
    id: 'ru-kiln',
    title: '佩兰与藿香：香囊里常见的草木香',
    tag: '香材 · 草木',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '佩兰清透、藿香温厚，都是田间地头认得的草木，香气不冲，适合随身配。',
    body: [
      '佩兰的香气清而透，带一点草叶的凉意；藿香气味温厚，闻起来像晒过的茎叶。这一类草木香在香方里常作辅香，让主香不那么沉，多一层活泼。',
      '草木香材要趁干燥后使用，受潮容易走味。配入香牌时磨得越细，压出来的纹样越清楚，气味也散得更匀。'
    ],
    source: '一城一味 · 香材资料',
    reviewedAt: '2026-12-17 审核通过',
    minutes: 4,
    illo: 'grain',
    tone: 'celadon',
    mark: '草',
    publishedAt: '2026-12-17',
    collections: 72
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
    title: '合香：几种香材为什么要按比例调和',
    tag: '香方 · 合香',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '单一香材各有脾气，按比例和合之后，气味才收得住、留得久。',
    body: [
      '合香不是把喜欢的香材堆在一起。沉香托底，草木香提气，少量辛香点缀层次，哪一样多了都会压住别的味道。香方记的其实是比例，而不只是名单。',
      '新手配香可以先从两三种入手，记清每一种单独的气味，再一点点增减。比"好不好闻"更要紧的，是烧完之后余味干不干净。'
    ],
    tips: ['初次合香先少量试味，确定层次后再压成香牌。', '不同香材的干湿程度不一样，和泥前要保证都已阴干。'],
    source: '一城一味 · 香方资料',
    reviewedAt: '2026-12-16 审核通过',
    minutes: 5,
    illo: 'vessel',
    tone: 'ochre',
    mark: '合',
    publishedAt: '2026-12-16',
    collections: 94
  },
  {
    id: 'dikengyuan',
    title: '从香囊到香佩：挂在身上的一段香气',
    tag: '香文化 · 佩香',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '古人随身带香，先是驱晦避秽，后来慢慢变成了衣饰上的审美。',
    body: [
      '早期佩香多是袋装香末，挂在腰间，取的是祛晦、防虫的实用作用。随着纹样和形制讲究起来，香佩、香牌逐渐成为衣饰的一部分，看的是样子，闻的是气味。',
      '香牌可以看作佩香的一种延续：香粉压成固定形状，穿绳悬挂，比布囊更耐看，也更容易把纹样和寓意留下来。'
    ],
    source: '一城一味 · 香文化资料',
    reviewedAt: '2026-12-15 审核通过',
    minutes: 6,
    illo: 'gate',
    tone: 'plum',
    mark: '佩',
    publishedAt: '2026-12-15',
    collections: 78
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
    title: '香牌纹样：蝶翼与如意各有什么寓意',
    tag: '香牌 · 纹样',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '蝶翼取成双成对，如意取顺遂，纹样不只是好看，也是牌上的祝愿。',
    body: [
      '香牌上的纹样大多有讲究：蝴蝶、并枝常用作成双成对的祝愿，如意、云头取顺遂稳妥，瓜果卷草则寄寓长久。选纹样时，先看想传递哪层意思。',
      '纹样的好坏不只在线条繁简，更要看它和牌面的比例是否协调——边饰太满，中间的主体就显不出来。'
    ],
    source: '一城一味 · 香牌资料',
    reviewedAt: '2026-12-14 审核通过',
    minutes: 5,
    illo: 'mask',
    tone: 'ochre',
    mark: '纹',
    publishedAt: '2026-12-14',
    collections: 103
  },
  {
    id: 'majie',
    title: '隔火熏香：为什么香气要隔着一层',
    tag: '用香 · 熏香',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '直接焚是求烟香，隔火熏是求本味，两种方式出来的气味并不一样。',
    body: [
      '直接把香材点着，烟气明显，香气来得快；隔火熏香是把香放在温热的灰或片上，不直接见火，靠温度慢慢逼出气味，少了烟火气，更接近香材本身的甜润。',
      '熏香讲究控温，温度过高容易焦，过低又不出味。和香牌不同，熏香是在过程里闻香，香牌则是把香气留在一件可以带走的物件上。'
    ],
    source: '一城一味 · 用香资料',
    reviewedAt: '2026-12-13 审核通过',
    minutes: 6,
    illo: 'vessel',
    tone: 'celadon',
    mark: '熏',
    publishedAt: '2026-12-13',
    collections: 67
  },
  {
    id: 'history-incense',
    title: '一炉香的来龙去脉：从祭祀案头到日常衣饰',
    tag: '香文化 · 历史',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '用香不是文人雅事的专利，祭祀、医药、居家与佩饰，香一直嵌在生活的各个层面。',
    body: [
      '中国用香的历史很早。早期香料多用于祭祀与礼仪，秦汉之后与本草、医家合流，香材随丝绸之路不断扩充。到宋明，合香、印香、佩香走入日常，香不再只是仪式，也是案头与衣饰的一部分。',
      '香牌是这条脉络里偏日常的一支：把香粉与植物粘粉和在一起，压入纹样模具，晾干后随身悬挂。它既保留了香材的气味，也把纹样与寓意做成了可以带走的物件。'
    ],
    source: '一城一味 · 香文化资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 6,
    illo: 'vessel',
    tone: 'celadon',
    mark: '香',
    publishedAt: '2026-12-20',
    collections: 98
  },
  {
    id: 'craft-four',
    title: '一撮香粉，怎样压成一枚香牌',
    tag: '制香 · 手艺小记',
    categoryId: 'feiyi',
    cityId: null,
    excerpt: '研粉、和泥、压模、晾干，四步走完，细碎的香材才变成挂在身上的一枚牌。',
    body: [
      '先把处理好的香材研成细粉，颗粒越匀，细小的纹路越容易显出来。再和植物粘粉拌匀，加水揉合成香泥，醒到软硬合适。',
      '香泥按入模具，压实翅尖、花瓣这些边角，脱模时轻一些，避免断裂。最后自然晾干，形状稳定后再穿挂绳、配流苏。'
    ],
    tips: ['香泥偏干就少量添水，偏湿则补一点粘粉，分次调整更稳。', '晾干避开暴晒与潮湿环境，阴干的牌不易变形。'],
    source: '一城一味 · 制香手记',
    reviewedAt: '2026-12-18 审核通过',
    minutes: 5,
    illo: 'grain',
    tone: 'ochre',
    mark: '制',
    publishedAt: '2026-12-18',
    collections: 121
  },

  // ── 香文化历史 ──
  {
    id: 'hist-origin',
    title: '上古用香：从祭祀到日常的第一缕烟',
    tag: '历史 · 先秦',
    categoryId: 'history',
    cityId: null,
    excerpt: '最早的香并不为好闻，而是沟通神灵、洁净身心的仪式。',
    body: [
      '考古发现，早在新石器时代的祭祀活动中，先民就焚烧香草与木材，借烟气向上传达祝祷。香料在那时兼有洁净、驱虫与象征洁净的作用。',
      '这一阶段用香多取身边易得的草木，香气朴素；它奠定了中国用香“通神、清心”的底色，后来慢慢走进居室与衣饰。'
    ],
    source: '一城一味 · 香文化资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'mountain',
    tone: 'celadon',
    mark: '源',
    publishedAt: '2026-12-20',
    collections: 58
  },
  {
    id: 'hist-herb',
    title: '秦汉魏晋：香料与本草合流，文人好焚香',
    tag: '历史 · 秦汉魏晋',
    categoryId: 'history',
    cityId: null,
    excerpt: '香材入药、入方，文人以焚香静室，香事开始带上风雅。',
    body: [
      '秦汉以后，香料随丝绸之路往来，与中医本草体系逐渐合流。沉香、檀香、乳香等名贵香材陆续进入中原，常用香方讲究配伍与香韵。',
      '魏晋时期文人尚清谈，常以焚香静室、读书论道，香气与墨色、书卷气相伴，焚香由此成为士人风雅的一部分。'
    ],
    source: '一城一味 · 香文化资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 5,
    illo: 'tower',
    tone: 'ochre',
    mark: '合',
    publishedAt: '2026-12-20',
    collections: 63
  },
  {
    id: 'hist-daily',
    title: '唐宋以降：香事兴盛，香走入市井日常',
    tag: '历史 · 唐宋明清',
    categoryId: 'history',
    cityId: null,
    excerpt: '从宫廷雅赏到街巷香囊，香牌香方在民间代代传下。',
    body: [
      '唐宋香事尤盛，宫廷与文人间盛行香谱与香方，市井也出现香囊、香坠等随身香物。到明清，香材配伍更贴近日常，花草香、木质香各成流派。',
      '河南耿氏制香一脉相传，以选料、研磨、和合、压模、阴干的老手艺守品质，香牌、香坠是这门手艺最日常的产物，如今列入地方非物质文化遗产。'
    ],
    source: '一城一味 · 香文化资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 5,
    illo: 'gate',
    tone: 'clay',
    mark: '传',
    publishedAt: '2026-12-20',
    collections: 71
  },

  // ── 香方 ──
  {
    id: 'formula-chen',
    title: '沉香方：主香怎么把一炉香托住',
    tag: '香方 · 木质',
    categoryId: 'formula',
    cityId: null,
    excerpt: '沉香温润回甘，常作主香，用量不多，却能把辅香托住。',
    body: [
      '沉香质地密实、香气沉稳，是合香里的主香材。配伍时以沉香定香骨，配少量檀香、草木香调和，层次才清楚、回甘干净。',
      '好的沉香方不追求浓香，而是闻久不腻、前后有层次。香牌沿用这一思路，选沉稳香材作主，随身佩戴气味收敛。'
    ],
    source: '一城一味 · 香方资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'vessel',
    tone: 'clay',
    mark: '沉',
    publishedAt: '2026-12-20',
    collections: 66
  },
  {
    id: 'formula-peony',
    title: '牡丹香方：一层花香，一层温润',
    tag: '香方 · 花香',
    categoryId: 'formula',
    cityId: null,
    excerpt: '牡丹香取花香意象，配木质香材压住浮艳，闻起来丰盈不俗。',
    body: [
      '牡丹香以花香为主调，用牡丹、玫瑰类花香作引子，再合一点木质香材收束，避免花香发飘、发腻。',
      '它的香韵偏丰盈、柔和，做成香牌随身佩戴，近闻是清润的花气，离远一点才显出温润的底香。'
    ],
    source: '一城一味 · 香方资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'mask',
    tone: 'plum',
    mark: '牡',
    publishedAt: '2026-12-20',
    collections: 59
  },
  {
    id: 'formula-chrys',
    title: '菊花香方：清透草木香，秋意淡淡',
    tag: '香方 · 草木',
    categoryId: 'formula',
    cityId: null,
    excerpt: '菊花香清透不冲，草木气里带一点凉，适合随身小物。',
    body: [
      '菊花香以草木清韵为主，配佩兰、藿香这类草木香材，让香气通透、带一点凉意，不与木质香争沉。',
      '它的香韵偏淡、偏轻，香牌里以菊花香入方，闻起来像晒过的草叶，干净爽快，夏天也不觉得闷。'
    ],
    source: '一城一味 · 香方资料',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'grain',
    tone: 'celadon',
    mark: '菊',
    publishedAt: '2026-12-20',
    collections: 55
  },

  // ── 制香科普 ──
  {
    id: 'craft-material',
    title: '选料与研磨：好牌从细粉开始',
    tag: '科普 · 备料',
    categoryId: 'craft',
    cityId: null,
    excerpt: '香材先去杂、烘干，再研得越细，纹路和香气越匀。',
    body: [
      '制香第一步是选料：挑出受潮、走味的香材，干燥后分类。接着研磨，颗粒越细，压进模具后边角越清楚，香气散得也更均匀。',
      '研磨程度直接影响成品。粗粉压出的牌表面易起颗粒，细粉才能压住花瓣、翅尖这类细纹路。'
    ],
    source: '一城一味 · 制香手记',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'grain',
    tone: 'ochre',
    mark: '料',
    publishedAt: '2026-12-20',
    collections: 64
  },
  {
    id: 'craft-mix',
    title: '和合与压模：香泥软硬决定成败',
    tag: '科普 · 成型',
    categoryId: 'craft',
    cityId: null,
    excerpt: '香泥醒到软硬合适，再压实边角，脱模才不断裂。',
    body: [
      '细粉加粘粉拌匀，少量加水揉成香泥，醒到不粘手、不裂口。香泥偏干就少量添水，偏湿则补一点粘粉，分次调整。',
      '压模时把香泥按进模具，翅尖、花瓣这些边角都要压实，脱模轻一点，避免断裂变形。'
    ],
    source: '一城一味 · 制香手记',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'vessel',
    tone: 'celadon',
    mark: '压',
    publishedAt: '2026-12-20',
    collections: 60
  },
  {
    id: 'craft-dry',
    title: '阴干修边与保养：让香牌留得更久',
    tag: '科普 · 养护',
    categoryId: 'craft',
    cityId: null,
    excerpt: '自然阴干、避免暴晒受潮，香牌不易走形走味。',
    body: [
      '脱模后的香牌放在通风阴凉处自然阴干，形状稳定后再穿挂绳、配流苏。暴晒和潮湿都容易让牌开裂、返潮。',
      '日常佩戴后，香牌放在干燥处收纳，远离香水、油烟等重味，避免吸附杂气；定期用软布轻拭即可。'
    ],
    source: '一城一味 · 制香手记',
    reviewedAt: '2026-12-20 审核通过',
    minutes: 4,
    illo: 'mountain',
    tone: 'paper',
    mark: '养',
    publishedAt: '2026-12-20',
    collections: 67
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
