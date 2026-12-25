# 一城一味 · 后端服务（独立）

河南地域文化小程序「一城一味」的配套后端。接口契约对齐小程序 `src/services/`，
但 **目前和前端完全隔离**：没有改前端任何文件，没有把 `USE_MOCK` 关掉，也没有配置请求域名。

- 技术栈：NestJS 11 + TypeScript + better-sqlite3（当前内嵌 SQLite）+ Swagger
- 统一响应包：`{ code, message, data, traceId }`
- 业务码：`0` 成功、`40101` 未登录、`40301` 无权限、`40401` 不存在、`42201` 参数/业务校验、`42901` 限流、`50001` 服务异常、`50301` 依赖不可用
- 接口文档：启动后打开 `http://127.0.0.1:3001/docs`

## 跑起来

要求 Node **22.12+**（仓库前端锁定 22.x，后端包同样兼容 22 / 24）。

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

启动后：

- 健康检查：`http://127.0.0.1:3001/api/v1/health`
- Swagger：`http://127.0.0.1:3001/docs`
- 数据库文件：`server/data/ycyw.sqlite`（已在 `.gitignore` 里）

不用开两个终端也可以直接构建后启动：

```powershell
npm run build
npm start
```

跑接口测试：

```powershell
npm test          # 22 条 e2e 契约测试
npm run typecheck
```

## 与前端服务函数的对应关系

所有路径都在 `/api/v1` 下，前端 `http.ts` 里的 `BASE_URL` 配到这一层即可。
下表左侧是前端 `src/services/*.ts` 里的方法。

| 前端方法                                                   | 后端接口                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| `getHome(cityId)`                                          | `GET /home?cityId=`                                                       |
| `getCategories()`                                          | `GET /categories`                                                         |
| `getCultures(q)`                                           | `GET /cultures?page=&pageSize=&cityId=&categoryId=&keyword=`              |
| `getCulture(id)`                                           | `GET /cultures/:id`                                                       |
| `getOverview(cityId)`                                      | `GET /overview?cityId=`                                                   |
| `getCities()`                                              | `GET /cities`                                                             |
| `getCity(id)`                                              | `GET /cities/:id`                                                         |
| `getAttractions(cityId)`                                   | `GET /cities/:id/attractions`                                             |
| `getAttraction(id)`                                        | `GET /attractions/:id`                                                    |
| `getRoutes(cityId)`                                        | `GET /cities/:id/routes`                                                  |
| `getRoute(id)`                                             | `GET /routes/:id`                                                         |
| `resolveCity(payload)`                                     | `POST /location/resolve-city`                                             |
| `chat(input)`                                              | `POST /ai/chat`                                                           |
| `listConversations()`                                      | `GET /ai/conversations`                                                   |
| `getConversation(id)`                                      | `GET /ai/conversations/:id`（不存在时 `data: null`，不报 404）            |
| `saveConversation(session)`                                | `POST /ai/conversations`                                                  |
| `deleteConversation(id)`                                   | `DELETE /ai/conversations/:id`                                            |
| `submitFeedback(key, rating)`                              | `POST /ai/feedback`                                                       |
| `getMe()` / `updateMe(patch)`                              | `GET /users/me`、`PATCH /users/me`                                        |
| `listCollections()` / `toggleCollection`                   | `GET /collections`、`POST /collections`、`DELETE /collections/:articleId` |
| `listHistory()` / `recordView`                             | `GET /users/me/history`、`POST /users/me/history`                         |
| `clearUserRecords()`                                       | `DELETE /users/me/history`（同时清收藏、浏览记录、问答历史、AI 反馈）     |
| `setCityPreference(pref)`                                  | `POST /user/city-preference`（前端就是单数 `user`，保持一致）             |
| `listPlaques()` / `listCatalog()`                          | `GET /plaques`、`GET /plaques/catalog`                                    |
| `getPlaque(uid)` / `bindPlaque(uid)` / `unbindPlaque(uid)` | `GET /plaques/:uid`、`POST /plaques`、`DELETE /plaques/:uid`              |
| `searchBySerial(serial)`                                   | `GET /friends/search?serial=`                                             |
| `listFriends()`                                            | `GET /friends`                                                            |
| `listRequests()`                                           | `GET /friends/requests`                                                   |
| `sendRequest(serial, note)`                                | `POST /friends/requests`                                                  |
| `handleRequest(id, accept)`                                | `POST /friends/requests/:id`                                              |
| `removeFriend(id)`                                         | `DELETE /friends/:id`                                                     |
| `listRooms()` / `getRoom(id)`                              | `GET /rooms`、`GET /rooms/:id`（非成员返回 `null`）                       |
| `listMessages(roomId, beforeSeq, size)`                    | `GET /rooms/:roomId/messages`                                             |
| `sendMessage(roomId, text)`                                | `POST /rooms/:roomId/messages`                                            |
| `markRead(roomId, seq)`                                    | `POST /rooms/:roomId/read`                                                |
| `openSingleRoom(friendId)`                                 | `POST /rooms/single`                                                      |
| `createGroup(name, memberIds)`                             | `POST /rooms/group`                                                       |
| `inviteToGroup(roomId, memberIds)`                         | `POST /rooms/:roomId/members`                                             |
| `leaveGroup(roomId)`                                       | `DELETE /rooms/:roomId/members/me`                                        |
| `listMembers(roomId)`                                      | `GET /rooms/:roomId/members`                                              |

额外提供了前端后续登录要用的接口：

| 接口               | 说明                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------- |
| `POST /auth/login` | `{ platform: 'weixin' \| 'alipay' \| 'dev', code, nickname? }`，返回 `{ token, user }` |
| `GET /health`      | 服务与数据库健康检查                                                                   |

## 身份与登录

后端提供两种身份来源，`AuthGuard` 二选一解析：

1. `Authorization: Bearer <token>`：登录后使用。JWT 有效期默认 30 天。
2. `x-guest-id: <设备 ID>`：游客态使用。前端 `http.ts` 现在每次请求都会带，值就是 `platform/auth.ts` 的设备 ID。

规则：

- 第一次见到某台设备的 `x-guest-id` 时，自动建一条游客用户；香友编号用和前端相同的 `userSerial()` 算法计算。
- 已注册账号的 ID 不能拿来当 `x-guest-id` 冒充（直接 401）。
- 游客首次登录时，会把这条游客用户升级为正式账号：`id` 不变，收藏、浏览记录、香牌、好友和群聊都保留。
- `platform=dev` 只在非生产环境开放，`code` 传演示用户 ID（如 `u_100000`）或香友编号（如 `YC-100000`）。方便本地体验好友 / 群聊种子数据。
- 微信登录需要配置 `WECHAT_APPID` / `WECHAT_SECRET`，服务端用 `jscode2session` 换 openid。支付宝登录暂未接入，会返回 `50301` 并提示先用游客身份。
- 生产环境必须配置 `JWT_SECRET`，否则启动直接报错；演示登录自动关闭。

国内联调时如果前端本地还留着 Demo 的 `demo_...` 假 token，需要先清一次本地登录态，
不然 `Authorization` 会被当成无效 JWT 返回 401。这是后续接前端时才需要做的事，现在没动前端。

## 问牌牌（AI）

默认 `AI_PROVIDER=local`，走内置检索，规则与前端 `services/mock.ts` 保持一致：

- 先按城市过滤（省级通用 + 当前城市）；
- 按关键词命中打分，取前两条；
- 返回 `state: 'ok' | 'low' | 'offscope'`，后两种仍是 `code: 0`；
- `ok` 必带 `sources`，`low` / `offscope` 没有出处就不给答案；
- 单用户 60 秒最多 5 次提问，超过返回 `42901`。

配置 `AI_PROVIDER=dify` + `DIFY_API_KEY` 后改走 Dify 的 `/chat-messages`。
Dify 返回的 `metadata.retriever_resources` 会映射成 `sources`；没有检索到知识库片段时按 `low` 处理，
请求失败会自动降级到本地检索，不影响接口可用性。Dify 的 `conversation_id` 目前没有服务端映射，
每次问答按独立问题走，后续要连续对话时再加映射表。

## 数据与数据库

- 当前数据库是 `better-sqlite3` 文件库（默认 `server/data/ycyw.sqlite`），零外部服务，方便演示和测试。
- 首次启动会读取 `server/seed/*.json` 写入种子数据：14 篇文章、6 个景点、2 条路线、5 枚香牌、
  6 个演示账号、种子好友 / 申请 / 4 个会话，以及 9 条 AI 知识片段、3 条香牌知识和 13 个超范围关键词。
- 种子内容和前端 `src/services/demo-*.ts` 的 ID、字段保持一致，但后端运行时不会读取前端文件，
  两边各自独立打包。
- 清空演示库（下次启动重新播种）：

  ```powershell
  Remove-Item server\data\ycyw.sqlite* -Force
  ```

- 以后换成 PostgreSQL / MySQL 时，入口是 `src/database/database.service.ts` 与 `src/database/schema.ts`；
  业务模块只依赖 `get / all / run / transaction` 四个方法。这一步属于「后续接数据库」，现在没有做。

当前内容只启用了 **郑州、驻马店** 两座城，和前端 Demo 一致；`src/pages-sub/city/atlas` 里的
18 城图鉴仍是前端静态数据，后端暂未提供对应接口。

## 计划书里还没落到当前前端的部分

以下能力在《项目计划书》里有，但目前小程序前端没有对应页面 / service，所以后端没有提前造接口：

- AI 非遗制香配方、AI 视觉符号生成、个性化推荐与 C2M 定制；
- 商城 / 订单 / 支付、AR 展示、智能客服、文化社区公开广场；
- 香牌 NFC 深链跳转（当前只有 UID 查牌、扫码 / 手输绑定接口可用）；
- 18 城完整内容与香牌目录；
- 头像文件上传（当前 `PATCH /users/me` 只按前端现有契约保存字符串，正式上线需要单独的上传接口）。

等前端补上这些页面后，再按同样方式加接口，不需要改现有接口。

## 后续把前端接上时（现在不要做）

按仓库现有约定，前端和后端先用目录隔离，联调时再单独提交：

1. 前端 `src/services/config.ts`：`BASE_URL` 改为后端网关，`USE_MOCK` 改成 `false`；
2. 清掉本地 Demo 登录态，或把 `platform/auth.ts` 的 `login()` 改成调用 `POST /auth/login`；
3. 小程序公众平台配置 request 合法域名；
4. 把 SQLite 换成正式数据库（见上）。

在此之前，前端继续 `USE_MOCK = true`、继续走本地 mock，后端只单独运行和测试。
