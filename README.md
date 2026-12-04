# 一城一味 · 河南地域文化小程序

只讲河南的城市文化导览小程序。uni-app（Vue 3 + TypeScript）一套代码，可编译到微信小程序、支付宝小程序和 H5。

图片见 `docs/preview-mp.png`（六屏总览）。

## 跑起来

环境固定为 **Node 22.x + npm 10+**：`.nvmrc` 写的是 `22`，`package.json` 的 `engines` 会把其他大版本拦下来。本机没有 nvm 的话，装一个再 `nvm use` / `fnm use`，别两个人各跑一个 Node 大版本——uni-app 的编译产物会不一致。

```bash
npm ci                              # 首次拉代码：严格按 package-lock 安装
npm run dev:mp-weixin               # 产物在 dist/dev/mp-weixin
```

`.npmrc` 已放宽 peer 校验（uni-app 的 vue 版本和 pinia 的声明有冲突），这个文件跟着仓库走，不要本地改。

然后用微信开发者工具"导入项目"，目录选 `dist/dev/mp-weixin`，AppID 填你自己的（或选测试号）。

想看界面但不想开开发者工具：

```bash
npm run dev:h5                      # 浏览器打开 http://localhost:5173
```

生产构建用 `npm run build:mp-weixin`，产物在 `dist/build/mp-weixin`。

提交前跑这两条，两条都过再推：

```bash
npm run type-check                  # vue-tsc，strict 模式
npm run format                      # prettier 按 .prettierrc.json 统一格式
```

## 目录

```
src/
├─ pages.json              路由与页面配置（5 个主包页面 + 7 个分包页面，全部自绘导航栏）
├─ manifest.json           appid、目标端配置。微信的 appid 留空，填自己的
├─ main.ts                 入口：挂 Pinia、挂 App
├─ App.vue                 全局样式（编译成 app.wxss）+ 启动时恢复登录态与城市上下文
├─ uni.scss                只转发设计令牌。组件里不 import 也能用
│
├─ pages/                  主包：四个 tab 页 + 选城页
│  ├─ culture/index.vue    文化：统计 / 分类筛选 / 今日一味 / 城中事 / 定位提示
│  ├─ city/index.vue       城市导览：城市简介 / 景点 / 路线 / 出口
│  ├─ city/select.vue      选城：定位状态 / 推荐城市 / 城市列表
│  ├─ ai/index.vue         问牌牌：对话、依据卡片、反馈、历史入口
│  └─ user/index.vue       我的：身份卡、三个数字、各列表入口
│
├─ pages-sub/              分包（root = pages-sub），详情类页面都在这里
│  ├─ culture/detail.vue   文化内容详情：封面、正文、引文、提示、收藏、分享
│  ├─ city/attraction.vue  景点详情：正文、地址与开放时间、提示
│  ├─ city/route.vue       路线详情：时间轴、路上注意
│  ├─ ai/history.vue       问答历史：会话列表、点开回填、删除
│  ├─ user/settings.vue    设置：城市偏好、账号、清除记录、关于
│  ├─ user/collections.vue 我的收藏
│  └─ user/history.vue     浏览记录
│
├─ components/
│  ├─ common/              跨业务域复用：s-icon / s-tabbar / s-skeleton / s-empty / s-error / page-header
│  ├─ culture/             culture-card（feature / row 两形态）、category-tabs
│  ├─ city/                city-card、attraction-card、route-card
│  └─ ai/                  chat-bubble、source-reference
│
├─ stores/
│  ├─ app.ts               设备信息、平台、分享能力、登录态
│  ├─ city.ts              城市上下文，四字段 + 四条规则，改之前先看文件头
│  └─ user.ts              游客身份、收藏 id 集合、浏览记录
│
├─ services/
│  ├─ config.ts            ← USE_MOCK 总开关与 BASE_URL，只改这一处
│  ├─ culture.ts           文化内容接口
│  ├─ city.ts              城市 / 景点 / 路线 / 定位解析接口
│  ├─ ai.ts                问答与会话接口
│  ├─ user.ts              用户、收藏、浏览记录接口
│  ├─ mock.ts              Demo 数据实现，含 150~400ms 延迟和业务错误码
│  ├─ http.ts              真后端封装（uni.request + 响应包 + ApiError），现在没用上
│  ├─ types.ts             接口类型，接后端后建议改由 Swagger 生成
│  ├─ types-extra.ts       统一响应包和业务码表
│  └─ demo-data.ts         示例内容，自动生成，别手改
│
├─ platform/               平台能力适配：storage / auth / location / share / media
├─ styles/                 tokens.scss（设计令牌）、components.scss（全局类）、global.scss
├─ utils/                  error.ts（业务码兜底）、toast.ts（提示统一入口）
│
└─ static/
   ├─ icons/               31 张图标 PNG（96×96，透明底）
   └─ illos/               6 张插画 PNG（240×240，透明底）
```

`tools/` 放构建辅助脚本，不参与小程序打包，见下面"改设计资源"。

## 换真后端：只动两处

1. `src/services/config.ts` 里把 `BASE_URL` 换成你的网关地址；
2. 同一个文件里把 `USE_MOCK` 改成 `false`。

`services/*.ts` 里每个方法都写了对应用户真实接口的写法，比如：

```ts
export const getCulture = USE_MOCK
  ? mock.getCulture                                    // 现在的本地数据
  : (id) => http.get<Article>(`/cultures/${id}`)        // 接后端后走这条
```

改完之后 `mock.ts`、`demo-data.ts`、`demo-extra.ts` 就可以删了。页面和 store 一行都不用改。

微信小程序调后端还要去公众平台配 `request 合法域名`，本地调试可以在开发者工具里勾"不校验合法域名"。

## 城市上下文：为什么要存四个字段

只用一个 `currentCity` 会出现这种问题：用户在郑州定位，手动切到驻马店，刷新一下又跳回郑州。

所以 `stores/city.ts` 存四个：

| 字段 | 含义 |
|---|---|
| `locationCityId` | 定位识别到的城市 |
| `recommendedCityId` | 系统推荐的城市 |
| `currentCityId` | 用户当前正在看的城市 |
| `selectionSource` | 当前城市怎么来的：`location` / `manual` / `default` |

四条规则：

1. 定位成功只更新 `location` 和 `recommended`，不动 `current`；
2. 只有 `selectionSource === 'default'` 时，定位结果才顺带写进 `current`；
3. 手动选城只改 `current`，来源置 `manual`；
4. 只有用户点"回到定位城市"，才把 `recommended` 写回 `current`。

页面上的"当前城市来源：手动选择"和"回到定位城市"就是这套字段的产物。改这块逻辑前先看一眼文件头，四条规则写在注释里。

## 问答的三种状态

`services/mock.ts` 的 `chat()` 返回 `state` 字段，页面按它渲染不同的气泡：

| state | 含义 | 界面表现 |
|---|---|---|
| `ok` | 资料命中，正常作答 | 白色气泡 + 「依据 N 条」来源卡片 |
| `low` | 检索不到相关资料 | 米色气泡，直说资料里没有 |
| `offscope` | 问题超出河南范围 | 米色气泡，说明边界，不做跨省对比 |

后两种**不是错误**，不要用 toast 或红色提示。这是产品的核心主张：答不了就说答不了。

限流（`42901`）和网络异常才走 toast，因为它们是真失败。

## 改设计资源

图标和插画都是项目自绘的线稿（SVG），但小程序不支持内联 `<svg>`，所以导出成 PNG 用。

```bash
node tools/make-assets.mjs          # 从 SVG 线稿生成待渲染的 html
powershell -File tools/render.ps1   # 用本机 Edge 截成透明底 PNG，写进 src/static
```

- 加图标：在 `tools/make-assets.mjs` 的 `ICONS` 里加一条 path，重跑上面两条命令。
- 改颜色：脚本里 `INK2` / `CLAY` / `#ffffff` 三个常量。
- 图标命名规则 `名字--颜色.png`，`components/common/s-icon.vue` 按 `name` + `active` 拼路径。

## 和 Web 版的三个差异

1. **字体**：Web 版用 Noto Serif SC 做标题，小程序没法用本地字体文件，只能用系统字体。现在是 `Songti SC`（iOS 有）→ `serif` 兜底。安卓上标题会变成无衬线，观感有差异。要统一得做字体子集化再从 CDN 加载（`wx.loadFontFace` + 域名白名单），这事还没做。
2. **底部导航**：没用原生 tabBar，因为设计要顶部那根短横线。代价是切页用 `reLaunch`，会重进页面。要换原生 tabBar 的话，`s-tabbar.vue` 文件头写了怎么改。
3. **封面的斜纹底**：Web 版是 SVG pattern，这里降级成渐变，效果接近但不是同一套。

另外 `backdrop-filter`（毛玻璃）在小程序上不可靠，设计里凡是半透明的地方都换成了实色。

## 还没做

按优先级排的，括号里是大概量级：

- [ ] 搜索页（首页现在没有搜索入口）（半天）
- [ ] 登录（`services/http.ts` 里已经预留了 `x-guest-id`，换成 `Authorization` 即可）（一天，要后端起）
- [ ] 字体子集化，统一标题衬线（一天，要 CDN）
- [ ] 分享卡片 / 转发回调（`onShareAppMessage`，半天）
- [ ] 骨架屏动画（现在只有静态灰块，怕掉帧）（两小时）
- [ ] 支付宝端真机验证（代码能编译，没实测过）（一天）

## 协作约定

- **分支**：`master` 保持可编译，谁都不直接往上推；个人改动走 `feat/xxx`，做完自己看一眼再提 PR 合并。
- **行尾**：`.gitattributes` 已锁定 LF，Windows 上也不要改 `core.autocrlf`，否则又是整文件 diff。
- **提交信息**：一句话说清做了什么，能带上前缀更好，例如 `feat(ask): 支持从链接直接提问`、`fix(city): 手动选城后刷新不再跳回定位城市`。
- **注释**：只写"为什么"，不写"是什么"。`// 设置标题` 这种就别写了；`// 定位不改 current，否则会覆盖用户的手动选择` 这种要写。
- **改动前看文件头**：`stores/city.ts`、`services/config.ts`、`components/common/s-tabbar.vue` 三个文件头写了设计取舍，改之前先读一眼。
- **不要动的**：`src/services/demo-data.ts`（自动生成）、`src/static/`（由脚本生成）。
- **样式**：尺寸一律用 `r(数字)`（设计稿 390px 宽，内部换算成 rpx），不要直接写 px。

## 开发笔记

接手时先看 [docs/dev-notes.md](docs/dev-notes.md)：一次请求怎么走、怎么加页面 / 内容 / 图标，以及几个容易踩的坑（比如 `<style>` 忘了写 `lang="scss"` 会让整片样式失效）。

## 数据

`src/services/demo-data.ts` 里的示例内容是为这个 Demo 写的说明性文字，只用了可公开核对的常识性表述。正式上线前需要按内容审核流程重写一遍。

## 许可

MIT
