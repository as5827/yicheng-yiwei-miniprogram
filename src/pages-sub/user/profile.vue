<script setup lang="ts">
/**
 * 编辑资料。
 *
 * 支持照片头像、昵称、手机号、性别、生日、印色；照片只做本机选择，不接内容安全接口。
 * 保存后写入本地账号档案（按账号隔离），返回「我的」页即时生效。
 */
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SAvatar from '../../components/common/s-avatar.vue'
import { chooseImage } from '../../platform/media'
import { useAppStore, type SealTone } from '../../stores/app'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

const GENDERS = ['男', '女'] as const

const app = useAppStore()
const userStore = useUserStore()

const form = reactive({
  nickname: '',
  phone: '',
  gender: '',
  birthday: '',
  sealTone: 'ochre' as SealTone
})

/** 头像印字固定取昵称首字 */
const sealPreview = computed(() => form.nickname.trim().slice(0, 1) || '香')

const serial = ref('--')
const lastValidNickname = ref('')

onLoad(async () => {
  try {
    await userStore.init()
  } catch (e) {
    console.warn('[profile] 初始化失败', e)
  }

  const me = userStore.me
  serial.value = me?.serial ?? '--'
  form.nickname = me?.nickname || app.profile.nickname || '游客'
  form.phone = me?.phone ?? ''
  form.gender = me?.gender ?? ''
  form.birthday = me?.birthday ?? ''
  form.sealTone = app.profile.sealTone || 'ochre'

  lastValidNickname.value = form.nickname
})

function onNickInput(e: Event) {
  const detail = (e as unknown as { detail: { value: string } }).detail
  form.nickname = detail.value
}

function onPhoneInput(e: Event) {
  form.phone = (e as unknown as { detail: { value: string } }).detail.value
}

function onNickBlur() {
  const value = form.nickname.trim()
  if (value.length < 2 || value.length > 10) {
    toast('昵称需为 2-10 个字')
    form.nickname = lastValidNickname.value
    return
  }
  form.nickname = value
  lastValidNickname.value = value
}

function onBirthdayChange(e: Event) {
  form.birthday = (e as unknown as { detail: { value: string } }).detail.value
}

async function pickPhoto() {
  const paths = await chooseImage(1)
  if (!paths.length) return
  try {
    await userStore.updateProfile({ avatar: paths[0] })
    toast('头像已更新')
  } catch (e) {
    console.warn('[profile] 更新头像失败', e)
    toast('头像更新失败')
  }
}

async function save() {
  const nickname = form.nickname.trim()
  if (nickname.length < 2 || nickname.length > 10) {
    toast('昵称需为 2-10 个字')
    form.nickname = lastValidNickname.value
    return
  }
  const phone = form.phone.trim()
  if (phone && !/^1\d{10}$/.test(phone)) {
    toast('手机号格式不正确')
    return
  }

  const sealChar = nickname.slice(0, 1)
  app.setProfile({ nickname, sealChar, sealTone: form.sealTone })
  try {
    await userStore.updateProfile({
      nickname,
      phone,
      gender: form.gender,
      birthday: form.birthday,
      sealChar,
      sealTone: form.sealTone
    })
  } catch (e) {
    console.warn('[profile] 保存资料失败', e)
    toast('保存失败，请重试')
    return
  }
  form.nickname = nickname
  lastValidNickname.value = nickname
  toast('资料已保存')
  setTimeout(() => {
    uni.navigateBack()
  }, 400)
}
</script>

<template>
  <view class="page">
    <PageHeader title="编辑资料" sub="昵称、头像与个人信息" />

    <!-- 头像 -->
    <view class="avatar">
      <view class="avatar__ring" @tap="pickPhoto">
        <image
          v-if="userStore.me?.avatar"
          class="avatar__photo"
          :src="userStore.me.avatar"
          mode="aspectFill"
        />
        <SAvatar v-else :char="sealPreview" :tone="form.sealTone" :size="96" />
        <view class="avatar__badge">✏️</view>
      </view>
    </view>

    <view class="card">
      <view class="row">
        <text class="row__label">昵称</text>
        <input
          class="row__input"
          :value="form.nickname"
          maxlength="10"
          placeholder="2-10 个字"
          @input="onNickInput"
          @blur="onNickBlur"
        />
      </view>

      <view class="row">
        <text class="row__label">手机号</text>
        <input
          class="row__input"
          :value="form.phone"
          type="digit"
          maxlength="11"
          placeholder="请输入手机号"
          @input="onPhoneInput"
        />
      </view>

      <view class="row">
        <text class="row__label">性别</text>
        <view class="genders">
          <view
            v-for="g in GENDERS"
            :key="g"
            class="gender"
            :class="{ 'gender--on': form.gender === g }"
            @tap="form.gender = g"
          >
            <text class="gender__text">{{ g }}</text>
          </view>
        </view>
      </view>

      <view class="row">
        <text class="row__label">生日</text>
        <picker
          class="row__picker"
          mode="date"
          :value="form.birthday"
          start="1900-01-01"
          @change="onBirthdayChange"
        >
          <view class="picker" :class="{ 'picker--empty': !form.birthday }">
            {{ form.birthday || '请选择生日' }}
          </view>
        </picker>
      </view>

      <view class="row">
        <text class="row__label">香友编号</text>
        <text class="row__value">{{ serial }}</text>
        <text class="row__sub">编号不可修改</text>
      </view>
    </view>

    <view class="save" @tap="save">
      <text class="save__text">保存</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(80)} + env(safe-area-inset-bottom));
}

.avatar {
  margin: r(16) 0 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.avatar__ring {
  position: relative;
  width: r(96);
  height: r(96);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar__photo {
  width: r(96);
  height: r(96);
  border-radius: 50%;
  background: $paper-3;
}
.avatar__badge {
  position: absolute;
  right: r(-2);
  bottom: r(-2);
  width: r(28);
  height: r(28);
  border-radius: 50%;
  background: $ink;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: r(14);
  border: 2px solid $paper;
}
.avatar__ops {
  display: flex;
  gap: r(16);
  margin-top: r(10);
}
.avatar__op {
  font-size: r(11.5);
  color: $ink-2;
  text-decoration: underline;
}

.card {
  margin: r(20) $gap-page 0;
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  overflow: hidden;
}
.row {
  display: flex;
  align-items: center;
  min-height: r(46);
  padding: r(11) r(14);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__label {
  width: r(64);
  font-size: r(13);
  font-weight: 600;
  color: $ink;
}
.row__input {
  flex: 1;
  font-size: r(13);
  color: $ink;
}
.row__value {
  flex: 1;
  font-size: r(13);
  color: $ink;
}
.row__sub {
  font-size: r(10);
  color: $ink-3;
}
.row__picker {
  flex: 1;
}

.genders {
  flex: 1;
  display: flex;
  gap: r(10);
}
.gender {
  padding: r(5) r(16);
  border-radius: $radius-pill;
  background: $paper-3;
  border: 1px solid $line;
}
.gender--on {
  background: $clay-soft;
  border-color: $clay;
}
.gender__text {
  font-size: r(12);
  color: $ink;
}
.gender--on .gender__text {
  color: $clay;
  font-weight: 600;
}

.picker {
  font-size: r(13);
  color: $ink;
}
.picker--empty {
  color: $ink-3;
}

.tones {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: r(10);
}
.tone {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: r(3);
  border-radius: r(8);
}
.tone--on .tone__swatch {
  outline: 2px solid $ink;
  outline-offset: 2px;
}
.tone__swatch {
  width: r(24);
  height: r(24);
  border-radius: 50%;
}
.tone__swatch--clay {
  background: $clay;
}
.tone__swatch--ochre {
  background: $ochre;
}
.tone__swatch--plum {
  background: $plum;
}
.tone__swatch--celadon {
  background: $celadon;
}
.tone__swatch--ink {
  background: $ink;
}
.tone__label {
  margin-top: r(2);
  font-size: r(9);
  color: $ink-3;
}

.save {
  position: fixed;
  left: $gap-page;
  right: $gap-page;
  bottom: calc(#{r(24)} + env(safe-area-inset-bottom));
  height: r(44);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-pill;
  background: $clay;
  z-index: 10;
}
.save__text {
  font-size: r(14);
  font-weight: 600;
  color: $white;
}
</style>
