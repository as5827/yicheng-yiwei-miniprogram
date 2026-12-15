<script setup lang="ts">
/**
 * 我的。
 *
 * 三个数字各来自一处，不重复计算：
 *   收藏 / 浏览 → user store
 *   问答        → 会话列表长度（后端口径与历史页一致）
 *
 * 收藏、浏览、问答历史都是独立页面，不再用底部弹层：
 * 条目会越积越多，弹层里滚动和返回手势都不好用。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import { listConversations } from '../../services/ai'
import { listPlaques } from '../../services/plaque'
import { useAppStore } from '../../stores/app'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

const app = useAppStore()
const userStore = useUserStore()

const sessions = ref(0)
const plaques = ref(0)

onShow(async () => {
  await userStore.init()
  try {
    sessions.value = (await listConversations()).length
  } catch (e) {
    console.warn('[user] 会话数拉取失败', e)
  }
  try {
    plaques.value = (await listPlaques()).length
  } catch (e) {
    console.warn('[user] 香牌数拉取失败', e)
  }
})

function go(url: string) {
  uni.navigateTo({ url })
}

async function toggleAuth() {
  if (userStore.isGuest) {
    await userStore.signIn()
    toast(userStore.isGuest ? '当前环境不支持登录，仍是游客' : '已登录')
  } else {
    await userStore.signOut()
    toast('已退出登录')
  }
}

function about() {
  uni.showModal({
    title: '关于一城一味',
    content: '河南地域文化导览 Demo v0.4.0\n内容仅限河南省，资料经人工审核。',
    showCancel: false,
    confirmText: '知道了'
  })
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <text class="head__title">我的</text>
      </view>
    </view>

    <!-- 身份卡 -->
    <view class="profile">
      <image
        v-if="userStore.me?.avatar"
        class="profile__avatar"
        :src="userStore.me.avatar"
        mode="aspectFill"
      />
      <view v-else class="seal">
        <text class="seal__text">味</text>
      </view>
      <view class="profile__body">
        <text class="profile__name">{{ userStore.me?.nickname ?? '游客' }}</text>
        <text class="profile__sub">
          {{ userStore.isGuest ? '游客模式 · 登录后同步收藏与问答' : '已登录 · 记录会跟随账号' }}
        </text>
        <text class="profile__serial">编号 {{ userStore.me?.serial ?? '--' }}</text>
      </view>
      <view class="profile__btn" @tap="toggleAuth">
        <text class="profile__btn-text">{{ userStore.isGuest ? '登录' : '退出' }}</text>
      </view>
    </view>

    <view class="case" @tap="go('/pages-sub/plaque/list')">
      <image class="case__art" src="/static/scent/butterfly.jpg" mode="aspectFill" />
      <view class="case__body"
        ><text class="case__name">我的香牌　{{ plaques }} 枚</text
        ><text>{{ plaques ? '查看香韵、搭配与养护' : '绑定一枚香牌' }}　→</text></view
      >
    </view>
    <!-- 三个数字 -->
    <view class="stats">
      <view class="stat" @tap="go('/pages-sub/user/collections')">
        <text class="stat__num">{{ userStore.collectionCount }}</text>
        <text class="stat__label">收藏</text>
        <view class="stat__sep" />
      </view>
      <view class="stat" @tap="go('/pages-sub/user/history')">
        <text class="stat__num">{{ userStore.historyCount }}</text>
        <text class="stat__label">浏览</text>
        <view class="stat__sep" />
      </view>
      <view class="stat" @tap="go('/pages-sub/ai/history')">
        <text class="stat__num">{{ sessions }}</text>
        <text class="stat__label">问答</text>
      </view>
    </view>

    <view class="rows">
      <view class="row" @tap="go('/pages-sub/user/collections')">
        <view class="row__icon"><SIcon name="bookmark" :size="17" /></view>
        <text class="row__label">我的收藏</text>
        <text class="row__hint">{{ userStore.collectionCount }} 条</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="go('/pages-sub/user/history')">
        <view class="row__icon"><SIcon name="history" :size="17" /></view>
        <text class="row__label">浏览记录</text>
        <text class="row__hint">{{ userStore.historyCount }} 条</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="go('/pages-sub/ai/history')">
        <view class="row__icon"><SIcon name="ask" :size="17" /></view>
        <text class="row__label">问答历史</text>
        <text class="row__hint">{{ sessions }} 次</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <view class="rows">
      <view class="row" @tap="go('/pages/community/forum')">
        <view class="row__icon"><SIcon name="community" :size="17" /></view>
        <text class="row__label">香友会</text>
        <text class="row__hint">香友动态</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="go('/pages-sub/user/settings')">
        <view class="row__icon"><SIcon name="settings" :size="17" /></view>
        <text class="row__label">设置</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="about">
        <view class="row__icon"><SIcon name="info" :size="17" /></view>
        <text class="row__label">关于一城一味</text>
        <text class="row__hint">v0.4.0</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <view class="foot">
      <text class="foot__text">一城一味 v0.4.0 · 演示版</text>
      <text class="foot__text">内容仅限河南省 · 资料经人工审核</text>
    </view>

    <STabBar current="user" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(92)} + env(safe-area-inset-bottom));
}

.head__inner {
  padding: r(8) $gap-page r(6);
}

.profile {
  display: flex;
  align-items: center;
  margin: r(6) $gap-page 0;
  padding: r(14);
  border-radius: $radius-card;
  background: #871e34;
  border: 1px solid rgba(255, 219, 162, 0.55);
  box-shadow: 0 r(8) r(20) rgba(106, 40, 27, 0.2);
}
.seal {
  width: r(44);
  height: r(44);
  border-radius: r(10);
  background: linear-gradient(145deg, #e6b45d, #c78538);
  border: 1px solid rgba(255, 238, 197, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(24);
  font-weight: 700;
  color: #fff8e9;
}
.profile__avatar {
  width: r(44);
  height: r(44);
  border-radius: r(10);
  flex: none;
  background: $paper-3;
}
.profile__body {
  flex: 1;
  min-width: 0;
  margin-left: r(11);
}
.profile__name {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: #fff2d8;
}
.profile__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10.5);
  color: rgba(255, 240, 214, 0.78);
}
.profile__serial {
  display: inline-block;
  margin-top: r(5);
  padding: r(2) r(7);
  border-radius: r(5);
  background: rgba(255, 236, 201, 0.15);
  font-size: r(10);
  letter-spacing: r(0.4);
  color: #f5dcaf;
}
.profile__btn {
  flex: none;
  padding: r(6) r(13);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $paper-2;
}
.profile__btn-text {
  font-size: r(11.5);
  color: $clay;
  font-weight: 600;
}

.case {
  background: #f9c5b3;
  border-radius: r(10);
  margin: r(14) $gap-page 0;
  position: relative;
  overflow: hidden;
}
.case__art {
  position: absolute;
  right: 0;
  top: r(-22);
  width: r(145);
  height: r(145);
  mix-blend-mode: multiply;
}
.case__body {
  padding: r(16);
  font-size: r(13);
  color: #6b1b24;
}
.case__name {
  font-family: $serif;
  font-weight: bold;
  display: block;
  margin-bottom: r(6);
  font-size: r(19);
}
.stats {
  display: flex;
  margin: r(12) $gap-page 0;
  padding: r(13) 0;
  border-radius: r(14);
  background: $paper-2;
  border: 1px solid #e4c696;
  box-shadow: $shadow-card;
}
.stat {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat__num {
  font-family: $serif;
  font-size: r(19);
  font-weight: 700;
  color: $ink;
}
.stat__label {
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
}
.stat__sep {
  position: absolute;
  right: 0;
  top: r(4);
  width: 1px;
  height: r(24);
  background: $line;
}

.rows {
  margin: r(12) $gap-page 0;
  border-radius: r(14);
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.row {
  display: flex;
  align-items: center;
  padding: r(13) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__icon {
  width: r(26);
  height: r(26);
  border-radius: r(8);
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.row__label {
  flex: 1;
  margin-left: r(10);
  font-size: r(13);
  color: $ink;
}
.row__hint {
  margin-right: r(4);
  font-size: r(11);
  color: $ink-3;
}

.foot {
  margin-top: r(24);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.foot__text {
  font-size: r(10.5);
  color: $ink-3;
  line-height: 1.9;
}
</style>
