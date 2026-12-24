<script setup lang="ts">
/**
 * 意见反馈 / 联系我们。
 *
 * 顶部展示联系邮箱与地址；下方表单收集姓名、邮箱与意见建议。
 * 演示版本只存本机，不接后台。
 */
import { reactive, ref } from 'vue'
import PageHeader from '../../components/common/page-header.vue'
import { toast } from '../../utils/toast'

const CONTACT_EMAIL = 'yichengyiwei@163.com'
const CONTACT_ADDRESS = '河南省驻马店市黄淮学院'

const form = reactive({
  name: '',
  email: '',
  content: ''
})

const submitting = ref(false)

function onNameInput(e: Event) {
  form.name = (e as unknown as { detail: { value: string } }).detail.value
}
function onEmailInput(e: Event) {
  form.email = (e as unknown as { detail: { value: string } }).detail.value
}
function onContentInput(e: Event) {
  form.content = (e as unknown as { detail: { value: string } }).detail.value
}

function submit() {
  const content = form.content.trim()
  if (content.length < 10) {
    toast('意见建议不少于 10 个字')
    return
  }
  submitting.value = true
  try {
    const raw = uni.getStorageSync('feedback:list')
    const list: unknown[] = Array.isArray(raw) ? raw : []
    list.unshift({
      name: form.name.trim(),
      email: form.email.trim(),
      content,
      at: new Date().toISOString()
    })
    uni.setStorageSync('feedback:list', list)
  } catch (e) {
    console.warn('[feedback] 保存反馈失败', e)
  }
  setTimeout(() => {
    submitting.value = false
    toast('已收到，感谢你的反馈')
    setTimeout(() => uni.navigateBack(), 400)
  }, 300)
}
</script>

<template>
  <view class="page">
    <PageHeader title="意见反馈" sub="有任何问题或建议，欢迎联系我们" />

    <!-- 联系信息 -->
    <view class="contact">
      <view class="contact__card">
        <view class="contact__icon">✉️</view>
        <view class="contact__body">
          <text class="contact__label">邮箱</text>
          <text class="contact__value">{{ CONTACT_EMAIL }}</text>
        </view>
      </view>
      <view class="contact__card">
        <view class="contact__icon">📍</view>
        <view class="contact__body">
          <text class="contact__label">地址</text>
          <text class="contact__value">{{ CONTACT_ADDRESS }}</text>
        </view>
      </view>
    </view>

    <!-- 反馈表单 -->
    <view class="sec">
      <text class="sec__title">意见反馈</text>
    </view>

    <view class="field">
      <input
        class="field__input"
        :value="form.name"
        maxlength="20"
        placeholder="您的姓名"
        @input="onNameInput"
      />
    </view>
    <view class="field">
      <input
        class="field__input"
        :value="form.email"
        maxlength="30"
        placeholder="您的邮箱"
        @input="onEmailInput"
      />
    </view>
    <view class="field field--area">
      <textarea
        class="field__area"
        :value="form.content"
        maxlength="300"
        placeholder="请输入您的意见或建议…"
        placeholder-class="field__placeholder"
        @input="onContentInput"
      />
    </view>

    <view class="submit" :class="{ 'submit--off': submitting }" @tap="submit">
      <text class="submit__text">{{ submitting ? '提交中…' : '提交反馈' }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(80)} + env(safe-area-inset-bottom));
}

.contact {
  margin: r(6) $gap-page 0;
  display: flex;
  flex-direction: column;
  gap: r(12);
}
.contact__card {
  display: flex;
  align-items: center;
  padding: r(16) r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.contact__icon {
  width: r(40);
  height: r(40);
  border-radius: r(10);
  background: $clay-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: r(20);
  flex: none;
}
.contact__body {
  margin-left: r(12);
  display: flex;
  flex-direction: column;
}
.contact__label {
  font-size: r(10.5);
  color: $ink-3;
}
.contact__value {
  margin-top: r(2);
  font-size: r(13);
  color: $ink;
}

.sec {
  margin: r(20) $gap-page r(12);
}
.sec__title {
  display: block;
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  color: $clay;
}

.field {
  margin: r(0) $gap-page r(12);
  padding: 0 r(12);
  border-radius: r(10);
  background: $paper-2;
  border: 1px solid $line;
}
.field--area {
  padding: r(12);
}
.field__input {
  height: r(44);
  font-size: r(14);
  color: $ink;
}
.field__area {
  width: 100%;
  min-height: r(120);
  font-size: r(14);
  line-height: 1.7;
  color: $ink;
}
.field__placeholder {
  color: $ink-3;
}

.submit {
  margin: r(8) $gap-page 0;
  height: r(44);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-pill;
  background: $clay;
}
.submit--off {
  opacity: 0.6;
}
.submit__text {
  font-size: r(14);
  font-weight: 600;
  color: $white;
}
</style>
