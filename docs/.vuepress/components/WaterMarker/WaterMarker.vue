<template>
  <div class="watermark-tool">
    <section class="wm-panel">
      <header class="wm-head">
        <span class="wm-mark" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="4.5" width="18" height="15" rx="2.6" />
            <circle cx="8.4" cy="9.6" r="1.4" />
            <path d="M4.6 17.4 9.2 12l2.9 3.3 2.3-2.5 4.1 4.6" />
          </svg>
        </span>
        <div class="wm-heading">
          <h2 class="wm-title">
            全屏斜水印
            <span class="wm-tag">倾斜 45°</span>
            <span class="wm-tag">本地处理</span>
          </h2>
          <p class="wm-sub">
            水印以 45° 斜向平铺铺满整张照片，字号、间距、连接线、颜色与不透明度均可调，导出为压缩 JPG，文件不离开这台设备。
          </p>
        </div>
      </header>

      <!-- 选择照片 -->
      <div
        class="wm-drop"
        :class="{ 'is-compact': !!previewUrl }"
        role="button"
        tabindex="0"
        aria-label="选择照片"
        @click="triggerUpload"
        @keydown.enter.prevent="triggerUpload"
        @keydown.space.prevent="triggerUpload"
        @dragover.prevent="onDragOver"
        @dragleave="onDragLeave"
        @drop.prevent="onDrop"
      >
        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          class="wm-file"
          @click.stop
          @change="onFileChange"
        />
        <span class="wm-drop-ico" aria-hidden="true">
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
        <span class="wm-drop-text">
          <span class="wm-drop-title">
            {{ previewUrl ? '更换照片' : '点击选择照片' }}
          </span>
          <span class="wm-drop-hint">
            {{
              previewUrl
                ? '也可以直接把新图片拖到这里'
                : '支持拖拽投放 · JPG / PNG / WebP'
            }}
          </span>
        </span>
        <span v-if="previewUrl" class="wm-drop-cta">重新选择</span>
      </div>

      <!-- 预览 + 参数 -->
      <div class="wm-body">
        <div class="wm-stage-col">
          <div class="wm-stage" :class="{ 'is-empty': !previewUrl }">
            <img
              v-if="previewUrl"
              :src="previewUrl"
              alt="水印预览"
              class="wm-img"
            />
            <div v-else class="wm-empty">
              <span class="wm-empty-ico" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="3" y="4.5" width="18" height="15" rx="2.6" />
                  <circle cx="8.4" cy="9.6" r="1.4" />
                  <path d="M4.6 17.4 9.2 12l2.9 3.3 2.3-2.5 4.1 4.6" />
                </svg>
              </span>
              <span class="wm-empty-t">照片预览</span>
              <span class="wm-empty-d">选择照片后，水印效果会显示在这里</span>
            </div>
          </div>
          <p class="wm-stage-note">
            预览为无损 PNG，下载为压缩 JPG（质量 {{ quality }}%）
          </p>
        </div>

        <div class="wm-controls">
          <div class="wm-field">
            <div class="wm-field-head">
              <label class="wm-label" for="watermarkInput">水印文字</label>
            </div>
            <input
              id="watermarkInput"
              v-model="watermarkText"
              class="wm-input"
              type="text"
              placeholder="输入水印内容"
              @keyup.enter="applyWatermark"
            />
          </div>

          <div class="wm-field">
            <div class="wm-field-head">
              <label class="wm-label" for="fontSizeRange">水印字号</label>
              <span class="wm-value">{{ fontSize }} px</span>
            </div>
            <input
              id="fontSizeRange"
              v-model.number="fontSize"
              class="wm-range"
              type="range"
              min="12"
              max="120"
            />
          </div>

          <div class="wm-field">
            <div class="wm-field-head">
              <label class="wm-label" for="spacingRange">水印间距</label>
              <span class="wm-value">{{ spacingScale.toFixed(1) }}×</span>
            </div>
            <input
              id="spacingRange"
              v-model.number="spacingScale"
              class="wm-range"
              type="range"
              min="0.4"
              max="2.5"
              step="0.1"
            />
          </div>

          <div class="wm-field wm-field--split">
            <div class="wm-subfield">
              <div class="wm-field-head">
                <label class="wm-label" for="lineStyleSelect">连接线</label>
              </div>
              <div class="wm-select-wrap">
                <select
                  id="lineStyleSelect"
                  v-model="lineStyle"
                  class="wm-select"
                >
                  <option value="none">无</option>
                  <option value="solid">实线</option>
                  <option value="dashed">虚线</option>
                  <option value="dotted">点线</option>
                </select>
                <span class="wm-chevron" aria-hidden="true"></span>
              </div>
            </div>
            <div class="wm-subfield">
              <div class="wm-field-head">
                <label class="wm-label" for="watermarkColorInput">颜色</label>
                <span class="wm-value">{{ watermarkColor }}</span>
              </div>
              <input
                id="watermarkColorInput"
                v-model="watermarkColor"
                class="wm-color"
                type="color"
              />
            </div>
          </div>

          <div class="wm-field">
            <div class="wm-field-head">
              <label class="wm-label" for="watermarkOpacityRange">不透明度</label>
              <span class="wm-value"
                >{{ Math.round(watermarkOpacity * 100) }}%</span
              >
            </div>
            <input
              id="watermarkOpacityRange"
              v-model.number="watermarkOpacity"
              class="wm-range"
              type="range"
              min="0"
              max="1"
              step="0.01"
            />
          </div>

          <div class="wm-field">
            <div class="wm-field-head">
              <label class="wm-label" for="qualityRange">JPG 质量</label>
              <span class="wm-value">{{ quality }}%</span>
            </div>
            <input
              id="qualityRange"
              v-model.number="quality"
              class="wm-range"
              type="range"
              min="10"
              max="100"
            />
          </div>

          <div class="wm-actions">
            <button class="wm-btn wm-btn--primary" @click="applyWatermark">
              生成水印
            </button>
            <button class="wm-btn wm-btn--ghost" @click="resetToOriginal">
              重置原图
            </button>
          </div>
        </div>
      </div>

      <!-- 底部状态与下载 -->
      <footer class="wm-foot">
        <div class="wm-status">
          <span class="wm-dot" :class="{ 'is-on': !!previewUrl }"></span>
          <span>{{
            previewUrl ? '已载入照片 · 可下载当前画面' : '尚未选择照片'
          }}</span>
        </div>
        <button
          class="wm-btn wm-btn--cta"
          :disabled="!canDownload"
          @click="downloadJPG"
        >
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
          下载 JPG（压缩）
        </button>
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from 'vue'

// ---------- 响应式状态 ----------
const fileInputRef = ref<HTMLInputElement | null>(null)
const previewUrl = ref<string | null>(null)
const watermarkText = ref('全屏斜水印')
const quality = ref(85)
const fontSize = ref(21)
const spacingScale = ref(1.4)
type LineStyle = 'none' | 'solid' | 'dashed' | 'dotted'
const lineStyle = ref<LineStyle>('dashed')
const watermarkColor = ref('#ffffff')
const watermarkOpacity = ref(0.09)

// 原始文件 & canvas
const currentFile = ref<File | null>(null)
const originalCanvas = ref<HTMLCanvasElement | null>(null) // 无任何水印
const watermarkedCanvas = ref<HTMLCanvasElement | null>(null) // 带水印的 canvas

// 预览用的 blob URL (用于释放)
let previewBlobUrl: string | null = null

// 计算是否可以下载
const canDownload = computed(() => {
  return watermarkedCanvas.value !== null
})

// ---------- 工具函数 ----------
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = (err) => reject(err)
      img.src = e.target?.result as string
    }
    reader.onerror = (err) => reject(err)
    reader.readAsDataURL(file)
  })
}

// 预览 canvas (PNG 无损预览)
function previewCanvas(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl)
      const url = URL.createObjectURL(blob!)
      previewUrl.value = url
      previewBlobUrl = url
      resolve(url)
    }, 'image/png')
  })
}

// 十六进制颜色 + 透明度 -> rgba()
function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// ---------- 核心: 生成全屏斜向平铺水印 ----------
function generateFullscreenDiagonalWatermark(
  sourceImg: HTMLImageElement,
  text: string,
  targetWidth: number,
  targetHeight: number,
  fontSize: number,
  spacingScale: number,
  lineStyle: LineStyle,
  color: string,
  opacity: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')!

  // 绘制原图
  ctx.drawImage(sourceImg, 0, 0, targetWidth, targetHeight)

  const watermarkText = text.trim()
  if (!watermarkText) return canvas

  // 水印参数
  const angle = (-45 * Math.PI) / 180
  // 规则方格间距（让连接线能在 45° 斜向上精确平铺）
  const stepX = fontSize * 4.0 * spacingScale
  const stepY = stepX

  ctx.font = `700 ${fontSize}px "Segoe UI", "PingFang SC", Roboto, system-ui, sans-serif`
  const metrics = ctx.measureText(watermarkText)

  // 平铺覆盖
  const diag = Math.sqrt(targetWidth * targetWidth + targetHeight * targetHeight)
  const startX = -diag * 0.3
  const startY = -diag * 0.2
  const rows = Math.ceil((targetHeight + diag * 0.8) / stepY) + 2
  const cols = Math.ceil((targetWidth + diag * 0.8) / stepX) + 2

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * stepX
      const y = startY + r * stepY

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)

      // 连接线：在 -45° 旋转坐标系内绘制十字，整体渲染为 45° 斜向平铺网格
      if (lineStyle !== 'none') {
        ctx.strokeStyle = hexToRgba(color, opacity)
        ctx.lineWidth = Math.max(1, fontSize * 0.03)
        ctx.lineCap = 'round'
        if (lineStyle === 'dashed') {
          ctx.setLineDash([fontSize * 0.5, fontSize * 0.4])
        } else if (lineStyle === 'dotted') {
          ctx.setLineDash([Math.max(1.5, fontSize * 0.06), fontSize * 0.45])
        } else {
          ctx.setLineDash([])
        }
        const L = Math.SQRT2 * stepX
        ctx.beginPath()
        ctx.moveTo(-L, 0)
        ctx.lineTo(L, 0)
        ctx.moveTo(0, -L)
        ctx.lineTo(0, L)
        ctx.stroke()
        ctx.setLineDash([])
      }

      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
      ctx.shadowBlur = 16
      ctx.shadowOffsetX = 2
      ctx.shadowOffsetY = 2

      ctx.fillStyle = hexToRgba(color, opacity)
      ctx.font = `700 ${fontSize}px "Segoe UI", "PingFang SC", Roboto, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(watermarkText, 0, 0)

      ctx.shadowBlur = 0
      ctx.shadowOffsetX = 0
      ctx.shadowOffsetY = 0
      ctx.strokeStyle = hexToRgba(color, opacity)
      ctx.lineWidth = 1.8
      ctx.strokeText(watermarkText, 0, 0)

      ctx.restore()
    }
  }

  return canvas
}

// ---------- 应用水印 ----------
async function applyWatermark() {
  if (!currentFile.value) {
    alert('请先上传一张照片！')
    return
  }

  const text = watermarkText.value.trim() || ' '
  try {
    const img = await loadImageFromFile(currentFile.value)
    let w = img.naturalWidth || img.width
    let h = img.naturalHeight || img.height
    const MAX_DIM = 2400
    if (w > MAX_DIM || h > MAX_DIM) {
      const ratio = Math.min(MAX_DIM / w, MAX_DIM / h)
      w = Math.round(w * ratio)
      h = Math.round(h * ratio)
    }

    const canvas = generateFullscreenDiagonalWatermark(img, text, w, h, fontSize.value, spacingScale.value, lineStyle.value, watermarkColor.value, watermarkOpacity.value)
    watermarkedCanvas.value = canvas

    // 预览 (无损 PNG)
    await previewCanvas(canvas)
  } catch (err) {
    console.error(err)
    alert('生成水印失败，请重试。')
  }
}

// ---------- 重置 ----------
async function resetToOriginal() {
  if (!currentFile.value) {
    previewUrl.value = null
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl)
      previewBlobUrl = null
    }
    watermarkedCanvas.value = null
    return
  }

  try {
    const img = await loadImageFromFile(currentFile.value)
    const canvas = document.createElement('canvas')
    const w = img.naturalWidth || img.width
    const h = img.naturalHeight || img.height
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)

    originalCanvas.value = canvas
    watermarkedCanvas.value = canvas

    await previewCanvas(canvas)
  } catch (err) {
    console.error(err)
    alert('重置失败，请重新上传。')
  }
}

// ---------- 下载: JPG 压缩 ----------
function downloadJPG() {
  if (!watermarkedCanvas.value) {
    alert('请先上传图片并生成水印！')
    return
  }

  const qualityValue = quality.value / 100
  const link = document.createElement('a')
  link.download = `watermarked_${Date.now()}.jpg`
  link.href = watermarkedCanvas.value.toDataURL('image/jpeg', qualityValue)
  link.click()
}

// ---------- 上传事件 ----------
function triggerUpload() {
  fileInputRef.value?.click()
}

// 拖拽高亮交给 CSS 类控制，避免硬编码颜色与明暗主题冲突
function onDragOver(e: DragEvent) {
  e.preventDefault()
  const target = e.currentTarget as HTMLElement
  target.classList.add('is-drag')
}

function onDragLeave(e: DragEvent) {
  const target = e.currentTarget as HTMLElement
  target.classList.remove('is-drag')
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  const target = e.currentTarget as HTMLElement
  target.classList.remove('is-drag')

  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    handleFile(files[0])
  }
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    await handleFile(file)
  }
  // 重置 input 以便重复上传同一文件
  input.value = ''
}

async function handleFile(file: File) {
  currentFile.value = file

  if (previewBlobUrl) {
    URL.revokeObjectURL(previewBlobUrl)
    previewBlobUrl = null
  }

  try {
    const img = await loadImageFromFile(file)
    const canvas = document.createElement('canvas')
    const w = img.naturalWidth || img.width
    const h = img.naturalHeight || img.height
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)

    originalCanvas.value = canvas
    watermarkedCanvas.value = canvas

    await previewCanvas(canvas)

    if (!watermarkText.value.trim()) {
      watermarkText.value = '全屏斜水印'
    }
  } catch (err) {
    console.error(err)
    alert('图片加载失败，请换一张。')
  }
}

// ---------- 清理 ----------
onBeforeUnmount(() => {
  if (previewBlobUrl) {
    URL.revokeObjectURL(previewBlobUrl)
    previewBlobUrl = null
  }
})
</script>

<style scoped>
/* ============================================================
   全屏斜水印 —— 桌面端工具面板
   与 PDFConvert 共用同一套视觉语言（面板外壳 / 头部 / 按钮 / 焦点环）
   复用 VuePress 主题变量，自动跟随明暗主题
   ============================================================ */
.watermark-tool {
  /* 形状 */
  --wm-r-lg: 16px;
  --wm-r-md: 12px;
  --wm-r-sm: 9px;

  /* 语义色（全部继承站点主题） */
  --wm-bg: var(--vp-c-bg, #ffffff);
  --wm-bg-soft: var(--vp-c-bg-alt, #f6f6f7);
  --wm-bg-elv: var(--vp-c-bg-elv, #ffffff);
  --wm-line: var(--vp-c-divider, #e2e2e3);
  --wm-line-strong: var(--vp-c-border, #c2c2c4);
  --wm-t1: var(--vp-c-text, #3c3c43);
  --wm-t2: var(--vp-c-text-mute, rgba(60, 60, 67, 0.78));
  --wm-t3: var(--vp-c-text-subtle, rgba(60, 60, 67, 0.56));
  --wm-accent: var(--vp-c-accent, #299764);
  --wm-accent-soft: var(--vp-c-accent-soft, rgba(16, 185, 129, 0.14));
  --wm-accent-ink: #14724c;
  --wm-cta-bg: #1a7f5a;
  --wm-cta-hover: #15694a;
  --wm-cta-fg: #ffffff;
  --wm-stage: #e8eaee;
  --wm-shadow-1: 0 1px 2px rgba(16, 24, 40, 0.05);
  --wm-shadow-2: 0 12px 28px -16px rgba(16, 24, 40, 0.35);
  --wm-ease: cubic-bezier(0.2, 0.7, 0.3, 1);

  width: 100%;
  margin: 24px 0 8px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: var(--wm-t1);
  -webkit-font-smoothing: antialiased;
}

[data-theme='dark'] .watermark-tool {
  /* 深色下内嵌块要比面板略亮，否则会像“挖空” */
  --wm-bg-soft: rgba(255, 255, 255, 0.045);
  --wm-t3: rgba(235, 235, 245, 0.6);
  --wm-accent-ink: #4fe0a0;
  --wm-cta-bg: #3dd68c;
  --wm-cta-hover: #57e0a1;
  --wm-cta-fg: #072b1d;
  --wm-stage: rgba(255, 255, 255, 0.05);
  --wm-shadow-1: 0 1px 2px rgba(0, 0, 0, 0.4);
  --wm-shadow-2: 0 14px 30px -14px rgba(0, 0, 0, 0.75);
}

/* 统一盒模型 */
.watermark-tool *,
.watermark-tool *::before,
.watermark-tool *::after {
  box-sizing: border-box;
}

/* 隐藏的原生输入，仍可由 JS 触发 */
.wm-file {
  display: none;
}

/* ============================================================
   面板
   ============================================================ */
.wm-panel {
  border: 1px solid var(--wm-line);
  border-radius: var(--wm-r-lg);
  background: var(--wm-bg-elv);
  box-shadow: var(--wm-shadow-1);
  overflow: hidden;
}

.wm-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 20px 18px;
}

.wm-mark {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: var(--wm-r-md);
  display: grid;
  place-items: center;
  color: var(--wm-accent-ink);
  background: var(--wm-accent-soft);
}

.wm-mark svg {
  width: 22px;
  height: 22px;
}

.wm-heading {
  min-width: 0;
  padding-top: 1px;
}

.wm-title {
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
  color: var(--wm-t1);
}

.wm-tag {
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0;
  padding: 4px 7px;
  border-radius: 6px;
  color: var(--wm-accent-ink);
  background: var(--wm-accent-soft);
}

.wm-sub {
  margin: 4px 0 0;
  padding: 0;
  border: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--wm-t2);
}

/* ============================================================
   选择区
   ============================================================ */
.wm-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 0 20px 16px;
  padding: 26px 24px;
  border: 1.5px dashed var(--wm-line-strong);
  border-radius: var(--wm-r-md);
  background: var(--wm-bg-soft);
  text-align: center;
  cursor: pointer;
  outline: none;
  transition:
    border-color 0.2s var(--wm-ease),
    background 0.2s var(--wm-ease),
    box-shadow 0.2s var(--wm-ease);
}

.wm-drop:hover,
.wm-drop.is-drag {
  border-color: var(--wm-accent);
  background: var(--wm-accent-soft);
}

.wm-drop:focus-visible {
  outline: 2px solid var(--wm-accent);
  outline-offset: 2px;
}

.wm-drop-ico {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  color: var(--wm-accent-ink);
  background: var(--wm-bg-elv);
  box-shadow: var(--wm-shadow-1);
  transition: transform 0.2s var(--wm-ease);
}

.wm-drop:hover .wm-drop-ico,
.wm-drop.is-drag .wm-drop-ico {
  transform: translateY(-2px);
}

.wm-drop-ico svg {
  width: 22px;
  height: 22px;
}

.wm-drop-text {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.wm-drop-title {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--wm-t1);
}

.wm-drop-hint {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--wm-t2);
}

/* 已载入照片后的紧凑态 */
.wm-drop.is-compact {
  flex-direction: row;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  padding: 12px 14px;
  border-style: solid;
  border-color: var(--wm-line);
  text-align: left;
}

.wm-drop.is-compact:hover,
.wm-drop.is-compact.is-drag {
  border-color: var(--wm-accent);
}

.wm-drop.is-compact .wm-drop-ico {
  width: 34px;
  height: 34px;
  flex: none;
}

.wm-drop.is-compact .wm-drop-ico svg {
  width: 17px;
  height: 17px;
}

.wm-drop.is-compact .wm-drop-text {
  flex: 1;
  gap: 1px;
}

.wm-drop.is-compact .wm-drop-title {
  font-size: 13.5px;
}

.wm-drop.is-compact .wm-drop-hint {
  font-size: 12px;
}

.wm-drop-cta {
  flex: none;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--wm-accent-ink);
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--wm-bg-soft);
  transition: background 0.2s var(--wm-ease);
}

.wm-drop.is-compact:hover .wm-drop-cta {
  background: var(--wm-bg-elv);
}

/* ============================================================
   主体：预览 + 参数
   ============================================================ */
.wm-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 306px;
  gap: 18px;
  padding: 0 20px 18px;
  align-items: start;
}

.wm-stage-col {
  min-width: 0;
}

.wm-stage {
  position: relative;
  aspect-ratio: 4 / 3;
  border: 1px solid var(--wm-line);
  border-radius: var(--wm-r-md);
  background: var(--wm-stage);
  overflow: hidden;
}

.wm-stage.is-empty {
  border-style: dashed;
}

/* 绝对定位 + contain：任意比例的图片都不会撑破画框 */
.wm-img {
  position: absolute;
  top: 10px;
  left: 10px;
  width: calc(100% - 20px);
  height: calc(100% - 20px);
  display: block;
  object-fit: contain;
  filter: drop-shadow(0 1px 2px rgba(16, 24, 40, 0.2))
    drop-shadow(0 6px 12px rgba(16, 24, 40, 0.12));
}

.wm-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px;
  text-align: center;
}

.wm-empty-ico {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  margin-bottom: 2px;
  border-radius: 50%;
  color: var(--wm-t3);
  background: var(--wm-bg-elv);
  box-shadow: var(--wm-shadow-1);
}

.wm-empty-ico svg {
  width: 20px;
  height: 20px;
}

.wm-empty-t {
  font-size: 13px;
  font-weight: 600;
  color: var(--wm-t2);
}

.wm-empty-d {
  font-size: 12px;
  line-height: 1.5;
  color: var(--wm-t3);
}

.wm-stage-note {
  margin: 8px 0 0;
  padding: 0;
  border: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--wm-t3);
}

/* ============================================================
   参数面板
   ============================================================ */
.wm-controls {
  min-width: 0;
  padding: 4px 16px 16px;
  border: 1px solid var(--wm-line);
  border-radius: var(--wm-r-md);
  background: var(--wm-bg-soft);
}

.wm-field {
  padding: 12px 0;
  border-bottom: 1px solid var(--wm-line);
}

.wm-field:last-of-type {
  border-bottom: 0;
}

.wm-field-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.wm-label {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--wm-t1);
}

.wm-value {
  font-size: 12px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  color: var(--wm-t2);
  white-space: nowrap;
}

.wm-field--split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.wm-subfield {
  min-width: 0;
}

/* 文本框 / 下拉 */
.wm-input,
.wm-select {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--wm-line);
  border-radius: var(--wm-r-sm);
  background: var(--wm-bg-elv);
  font-family: inherit;
  font-size: 13px;
  line-height: 1;
  color: var(--wm-t1);
  transition:
    border-color 0.18s var(--wm-ease),
    box-shadow 0.18s var(--wm-ease);
}

.wm-input::placeholder {
  color: var(--wm-t3);
}

.wm-input:focus,
.wm-select:focus {
  outline: none;
  border-color: var(--wm-accent);
  box-shadow: 0 0 0 3px var(--wm-accent-soft);
}

.wm-select-wrap {
  position: relative;
}

.wm-select {
  appearance: none;
  -webkit-appearance: none;
  padding-right: 28px;
  cursor: pointer;
}

.wm-chevron {
  position: absolute;
  top: 50%;
  right: 11px;
  width: 7px;
  height: 7px;
  margin-top: -5px;
  border-right: 1.6px solid var(--wm-t2);
  border-bottom: 1.6px solid var(--wm-t2);
  transform: rotate(45deg);
  pointer-events: none;
}

/* 颜色选择 */
.wm-color {
  width: 100%;
  height: 36px;
  padding: 3px;
  border: 1px solid var(--wm-line);
  border-radius: var(--wm-r-sm);
  background: var(--wm-bg-elv);
  cursor: pointer;
  transition:
    border-color 0.18s var(--wm-ease),
    box-shadow 0.18s var(--wm-ease);
}

.wm-color::-webkit-color-swatch-wrapper {
  padding: 0;
}

.wm-color::-webkit-color-swatch {
  border: 0;
  border-radius: 6px;
}

.wm-color::-moz-color-swatch {
  border: 0;
  border-radius: 6px;
}

.wm-color:focus {
  outline: none;
  border-color: var(--wm-accent);
  box-shadow: 0 0 0 3px var(--wm-accent-soft);
}

/* 滑块 */
.wm-range {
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

.wm-range::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: var(--wm-bg-elv);
  box-shadow: inset 0 0 0 1px var(--wm-line);
}

.wm-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -5px;
  border-radius: 50%;
  border: 2px solid var(--wm-bg-elv);
  background: var(--wm-accent);
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.3);
  transition: transform 0.15s var(--wm-ease);
}

.wm-range:hover::-webkit-slider-thumb {
  transform: scale(1.12);
}

.wm-range:focus-visible::-webkit-slider-thumb {
  outline: 2px solid var(--wm-accent);
  outline-offset: 2px;
}

.wm-range::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--wm-bg-elv);
  box-shadow: inset 0 0 0 1px var(--wm-line);
}

.wm-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--wm-bg-elv);
  background: var(--wm-accent);
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.3);
}

.wm-range::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--wm-accent);
}

/* ============================================================
   按钮
   ============================================================ */
.wm-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.wm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 38px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: var(--wm-r-sm);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition:
    background 0.18s var(--wm-ease),
    border-color 0.18s var(--wm-ease),
    color 0.18s var(--wm-ease),
    box-shadow 0.18s var(--wm-ease),
    transform 0.18s var(--wm-ease);
}

.wm-btn:focus-visible {
  outline: 2px solid var(--wm-accent);
  outline-offset: 2px;
}

.wm-btn--primary {
  flex: 1;
  color: var(--wm-cta-fg);
  background: var(--wm-cta-bg);
}

.wm-btn--primary:hover {
  background: var(--wm-cta-hover);
  box-shadow: var(--wm-shadow-2);
}

.wm-btn--ghost {
  flex: none;
  color: var(--wm-t2);
  border-color: var(--wm-line);
  background: var(--wm-bg-elv);
}

.wm-btn--ghost:hover {
  color: var(--wm-t1);
  border-color: var(--wm-line-strong);
}

.wm-btn--cta {
  flex: none;
  min-width: 156px;
  color: var(--wm-cta-fg);
  background: var(--wm-cta-bg);
}

.wm-btn--cta:hover:not(:disabled) {
  background: var(--wm-cta-hover);
  box-shadow: var(--wm-shadow-2);
}

.wm-btn--cta svg {
  width: 15px;
  height: 15px;
}

.wm-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.wm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

/* ============================================================
   底部状态条
   ============================================================ */
.wm-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 20px;
  border-top: 1px solid var(--wm-line);
  background: var(--wm-bg-soft);
}

.wm-status {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--wm-t2);
}

.wm-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--wm-line-strong);
  transition: background 0.2s var(--wm-ease);
}

.wm-dot.is-on {
  background: var(--wm-accent);
  box-shadow: 0 0 0 3px var(--wm-accent-soft);
}

/* ============================================================
   响应式
   ============================================================ */
@media (min-width: 1180px) {
  .watermark-tool {
    width: 900px;
    max-width: calc(100vw - 64px);
    margin-left: calc((100% - 900px) / 2);
  }
}

@media (max-width: 900px) {
  .wm-body {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .wm-controls {
    padding: 4px 14px 14px;
  }
}

@media (max-width: 719px) {
  .wm-head {
    padding: 16px 16px 14px;
  }

  .wm-drop {
    margin: 0 16px;
    padding: 22px 18px;
  }

  .wm-body {
    padding: 0 16px 14px;
  }

  .wm-foot {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 16px;
  }

  .wm-btn--cta {
    width: 100%;
  }

  .wm-actions {
    flex-wrap: wrap;
  }

  .wm-btn--ghost {
    flex: 1 1 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .watermark-tool *,
  .watermark-tool *::before,
  .watermark-tool *::after {
    transition: none !important;
    animation: none !important;
  }
}
</style>
