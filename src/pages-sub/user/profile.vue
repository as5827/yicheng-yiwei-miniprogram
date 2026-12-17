<script setup lang="ts">
/**
 * 编辑资料。
 *
 * 支持照片头像、昵称、印字、印色；照片只做本机选择，不接内容安全接口。
 * 保存后同时写入 app store 与本机 profile:v1 缓存，返回「我的」页即时生效。
 */
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SAvatar from '../../components/common/s-avatar.vue'
import { chooseImage } from '../../platform/media'
import { useAppStore, type SealTone } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

const PROFILE_KEY = 'profile:v1'
const TONES: { key: SealTone; label: string }[] = [
  { key: 'clay', label: '朱砂' },
  { key: 'ochre', label: '赭石' },
  { key: 'plum', label: '紫檀' },
  { key: 'celadon', label: '青瓷' },
  { key: 'ink', label: '墨色' }
]

const app = useAppStore()
const cityStore = useCityStore()
const userStore = useUserStore()

const form = reactive({
  nickname: '',
  sealChar: '',
  sealTone: 'ochre' as SealTone
})

const serial = ref('--')
const lastValidNickname = ref('')

const sealCandidates = computed(() => {
  const nick = form.nickname.trim()
  const cityName = cityStore.current.name
  const list = [cityName.slice(0, 1), nick.slice(-2), nick.slice(-1), cityName.slice(-1)]
  return list.map((v) => v || '香').slice(0, 4)
})

function isSealTone(value: unknown): value is SealTone {
  return typeof value === 'string' && TONES.some((t) => t.key === value)
}

function readStoredProfile(): Partial<Record<string, unknown>> | null {
  try {
    const raw = uni.getStorageSync(PROFILE_KEY)
    if (raw && typeof raw === 'object') return raw as Partial<Record<string, unknown>>
  } catch (e) {
    console.warn('[profile] 读取本地资料失败', e)
  }
  return null
}

onLoad(async () => {
  try {
    await Promise.all([userStore.init(), cityStore.init()])
  } catch (e) {
    console.warn('[profile] 初始化失败', e)
  }

  serial.value = userStore.me?.serial ?? '--'
  const baseNick = app.profile.nickname || userStore.me?.nickname || '游客'
  form.nickname = baseNick
  form.sealChar = app.profile.sealChar || baseNick.slice(0, 1)
  form.sealTone = app.profile.sealTone || 'ochre'

  const stored = readStoredProfile()
  const uid = app.auth.userId || userStore.me?.id || ''
  if (stored && (!stored.userId || stored.userId === uid)) {
    const nick = typeof stored.nickname === 'string' ? stored.nickname.trim() : ''
    if (nick.length >= 2 && nick.length <= 10) form.nickname = nick
    const char = typeof stored.sealChar === 'string' ? stored.sealChar.trim() : ''
    if (char) form.sealChar = char.slice(0, 2)
    if (isSealTone(stored.sealTone)) form.sealTone = stored.sealTone
  }

  lastValidNickname.value = form.nickname
})

function onNickInput(e: Event) {
  const detail = (e as unknown as { detail: { value: string } }).detail
  form.nickname = detail.value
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

function pickSeal(char: string) {
  form.sealChar = char
}

function pickTone(tone: SealTone) {
  form.sealTone = tone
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

async function useSeal() {
  try {
    await userStore.updateProfile({ avatar: '' })
    toast('已切换为印章头像')
  } catch (e) {
    console.warn('[profile] 更新头像失败', e)
    toast('头像更新失败')
  }
}

function save() {
  const nickname = form.nickname.trim()
  if (nickname.length < 2 || nickname.length > 10) {
    toast('昵称需为 2-10 个字')
    form.nickname = lastValidNickname.value
    return
  }
  const sealChar = (form.sealChar || nickname.slice(0, 1)).slice(0, 2)
  const payload = {
    userId: app.auth.userId || userStore.me?.id || '',
    nickname,
    sealChar,
    sealTone: form.sealTone
  }
  app.setProfile({ nickname, sealChar, sealTone: form.sealTone })
  if (userStore.me) userStore.me.nickname = nickname
  try {
    uni.setStorageSync(PROFILE_KEY, payload)
  } catch (e) {
    console.warn('[profile] 保存本地资料失败', e)
    toast('保存失败，请重试')
    return
  }
  form.nickname = nickname
  form.sealChar = sealChar
  lastValidNickname.value = nickname
  toast('资料已保存')
  setTimeout(() => {
    uni.navigateBack()
  }, 400)
}
</script>

<template>
  <view class="page">
    <PageHeader title="编辑资料" sub="昵称、印字与印色" />

    <view class="preview">
      <image
        v-if="userStore.me?.avatar"
        class="preview__photo"
        :src="userStore.me.avatar"
        mode="aspectFill"
      />
      <SAvatar v-else :char="form.sealChar || '香'" :tone="form.sealTone" :size="96" />
      <text class="preview__name">{{ form.nickname || '游客' }}</text>
      <view class="preview__actions">
        <text class="preview__btn" @tap="pickPhoto">选照片</text>
        <text class="preview__btn" @tap="useSeal">用印章</text>
      </view>
      <text class="preview__hint">不设照片时，头像由印字与印色生成</text>
    </view>

    <view class="sec">
      <text class="sec__title">昵称</text>
      <view class="field">
        <input
          class="field__input"
          :value="form.nickname"
          maxlength="10"
          placeholder="2-10 个字"
          @input="onNickInput"
          @blur="onNickBlur"
        />
      </view>
    </view>

    <view class="sec">
      <text class="sec__title">印字</text>
      <text class="sec__tip">默认取昵称首字，也可以点下面候选</text>
      <view class="candidates">
        <view
          v-for="(c, idx) in sealCandidates"
          :key="idx"
          class="candidate"
          :class="{ 'candidate--on': form.sealChar === c }"
          @tap="pickSeal(c)"
        >
          <text
            class="candidate__text"
            :class="c.length > 1 ? 'candidate__text--two' : 'candidate__text--one'"
          >{{ c }}</text>
        </view>
      </view>
    </view>

    <view class="sec">
      <text class="sec__title">印色</text>
      <view class="tones">
        <view v-for="t in TONES" :key="t.key" class="tone" @tap="pickTone(t.key)">
          <view class="tone__ring" :class="{ 'tone__ring--on': form.sealTone === t.key }">
            <view class="tone__swatch" :class="'tone__swatch--' + t.key" />
          </view>
          <text class="tone__label">{{ t.label }}</text>
        </view>
      </view>
    </view>

    <view class="sec">
      <text class="sec__title">香友编号</text>
      <view class="serial">
        <text class="serial__text">{{ serial }}</text>
        <text class="serial__hint">编号不可修改</text>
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

.preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: r(6) $gap-page 0;
  padding: r(24) r(16);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.preview__name {
  margin-top: r(12);
  font-family: $serif;
  font-size: r(18);
  font-weight: 700;
  color: $ink;
}
.preview__photo {
  width: r(96);
  height: r(96);
  border-radius: r(12);
  background: $paper-3;
  flex: none;
}
.preview__actions {
  display: flex;
  align-items: center;
  gap: r(14);
  margin-top: r(8);
}
.preview__btn {
  padding: r(2) r(2);
  font-size: r(12);
  color: $ink-2;
  text-decoration: underline;
}
.preview__hint {
  margin-top: r(4);
  font-size: r(10.5);
  color: $ink-3;
}

.sec {
  margin: r(18) $gap-page 0;
}
.sec__title {
  display: block;
  font-size: r(11.5);
  font-weight: 600;
  color: $ink-2;
  letter-spacing: r(0.6);
}
.sec__tip {
  display: block;
  margin-top: r(4);
  font-size: r(10.5);
  color: $ink-3;
}

.field {
  margin-top: r(8);
  padding: 0 r(12);
  border-radius: r(10);
  background: $paper-2;
  border: 1px solid $line;
}
.field__input {
  height: r(42);
  font-size: r(14);
  color: $ink;
}

.candidates {
  display: flex;
  gap: r(8);
  margin-top: r(10);
}
.candidate {
  flex: none;
  width: r(44);
  height: r(44);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: r(10);
  background: $paper-2;
  border: 1px solid $line;
}
.candidate--on {
  border-color: $ink;
}
.candidate__text {
  font-family: $serif;
  font-weight: 700;
  line-height: 1;
  text-align: center;
  color: $ink;
}
.candidate__text--one {
  font-size: r(18);
}
.candidate__text--two {
  font-size: r(13);
}

.tones {
  display: flex;
  justify-content: space-between;
  margin-top: r(10);
}
.tone {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.tone__ring {
  width: r(36);
  height: r(36);
  border-radius: 50%;
  border: 2px solid transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.tone__ring--on {
  border-color: $ink;
}
.tone__swatch {
  width: r(26);
  height: r(26);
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
  margin-top: r(4);
  font-size: r(10.5);
  color: $ink-3;
}

.serial {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin-top: r(8);
  padding: r(12);
  border-radius: r(10);
  background: $paper-2;
  border: 1px solid $line;
}
.serial__text {
  font-size: r(13);
  color: $ink;
}
.serial__hint {
  margin-left: r(8);
  font-size: r(11);
  color: $ink-3;
}

.save {
  position: fixed;
  right: r(18);
  bottom: calc(#{r(24)} + env(safe-area-inset-bottom));
  width: r(120);
  height: r(40);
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
