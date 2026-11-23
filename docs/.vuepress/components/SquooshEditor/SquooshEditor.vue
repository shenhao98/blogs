<template>
  <div class="squoosh-editor">
    <section class="sq-panel">
      <header class="sq-head">
        <span class="sq-mark" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M4 8.5V6.5A2.5 2.5 0 0 1 6.5 4h2" />
            <path d="M20 8.5v-2A2.5 2.5 0 0 0 17.5 4h-2" />
            <path d="M4 15.5v2A2.5 2.5 0 0 0 6.5 20h2" />
            <path d="M20 15.5v2a2.5 2.5 0 0 1-2.5 2.5h-2" />
            <path d="M9.5 12h5" />
          </svg>
        </span>
        <div class="sq-heading">
          <h2 class="sq-title">
            图片压缩
            <span class="sq-tag">本地处理</span>
            <span class="sq-tag">WASM 编码</span>
            <span class="sq-tag">逐张队列</span>
          </h2>
          <p class="sq-sub">
            可一次选择多张图片，逐张串行压缩，避免同时解码把内存打满；支持 MozJPEG / WebP / AVIF /
            OxiPNG，图片不会上传。
          </p>
        </div>
      </header>

      <input
        id="sq-file-input"
        ref="fileInput"
        class="sq-file"
        type="file"
        accept="image/*"
        multiple
        @change="handleFileChange"
      />

      <!-- ================= 空态：选择图片 ================= -->
      <button
        v-if="!items.length"
        type="button"
        class="sq-drop"
        @click="pickFiles"
        @dragover.prevent
        @drop.prevent="handleDrop"
      >
        <span class="sq-drop-ico" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 16V4" />
            <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
            <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
          </svg>
        </span>
        <span class="sq-drop-text">
          <span class="sq-drop-title">点击选择图片（可多选）</span>
          <span class="sq-drop-hint"> 也可以把一批图片直接拖到这里 · JPG / PNG / WebP / AVIF </span>
        </span>
        <span class="sq-drop-cta">批量选择图片</span>
      </button>

      <!-- ================= 批量态 ================= -->
      <template v-else>
        <!-- 顶部：压缩 / 待压缩队列 -->
        <div
          class="sq-rail"
          :class="{ 'is-drag': dragging }"
          @dragenter.prevent="dragDepth += 1"
          @dragover.prevent
          @dragleave="dragDepth = Math.max(0, dragDepth - 1)"
          @drop.prevent="handleDrop"
        >
          <ul class="sq-rail-list">
            <li v-for="(item, index) in items" :key="item.id" class="sq-rail-item">
              <button
                type="button"
                class="sq-card"
                :class="[`is-${item.status}`, { 'is-active': item.id === activeId }]"
                :aria-pressed="item.id === activeId"
                :title="item.name"
                @click="selectItem(item)"
              >
                <span class="sq-card-media">
                  <img :src="item.origUrl" :alt="item.name" loading="lazy" />
                  <span v-if="isWorking(item)" class="sq-card-veil">
                    <span class="sq-card-pct">{{ pct(item) }}%</span>
                  </span>
                  <span v-else-if="item.status === 'error'" class="sq-card-veil sq-card-veil--err">
                    <span class="sq-card-pct">!</span>
                  </span>
                  <span v-if="isWorking(item)" class="sq-card-bar" aria-hidden="true">
                    <i :style="{ width: pct(item) + '%' }"></i>
                  </span>
                </span>
                <span class="sq-card-cap">{{ cardLabel(item) }}</span>
                <span class="sq-sr">第 {{ index + 1 }} 张</span>
              </button>
              <button type="button" class="sq-card-x" :aria-label="`移除 ${item.name}`" @click.stop="removeItem(item)">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>

            <li class="sq-rail-item">
              <button type="button" class="sq-card sq-card--add" title="继续添加图片" @click="pickFiles">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span class="sq-card-add-t">添加</span>
              </button>
            </li>
          </ul>
        </div>

        <!-- 预览 + 参数 -->
        <div class="sq-body">
          <div class="sq-stage-col">
            <div class="sq-stage">
              <template v-if="activeItem">
                <div v-if="activeItem.outUrl && activeItem.origUrl" class="sq-compare">
                  <img-comp-slider
                    :key="activeItem.outUrl"
                    :img="[activeItem.origUrl, activeItem.outUrl]"
                    beforeLabel="原图"
                    afterLabel="压缩后"
                  />
                </div>
                <div v-else class="sq-single">
                  <img :src="activeItem.origUrl" :alt="activeItem.name" />
                </div>
              </template>

              <div v-if="activeBusy" class="sq-busy" role="status">
                <span class="sq-spin" aria-hidden="true"></span>
                <span class="sq-busy-text"> 正在压缩… {{ pct(activeItem) }}% </span>
              </div>
            </div>
            <p class="sq-stage-note">
              <span class="sq-file-name">{{ activeItem?.name }}</span>
              <span class="sq-note-sep" aria-hidden="true">·</span>
              <span>{{ stageNote }}</span>
            </p>
          </div>

          <div class="sq-controls">
            <div class="sq-field">
              <div class="sq-field-head">
                <label class="sq-label" for="sq-codec">输出格式</label>
                <span class="sq-value">全部图片</span>
              </div>
              <div class="sq-select-wrap">
                <select id="sq-codec" v-model="selectedCodec" class="sq-select" @change="requeueAll">
                  <option value="mozjpeg">MozJPEG (JPEG)</option>
                  <option value="webp">WebP</option>
                  <option value="avif">AVIF</option>
                  <option value="oxipng">OxiPNG (PNG)</option>
                </select>
                <span class="sq-chevron" aria-hidden="true"></span>
              </div>
            </div>

            <!-- 质量：OxiPNG 为无损优化，无该参数 -->
            <div v-if="supportsQuality" class="sq-field">
              <div class="sq-field-head">
                <label class="sq-label" for="sq-quality">质量</label>
                <span class="sq-value">{{ quality }}</span>
              </div>
              <input
                id="sq-quality"
                v-model.number="quality"
                class="sq-range"
                type="range"
                min="1"
                max="100"
                @input="debouncedRecompress"
              />
            </div>

            <div class="sq-stats">
              <div class="sq-stat">
                <span class="sq-stat-k">当前图片</span>
                <span class="sq-stat-v"> 原 {{ activeItem ? formatSize(activeItem.size) : '—' }} </span>
              </div>
              <div class="sq-stat">
                <span class="sq-stat-k">压缩后</span>
                <span class="sq-stat-v">{{ activeItem?.blob ? formatSize(activeItem.blob.size) : '—' }}</span>
              </div>
              <div class="sq-stat sq-stat--hl">
                <span class="sq-stat-k">体积变化</span>
                <span class="sq-stat-v">{{ activeItem?.blob ? savingLabel(activeItem) : '—' }}</span>
              </div>
            </div>

            <button class="sq-btn sq-btn--ghost sq-reset" @click="clearAll">清空全部</button>
          </div>
        </div>
      </template>

      <!-- ================= 底部状态与下载 ================= -->
      <footer class="sq-foot">
        <div class="sq-status">
          <span class="sq-dot" :class="{ 'is-on': allDone, 'is-busy': isBusy || zipping }"></span>
          <span>{{ statusText }}</span>
        </div>

        <div v-if="items.length" class="sq-actions">
          <button class="sq-btn sq-btn--ghost" :disabled="!activeItem?.blob || zipping" @click="downloadActive">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M12 4v10" />
              <path d="m8 11 4 4 4-4" />
              <path d="M4 17v1.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V17" />
            </svg>
            下载这张
          </button>

          <button class="sq-btn sq-btn--cta" :disabled="!doneCount || zipping" @click="downloadZip">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9" />
              <path d="M4 8.5h16" />
              <path d="M12 4v9" />
              <path d="m8.5 10 3.5 3 3.5-3" />
            </svg>
            {{ zipLabel }}
          </button>
        </div>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { Squoosh } from '@bit-blazer/squoosh'
import { ImgCompSlider } from 'img-comp-slider'
import JSZip from 'jszip'
import 'img-comp-slider/dist/style.css'

// 初始化 Squoosh 实例，使用默认 CDN 加载 WASM 编解码器
const squoosh = new Squoosh()

const fileInput = ref(null)

/**
 * 队列项结构
 * { id, file, name, size, origUrl, outUrl, blob, status, progress, error }
 * status: queued | decoding | encoding | done | error
 */
const items = ref([])
const activeId = ref(null)

// 当前选择的格式与质量（对所有图片生效）
const selectedCodec = ref('mozjpeg')
const quality = ref(75)

const zipping = ref(false)
const zipPercent = ref(0)
// 拖拽进入次数，避免掠过子元素时高亮闪烁
const dragDepth = ref(0)
const dragging = computed(() => dragDepth.value > 0)

const CODEC_EXT = {
  mozjpeg: 'jpg',
  webp: 'webp',
  avif: 'avif',
  oxipng: 'png',
}

let uid = 0
let debounceTimer = null
// 队列是否正在跑，保证「同一时刻只压缩一张」
let loopRunning = false
// 当前正在处理的取消句柄，改参数 / 移除 / 清空时用它打断
let currentCtrl = null

/* ============================================================
   派生状态
   ============================================================ */
const outExt = computed(() => CODEC_EXT[selectedCodec.value] || 'jpg')

const supportsQuality = computed(() => ['mozjpeg', 'webp', 'avif'].includes(selectedCodec.value))

const activeItem = computed(() => items.value.find((i) => i.id === activeId.value) || null)

const isWorking = (item) => item.status === 'decoding' || item.status === 'encoding'

const activeBusy = computed(() => !!activeItem.value && isWorking(activeItem.value))

const doneItems = computed(() => items.value.filter((i) => i.status === 'done' && i.blob))
const doneCount = computed(() => doneItems.value.length)

const isBusy = computed(() => items.value.some((i) => isWorking(i)))

const allDone = computed(() => !!items.value.length && doneCount.value === items.value.length)

const totalBefore = computed(() => doneItems.value.reduce((sum, i) => sum + i.size, 0))
const totalAfter = computed(() => doneItems.value.reduce((sum, i) => sum + i.blob.size, 0))
const totalSaved = computed(() => Math.max(0, totalBefore.value - totalAfter.value))
const totalSaving = computed(() => {
  if (!totalBefore.value || !totalAfter.value) return '—'
  const saved = ((totalBefore.value - totalAfter.value) / totalBefore.value) * 100
  return `${saved.toFixed(1)}%`
})

const statusText = computed(() => {
  const total = items.value.length
  if (!total) return '尚未选择图片'
  if (zipping.value) return `正在打包… ${zipPercent.value}%`

  const failed = items.value.filter((i) => i.status === 'error').length
  const queued = items.value.filter((i) => i.status === 'queued').length

  if (isBusy.value) {
    return `正在逐张压缩 · 已完成 ${doneCount.value} / ${total}${queued ? ` · 排队 ${queued}` : ''}`
  }
  if (failed && !queued) {
    return `已完成 ${doneCount.value} 张 · ${failed} 张失败${doneCount.value ? ` · 共节省 ${totalSaving.value}` : ''}`
  }
  if (allDone.value) {
    return `全部完成 · 共节省 ${totalSaving.value}（${formatSize(totalSaved.value)}）`
  }
  return `已完成 ${doneCount.value} / ${total}`
})

const zipLabel = computed(() => {
  if (zipping.value) return `打包中 ${zipPercent.value}%`
  if (!doneCount.value) return '打包下载'
  return `打包下载 ${doneCount.value} 张`
})

const stageNote = computed(() => {
  const item = activeItem.value
  if (!item) return ''
  if (item.status === 'error') return `压缩失败：${item.error}，可点缩略图重试`
  if (item.status === 'done') return '拖动中间手柄，对比压缩前后的画质差异'
  if (isWorking(item)) return '正在压缩，稍等即可对比画质'
  return '排队中，完成后即可对比画质'
})

/* ============================================================
   工具函数
   ============================================================ */
const formatSize = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const pct = (item) => Math.round(item.progress)

const savingLabel = (item) => {
  if (!item || !item.blob || !item.size) return '—'
  const saved = ((item.size - item.blob.size) / item.size) * 100
  if (Math.abs(saved) < 0.05) return '0%'
  return `${saved > 0 ? '−' : '+'}${Math.abs(saved).toFixed(1)}%`
}

const cardLabel = (item) => {
  if (item.status === 'done') return savingLabel(item)
  if (item.status === 'error') return '失败'
  if (item.status === 'queued') return '待压缩'
  return '压缩中'
}

const baseName = (name) => {
  const stripped = (name || 'image').replace(/\.[^.]+$/, '')
  return stripped || 'image'
}

const outputName = (item) => `${baseName(item.name)}.${outExt.value}`

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

// 同名文件在压缩包里追加序号，避免互相覆盖
const uniqueName = (name, used) => {
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  let i = 2
  let next = `${stem}-${i}${ext}`
  while (used.has(next)) {
    i += 1
    next = `${stem}-${i}${ext}`
  }
  used.add(next)
  return next
}

/* ============================================================
   选择 / 添加 / 移除
   ============================================================ */
const pickFiles = () => fileInput.value?.click()

const addFiles = (fileList) => {
  const files = Array.from(fileList || []).filter((file) => file && file.type.startsWith('image/'))
  if (!files.length) return

  const added = files.map((file) => ({
    id: ++uid,
    file,
    name: file.name || `image-${uid}`,
    size: file.size,
    origUrl: URL.createObjectURL(file),
    outUrl: '',
    blob: null,
    status: 'queued',
    progress: 0,
    error: '',
  }))

  items.value.push(...added)
  if (!activeId.value) activeId.value = added[0].id

  // 交给串行队列，一张一张来
  pump()
}

const handleFileChange = (event) => {
  addFiles(event.target.files)
  // 清空以便再次选择同一批文件也能触发 change
  event.target.value = ''
}

const handleDrop = (event) => {
  dragDepth.value = 0
  addFiles(event.dataTransfer?.files)
}

const selectItem = (item) => {
  activeId.value = item.id
  // 失败的项点一下即重试
  if (item.status === 'error') {
    item.status = 'queued'
    item.error = ''
    item.progress = 0
    pump()
  }
}

const removeItem = (item) => {
  const index = items.value.indexOf(item)
  if (index < 0) return

  if (isWorking(item)) cancelCurrent()

  if (item.origUrl) URL.revokeObjectURL(item.origUrl)
  if (item.outUrl) URL.revokeObjectURL(item.outUrl)
  items.value.splice(index, 1)

  if (activeId.value === item.id) {
    const next = items.value[index] || items.value[index - 1] || null
    activeId.value = next ? next.id : null
  }
}

const clearAll = () => {
  cancelCurrent()
  clearTimeout(debounceTimer)
  items.value.forEach((item) => {
    if (item.origUrl) URL.revokeObjectURL(item.origUrl)
    if (item.outUrl) URL.revokeObjectURL(item.outUrl)
  })
  items.value = []
  activeId.value = null
  zipping.value = false
  zipPercent.value = 0
}

/* ============================================================
   串行压缩队列
   ============================================================ */
const cancelCurrent = () => {
  if (currentCtrl) {
    currentCtrl.abort()
    currentCtrl = null
  }
}

const startProgress = (item) => {
  // 编解码器不暴露细粒度进度，这里用逼近式进度条表示阶段推进
  return setInterval(() => {
    const cap = item.status === 'encoding' ? 93 : 42
    const step = Math.max(0.6, (cap - item.progress) * 0.14)
    item.progress = Math.min(cap, item.progress + step)
  }, 160)
}

const pump = async () => {
  if (loopRunning) return
  loopRunning = true
  try {
    for (;;) {
      const item = items.value.find((i) => i.status === 'queued')
      if (!item) break
      await processItem(item)
    }
  } finally {
    loopRunning = false
  }
}

const processItem = async (item) => {
  const ctrl = new AbortController()
  currentCtrl = ctrl

  // 锁定本次参数，避免中途改设置导致结果与标签不一致
  const codec = selectedCodec.value
  const q = quality.value

  item.status = 'decoding'
  item.progress = 4
  item.error = ''

  const timer = startProgress(item)

  try {
    // 1. 解码为 ImageData（用完即弃，不在内存里长期保留）
    const imageData = await squoosh.decode(item.file, ctrl.signal)
    if (ctrl.signal.aborted) throw new DOMException('aborted', 'AbortError')

    // 2. 编码。OxiPNG 为无损优化，不传 quality
    item.status = 'encoding'
    const options = ['mozjpeg', 'webp', 'avif'].includes(codec) ? { quality: q } : {}
    const blob = await squoosh.encodeToBlob(imageData, { codec, options }, ctrl.signal)
    if (ctrl.signal.aborted) throw new DOMException('aborted', 'AbortError')

    // 处理期间被移除的项，丢弃结果
    if (!items.value.includes(item)) return

    if (item.outUrl) URL.revokeObjectURL(item.outUrl)
    item.blob = blob
    item.outUrl = URL.createObjectURL(blob)
    item.progress = 100
    item.status = 'done'
  } catch (err) {
    if (ctrl.signal.aborted || err?.name === 'AbortError') {
      // 参数变化触发的打断：重新排队
      item.status = 'queued'
      item.progress = 0
    } else {
      console.error('压缩失败:', item.name, err)
      item.status = 'error'
      item.progress = 0
      item.error = err?.message || '压缩失败'
    }
  } finally {
    clearInterval(timer)
    if (currentCtrl === ctrl) currentCtrl = null
  }
}

/* ============================================================
   参数变化 → 全量重压
   ============================================================ */
const requeueAll = () => {
  if (!items.value.length) return
  // 打断正在处理的那张，队列会自动从头继续
  cancelCurrent()

  items.value.forEach((item) => {
    if (item.outUrl) {
      URL.revokeObjectURL(item.outUrl)
      item.outUrl = ''
    }
    item.blob = null
    item.error = ''
    item.status = 'queued'
    item.progress = 0
  })

  pump()
}

// 防抖：拖动滑块时不要每次 input 都重排整个队列
const debouncedRecompress = () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(requeueAll, 320)
}

/* ============================================================
   下载
   ============================================================ */
const downloadActive = () => {
  const item = activeItem.value
  if (!item || !item.blob) return
  saveBlob(item.blob, outputName(item))
}

const downloadZip = async () => {
  const list = doneItems.value
  if (!list.length || zipping.value) return

  zipping.value = true
  zipPercent.value = 0
  try {
    const zip = new JSZip()
    const used = new Set()
    list.forEach((item) => {
      zip.file(uniqueName(outputName(item), used), item.blob)
    })

    // 图片本身已压缩过，打包只用 STORE，速度最快
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' }, (meta) => {
      zipPercent.value = Math.round(meta.percent)
    })
    saveBlob(blob, `压缩图片-${list.length}张.zip`)
  } catch (err) {
    console.error('打包失败:', err)
  } finally {
    zipping.value = false
    zipPercent.value = 0
  }
}

/* ============================================================
   清理
   ============================================================ */
onBeforeUnmount(() => {
  cancelCurrent()
  clearTimeout(debounceTimer)
  squoosh.terminate()
  items.value.forEach((item) => {
    if (item.origUrl) URL.revokeObjectURL(item.origUrl)
    if (item.outUrl) URL.revokeObjectURL(item.outUrl)
  })
  items.value = []
})
</script>

<style scoped>
/* ============================================================
   图片压缩 —— 桌面端工具面板（批量队列版）
   与 PDFConvert / WaterMarker 共用同一套视觉语言
   复用 VuePress 主题变量，自动跟随明暗主题
   ============================================================ */
.squoosh-editor {
  /* 形状 */
  --sq-r-lg: 16px;
  --sq-r-md: 12px;
  --sq-r-sm: 9px;

  /* 语义色（全部继承站点主题） */
  --sq-bg: var(--vp-c-bg, #ffffff);
  --sq-bg-soft: var(--vp-c-bg-alt, #f6f6f7);
  --sq-bg-elv: var(--vp-c-bg-elv, #ffffff);
  --sq-line: var(--vp-c-divider, #e2e2e3);
  --sq-line-strong: var(--vp-c-border, #c2c2c4);
  --sq-t1: var(--vp-c-text, #3c3c43);
  --sq-t2: var(--vp-c-text-mute, rgba(60, 60, 67, 0.78));
  --sq-t3: var(--vp-c-text-subtle, rgba(60, 60, 67, 0.56));
  --sq-accent: var(--vp-c-accent, #299764);
  --sq-accent-soft: var(--vp-c-accent-soft, rgba(16, 185, 129, 0.14));
  --sq-accent-ink: #14724c;
  --sq-cta-bg: #1a7f5a;
  --sq-cta-hover: #15694a;
  --sq-cta-fg: #ffffff;
  --sq-stage: #e8eaee;
  --sq-veil: rgba(255, 255, 255, 0.74);
  --sq-shadow-1: 0 1px 2px rgba(16, 24, 40, 0.05);
  --sq-shadow-2: 0 12px 28px -16px rgba(16, 24, 40, 0.35);
  --sq-ease: cubic-bezier(0.2, 0.7, 0.3, 1);

  width: 100%;
  margin: 24px 0 8px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: var(--sq-t1);
  -webkit-font-smoothing: antialiased;
}

[data-theme='dark'] .squoosh-editor {
  /* 深色下内嵌块要比面板略亮，否则会像“挖空” */
  --sq-bg-soft: rgba(255, 255, 255, 0.045);
  --sq-t3: rgba(235, 235, 245, 0.6);
  --sq-accent-ink: #4fe0a0;
  --sq-cta-bg: #3dd68c;
  --sq-cta-hover: #57e0a1;
  --sq-cta-fg: #072b1d;
  --sq-stage: rgba(255, 255, 255, 0.05);
  --sq-veil: rgba(18, 20, 28, 0.7);
  --sq-shadow-1: 0 1px 2px rgba(0, 0, 0, 0.4);
  --sq-shadow-2: 0 14px 30px -14px rgba(0, 0, 0, 0.75);
}

/* 统一盒模型 */
.squoosh-editor *,
.squoosh-editor *::before,
.squoosh-editor *::after {
  box-sizing: border-box;
}

/* 隐藏的原生输入，由按钮触发 */
.sq-file {
  display: none;
}

/* 仅供读屏 */
.sq-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* ============================================================
   面板
   ============================================================ */
.sq-panel {
  border: 1px solid var(--sq-line);
  border-radius: var(--sq-r-lg);
  background: var(--sq-bg-elv);
  box-shadow: var(--sq-shadow-1);
  overflow: hidden;
}

.sq-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 20px 18px;
}

.sq-mark {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: var(--sq-r-md);
  display: grid;
  place-items: center;
  color: var(--sq-accent-ink);
  background: var(--sq-accent-soft);
}

.sq-mark svg {
  width: 22px;
  height: 22px;
}

.sq-heading {
  min-width: 0;
  padding-top: 1px;
}

.sq-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.2px;
  color: var(--sq-t1);
}

.sq-tag {
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0;
  padding: 4px 7px;
  border-radius: 6px;
  color: var(--sq-accent-ink);
  background: var(--sq-accent-soft);
}

.sq-sub {
  margin: 4px 0 0;
  padding: 0;
  border: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--sq-t2);
}

/* ============================================================
   空态选择区
   ============================================================ */
.sq-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: calc(100% - 40px);
  margin: 0 20px 20px;
  padding: 40px 24px;
  border: 1.5px dashed var(--sq-line-strong);
  border-radius: var(--sq-r-md);
  background: var(--sq-bg-soft);
  font-family: inherit;
  font-size: 14px;
  text-align: center;
  cursor: pointer;
  transition:
    border-color 0.2s var(--sq-ease),
    background 0.2s var(--sq-ease);
}

.sq-drop:hover {
  border-color: var(--sq-accent);
  background: var(--sq-accent-soft);
}

.sq-drop:focus-visible {
  outline: 2px solid var(--sq-accent);
  outline-offset: 2px;
}

.sq-drop-ico {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  color: var(--sq-accent-ink);
  background: var(--sq-bg-elv);
  box-shadow: var(--sq-shadow-1);
  transition: transform 0.2s var(--sq-ease);
}

.sq-drop:hover .sq-drop-ico {
  transform: translateY(-2px);
}

.sq-drop-ico svg {
  width: 22px;
  height: 22px;
}

.sq-drop-text {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.sq-drop-title {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--sq-t1);
}

.sq-drop-hint {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--sq-t2);
}

.sq-drop-cta {
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--sq-accent-ink);
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--sq-bg-elv);
  box-shadow: inset 0 0 0 1px var(--sq-line);
  transition: box-shadow 0.2s var(--sq-ease);
}

.sq-drop:hover .sq-drop-cta {
  box-shadow: inset 0 0 0 1px var(--sq-accent);
}

/* ============================================================
   顶部队列条
   ============================================================ */
.sq-rail {
  padding: 12px 20px 10px;
  border-top: 1px solid var(--sq-line);
  border-bottom: 1px solid var(--sq-line);
  background: var(--sq-bg-soft);
  transition:
    background 0.16s var(--sq-ease),
    box-shadow 0.16s var(--sq-ease);
}

.sq-rail.is-drag {
  background: var(--sq-accent-soft);
  box-shadow: inset 0 0 0 1px var(--sq-accent);
}

.sq-rail-list {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 2px 0 4px;
  list-style: none;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--sq-line-strong) transparent;
}

.sq-rail-list::-webkit-scrollbar {
  height: 6px;
}

.sq-rail-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--sq-line-strong);
}

.sq-rail-list::-webkit-scrollbar-track {
  background: transparent;
}

.sq-rail-item {
  position: relative;
  flex: none;
}

/* —— 单张缩略卡 —— */
.sq-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 86px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  text-align: center;
  cursor: pointer;
}

.sq-card:focus-visible {
  outline: none;
}

.sq-card-media {
  position: relative;
  display: block;
  width: 86px;
  height: 86px;
  border-radius: 10px;
  overflow: hidden;
  background: var(--sq-stage);
  box-shadow: inset 0 0 0 1px var(--sq-line);
  transition:
    box-shadow 0.16s var(--sq-ease),
    transform 0.16s var(--sq-ease);
}

.sq-card-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sq-card:hover .sq-card-media {
  transform: translateY(-1px);
}

.sq-card.is-active .sq-card-media {
  /* 内圈用底色做留白，外圈才是选中环，彩色缩略图上也能看清 */
  border: 3px solid var(--sq-accent);
}

.sq-card:focus-visible .sq-card-media {
  box-shadow:
    0 0 0 2px var(--sq-accent),
    0 0 0 4px var(--sq-accent-soft);
}

.sq-card.is-error .sq-card-media {
  box-shadow:
    0 0 0 2px var(--sq-bg-soft),
    0 0 0 3.5px #d9534f;
}

/* 进度遮罩 */
.sq-card-veil {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(8, 12, 20, 0.44);
}

.sq-card-veil--err {
  background: rgba(150, 32, 28, 0.52);
}

.sq-card-pct {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #fff;
  letter-spacing: -0.2px;
}

/* 底部进度条 */
.sq-card-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(8, 12, 20, 0.3);
}

.sq-card-bar i {
  display: block;
  height: 100%;
  border-radius: 0 999px 999px 0;
  background: var(--sq-accent);
  transition: width 0.2s linear;
}

.sq-card-cap {
  display: block;
  font-size: 11px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
  color: var(--sq-t2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sq-card.is-active .sq-card-cap {
  font-weight: 600;
  color: var(--sq-accent-ink);
}

.sq-card.is-error .sq-card-cap {
  color: #d9534f;
}

/* 移除按钮 */
.sq-card-x {
  position: absolute;
  top: 5px;
  right: 5px;
  display: grid;
  place-items: center;
  width: 17px;
  height: 17px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 1px 3px rgba(8, 12, 20, 0.32);
  color: #4a4a52;
  cursor: pointer;
  opacity: 0;
  transition:
    opacity 0.16s var(--sq-ease),
    color 0.16s var(--sq-ease),
    background 0.16s var(--sq-ease);
}

[data-theme='dark'] .sq-card-x {
  background: rgba(24, 26, 34, 0.92);
  border-color: rgba(255, 255, 255, 0.16);
  color: #e9e9ee;
}

.sq-card-x svg {
  width: 9px;
  height: 9px;
}

.sq-rail-item:hover .sq-card-x,
.sq-card.is-active + .sq-card-x,
.sq-card-x:focus-visible {
  opacity: 1;
}

.sq-card-x:hover {
  background: #d9534f;
  border-color: #d9534f;
  color: #fff;
}

@media (hover: none) {
  .sq-card-x {
    opacity: 1;
  }
}

/* 追加图片 */
.sq-card--add {
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 86px;
  height: 86px;
  border: 1.5px dashed var(--sq-line-strong);
  border-radius: 10px;
  background: var(--sq-bg-elv);
  color: var(--sq-t2);
  transition:
    border-color 0.16s var(--sq-ease),
    color 0.16s var(--sq-ease),
    background 0.16s var(--sq-ease);
}

.sq-card--add svg {
  width: 18px;
  height: 18px;
}

.sq-card-add-t {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
}

.sq-card--add:hover {
  border-color: var(--sq-accent);
  color: var(--sq-accent-ink);
  background: var(--sq-accent-soft);
}

/* ============================================================
   主体：预览 + 参数
   ============================================================ */
.sq-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 306px;
  gap: 18px;
  padding: 18px 20px;
  align-items: start;
}

.sq-stage-col {
  min-width: 0;
}

.sq-stage {
  position: relative;
  aspect-ratio: 3 / 2;
  border: 1px solid var(--sq-line);
  border-radius: var(--sq-r-md);
  background: var(--sq-stage);
  overflow: hidden;
}

.sq-compare,
.sq-single {
  position: absolute;
  inset: 0;
}

.sq-single {
  display: grid;
  place-items: center;
  padding: 10px;
}

.sq-single img {
  max-width: 100%;
  max-height: 100%;
  display: block;
  object-fit: contain;
}

/* 压缩中遮罩 */
.sq-busy {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  background: var(--sq-veil);
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

.sq-spin {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 2px solid var(--sq-line-strong);
  border-top-color: var(--sq-accent);
  animation: sq-spin 0.8s linear infinite;
}

@keyframes sq-spin {
  to {
    transform: rotate(360deg);
  }
}

.sq-busy-text {
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--sq-t1);
}

.sq-stage-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 8px 0 0;
  padding: 0;
  border: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--sq-t3);
}

.sq-file-name {
  max-width: 45%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--sq-t2);
}

.sq-note-sep {
  color: var(--sq-line-strong);
}

/* ============================================================
   参数面板
   ============================================================ */
.sq-controls {
  min-width: 0;
  padding: 4px 16px 16px;
  border: 1px solid var(--sq-line);
  border-radius: var(--sq-r-md);
  background: var(--sq-bg-soft);
}

.sq-field {
  padding: 12px 0;
  border-bottom: 1px solid var(--sq-line);
}

.sq-field-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.sq-label {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--sq-t1);
}

.sq-value {
  font-size: 12px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  color: var(--sq-t2);
}

.sq-select-wrap {
  position: relative;
}

.sq-select {
  width: 100%;
  height: 36px;
  padding: 0 28px 0 10px;
  appearance: none;
  -webkit-appearance: none;
  border: 1px solid var(--sq-line);
  border-radius: var(--sq-r-sm);
  background: var(--sq-bg-elv);
  font-family: inherit;
  font-size: 13px;
  color: var(--sq-t1);
  cursor: pointer;
  transition:
    border-color 0.18s var(--sq-ease),
    box-shadow 0.18s var(--sq-ease);
}

.sq-select:focus {
  outline: none;
  border-color: var(--sq-accent);
  box-shadow: 0 0 0 3px var(--sq-accent-soft);
}

.sq-chevron {
  position: absolute;
  top: 50%;
  right: 11px;
  width: 7px;
  height: 7px;
  margin-top: -5px;
  border-right: 1.6px solid var(--sq-t2);
  border-bottom: 1.6px solid var(--sq-t2);
  transform: rotate(45deg);
  pointer-events: none;
}

/* 滑块 */
.sq-range {
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: 100%;
  height: 16px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.sq-range::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: var(--sq-bg-elv);
  box-shadow: inset 0 0 0 1px var(--sq-line);
}

.sq-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -5px;
  border-radius: 50%;
  border: 2px solid var(--sq-bg-elv);
  background: var(--sq-accent);
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.3);
  transition: transform 0.15s var(--sq-ease);
}

.sq-range:hover::-webkit-slider-thumb {
  transform: scale(1.12);
}

.sq-range:focus-visible::-webkit-slider-thumb {
  outline: 2px solid var(--sq-accent);
  outline-offset: 2px;
}

.sq-range::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--sq-bg-elv);
  box-shadow: inset 0 0 0 1px var(--sq-line);
}

.sq-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--sq-bg-elv);
  background: var(--sq-accent);
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.3);
}

.sq-range::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--sq-accent);
}

/* 尺寸统计 */
.sq-stats {
  padding: 12px 0 2px;
}

.sq-stat {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 0;
}

.sq-stat-k {
  font-size: 12.5px;
  color: var(--sq-t2);
}

.sq-stat-v {
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--sq-t1);
}

.sq-stat--hl .sq-stat-v {
  color: var(--sq-accent-ink);
}

/* ============================================================
   按钮
   ============================================================ */
.sq-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 38px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: var(--sq-r-sm);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.18s var(--sq-ease),
    border-color 0.18s var(--sq-ease),
    color 0.18s var(--sq-ease),
    box-shadow 0.18s var(--sq-ease),
    transform 0.18s var(--sq-ease);
}

.sq-btn svg {
  width: 15px;
  height: 15px;
  flex: none;
}

.sq-btn:focus-visible {
  outline: 2px solid var(--sq-accent);
  outline-offset: 2px;
}

.sq-btn--ghost {
  color: var(--sq-t2);
  border-color: var(--sq-line);
  background: var(--sq-bg-elv);
}

.sq-btn--ghost:hover:not(:disabled) {
  color: var(--sq-t1);
  border-color: var(--sq-line-strong);
}

.sq-reset {
  width: 100%;
  margin-top: 14px;
}

.sq-btn--cta {
  min-width: 168px;
  color: var(--sq-cta-fg);
  background: var(--sq-cta-bg);
}

.sq-btn--cta:hover:not(:disabled) {
  background: var(--sq-cta-hover);
  box-shadow: var(--sq-shadow-2);
}

.sq-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.sq-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

/* ============================================================
   底部状态条
   ============================================================ */
.sq-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 20px;
  border-top: 1px solid var(--sq-line);
  background: var(--sq-bg-soft);
}

.sq-status {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 12.5px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  color: var(--sq-t2);
}

.sq-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--sq-line-strong);
  transition: background 0.2s var(--sq-ease);
}

.sq-dot.is-on {
  background: var(--sq-accent);
  box-shadow: 0 0 0 3px var(--sq-accent-soft);
}

.sq-dot.is-busy {
  background: var(--sq-accent);
  animation: sq-pulse 1.1s var(--sq-ease) infinite;
}

@keyframes sq-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 var(--sq-accent-soft);
  }
  50% {
    box-shadow: 0 0 0 4px var(--sq-accent-soft);
  }
}

.sq-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}

/* ============================================================
   对比滑块：修正第三方库的裁剪错位
   原库把覆盖层 <img> 设为「裁剪容器」的 100% 宽，
   覆盖层只有容器一半宽时，图片被压成左半边的放大裁剪，
   导致左侧永远看不到原图右半部分。这里让覆盖层图片与
   底层同宽（100cqw），只由容器负责裁剪。
   ============================================================ */
.sq-compare :deep(.img-comp) {
  max-width: 100%;
  margin: 0;
}

.sq-compare :deep(.img-comp__slider-wrapper) {
  container-type: inline-size;
}

.sq-compare :deep(.img-comp__figure::before) {
  background: transparent;
}

.sq-compare :deep(.img-comp__image) {
  max-width: none;
  object-fit: contain;
  object-position: center;
}

.sq-compare :deep(.img-comp__image-wrapper--overlay .img-comp__image) {
  width: 100cqw;
  max-width: none;
  object-fit: contain;
  object-position: center;
}

.sq-compare :deep(.img-comp__range) {
  cursor: ew-resize;
}

/* 分割线 */
.sq-compare :deep(.img-comp__slider) {
  width: 2px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 0 0 1px rgba(8, 12, 20, 0.22);
}

.sq-compare :deep(.img-comp__range--active ~ .img-comp__slider) {
  background: rgba(255, 255, 255, 0.94);
}

/* 手柄 */
.sq-compare :deep(.img-comp__thumb) {
  width: 42px;
  height: 42px;
  top: calc(50% - 21px);
  left: calc(50% - 21px);
  border-radius: 50%;
  color: #fff;
  background: rgba(10, 14, 24, 0.5);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow:
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.86),
    0 6px 18px rgba(0, 0, 0, 0.34);
  transition: transform 0.18s var(--sq-ease);
}

.sq-compare :deep(.img-comp__thumb-icon) {
  width: 23px;
  height: 12px;
}

@media (hover: hover) {
  .sq-compare :deep(.img-comp__range:hover ~ .img-comp__slider .img-comp__thumb) {
    transform: scale(1.07);
  }
}

/* 标签胶囊 */
.sq-compare :deep(.img-comp__caption) {
  bottom: 14px;
  color: #fff;
}

.sq-compare :deep(.img-comp__caption-body) {
  padding: 4px 9px;
  border-radius: 7px;
  background: rgba(8, 12, 20, 0.62);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0.02em;
  text-transform: none;
}

/* ============================================================
   响应式
   ============================================================ */
@media (min-width: 1180px) {
  .squoosh-editor {
    width: 900px;
    max-width: calc(100vw - 64px);
    margin-left: calc((100% - 900px) / 2);
  }
}

@media (max-width: 900px) {
  .sq-body {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .sq-controls {
    padding: 4px 14px 14px;
  }
}

@media (max-width: 719px) {
  .sq-head {
    padding: 16px 16px 14px;
  }

  .sq-drop {
    width: calc(100% - 32px);
    margin: 0 16px 16px;
    padding: 30px 18px;
  }

  .sq-rail {
    padding: 10px 16px 8px;
  }

  .sq-body {
    padding: 14px 16px;
  }

  .sq-foot {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 16px;
  }

  .sq-actions {
    width: 100%;
  }

  .sq-actions .sq-btn {
    flex: 1;
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .squoosh-editor *,
  .squoosh-editor *::before,
  .squoosh-editor *::after {
    transition: none !important;
    animation: none !important;
  }
}
</style>
