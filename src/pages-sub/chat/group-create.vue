<script setup lang="ts">
/**
 * 发起群聊。
 *
 * 群名 2–20 字，留空就按成员昵称自动拼；好友至少选 2 位（加自己正好 3 人）。
 */
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SEmpty from '../../components/common/s-empty.vue'
import { listFriends } from '../../services/friend'
import { createGroup } from '../../services/chat'
import type { Friend } from '../../services/types'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const name = ref('')
const friends = ref<Friend[]>([])
const selected = ref<string[]>([])
const loading = ref(true)
const submitting = ref(false)

const trimmedName = computed(() => name.value.trim())
const nameOk = computed(() => !trimmedName.value || trimmedName.value.length >= 2)
const canSubmit = computed(() => selected.value.length >= 2 && nameOk.value && !submitting.value)

const hint = computed(() => {
  if (!nameOk.value) return '群名至少 2 个字'
  if (selected.value.length < 2) return '至少选 2 位香友'
  return `已选 ${selected.value.length} 位 · 建群后共 ${selected.value.length + 1} 人`
})

async function load() {
  loading.value = true
  try {
    friends.value = await listFriends()
  } catch (e) {
    toast(errorText(e, '好友列表拉取失败'))
  } finally {
    loading.value = false
  }
}

onShow(load)

function onNameInput(e: Event) {
  name.value = (e as unknown as { detail: { value: string } }).detail.value.slice(0, 20)
}

function toggle(id: string) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((x) => x !== id)
    : [...selected.value, id]
}

async function submit() {
  if (!canSubmit.value) return
  submitting.value = true
  try {
    const room = await createGroup(trimmedName.value, selected.value)
    toast('群聊已创建')
    uni.redirectTo({ url: `/pages-sub/chat/room?id=${room.id}` })
  } catch (e) {
    toast(errorText(e, '建群失败'))
  } finally {
    submitting.value = false
  }
}

function goSearch() {
  uni.navigateTo({ url: '/pages-sub/friend/search' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="发起群聊" sub="从香友里选人" />

    <view class="card">
      <view class="card__row">
        <text class="card__label">群名</text>
        <input
          class="card__input"
          :value="name"
          :maxlength="20"
          placeholder="留空按香友昵称自动生成"
          placeholder-class="ph"
          @input="onNameInput"
        />
      </view>
    </view>

    <view class="sec">
      <text class="sec__title">选香友</text>
      <text class="sec__hint">至少 2 位</text>
    </view>

    <view v-if="loading" class="pad">
      <text class="pad__text">正在加载好友…</text>
    </view>

    <SEmpty
      v-else-if="!friends.length"
      text="还没有香友"
      hint="群聊只能从好友里拉，先按编号加好友"
      action="加香友"
      @action="goSearch"
    />

    <view v-else class="list">
      <view v-for="f in friends" :key="f.id" class="row" @tap="toggle(f.id)">
        <view class="seal">
          <text class="seal__text">{{ f.seal }}</text>
        </view>
        <view class="row__body">
          <text class="row__title">{{ f.name }}</text>
          <text class="row__sub">{{ f.serial }} · {{ f.cityName }}</text>
        </view>
        <view class="check" :class="{ 'check--on': selected.includes(f.id) }">
          <SIcon v-if="selected.includes(f.id)" name="check" :size="12" />
        </view>
      </view>
    </view>

    <view class="bottom">
      <text class="bottom__hint">{{ hint }}</text>
      <view class="bottom__btn" :class="{ off: !canSubmit }" @tap="submit">
        <text class="bottom__btn-text">{{ submitting ? '建群中…' : '建群' }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(96)} + env(safe-area-inset-bottom));
}

.card {
  margin: r(6) $gap-page 0;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.card__row {
  display: flex;
  align-items: center;
  min-height: r(46);
  padding: r(11) r(12);
}
.card__label {
  flex: none;
  width: r(46);
  font-size: r(13);
  color: $ink;
}
.card__input {
  flex: 1;
  font-size: r(12.5);
  color: $ink;
}

.pad {
  padding: r(30) $gap-page;
  display: flex;
  justify-content: center;
}
.pad__text {
  font-size: r(11);
  color: $ink-3;
}

.list {
  margin: 0 $gap-page;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.row {
  display: flex;
  align-items: center;
  padding: r(11) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.seal {
  width: r(36);
  height: r(36);
  border-radius: r(10);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: $ink-inverse;
}
.row__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(9);
}
.row__title {
  font-size: r(13);
  font-weight: 600;
  color: $ink;
}
.row__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10);
  color: $ink-3;
}
.check {
  width: r(21);
  height: r(21);
  border-radius: 50%;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.check--on {
  border-color: $clay;
  background: $clay-soft;
}

.bottom {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  padding: r(10) $gap-page;
  padding-bottom: calc(#{r(10)} + env(safe-area-inset-bottom));
  background: $paper-2;
  border-top: 1px solid $line;
}
.bottom__hint {
  flex: 1;
  min-width: 0;
  font-size: r(10.5);
  color: $ink-3;
}
.bottom__btn {
  flex: none;
  padding: r(10) r(20);
  border-radius: $radius-pill;
  background: $clay;
}
.bottom__btn.off {
  opacity: 0.45;
}
.bottom__btn-text {
  font-size: r(12.5);
  font-weight: 600;
  color: $ink-inverse;
}
</style>
