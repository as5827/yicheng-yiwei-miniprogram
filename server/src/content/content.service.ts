import { Injectable } from '@nestjs/common'
import { ApiError, ERR } from '../common/api-error'
import { parseJson } from '../common/json'
import type {
  Article,
  ArticleListItem,
  Attraction,
  AttractionDetail,
  Category,
  City,
  CityRoute,
  HomeData,
  IlloName,
  Overview,
  Paged,
  ResolveResult,
  RouteDetail,
  RouteStop,
  Tone
} from '../common/models'
import { DatabaseService, type SqlParam } from '../database/database.service'

interface CategoryRow {
  id: string
  name: string
}

interface CityRow {
  id: number
  name: string
  subtitle: string
  intro: string
  tags_json: string
  center_lat: number
  center_lng: number
  enabled: number
}

interface AttractionRow {
  id: string
  city_id: number
  name: string
  brief: string
  area: string
  suggest: string
  sort_order: number
  illo: string
  tone: string
  intro_json: string
  address: string
  hours: string
  tips_json: string
  source: string
}

interface RouteRow {
  id: string
  city_id: number
  title: string
  duration: string
  stops_json: string
  intro: string
  tips_json: string
  source: string
}

interface ArticleRow {
  id: string
  title: string
  tag: string
  category_id: string
  city_id: number | null
  excerpt: string
  body_json: string
  quote_json: string | null
  tips_json: string | null
  source: string
  reviewed_at: string
  minutes: number
  illo: string
  tone: string
  mark: string
  published_at: string
  collection_count: number
}

interface ArticleListRow {
  id: string
  title: string
  tag: string
  category_id: string
  city_id: number | null
  excerpt: string
  minutes: number
  illo: string
  tone: string
  mark: string
  published_at: string
  collection_count: number
}

const LIST_COLUMNS = `
  id, title, tag, category_id, city_id, excerpt, minutes, illo, tone, mark,
  published_at, collection_count
`

@Injectable()
export class ContentService {
  constructor(private readonly db: DatabaseService) {}

  /* ------------------------------ 首页与内容 ------------------------------ */

  getHome(cityId: number): HomeData {
    const list = this.getCultures({ cityId, pageSize: 20 })
    return {
      overview: this.getOverview(cityId),
      categories: this.getCategories(),
      featured: list.list.find((a) => a.cityId === null) ?? list.list[0] ?? null,
      list
    }
  }

  getCategories(): Category[] {
    return this.db
      .all<CategoryRow>('SELECT id, name FROM categories ORDER BY sort_order ASC')
      .map((row) => ({ id: row.id, name: row.name }))
  }

  getCultures(q: {
    page?: number
    pageSize?: number
    cityId?: number | null
    categoryId?: string
    keyword?: string
  }): Paged<ArticleListItem> {
    const page = Math.max(1, q.page ?? 1)
    const pageSize = Math.min(50, Math.max(1, q.pageSize ?? 20))

    const where: string[] = []
    const params: SqlParam[] = []
    if (q.cityId !== undefined && q.cityId !== null) {
      where.push('(city_id IS NULL OR city_id = ?)')
      params.push(q.cityId)
    }
    if (q.categoryId) {
      where.push('category_id = ?')
      params.push(q.categoryId)
    }
    const keyword = q.keyword?.trim()
    if (keyword) {
      // 用 instr 做“包含”判断：与前端 String.includes 一样区分大小写
      where.push('instr(title || excerpt || tag, ?) > 0')
      params.push(keyword)
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const total =
      this.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM articles ${whereSql}`, ...params)?.n ??
      0
    const rows = this.db.all<ArticleListRow>(
      `SELECT ${LIST_COLUMNS} FROM articles ${whereSql}
        ORDER BY published_at DESC, id ASC
        LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      (page - 1) * pageSize
    )
    return { page, pageSize, total, list: rows.map((row) => this.toListItem(row)) }
  }

  getCulture(id: string): Article {
    const article = this.findCulture(id)
    if (!article) throw new ApiError(ERR.NOT_FOUND, '内容不存在或已下线')
    return article
  }

  /** 供收藏、浏览记录等其他模块做存在性判断，不抛 404 */
  findCulture(id: string): Article | null {
    const row = this.db.get<ArticleRow>('SELECT * FROM articles WHERE id = ?', id)
    return row ? this.toArticle(row) : null
  }

  getOverview(cityId: number): Overview {
    const articles =
      this.db.get<{ n: number }>(
        'SELECT COUNT(*) AS n FROM articles WHERE city_id IS NULL OR city_id = ?',
        cityId
      )?.n ?? 0
    const attractions =
      this.db.get<{ n: number }>('SELECT COUNT(*) AS n FROM attractions WHERE city_id = ?', cityId)
        ?.n ?? 0
    const routes =
      this.db.get<{ n: number }>('SELECT COUNT(*) AS n FROM routes WHERE city_id = ?', cityId)?.n ??
      0
    return { articles, attractions, routes }
  }

  /* ------------------------------ 城市 / 景点 / 路线 ------------------------------ */

  getCities(): City[] {
    return this.db
      .all<CityRow>('SELECT * FROM cities WHERE enabled = 1 ORDER BY id ASC')
      .map((row) => this.toCity(row))
  }

  getCity(id: number): City {
    const row = this.db.get<CityRow>('SELECT * FROM cities WHERE id = ?', id)
    if (!row) throw new ApiError(ERR.NOT_FOUND, '城市不存在或已下线')
    return this.toCity(row)
  }

  getAttractions(cityId: number): Attraction[] {
    return this.db
      .all<AttractionRow>(
        'SELECT * FROM attractions WHERE city_id = ? ORDER BY sort_order ASC',
        cityId
      )
      .map((row) => this.toAttraction(row))
  }

  getAttraction(id: string): AttractionDetail {
    const row = this.db.get<AttractionRow>('SELECT * FROM attractions WHERE id = ?', id)
    if (!row) throw new ApiError(ERR.NOT_FOUND, '景点不存在或已下线')
    return {
      ...this.toAttraction(row),
      intro: parseJson<string[]>(row.intro_json, []),
      address: row.address ?? '',
      hours: row.hours ?? '',
      tips: parseJson<string[]>(row.tips_json, []),
      source: row.source ?? ''
    }
  }

  getRoutes(cityId: number): CityRoute[] {
    return this.db
      .all<RouteRow>('SELECT * FROM routes WHERE city_id = ? ORDER BY id ASC', cityId)
      .map((row) => this.toRoute(row))
  }

  getRoute(id: string): RouteDetail {
    const row = this.db.get<RouteRow>('SELECT * FROM routes WHERE id = ?', id)
    if (!row) throw new ApiError(ERR.NOT_FOUND, '路线不存在或已下线')
    return {
      ...this.toRoute(row),
      intro: row.intro ?? '',
      tips: parseJson<string[]>(row.tips_json, []),
      source: row.source ?? ''
    }
  }

  /**
   * 坐标 → 城市：先用与前端 Demo 相同的“离城市中心最近 + 0.9 度阈值”规则，
   * 后续接地图逆地理编码时只替换本方法的实现，响应结构不变。
   */
  resolveCity(payload: {
    latitude: number
    longitude: number
    coordType: 'gcj02' | 'wgs84'
  }): ResolveResult {
    if (!Number.isFinite(payload.latitude) || !Number.isFinite(payload.longitude)) {
      throw new ApiError(ERR.INVALID, '经纬度参数不合法')
    }
    let best: { city: City; d: number } | null = null
    for (const row of this.db.all<CityRow>('SELECT * FROM cities ORDER BY id ASC')) {
      const city = this.toCity(row)
      const d = Math.hypot(city.center.lat - payload.latitude, city.center.lng - payload.longitude)
      if (!best || d < best.d) best = { city, d }
    }
    if (best && best.d < 0.9) {
      return {
        province: '河南省',
        cityId: best.city.id,
        cityName: best.city.name,
        resolved: true,
        source: 'location'
      }
    }
    return {
      province: '河南省外',
      cityId: null,
      cityName: null,
      resolved: false,
      source: 'location'
    }
  }

  /* ------------------------------ 映射 ------------------------------ */

  private toListItem(row: ArticleListRow): ArticleListItem {
    return {
      id: row.id,
      title: row.title,
      tag: row.tag,
      categoryId: row.category_id,
      cityId: row.city_id,
      excerpt: row.excerpt,
      minutes: row.minutes,
      illo: row.illo as IlloName,
      tone: row.tone as Tone,
      mark: row.mark,
      publishedAt: row.published_at,
      collections: row.collection_count
    }
  }

  private toArticle(row: ArticleRow): Article {
    const article: Article = {
      ...this.toListItem(row),
      body: parseJson<string[]>(row.body_json, []),
      source: row.source,
      reviewedAt: row.reviewed_at
    }
    const quote = parseJson<{ text: string; from: string } | null>(row.quote_json, null)
    if (quote) article.quote = quote
    const tips = parseJson<string[] | null>(row.tips_json, null)
    if (tips) article.tips = tips
    return article
  }

  private toCity(row: CityRow): City {
    return {
      id: row.id,
      name: row.name,
      subtitle: row.subtitle,
      intro: row.intro,
      tags: parseJson<string[]>(row.tags_json, []),
      center: { lat: row.center_lat, lng: row.center_lng },
      enabled: row.enabled === 1
    }
  }

  private toAttraction(row: AttractionRow): Attraction {
    return {
      id: row.id,
      cityId: row.city_id,
      name: row.name,
      brief: row.brief,
      area: row.area,
      suggest: row.suggest,
      order: row.sort_order,
      illo: row.illo as IlloName,
      tone: row.tone as Tone
    }
  }

  private toRoute(row: RouteRow): CityRoute {
    return {
      id: row.id,
      cityId: row.city_id,
      title: row.title,
      duration: row.duration,
      stops: parseJson<RouteStop[]>(row.stops_json, [])
    }
  }
}
