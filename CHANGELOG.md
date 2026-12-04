# 变更记录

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
