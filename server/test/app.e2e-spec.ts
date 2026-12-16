import type { INestApplication } from '@nestjs/common'
import type { Server } from 'node:http'
import request from 'supertest'
import { createApp } from '../src/app.factory'
import { userSerial } from '../src/common/serial'

const API = '/api/v1'

describe('一城一味后端接口契约（e2e）', () => {
  let app: INestApplication
  let server: Server
  let primaryToken = ''

  const http = () => request(server)

  async function loginDev(code: string, guestId?: string): Promise<string> {
    const req = http().post(`${API}/auth/login`).send({ platform: 'dev', code })
    if (guestId) req.set('x-guest-id', guestId)
    const res = await req.expect(201)
    expect(res.body.code).toBe(0)
    return res.body.data.token as string
  }

  beforeAll(async () => {
    process.env.DB_PATH = ':memory:'
    process.env.JWT_SECRET = 'e2e-test-secret'
    process.env.AI_PROVIDER = 'local'
    process.env.NODE_ENV = 'test'
    app = await createApp()
    await app.init()
    server = app.getHttpServer()
    primaryToken = await loginDev('u_100000')
  })

  afterAll(async () => {
    await app.close()
  })

  /* ------------------------------ 通用 ------------------------------ */

  describe('响应包与错误', () => {
    it('健康检查、统一响应包与 traceId 回写', async () => {
      const res = await http().get(`${API}/health`).set('x-trace-id', 'e2e-trace-1').expect(200)
      expect(res.body).toMatchObject({ code: 0, message: 'ok', traceId: 'e2e-trace-1' })
      expect(res.body.data).toMatchObject({ status: 'ok', db: true })
      expect(res.headers['x-trace-id']).toBe('e2e-trace-1')
    })

    it('不存在的接口返回 40401', async () => {
      const res = await http().get(`${API}/not-exists`).expect(404)
      expect(res.body).toMatchObject({ code: 40401, data: null })
      expect(res.body.message).toBe('接口不存在')
      expect(typeof res.body.traceId).toBe('string')
    })

    it('缺少必填参数返回 42201', async () => {
      const res = await http().get(`${API}/home`).expect(422)
      expect(res.body.code).toBe(42201)
      expect(res.body.data).toBeNull()
    })
  })

  /* ------------------------------ 内容与城市 ------------------------------ */

  describe('内容与城市', () => {
    it('城市、分类、首页聚合', async () => {
      const cities = await http().get(`${API}/cities`).expect(200)
      expect(cities.body.data.map((c: { id: number }) => c.id)).toEqual([1, 2])
      expect(cities.body.data[0]).toMatchObject({ name: '郑州', enabled: true })
      expect(Array.isArray(cities.body.data[0].tags)).toBe(true)

      const categories = await http().get(`${API}/categories`).expect(200)
      expect(categories.body.data).toHaveLength(6)

      const home = await http().get(`${API}/home`).query({ cityId: 1 }).expect(200)
      const data = home.body.data
      expect(data.overview).toEqual({ articles: 11, attractions: 3, routes: 1 })
      expect(data.categories).toHaveLength(6)
      expect(data.featured).not.toBeNull()
      expect(data.list).toMatchObject({ page: 1, pageSize: 20 })
      expect(data.list.total).toBe(11)
      expect(
        data.list.list.every((a: { cityId: number | null }) => a.cityId === null || a.cityId === 1)
      ).toBe(true)
    })

    it('内容列表的过滤、分页与关键词', async () => {
      const city2 = await http()
        .get(`${API}/cultures`)
        .query({ cityId: 2, pageSize: 50 })
        .expect(200)
      expect(
        city2.body.data.list.every(
          (a: { cityId: number | null }) => a.cityId === null || a.cityId === 2
        )
      ).toBe(true)

      const paged = await http().get(`${API}/cultures`).query({ page: 2, pageSize: 5 }).expect(200)
      expect(paged.body.data.page).toBe(2)
      expect(paged.body.data.pageSize).toBe(5)
      expect(paged.body.data.list.length).toBeLessThanOrEqual(5)

      const category = await http().get(`${API}/cultures`).query({ categoryId: 'xiqu' }).expect(200)
      expect(category.body.data.list.length).toBeGreaterThan(0)
      expect(
        category.body.data.list.every((a: { categoryId: string }) => a.categoryId === 'xiqu')
      ).toBe(true)

      const keyword = await http().get(`${API}/cultures`).query({ keyword: '豫剧' }).expect(200)
      expect(keyword.body.data.list.length).toBeGreaterThan(0)

      const detail = await http().get(`${API}/cultures/opera-ban`).expect(200)
      expect(detail.body.data).toMatchObject({
        id: 'opera-ban',
        title: '二八板：豫剧的骨与肉',
        source: '河南博物院 · 豫剧专题资料'
      })
      expect(Array.isArray(detail.body.data.body)).toBe(true)
      expect(detail.body.data.quote).toBeTruthy()
      expect(detail.body.data.tips.length).toBeGreaterThan(0)

      const missing = await http().get(`${API}/cultures/not-there`).expect(404)
      expect(missing.body).toMatchObject({ code: 40401, message: '内容不存在或已下线' })
    })

    it('景点、路线详情与城市计数', async () => {
      const attractions = await http().get(`${API}/cities/1/attractions`).expect(200)
      expect(attractions.body.data.map((a: { id: string }) => a.id)).toEqual(['a1', 'a2', 'a3'])
      const detail = await http().get(`${API}/attractions/a1`).expect(200)
      expect(detail.body.data.address).toBe('郑州市金水区农业路 8 号')
      expect(detail.body.data.intro.length).toBeGreaterThan(0)
      expect(detail.body.data.tips.length).toBeGreaterThan(0)

      const routes = await http().get(`${API}/cities/2/routes`).expect(200)
      expect(routes.body.data).toHaveLength(1)
      const route = await http().get(`${API}/routes/r2`).expect(200)
      expect(route.body.data.intro.length).toBeGreaterThan(0)
      expect(route.body.data.stops).toHaveLength(3)

      const overview = await http().get(`${API}/overview`).query({ cityId: 2 }).expect(200)
      expect(overview.body.data).toMatchObject({ attractions: 3, routes: 1 })
      expect(overview.body.data.articles).toBeGreaterThan(0)

      const missing = await http().get(`${API}/cities/999`).expect(404)
      expect(missing.body.code).toBe(40401)
    })

    it('定位解析：省内命中、省外拒答', async () => {
      const inside = await http()
        .post(`${API}/location/resolve-city`)
        .send({ latitude: 34.7466, longitude: 113.6253, coordType: 'gcj02' })
        .expect(201)
      expect(inside.body.data).toEqual({
        province: '河南省',
        cityId: 1,
        cityName: '郑州',
        resolved: true,
        source: 'location'
      })

      const outside = await http()
        .post(`${API}/location/resolve-city`)
        .send({ latitude: 39.9042, longitude: 116.4074, coordType: 'gcj02' })
        .expect(201)
      expect(outside.body.data).toMatchObject({
        province: '河南省外',
        cityId: null,
        resolved: false
      })

      const invalid = await http()
        .post(`${API}/location/resolve-city`)
        .send({ latitude: 200, longitude: 113, coordType: 'gcj02' })
        .expect(422)
      expect(invalid.body.code).toBe(42201)
    })
  })

  /* ------------------------------ 身份与用户 ------------------------------ */

  describe('身份、登录与用户记录', () => {
    it('游客自动建身份，编号与前端算法一致', async () => {
      const guestId = 'g_auth_test'
      const me = await http().get(`${API}/users/me`).set('x-guest-id', guestId).expect(200)
      expect(me.body.data).toMatchObject({
        id: guestId,
        nickname: '游客',
        isGuest: true,
        serial: userSerial(guestId)
      })

      const patched = await http()
        .patch(`${API}/users/me`)
        .set('x-guest-id', guestId)
        .send({ nickname: '测试香友' })
        .expect(200)
      expect(patched.body.data).toMatchObject({ nickname: '测试香友', isGuest: true })
      expect(patched.body.data.serial).toBe(userSerial(guestId))
    })

    it('无凭证与非法游客标识被拒绝', async () => {
      const noAuth = await http().get(`${API}/users/me`).expect(401)
      expect(noAuth.body.code).toBe(40101)

      const badGuest = await http().get(`${API}/users/me`).set('x-guest-id', 'bad id!').expect(422)
      expect(badGuest.body.code).toBe(42201)

      const badToken = await http()
        .get(`${API}/users/me`)
        .set('Authorization', 'Bearer not-a-token')
        .expect(401)
      expect(badToken.body.code).toBe(40101)
    })

    it('dev 登录、Bearer 访问与游客标识防冒充', async () => {
      const login = await http()
        .post(`${API}/auth/login`)
        .send({ platform: 'dev', code: 'u_100000' })
        .expect(201)
      expect(login.body.data.user).toMatchObject({
        id: 'u_100000',
        nickname: '白龙吟',
        isGuest: false,
        serial: 'YC-100000'
      })
      expect(login.body.data.token.length).toBeGreaterThan(30)

      const me = await http()
        .get(`${API}/users/me`)
        .set('Authorization', `Bearer ${login.body.data.token}`)
        .expect(200)
      expect(me.body.data.isGuest).toBe(false)
      expect(me.body.data.joinedAt).toBeTruthy()

      // 已注册用户 ID 不能当游客 ID 用
      const impersonate = await http()
        .get(`${API}/users/me`)
        .set('x-guest-id', 'u_100000')
        .expect(401)
      expect(impersonate.body.code).toBe(40101)
    })

    it('游客登录升级为正式账号，收藏不丢', async () => {
      const guestId = 'g_upgrade_test'
      await http().get(`${API}/users/me`).set('x-guest-id', guestId).expect(200)
      const before = await http().get(`${API}/users/me`).set('x-guest-id', guestId).expect(200)
      await http()
        .post(`${API}/collections`)
        .set('x-guest-id', guestId)
        .send({ articleId: 'opera-ban' })
        .expect(201)

      const login = await http()
        .post(`${API}/auth/login`)
        .set('x-guest-id', guestId)
        .send({ platform: 'dev', code: 'upgrade-flow-user', nickname: '升级香友' })
        .expect(201)
      expect(login.body.data.user).toMatchObject({
        id: guestId,
        nickname: '升级香友',
        isGuest: false,
        serial: before.body.data.serial
      })
      const token = login.body.data.token as string
      const collections = await http()
        .get(`${API}/collections`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
      expect(collections.body.data.map((a: { id: string }) => a.id)).toEqual(['opera-ban'])

      // 同一个平台身份再次登录，不依赖游客头也能回到同一账号
      const again = await http()
        .post(`${API}/auth/login`)
        .send({ platform: 'dev', code: 'upgrade-flow-user' })
        .expect(201)
      expect(again.body.data.user.id).toBe(guestId)
    })

    it('未配置第三方登录时给 50301，而不是假装成功', async () => {
      const weixin = await http()
        .post(`${API}/auth/login`)
        .send({ platform: 'weixin', code: 'anything' })
        .expect(503)
      expect(weixin.body.code).toBe(50301)

      const alipay = await http()
        .post(`${API}/auth/login`)
        .send({ platform: 'alipay', code: 'anything' })
        .expect(503)
      expect(alipay.body.code).toBe(50301)
    })

    it('收藏、浏览记录、城市偏好与清空记录', async () => {
      const guestId = 'g_records_test'
      const h = { 'x-guest-id': guestId }

      const added = await http()
        .post(`${API}/collections`)
        .set(h)
        .send({ articleId: 'opera-ban' })
        .expect(201)
      expect(added.body.data).toEqual({ collected: true, total: 1 })

      const duplicate = await http()
        .post(`${API}/collections`)
        .set(h)
        .send({ articleId: 'opera-ban' })
        .expect(201)
      expect(duplicate.body.data).toEqual({ collected: true, total: 1 })

      const list = await http().get(`${API}/collections`).set(h).expect(200)
      expect(list.body.data).toHaveLength(1)
      expect(list.body.data[0]).toMatchObject({ id: 'opera-ban', collections: expect.any(Number) })
      expect(list.body.data[0].body).toBeUndefined()

      const removed = await http().delete(`${API}/collections/opera-ban`).set(h).expect(200)
      expect(removed.body.data).toEqual({ collected: false, total: 0 })

      const missingArticle = await http()
        .post(`${API}/collections`)
        .set(h)
        .send({ articleId: 'no-such-article' })
        .expect(404)
      expect(missingArticle.body.code).toBe(40401)

      const view1 = await http()
        .post(`${API}/users/me/history`)
        .set(h)
        .send({ articleId: 'opera-ban' })
        .expect(201)
      expect(view1.body.data).toEqual({ ok: true })
      const view2 = await http()
        .post(`${API}/users/me/history`)
        .set(h)
        .send({ articleId: 'ru-kiln' })
        .expect(201)
      expect(view2.body.data).toEqual({ ok: true })
      const history = await http().get(`${API}/users/me/history`).set(h).expect(200)
      expect(history.body.data.map((x: { id: string }) => x.id)[0]).toBe('ru-kiln')
      expect(history.body.data[0]).toHaveProperty('at')

      const invalidView = await http()
        .post(`${API}/users/me/history`)
        .set(h)
        .send({ articleId: 'no-such-article' })
        .expect(201)
      expect(invalidView.body.data).toEqual({ ok: false })

      const pref = await http()
        .post(`${API}/user/city-preference`)
        .set(h)
        .send({ currentCityId: 2, selectionSource: 'manual' })
        .expect(201)
      expect(pref.body.data).toEqual({ ok: true })
      const badPref = await http()
        .post(`${API}/user/city-preference`)
        .set(h)
        .send({ currentCityId: 999, selectionSource: 'manual' })
        .expect(422)
      expect(badPref.body.code).toBe(42201)

      // 会话也属于「清除本地记录」范围
      await http()
        .post(`${API}/ai/conversations`)
        .set(h)
        .send({
          id: 'record-conv',
          title: '记录里的会话',
          cityId: 1,
          cityName: '郑州',
          updatedAt: new Date().toISOString(),
          messages: []
        })
        .expect(201)
      const cleared = await http().delete(`${API}/users/me/history`).set(h).expect(200)
      expect(cleared.body.data).toEqual({ ok: true })
      const empty = await http().get(`${API}/collections`).set(h).expect(200)
      expect(empty.body.data).toEqual([])
      const emptyHistory = await http().get(`${API}/users/me/history`).set(h).expect(200)
      expect(emptyHistory.body.data).toEqual([])
      const emptyConversations = await http().get(`${API}/ai/conversations`).set(h).expect(200)
      expect(emptyConversations.body.data).toEqual([])
    })
  })

  /* ------------------------------ 问答 ------------------------------ */

  describe('问牌牌（AI 问答）', () => {
    it('命中、资料不足、超范围三种状态都不是错误', async () => {
      const h = { 'x-guest-id': 'g_ai_states' }
      const ok = await http()
        .post(`${API}/ai/chat`)
        .set(h)
        .send({ question: '郑州商城遗址', cityId: 1 })
        .expect(201)
      expect(ok.body.code).toBe(0)
      expect(ok.body.data.state).toBe('ok')
      expect(ok.body.data.sources.length).toBeGreaterThan(0)
      expect(ok.body.data.answer).toContain('按现有资料')
      expect(ok.body.data.debug.hits).toBe(ok.body.data.sources.length)

      const low = await http()
        .post(`${API}/ai/chat`)
        .set(h)
        .send({ question: '今天天气怎么样', cityId: 1 })
        .expect(201)
      expect(low.body.code).toBe(0)
      expect(low.body.data).toMatchObject({ state: 'low', sources: [] })
      expect(low.body.data.answer).toContain('资料里没有收录')

      const off = await http()
        .post(`${API}/ai/chat`)
        .set(h)
        .send({ question: '苏州园林怎么样', cityId: 1 })
        .expect(201)
      expect(off.body.code).toBe(0)
      expect(off.body.data.state).toBe('offscope')
      expect(off.body.data.answer).toContain('苏州')
      expect(off.body.data.answer).toContain('不做跨省对比')
    })

    it('问题校验与单用户限流', async () => {
      const h = { 'x-guest-id': 'g_ai_validation' }
      const empty = await http()
        .post(`${API}/ai/chat`)
        .set(h)
        .send({ question: '   ', cityId: 1 })
        .expect(422)
      expect(empty.body.message).toBe('问题不能为空')

      const long = await http()
        .post(`${API}/ai/chat`)
        .set(h)
        .send({ question: '河'.repeat(201), cityId: 1 })
        .expect(422)
      expect(long.body.message).toBe('问题太长了，尽量控制在 200 字以内')

      const h2 = { 'x-guest-id': 'g_ai_rate' }
      for (let i = 0; i < 5; i += 1) {
        await http()
          .post(`${API}/ai/chat`)
          .set(h2)
          .send({ question: '豫剧', cityId: 1 })
          .expect(201)
      }
      const limited = await http()
        .post(`${API}/ai/chat`)
        .set(h2)
        .send({ question: '豫剧', cityId: 1 })
        .expect(429)
      expect(limited.body).toMatchObject({ code: 42901, message: '提问太快了，歇一下再问' })
    })

    it('会话历史、保存、删除、反馈与 20 条上限', async () => {
      const h = { 'x-guest-id': 'g_conv_test' }
      const saved = await http()
        .post(`${API}/ai/conversations`)
        .set(h)
        .send({
          id: 'conv-1',
          title: '郑州商城',
          cityId: 1,
          cityName: '郑州',
          updatedAt: new Date().toISOString(),
          messages: [
            { key: 'conv-1-u', role: 'user', text: '郑州商城遗址' },
            { key: 'conv-1-a', role: 'ai', text: '答案', state: 'ok', sources: [] }
          ]
        })
        .expect(201)
      expect(saved.body.data.messages).toHaveLength(2)

      const got = await http().get(`${API}/ai/conversations/conv-1`).set(h).expect(200)
      expect(got.body.data.title).toBe('郑州商城')
      const missing = await http().get(`${API}/ai/conversations/nope`).set(h).expect(200)
      expect(missing.body.data).toBeNull()

      const feedback = await http()
        .post(`${API}/ai/feedback`)
        .set(h)
        .send({ messageKey: 'conv-1-a', rating: 'up' })
        .expect(201)
      expect(feedback.body.data).toEqual({ ok: true })
      const badFeedback = await http()
        .post(`${API}/ai/feedback`)
        .set(h)
        .send({ messageKey: 'conv-1-a', rating: 'meh' })
        .expect(422)
      expect(badFeedback.body.code).toBe(42201)

      const removed = await http().delete(`${API}/ai/conversations/conv-1`).set(h).expect(200)
      expect(removed.body.data).toEqual({ ok: true })
      const gone = await http().get(`${API}/ai/conversations/conv-1`).set(h).expect(200)
      expect(gone.body.data).toBeNull()

      const hLimit = { 'x-guest-id': 'g_conv_limit' }
      for (let i = 0; i < 21; i += 1) {
        await http()
          .post(`${API}/ai/conversations`)
          .set(hLimit)
          .send({
            id: `limit-${i}`,
            title: `会话 ${i}`,
            cityId: 1,
            cityName: '郑州',
            updatedAt: new Date(2026, 0, 1, 0, i).toISOString(),
            messages: []
          })
          .expect(201)
      }
      const list = await http().get(`${API}/ai/conversations`).set(hLimit).expect(200)
      expect(list.body.data).toHaveLength(20)
      expect(list.body.data.find((s: { id: string }) => s.id === 'limit-0')).toBeUndefined()
      expect(list.body.data[0].id).toBe('limit-20')
    })
  })

  /* ------------------------------ 香牌 ------------------------------ */

  describe('香牌', () => {
    it('目录、查牌、绑定、重复绑定与解绑', async () => {
      const h = { 'x-guest-id': 'g_plaque_test' }
      const catalog = await http().get(`${API}/plaques/catalog`).set(h).expect(200)
      expect(catalog.body.data).toHaveLength(5)
      expect(catalog.body.data[0]).toMatchObject({ uid: 'HN-ZMD-0003', cityId: 2 })

      const one = await http().get(`${API}/plaques/hn-zz-0001`).set(h).expect(200)
      expect(one.body.data).toMatchObject({ uid: 'HN-ZZ-0001', name: '嵩岳', cityName: '郑州' })

      const bound = await http()
        .post(`${API}/plaques`)
        .set(h)
        .send({ uid: ' hn-zz-0001 ' })
        .expect(201)
      expect(bound.body.data).toMatchObject({ uid: 'HN-ZZ-0001', name: '嵩岳' })
      expect(bound.body.data.boundAt).toBeTruthy()

      const duplicate = await http()
        .post(`${API}/plaques`)
        .set(h)
        .send({ uid: 'HN-ZZ-0001' })
        .expect(422)
      expect(duplicate.body.code).toBe(42201)

      const mine = await http().get(`${API}/plaques`).set(h).expect(200)
      expect(mine.body.data.map((p: { uid: string }) => p.uid)).toEqual(['HN-ZZ-0001'])

      const unknown = await http()
        .post(`${API}/plaques`)
        .set(h)
        .send({ uid: 'HN-XX-9999' })
        .expect(404)
      expect(unknown.body.message).toBe('没查到这块香牌，核对一下牌背上的 UID')

      await http().delete(`${API}/plaques/HN-ZZ-0001`).set(h).expect(200)
      const secondUnbind = await http().delete(`${API}/plaques/HN-ZZ-0001`).set(h).expect(404)
      expect(secondUnbind.body.code).toBe(40401)
    })
  })

  /* ------------------------------ 好友与会话 ------------------------------ */

  describe('香友、会话与消息', () => {
    let token1 = ''
    let token2 = ''
    let token3 = ''
    let token4 = ''

    beforeAll(async () => {
      token1 = await loginDev('u_100001')
      token2 = await loginDev('u_100002')
      token3 = await loginDev('u_100003')
      token4 = await loginDev('u_100004')
    })

    it('种子好友、按编号精确查找与不返回自己', async () => {
      const friends = await http()
        .get(`${API}/friends`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .expect(200)
      expect(friends.body.data).toHaveLength(5)

      const found = await http()
        .get(`${API}/friends/search`)
        .set('Authorization', `Bearer ${token1}`)
        .query({ serial: '100002' })
        .expect(200)
      expect(found.body.data).toMatchObject({ id: 'u_100002', name: '苏砚秋', serial: 'YC-100002' })

      const self = await http()
        .get(`${API}/friends/search`)
        .set('Authorization', `Bearer ${token1}`)
        .query({ serial: 'YC-100001' })
        .expect(200)
      expect(self.body.data).toBeNull()

      const unknown = await http()
        .get(`${API}/friends/search`)
        .set('Authorization', `Bearer ${token1}`)
        .query({ serial: '999999' })
        .expect(200)
      expect(unknown.body.data).toBeNull()
    })

    it('申请、双端可见、通过、重复校验与删除好友', async () => {
      const send = await http()
        .post(`${API}/friends/requests`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ serial: 'YC-100002', note: '交个香友' })
        .expect(201)
      const requestId = send.body.data.id as string
      expect(send.body.data).toMatchObject({
        fromId: 'u_100001',
        toId: 'u_100002',
        status: 'pending',
        note: '交个香友'
      })

      const duplicate = await http()
        .post(`${API}/friends/requests`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ serial: 'YC-100002', note: '再来一次' })
        .expect(422)
      expect(duplicate.body.message).toBe('已经发过申请，等对方处理')

      const incoming = await http()
        .get(`${API}/friends/requests`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200)
      expect(incoming.body.data.incoming.some((r: { id: string }) => r.id === requestId)).toBe(true)

      const wrongActor = await http()
        .post(`${API}/friends/requests/${requestId}`)
        .set('Authorization', `Bearer ${token3}`)
        .send({ accept: true })
        .expect(403)
      expect(wrongActor.body.code).toBe(40301)

      const accepted = await http()
        .post(`${API}/friends/requests/${requestId}`)
        .set('Authorization', `Bearer ${token2}`)
        .send({ accept: true })
        .expect(201)
      expect(accepted.body.data.status).toBe('accepted')
      expect(accepted.body.data.handledAt).toBeTruthy()

      const list1 = await http()
        .get(`${API}/friends`)
        .set('Authorization', `Bearer ${token1}`)
        .expect(200)
      const list2 = await http()
        .get(`${API}/friends`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200)
      expect(list1.body.data.map((f: { id: string }) => f.id)).toContain('u_100002')
      expect(list2.body.data.map((f: { id: string }) => f.id)).toContain('u_100001')

      // 另一对账号测试“拒绝 + 删除好友”
      const send2 = await http()
        .post(`${API}/friends/requests`)
        .set('Authorization', `Bearer ${token3}`)
        .send({ serial: 'YC-100004', note: '' })
        .expect(201)
      const rejected = await http()
        .post(`${API}/friends/requests/${send2.body.data.id}`)
        .set('Authorization', `Bearer ${token4}`)
        .send({ accept: false })
        .expect(201)
      expect(rejected.body.data.status).toBe('rejected')

      const send3 = await http()
        .post(`${API}/friends/requests`)
        .set('Authorization', `Bearer ${token3}`)
        .send({ serial: 'YC-100004', note: '' })
        .expect(201)
      await http()
        .post(`${API}/friends/requests/${send3.body.data.id}`)
        .set('Authorization', `Bearer ${token4}`)
        .send({ accept: true })
        .expect(201)
      await http()
        .delete(`${API}/friends/u_100004`)
        .set('Authorization', `Bearer ${token3}`)
        .expect(200)
      const afterRemove = await http()
        .get(`${API}/friends`)
        .set('Authorization', `Bearer ${token3}`)
        .expect(200)
      expect(afterRemove.body.data.map((f: { id: string }) => f.id)).not.toContain('u_100004')
    })

    it('种子会话与未读数', async () => {
      const rooms = await http()
        .get(`${API}/rooms`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .expect(200)
      expect(rooms.body.data.length).toBeGreaterThanOrEqual(4)
      const seed = rooms.body.data.find((r: { id: string }) => r.id === 'single_u_100000_u_100001')
      expect(seed).toMatchObject({ type: 'single', name: '林知味', lastSeq: 4, lastReadSeq: 2 })
      expect(seed.lastSeq - seed.lastReadSeq).toBe(2)

      const messages = await http()
        .get(`${API}/rooms/single_u_100000_u_100001/messages`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .expect(200)
      expect(messages.body.data).toHaveLength(4)
      expect(messages.body.data.map((m: { seq: number }) => m.seq)).toEqual([1, 2, 3, 4])

      const read = await http()
        .post(`${API}/rooms/single_u_100000_u_100001/read`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ seq: 4 })
        .expect(201)
      expect(read.body.data).toEqual({ ok: true })
      const room = await http()
        .get(`${API}/rooms/single_u_100000_u_100001`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .expect(200)
      expect(room.body.data.lastReadSeq).toBe(4)
    })

    it('单聊：打开、发消息、分页、未读与已读', async () => {
      const room = await http()
        .post(`${API}/rooms/single`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: 'u_100002' })
        .expect(201)
      expect(room.body.data).toMatchObject({
        id: 'single_u_100001_u_100002',
        type: 'single',
        name: '苏砚秋'
      })
      const roomId = room.body.data.id as string

      await http()
        .post(`${API}/rooms/${roomId}/messages`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ text: '第一条' })
        .expect(201)
      const second = await http()
        .post(`${API}/rooms/${roomId}/messages`)
        .set('Authorization', `Bearer ${token2}`)
        .send({ text: '第二条' })
        .expect(201)
      expect(second.body.data.seq).toBe(2)

      const view1 = await http()
        .get(`${API}/rooms/${roomId}`)
        .set('Authorization', `Bearer ${token1}`)
        .expect(200)
      expect(view1.body.data).toMatchObject({ lastSeq: 2, lastReadSeq: 1, lastMessage: '第二条' })
      expect(view1.body.data.lastSeq - view1.body.data.lastReadSeq).toBe(1)

      const page = await http()
        .get(`${API}/rooms/${roomId}/messages`)
        .query({ size: 1 })
        .set('Authorization', `Bearer ${token1}`)
        .expect(200)
      expect(page.body.data.map((m: { seq: number }) => m.seq)).toEqual([2])
      const older = await http()
        .get(`${API}/rooms/${roomId}/messages`)
        .query({ beforeSeq: 2, size: 1 })
        .set('Authorization', `Bearer ${token1}`)
        .expect(200)
      expect(older.body.data.map((m: { seq: number }) => m.seq)).toEqual([1])

      await http()
        .post(`${API}/rooms/${roomId}/read`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ seq: 2 })
        .expect(201)
      const after = await http()
        .get(`${API}/rooms/${roomId}`)
        .set('Authorization', `Bearer ${token1}`)
        .expect(200)
      expect(after.body.data.lastReadSeq).toBe(2)

      const empty = await http()
        .post(`${API}/rooms/${roomId}/messages`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ text: '   ' })
        .expect(422)
      expect(empty.body.message).toBe('消息不能为空')

      const tooLong = await http()
        .post(`${API}/rooms/${roomId}/messages`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ text: '字'.repeat(501) })
        .expect(422)
      expect(tooLong.body.message).toBe('消息不能超过 500 字')

      // 不是成员的账号读不到会话与消息
      const outsiderRoom = await http()
        .get(`${API}/rooms/${roomId}`)
        .set('Authorization', `Bearer ${token3}`)
        .expect(200)
      expect(outsiderRoom.body.data).toBeNull()
      const outsiderMessages = await http()
        .get(`${API}/rooms/${roomId}/messages`)
        .set('Authorization', `Bearer ${token3}`)
        .expect(403)
      expect(outsiderMessages.body.code).toBe(40301)
    })

    it('群聊：创建、发消息、拉人、成员列表与退群', async () => {
      const group = await http()
        .post(`${API}/rooms/group`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ name: '测试群', memberIds: ['u_100001', 'u_100002'] })
        .expect(201)
      expect(group.body.data).toMatchObject({
        type: 'group',
        name: '测试群',
        ownerId: 'u_100000'
      })
      expect(group.body.data.memberIds).toEqual(['u_100000', 'u_100001', 'u_100002'])
      const groupId = group.body.data.id as string

      const fallback = await http()
        .post(`${API}/rooms/group`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ memberIds: ['u_100003'] })
        .expect(201)
      expect(fallback.body.data.name).toContain('白龙吟')
      expect(fallback.body.data.name).toContain('陈香渡')

      await http()
        .post(`${API}/rooms/${groupId}/messages`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ text: '群里好' })
        .expect(201)

      const invited = await http()
        .post(`${API}/rooms/${groupId}/members`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ memberIds: ['u_100003'] })
        .expect(201)
      expect(invited.body.data.memberIds).toContain('u_100003')

      const members = await http()
        .get(`${API}/rooms/${groupId}/members`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .expect(200)
      expect(members.body.data).toHaveLength(4)
      expect(members.body.data[0]).toMatchObject({ id: 'u_100000', serial: 'YC-100000' })

      const inviteFriend = await http()
        .post(`${API}/rooms/${groupId}/members`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ memberIds: ['u_100004'] })
        .expect(201)
      // 主账号与 u_100004 是种子好友，这里应成功；再验证不存在用户
      expect(inviteFriend.body.data.memberIds).toContain('u_100004')

      // u_100001 和 u_100003 不是好友，不能把对方拉进自己建的群
      const u1Group = await http()
        .post(`${API}/rooms/group`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ name: '林知味的群', memberIds: ['u_100002'] })
        .expect(201)
      const nonFriendInvite = await http()
        .post(`${API}/rooms/${u1Group.body.data.id}/members`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ memberIds: ['u_100003'] })
        .expect(403)
      expect(nonFriendInvite.body.code).toBe(40301)

      const missingUser = await http()
        .post(`${API}/rooms/${groupId}/members`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .send({ memberIds: ['u_not_exists'] })
        .expect(404)
      expect(missingUser.body.code).toBe(40401)

      const leave = await http()
        .delete(`${API}/rooms/${groupId}/members/me`)
        .set('Authorization', `Bearer ${token3}`)
        .expect(200)
      expect(leave.body.data).toEqual({ ok: true })
      const after = await http()
        .get(`${API}/rooms/${groupId}/members`)
        .set('Authorization', `Bearer ${primaryToken}`)
        .expect(200)
      expect(after.body.data.map((m: { id: string }) => m.id)).not.toContain('u_100003')

      const nonFriendGroup = await http()
        .post(`${API}/rooms/single`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: 'u_100004' })
        .expect(403)
      expect(nonFriendGroup.body.code).toBe(40301)
    })
  })
})
