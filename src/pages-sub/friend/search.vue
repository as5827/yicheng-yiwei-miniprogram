<script setup lang="ts">
/**
 * 加香友。
 *
 * 只做一件事：按香友编号精确找人。不做昵称/城市模糊搜索，也不推荐「可能认识的人」，
 * 编号在对方「我的」页与设置页都能看到。
 */
import { ref } from 'vue'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import { searchBySerial, sendRequest } from '../../services/friend'
import type { Friend } from '../../services/types'
import { errorText } from '../../utils/error'
import { toast, toastSuccess } from '../../utils/toast'

const serial = ref('')
const searching = ref(false)
const searched = ref(false)
const result = ref<Friend | null>(null)

const sheetOpen = ref(false)
const note = ref('')
const sending = ref(false)

/** 只留数字：YC- 前缀粘不粘都行，输入框里固定只显示 6 位 */
function onSerialInput(e: Event) {
  const raw = (e as unknown as { detail: { value: string } }).detail.value
  serial.value = raw.replace(/\D/g, '').slice(0, 6)
}

function onNoteInput(e: Event) {
  note.value = (e as unknown as { detail: { value: string } }).detail.value.slice(0, 40)
}

async function search() {
  if (serial.value.length !== 6) {
    toast('请输入 6 位香友编号')
    return
  }
  searching.value = true
  searched.value = false
  result.value = null
  try {
    result.value = await searchBySerial(`YC-${serial.value}`)
  } catch (e) {
    toast(errorText(e, '搜索失败'))
  } finally {
    searching.value = false
    searched.value = true
  }
}

function openSheet() {
  note.value = ''
  sheetOpen.value = true
}

async function submit() {
  if (!result.value || sending.value) return
  sending.value = true
  try {
    await sendRequest(result.value.serial, note.value)
    sheetOpen.value = false
    toastSuccess('申请已发出')
  } catch (e) {
    toast(errorText(e, '申请没发出去'))
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <view class="page">
    <PageHeader title="加香友" sub="按香友编号查找" />

    <view class="form">
      <view class="form__field">
        <text class="form__prefix">YC-</text>
        <input
          class="form__input"
          type="number"
          :value="serial"
          :maxlength="6"
          placeholder="输入 6 位编号"
          placeholder-class="ph"
          confirm-type="search"
          @input="onSerialInput"
          @confirm="search"
        />
      </view>
      <view class="form__btn" :class="{ off: serial.length !== 6 }" @tap="search">
        <text class="form__btn-text">{{ searching ? '查找中…' : '搜索' }}</text>
      </view>
    </view>

    <text class="tip">
      好友只能通过编号找到，不能按昵称或城市搜。编号在对方「我的」页的昵称下面。
    </text>

    <view v-if="result" class="card">
      <view class="seal">
        <text class="seal__text">{{ result.seal }}</text>
      </view>
      <view class="card__body">
        <text class="card__name">{{ result.name }}</text>
        <text class="card__meta">{{ result.serial }} · {{ result.cityName }}</text>
      </view>
      <view class="card__btn" @tap="openSheet">
        <text class="card__btn-text">加为香友</text>
      </view>
    </view>

    <view v-else-if="searched && !searching" class="miss">
      <SIcon name="search" :size="22" />
      <text class="miss__text">没有找到这位香友</text>
      <text class="miss__hint">检查一下编号是否输错，编号是 6 位数字</text>
    </view>

    <!-- 验证消息 -->
    <view v-if="sheetOpen" class="mask" @tap="sheetOpen = false">
      <view class="sheet" @tap.stop>
        <text class="sheet__title">验证消息</text>
        <text class="sheet__sub">可留空，对方通过后你们互为香友</text>
        <view class="sheet__field">
          <input
            class="sheet__input"
            :value="note"
            :maxlength="40"
            placeholder="说一句，让对方知道你是谁"
            placeholder-class="ph"
            @input="onNoteInput"
          />
        </view>
        <view class="sheet__actions">
          <view class="sheet__btn" @tap="sheetOpen = false">
            <text class="sheet__btn-text">取消</text>
          </view>
          <view class="sheet__btn sheet__btn--primary" :class="{ off: sending }" @tap="submit">
            <text class="sheet__btn-text sheet__btn-text--inverse">
              {{ sending ? '发送中…' : '发送申请' }}
            </text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(30);
}

.form {
  display: flex;
  align-items: center;
  margin: r(6) $gap-page 0;
  padding: r(10) r(12);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.form__field {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  height: r(36);
  padding: 0 r(11);
  border-radius: $radius-pill;
  background: $paper-3;
}
.form__prefix {
  flex: none;
  font-family: $serif;
  font-size: r(13);
  font-weight: 700;
  color: $ink-2;
}
.form__input {
  flex: 1;
  margin-left: r(4);
  font-size: r(13);
  letter-spacing: r(1);
  color: $ink;
}
.form__btn {
  flex: none;
  margin-left: r(9);
  padding: r(9) r(14);
  border-radius: $radius-pill;
  background: $clay;
}
.form__btn.off {
  opacity: 0.45;
}
.form__btn-text {
  font-size: r(12);
  font-weight: 600;
  color: $ink-inverse;
}

.tip {
  display: block;
  margin: r(10) $gap-page 0;
  font-size: r(10.5);
  line-height: 1.7;
  color: $ink-3;
}

.card {
  display: flex;
  align-items: center;
  margin: r(16) $gap-page 0;
  padding: r(13);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.seal {
  width: r(42);
  height: r(42);
  border-radius: r(11);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(19);
  font-weight: 700;
  color: $ink-inverse;
}
.card__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(10);
}
.card__name {
  font-size: r(14);
  font-weight: 600;
  color: $ink;
}
.card__meta {
  display: block;
  margin-top: r(3);
  font-size: r(10.5);
  color: $ink-3;
}
.card__btn {
  flex: none;
  padding: r(7) r(12);
  border-radius: $radius-pill;
  border: 1px solid $clay;
}
.card__btn-text {
  font-size: r(11.5);
  font-weight: 600;
  color: $clay;
}

.miss {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: r(46) $gap-page;
}
.miss__text {
  margin-top: r(10);
  font-size: r(13);
  color: $ink-2;
}
.miss__hint {
  margin-top: r(6);
  font-size: r(10.5);
  color: $ink-3;
  text-align: center;
  line-height: 1.6;
}

.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 60;
  background: rgba(36, 31, 26, 0.42);
  display: flex;
  align-items: flex-end;
}
.sheet {
  width: 100%;
  padding: r(18) $gap-page calc(#{r(18)} + env(safe-area-inset-bottom));
  border-radius: $radius-lg $radius-lg 0 0;
  background: $paper;
}
.sheet__title {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: $ink;
}
.sheet__sub {
  display: block;
  margin-top: r(3);
  font-size: r(10.5);
  color: $ink-3;
}
.sheet__field {
  margin-top: r(12);
  padding: 0 r(12);
  height: r(42);
  border-radius: r(10);
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
}
.sheet__input {
  flex: 1;
  font-size: r(12.5);
  color: $ink;
}
.sheet__actions {
  display: flex;
  margin-top: r(14);
}
.sheet__btn {
  flex: 1;
  height: r(42);
  border-radius: $radius-pill;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sheet__btn + .sheet__btn {
  margin-left: r(10);
}
.sheet__btn--primary {
  border-color: $clay;
  background: $clay;
}
.sheet__btn.off {
  opacity: 0.5;
}
.sheet__btn-text {
  font-size: r(12.5);
  color: $ink-2;
}
.sheet__btn-text--inverse {
  color: $ink-inverse;
  font-weight: 600;
}
</style>
