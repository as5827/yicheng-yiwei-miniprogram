# 变更记录

## 0.5.0 — 未发布

按已定产品决策收窄社交边界：不做站内陌生人社交，用户关系只保留互相通过申请的好友与群聊。本阶段只做文字消息。

### 删除

- 香友会帖子广场 `pages/community/forum`、发帖页 `pages-sub/community/compose`、帖子详情 `pages-sub/community/post`
- 数据层 `services/community.ts`、`mock-community.ts`、`demo-community.ts`（帖子 / 评论 / 点赞 / 收藏）
- 类型 `Post`、`PostWithState`、`PostInput`、`PostComment`、`InteractionKind`、`InteractionRecord`
- `pages.json` 中上述三条路由
- 我的页「香友会」入口与首页「香友会」特色卡片（含失去引用的 `.feat*` 样式），好友与群聊统一从底部「社群」tab 进入

### 新增

- 演示身份：`services/demo-users.ts`、`mock-session.ts`。本机存六个账号（主账号白龙吟 + 五位香友），设置页可切换身份，切换即换视角；好友、申请、会话、已读位置都按身份分区
- 好友体系：按香友编号精确查找 `pages-sub/friend/search`，申请与审批 `pages-sub/friend/requests`（好友列表、收到的、我发出的三个 tab）；数据层 `services/friend.ts`、`mock-friend.ts`、`demo-friends.ts`
- 会话与消息数据层：单聊群聊共用 `rooms`，单聊 roomId 由双方 userId 排序生成，消息按 `seq` 排序分页，未读数用 `lastSeq - lastReadSeq` 现算；数据层 `services/chat.ts`、`mock-chat.ts`、`demo-chat.ts`
- 会话页 `pages-sub/chat/room`：文字消息、上滑加载更早 30 条、`sending` / `failed` 发送态与长按重发、进入即标已读
- 群聊：建群 `pages-sub/chat/group-create`（好友多选，至少 2 人）、成员与邀请 `pages-sub/chat/members`、退群
- 社群页改为好友与群聊会话列表：未读角标、长按标为已读、右下角「发起群聊 / 加香友」

### 变更

- 社群页副标题「消息与答疑」改为「香友与答疑」
- 问答记录不再出现在社群页，统一走「问牌牌」入口与既有 `pages-sub/ai/history`
- 收藏与浏览记录只保留文章维度，不再有帖子收藏与点赞
- 演示数据存储前缀统一为 `demo:v2:`，播种标记带版本；旧三账号种子自动失效，扩到六账号后会强制重播
- 种子好友扩到 5 人（与主账号互为好友），会话种子为两条单聊 + 四人群「香牌纹样考」+ 三人群「安阳香事」，覆盖有角标与无角标两种状态
- 好友申请与好友关系自动对齐：双方已是好友的未处理申请一律记为已通过，不再出现「已是好友还在等待中」
- 会话已读加固：进入 / 回到 / 离开会话页各推一次已读，返回社群列表再补一次，避免小程序页面时序漏写导致角标不清零
- 版本号 0.4.0 → 0.5.0，界面文案与 `package-lock.json` 同步

### 界面与体验（2026-12-17）

- 降低红色视觉权重：我的页用户卡改 `$paper-3` 浅底 + `$line` 描边，「退出」改透明描边；单聊 / 群聊 / AI 会话中自己的消息气泡改 `$clay-soft` + `$ink` + 淡描边，并收紧气泡内边距、行高改 1.6；首页通栏深红条改浅底 `$paper-2` + `$line`；城市页进入按钮改浅底描边
- 十八城卡片去彩：`.window::after` 加米色遮罩洗淡底彩，卡片间距改 `r(10)`；「更多 / 全图鉴」卡加淡回纹格底；手艺小记卡、问答检索范围条改用 `$paper-4`，全项目不再使用 `$celadon` 系做底
- 页头与留白：删除全局 `.head::after` 装饰红线；我的 / 社群 / 城市页副标题下第一块内容统一 `r(18)`；`$gap-block` 改为 `r(14)`；社群页底部留白 `r(120)`，未读角标从文字行尾挪到头像右上角
- 社群页：移除顶部「问牌牌」入口卡片（保留底部问牌牌 tab），页头标题与底部导航统一为「香友」，副标题改「好友与群聊」
- 公共头像组件：新增 `components/common/s-avatar.vue`（文字印章头像，支持 `char / tone / size / shape`，未传 `tone` 时按字符哈希取色板），替换社群、我的、聊天会话、群成员、好友申请与搜索页的内联印章头像
- 编辑资料：新增 `pages-sub/user/profile`，支持照片头像（选照片 / 用印章）、昵称（2–10 字校验、失焦回退）、印字候选、5 种印色、只读香友编号；保存写入 `stores/app.ts` 当前用户字段与本机 `profile:v1` 缓存；我的页用户卡增加「编辑」入口并改从 store 读取昵称与印章头像，群成员页自己的头像同步读取 store
- 设置页：移除「账号」整块（头像 / 香友编号 / 退出登录），保留「演示：切换身份」等其余区块
- 关于页：新增 `pages-sub/about/index`，以 `$paper` 长纸排版呈现缘起、一牌一码、一城一香、已能用的功能、计划中的功能与团队介绍；十八城城市名读取自 `services/atlas`，底部提供「返回发现」按钮；我的页「关于一城一味」列表行跳转该页并去掉右侧版本号，页脚只保留内容范围说明
- 修复首页季节类名使用中文导致的样式不生效 / WXSS 编译失败：`season` 变量与 `.season-*` 选择器改为英文，中文展示另用 `seasonLabel`

### 验证

- `npm run type-check` 通过
- `npm run build:mp-weixin` 通过，产物可导入微信开发者工具
- 全局搜索 `香友会 / forum / compose / post / PostWithState / InteractionKind` 无业务代码命中（CHANGELOG 历史条目除外）

## 0.4.0 — 2026-12-14

按《小程序风险分析与优化方案》调整产品结构，补齐香友会与香牌两条线。仍是纯前端 Demo（`USE_MOCK = true`），数据落在本机存储，未接后端。

### 新增

- 香友会帖子广场 `pages/community/forum`：帖子流（作者印章、城市、标签、插画、摘要），点赞 / 评论 / 收藏，右下角发帖入口
- 发帖页 `pages-sub/community/compose`：标题、正文、标签（香事 / 见闻 / 提问），城市取当前浏览城市、作者取当前身份
- 帖子详情 `pages-sub/community/post`：正文按 `\n\n` 分段、点赞 / 收藏、评论列表与底部评论框
- 香牌体系：
  - `pages-sub/plaque/list` 我的香牌：多枚绑定、解绑确认、空态引导
  - `pages-sub/plaque/bind` 绑定：UID 手输、扫码、没有实物时「选城市体验」演示兜底
  - `pages-sub/plaque/detail` 香牌详情：牌面、香型香韵、养护、批次、解锁清单、按城市提问
- 社群页改为消息列表 `pages/community/index`：顶部问牌牌功能入口 + 会话列表
- 牌牌团队官方会话 `pages-sub/ai/team`：通知列表、快捷入口、可留言并自动回执
- 数据层：`services/community.ts`、`mock-community.ts`、`demo-community.ts`（帖子 / 评论 / 互动，多用户共享）；`services/plaque.ts`、`mock-plaque.ts`、`demo-plaques.ts`
- 我的页展示香友编号 `YC-xxxxxx`，新增「我的香牌」「香友会」入口
- 图标：`community`、`like`、`comment`（ink / clay）

### 变更

- 底部导航第三项恢复「社群」，指向消息列表；问牌牌改为从社群页进入的二级页，不再占用 tab
- 首页新增「香友会」特色卡片，指向帖子广场
- 问牌牌页支持 `?cityId=`，从香牌详情进入时自动切换检索城市
- 版本号 0.3.0 → 0.4.0，界面文案与 `package-lock.json` 同步
- 社群 Demo 存储键升级为 `:v2`，避免读到旧版帖子 id 对不上的评论数据

### 删除

- 站内「微信群入口」卡片与群助手微信号（香友会改为站内帖子广场）
- 旧版管理员端页面与 `services/community` 里的管理接口（如需审核再单独补）

### 验证

- `npm run type-check` 通过
- `npm run build:mp-weixin` 通过，产物可直接导入微信开发者工具
- H5 实测：社群消息列表、牌牌团队留言与回执、香友会发帖 / 点赞 / 评论、香牌绑定 / 解绑 / 解绑后详情、香牌跳问答的城市联动
- 未测：微信真机、支付宝端

### 已知限制

- 无后端；帖子、评论、点赞、香牌绑定都存本机 Demo 存储，换设备不同步
- 牌牌团队只做自动回执，没有真实人工客服通道
- 香牌权益里的「语音讲解」未实现（缺 TTS / 音频资源）

## 0.3.0 — 2026-12-04

按《一城一味_河南文化小程序技术方案_V1.0》4.1 重排前端结构，补齐一期页面。纯前端版本，数据仍走 mock（`USE_MOCK = true`），未接后端。

### 新增

- 主包页面：`pages/culture`（文化首页）、`pages/city/select`（选择城市）、`pages/ai`（问牌牌）、`pages/user`（我的）
- 分包 `pages-sub`：内容详情、景点详情、路线详情、问答历史、设置、收藏、浏览记录
- 组件按域分层：`components/common`（含 `page-header`）、`components/culture`、`components/city`、`components/ai`
- 服务层按业务域拆分：`services/culture.ts`、`city.ts`、`ai.ts`、`user.ts`、`config.ts`、`error.ts`
- 平台适配层：`platform/storage|auth|location|share|media`
- 设计令牌与全局样式：`styles/tokens.scss`、`styles/components.scss`、`styles/global.scss`
- 工程约定文件：`.nvmrc`、`.gitattributes`、`.editorconfig`、`.prettierrc.json`、`.prettierignore`

### 变更

- 首页从 `pages/index` 迁到 `pages/culture`，改用 `getHome` 一次聚合统计 / 分类 / 列表
- 城市页改为「简介 + 景点 + 路线」，城市切换独立成 `pages/city/select`
- 「我的」页的收藏、浏览记录改为独立页面，不再用底部弹层
- AI 会话状态从 store 收进页面，历史会话通过 storage 键 `ai:active-session` 传递
- `USE_MOCK` 与 `BASE_URL` 收口到 `services/config.ts`
- 修复 `uni.scss` 相对路径在子目录页面解析失败的问题（改为 `@/styles/tokens.scss`）
- 版本号由 0.2.0 改为 0.3.0，与界面文案一致

### 删除

- 旧页面 `pages/index`、`pages/article`、`pages/ask`、`pages/me`
- 旧组件 `components/s-*.vue`（迁到 `components/common/`，`s-sheet` 因不再使用而移除）
- `stores/ask.ts`、`services/api.ts`、`utils/system.ts`

### 工程

- Node 统一到 22.x（`.nvmrc` + `package.json` 的 `engines`）
- 安装 `vue-tsc`，`npm run type-check` 可用；修复 2 处 strict 报错
- 安装 `prettier`，新增 `npm run format`
- 行尾统一 LF（`.gitattributes`）

### 验证

- `npm run type-check` 通过
- `npm run build:mp-weixin`、`npm run build:h5` 通过
- H5 实测：文化首页、城市、选城、问答（含依据卡片）、我的、内容详情（收藏）
- 未测：微信开发者工具真机、支付宝端

### 已知限制

- 无后端，收藏 / 浏览 / 会话存在本机 storage
- 登录只有游客态，H5 没有平台登录能力
- 定位在 H5 不可用，选城页的「系统推荐」只在定位成功后出现
- 未引入 ESLint；PR 暂无 CI 检查

### 本次合并数据

- 67 个文件变更，+5050 / −2383（新增 41、修改 13、重命名 6、删除 7）
- 功能提交 `dd565d8`，工程约定提交 `16cd094`，合并提交 `d4667a8`（PR #1）
