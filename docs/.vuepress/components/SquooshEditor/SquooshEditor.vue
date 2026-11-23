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
          </h2>
          <p class="sq-sub">
            在浏览器内用真实编解码器重新压缩，支持 MozJPEG / WebP / AVIF /
            OxiPNG；可拖动对比画质，图片不会上传。
          </p>
        </div>
      </header>

      <!-- ================= 空态：选择图片 ================= -->
      <template v-if="!originalFile">
        <input
          id="sq-file-input"
          ref="fileInput"
          class="sq-file"
          type="file"
          accept="image/*"
          @change="handleFileChange"
        />
        <button
          type="button"
          class="sq-drop"
          @click="fileInput?.click()"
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
            <span class="sq-drop-title">点击选择图片</span>
            <span class="sq-drop-hint">
              也可以直接把图片拖到这里 · JPG / PNG / WebP / AVIF
            </span>
          </span>
          <span class="sq-drop-cta">选择图片</span>
        </button>
      </template>

      <!-- ================= 编辑态 ================= -->
      <div v-else class="sq-body">
        <div class="sq-stage-col">
          <div class="sq-stage">
            <div v-if="compressedUrl && originalUrl" class="sq-compare">
              <img-comp-slider
                :img="[originalUrl, compressedUrl]"
                beforeLabel="原图"
                afterLabel="压缩后"
              />
            </div>
            <div v-else class="sq-single">
              <img :src="originalUrl" alt="原图预览" />
            </div>

            <div v-if="isCompressing" class="sq-busy" role="status">
              <span class="sq-spin" aria-hidden="true"></span>
              <span class="sq-busy-text">正在压缩…</span>
            </div>
          </div>
          <p class="sq-stage-note">
            拖动中间手柄，对比压缩前后的画质差异
          </p>
        </div>

        <div class="sq-controls">
          <div class="sq-field">
            <div class="sq-field-head">
              <label class="sq-label" for="sq-codec">输出格式</label>
            </div>
            <div class="sq-select-wrap">
              <select
                id="sq-codec"
                v-model="selectedCodec"
                class="sq-select"
                @change="recompress"
              >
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
              <span class="sq-stat-k">原始大小</span>
              <span class="sq-stat-v">{{ formatSize(originalFile.size) }}</span>
            </div>
            <div class="sq-stat">
              <span class="sq-stat-k">压缩后</span>
              <span class="sq-stat-v">{{
                compressedBlob ? formatSize(compressedBlob.size) : '—'
              }}</span>
            </div>
            <div class="sq-stat sq-stat--hl">
              <span class="sq-stat-k">体积变化</span>
              <span class="sq-stat-v">{{
                compressedBlob ? '−' + savingPercentage : '—'
              }}</span>
            </div>
          </div>

          <button class="sq-btn sq-btn--ghost sq-reset" @click="reset">
            处理另一张
          </button>
        </div>
      </div>

      <!-- ================= 底部状态与下载 ================= -->
      <footer class="sq-foot">
        <div class="sq-status">
          <span
            class="sq-dot"
            :class="{ 'is-on': !!compressedBlob, 'is-busy': isCompressing }"
          ></span>
          <span v-if="isCompressing">正在压缩…</span>
          <span v-else-if="compressedBlob">
            压缩完成 ·
            {{ selectedCodec === 'mozjpeg' ? 'JPG' : selectedCodec.toUpperCase() }}
          </span>
          <span v-else>尚未生成结果</span>
        </div>
        <button
          class="sq-btn sq-btn--cta"
          :disabled="!compressedBlob || isCompressing"
          @click="downloadResult"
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
          下载压缩图片
        </button>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { Squoosh } from '@bit-blazer/squoosh'
import { ImgCompSlider } from 'img-comp-slider'
import 'img-comp-slider/dist/style.css'

// 初始化 Squoosh 实例，使用默认 CDN 加载 WASM 编解码器
const squoosh = new Squoosh()

const fileInput = ref(null)
const originalFile = ref(null)
const originalUrl = ref('')
const compressedBlob = ref(null)
const compressedUrl = ref('')
const isCompressing = ref(false)

// 当前选择的格式与质量
const selectedCodec = ref('mozjpeg')
const quality = ref(75)

// 用于防抖的计时器
let debounceTimer = null

// 判断当前格式是否支持“质量”参数（OxiPNG 通常是无损优化，不一定使用这个滑块）
const supportsQuality = computed(() => {
  return ['mozjpeg', 'webp', 'avif'].includes(selectedCodec.value)
})

// 计算节省的空间百分比
const savingPercentage = computed(() => {
  if (!originalFile.value || !compressedBlob.value) return '0%'
  const originalSize = originalFile.value.size
  const compressedSize = compressedBlob.value.size
  if (originalSize === 0) return '0%'
  const saved = ((originalSize - compressedSize) / originalSize) * 100
  return `${saved.toFixed(1)}%`
})

// 格式化文件大小
const formatSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 处理文件选择
const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (file && file.type.startsWith('image/')) {
    loadFile(file)
  }
}

const handleDrop = (event) => {
  const file = event.dataTransfer.files[0]
  if (file && file.type.startsWith('image/')) {
    loadFile(file)
  }
}

const loadFile = async (file) => {
  // 清理旧状态
  if (originalUrl.value) URL.revokeObjectURL(originalUrl.value)
  if (compressedUrl.value) URL.revokeObjectURL(compressedUrl.value)

  originalFile.value = file
  originalUrl.value = URL.createObjectURL(file)
  compressedBlob.value = null
  compressedUrl.value = ''
  quality.value = 75 // 重置质量

  // 自动执行一次初始压缩
  await recompress()
}

// 核心压缩逻辑
const recompress = async () => {
  if (!originalFile.value || isCompressing.value) return

  isCompressing.value = true
  try {
    // 1. 解码为 ImageData
    let imageData = await squoosh.decode(originalFile.value)

    // 2. 构建编码选项。如果格式不支持质量，则传空对象使用默认优化。
    const encodeOptions = {}
    if (supportsQuality.value) {
      // 注意：不同编解码器的质量参数范围可能不同（例如 AVIF 常用 0-100），
      // 这里统一映射为 1-100 的滑块值，库内部通常会处理。
      encodeOptions.quality = quality.value
    }

    // 3. 编码为 Blob
    const blob = await squoosh.encodeToBlob(imageData, {
      codec: selectedCodec.value,
      options: encodeOptions,
    })

    // 4. 更新预览
    compressedBlob.value = blob
    if (compressedUrl.value) URL.revokeObjectURL(compressedUrl.value)
    compressedUrl.value = URL.createObjectURL(blob)
  } catch (err) {
    console.error('压缩失败:', err)
  } finally {
    isCompressing.value = false
  }
}

// 防抖：拖动滑块时不要每次都立即压缩
const debouncedRecompress = () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    recompress()
  }, 300)
}

// 下载结果
const downloadResult = () => {
  if (!compressedBlob.value) return
  const link = document.createElement('a')
  link.href = compressedUrl.value
  // 根据格式设置扩展名
  const ext = selectedCodec.value === 'mozjpeg' ? 'jpg' : selectedCodec.value
  link.download = `compressed.${ext}`
  link.click()
}

// 重置
const reset = () => {
  if (originalUrl.value) URL.revokeObjectURL(originalUrl.value)
  if (compressedUrl.value) URL.revokeObjectURL(compressedUrl.value)
  originalFile.value = null
  originalUrl.value = ''
  compressedBlob.value = null
  compressedUrl.value = ''
}

// 清理资源
onBeforeUnmount(() => {
  squoosh.terminate()
  if (originalUrl.value) URL.revokeObjectURL(originalUrl.value)
  if (compressedUrl.value) URL.revokeObjectURL(compressedUrl.value)
  clearTimeout(debounceTimer)
})
</script>

<style scoped>
/* ============================================================
   图片压缩 —— 桌面端工具面板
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
   主体：预览 + 参数
   ============================================================ */
.sq-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 306px;
  gap: 18px;
  padding: 0 20px 18px;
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
  color: var(--sq-t1);
}

.sq-stage-note {
  margin: 8px 0 0;
  padding: 0;
  border: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--sq-t3);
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
  cursor: pointer;
  transition:
    background 0.18s var(--sq-ease),
    border-color 0.18s var(--sq-ease),
    color 0.18s var(--sq-ease),
    box-shadow 0.18s var(--sq-ease),
    transform 0.18s var(--sq-ease);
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

.sq-btn--ghost:hover {
  color: var(--sq-t1);
  border-color: var(--sq-line-strong);
}

.sq-reset {
  width: 100%;
  margin-top: 14px;
}

.sq-btn--cta {
  flex: none;
  min-width: 156px;
  color: var(--sq-cta-fg);
  background: var(--sq-cta-bg);
}

.sq-btn--cta:hover:not(:disabled) {
  background: var(--sq-cta-hover);
  box-shadow: var(--sq-shadow-2);
}

.sq-btn--cta svg {
  width: 15px;
  height: 15px;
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

  .sq-body {
    padding: 0 16px 14px;
  }

  .sq-foot {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 16px;
  }

  .sq-btn--cta {
    width: 100%;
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
