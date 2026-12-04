# 开发笔记

给接手的人看的。都是具体做法和踩过的坑，不是规范。

## 一次页面请求是怎么走的

以首页为例：

```
pages/culture/index.vue
  onShow → cityStore.init() → load()
    load() 调 services/culture.ts 的 getHome
      culture.ts：USE_MOCK ? mock.getHome() : http.get(...)
        mock.ts 读 demo-data.ts，加延迟后返回
        （接后端后走 http.ts → uni.request → 解响应包）
  结果写进 ref，模板按 loading / error / 空 / 有数据 四个分支渲染
```

页面里没有业务规则，规则在 store 和 service 里。加功能时先想清楚该放哪一层。

## 加一个页面

1. 主包页面放 `src/pages/`，详情类页面放 `src/pages-sub/`（分包，见 pages.json 的 `subPackages`）；
2. `src/pages.json` 里加一条（`navigationStyle: "custom"`，因为所有页面都自绘导航栏）；
3. 要出现在底部导航里，改 `components/common/s-tabbar.vue` 的 `tabs` 数组（`path` 要和 pages.json 对齐）。

不做底部导航的页面用 `uni.navigateTo` 进，头部直接用 `components/common/page-header.vue`，它已经处理了状态栏高度和"栈里没上一页就退回文化首页"。

## 加一条内容

- 现在：`src/services/demo-data.ts` 里加一条 article 对象。**注意这个文件是自动生成的**，改完下次跑同步脚本会被覆盖。真要长期加，改后端的 `api/src/data/seed.ts` 然后重新同步。
- 接后端后：直接往数据库里加，前端不用动。

文章对象里几个容易漏的字段：

- `cityId: null` 表示省级通用内容，任何城市都能看到；
- `illo` 只能是那 6 个插画名之一；
- `tone` 只能是 `clay / celadon / ochre / plum / paper`，对应样式里的 `.tone-xxx`。

## 加一个图标

1. `tools/make-assets.mjs` 的 `ICONS` 里加一条，值是 24×24 viewBox 下的 path；
2. 跑 `node tools/make-assets.mjs` 和 `powershell -File tools/render.ps1`；
3. 页面里 `<SIcon name="新名字" :size="20" />`。

选中态需要另出一份 clay 色的，在 `for (const name of ['home','city','ask','me'])` 那一行加上新名字。

## 踩过的坑

**`<style scoped>` 必须写 `lang="scss"`。**
忘了写的话，SCSS 的变量和 `r()` 函数不会被编译，编译产物里会直接出现 `r(14)`、`$clay` 这种无效 CSS。浏览器不报错，只是所有尺寸和颜色失效，页面看起来"没样式"。这个坑排查了半天。

**`scroll-view scroll-x` 里的子元素会被压扁。**
文字会变成竖排。子元素要加 `flex: none; white-space: nowrap;`。

**小程序的 WXML 不支持内联 `<svg>`。**
所以图标和插画都是 PNG。别想着直接照搬 Web 版的 SVG 组件。

**`getSystemInfoSync` 是同步接口，只在启动时调一次。**
`stores/app.ts` 里缓存在 `system` 对象上，页面直接取 `app.system.statusBarHeight`，不要在模板里反复调。

**页面滚动和 `scroll-view` 不要打架。**
首页、城市页、我的页用页面级滚动（什么都不用包）；问答页的对话区用 `scroll-view`，因为输入框要固定住。

**H5 端截图验证时窗口宽度要 750。**
小程序按 750rpx = 屏幕宽度排版，H5 端 rpx 换算成 rem，视口 750 时刚好 1rpx = 1px。用别的宽度截图，看到的比例是错的（会被误判成样式出问题）。

## 本地验证顺序

1. `npm run build:mp-weixin` 能过 —— 说明语法和组件引用没问题；
2. `npm run dev:mp-weixin` + 开发者工具 —— 看真机布局；
3. 没有开发者工具时，用 `npm run build:h5` 起个静态服务看 —— 能看布局和交互，但字体和原生组件会有差异。

第 3 条只能验证"大概对"，字体、tabBar、键盘弹起这些必须上真机看。
