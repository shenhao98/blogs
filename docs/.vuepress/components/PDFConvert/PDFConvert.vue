<template>
  <div class="pdf-to-image">
    <input
      id="p2i-file"
      class="p2i-file"
      type="file"
      accept="application/pdf"
      :disabled="loading"
      aria-label="选择 PDF 文件"
      @change="handleFileChange"
    />

    <!-- ================= 工具面板 ================= -->
    <section class="p2i-panel">
      <header class="p2i-head">
        <span class="p2i-mark" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
            <path d="M9 13h4M9 17h6" />
          </svg>
        </span>
        <div class="p2i-heading">
          <h2 class="p2i-title">
            PDF 转图片
            <span class="p2i-tag">本地处理</span>
          </h2>
          <p class="p2i-sub">把整份 PDF 逐页导出为 2× 高清 PNG，文件不离开这台设备。</p>
        </div>
      </header>

      <!-- 转换中 -->
      <div v-if="loading" class="p2i-busy" role="status" aria-live="polite">
        <div class="p2i-busy-top">
          <span class="p2i-spin" aria-hidden="true"></span>
          <span class="p2i-busy-label">正在逐页转换…</span>
          <span class="p2i-busy-pct">{{ progress || '0%' }}</span>
        </div>
        <div class="p2i-bar">
          <div class="p2i-bar-fill" :style="{ width: progress || '0%' }"></div>
        </div>
        <p class="p2i-busy-hint">页数较多时需要一点时间，请保持当前标签页在前台。</p>
      </div>

      <!-- 选择文件 -->
      <label v-else for="p2i-file" class="p2i-drop" :class="{ 'is-compact': images.length > 0 }">
        <span class="p2i-drop-ico" aria-hidden="true">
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
        <span class="p2i-drop-text">
          <span class="p2i-drop-title">
            {{ images.length > 0 ? '重新选择 PDF' : '点击选择 PDF 文件' }}
          </span>
          <span class="p2i-drop-hint">支持多页文档 · 输出无损 PNG · 不上传服务器</span>
        </span>
        <span v-if="images.length > 0" class="p2i-drop-cta">更换</span>
      </label>

      <!-- 空态流程说明 -->
      <div v-if="!images.length && !loading" class="p2i-steps">
        <div class="p2i-step">
          <span class="p2i-step-no">1</span>
          <span class="p2i-step-main">
            <span class="p2i-step-t">选择 PDF</span>
            <span class="p2i-step-d">在本地读取文件</span>
          </span>
        </div>
        <div class="p2i-step">
          <span class="p2i-step-no">2</span>
          <span class="p2i-step-main">
            <span class="p2i-step-t">逐页转换</span>
            <span class="p2i-step-d">2× 高清渲染</span>
          </span>
        </div>
        <div class="p2i-step">
          <span class="p2i-step-no">3</span>
          <span class="p2i-step-main">
            <span class="p2i-step-t">下载结果</span>
            <span class="p2i-step-d">ZIP 或单页 PNG</span>
          </span>
        </div>
      </div>
    </section>

    <!-- ================= 转换结果 ================= -->
    <section v-if="images.length > 0" class="p2i-result">
      <div class="p2i-bar-row">
        <div class="p2i-meta">
          <span class="p2i-meta-line">
            <span class="p2i-count">{{ images.length }}</span>
            <span class="p2i-meta-strong">页已转换</span>
            <span class="p2i-sep" aria-hidden="true"></span>
            <span class="p2i-meta-dim">PNG · 2× 高清</span>
          </span>
          <span class="p2i-meta-note">转换完成后会自动打包下载，也可随时再次获取。</span>
        </div>
        <button type="button" class="p2i-btn" :disabled="zipping" @click="downloadZip">
          <svg
            class="p2i-btn-ico"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 4v11" />
            <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
            <path d="M4 17v1.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V17" />
          </svg>
          <span>{{ zipping ? '打包中…' : '下载全部 (ZIP)' }}</span>
        </button>
      </div>

      <div class="p2i-grid">
        <figure v-for="(img, index) in images" :key="index" class="p2i-card">
          <div class="p2i-thumb">
            <img :src="img.url" :alt="`第 ${index + 1} 页`" loading="lazy" decoding="async" />
            <span class="p2i-no">{{ index + 1 }}</span>
          </div>
          <figcaption class="p2i-foot">
            <span class="p2i-page">第 {{ index + 1 }} 页</span>
            <a class="p2i-dl" :href="img.url" :download="`page-${index + 1}.png`">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.9"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 4v11" />
                <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
                <path d="M5 19h14" />
              </svg>
              下载
            </a>
          </figcaption>
        </figure>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, shallowRef } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'
import JSZip from 'jszip'

// worker 路径请按实际项目方式配置（本地复制到 public 或 ?url 导入）
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`

const loading = ref(false)
const progress = ref('')
const images = ref([])
const pdfDoc = shallowRef(null)
const zipping = ref(false)

const handleFileChange = async (event) => {
  const file = event.target.files[0]
  if (!file || file.type !== 'application/pdf') {
    alert('请选择 PDF 文件')
    return
  }

  images.value = []
  loading.value = true
  progress.value = '0%'

  try {
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
    const pdf = await loadingTask.promise
    pdfDoc.value = pdf

    const totalPages = pdf.numPages
    const generatedImages = []

    for (let i = 1; i <= totalPages; i++) {
      progress.value = `${Math.round((i / totalPages) * 100)}%`
      const page = await pdf.getPage(i)
      const viewport = page.getViewport({ scale: 2.0 })

      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      canvas.width = viewport.width
      canvas.height = viewport.height

      await page.render({
        canvasContext: context,
        viewport: viewport,
      }).promise

      const url = canvas.toDataURL('image/png')
      generatedImages.push({ url, pageNum: i })

      canvas.width = 0
      canvas.height = 0
    }

    images.value = generatedImages
    await downloadZip()
  } catch (err) {
    console.error('PDF 转换失败:', err)
    alert('转换失败，请检查控制台日志')
  } finally {
    loading.value = false
    progress.value = ''
    event.target.value = ''
  }
}

const downloadZip = async () => {
  if (images.value.length === 0) return
  zipping.value = true

  try {
    const zip = new JSZip()

    // 将 dataURL 转为 Blob 后放入 zip
    for (let i = 0; i < images.value.length; i++) {
      const dataUrl = images.value[i].url
      const base64 = dataUrl.split(',')[1]
      zip.file(`page-${i + 1}.png`, base64, { base64: true })
    }

    const blob = await zip.generateAsync({ type: 'blob' })

    // 触发下载
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pdf-images-${Date.now()}.zip`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  } catch (err) {
    console.error('打包失败:', err)
    alert('打包失败，请检查控制台日志')
  } finally {
    zipping.value = false
  }
}
</script>

<style scoped>
/* ============================================================
   PDF 转图片 —— 桌面端工具面板
   复用 VuePress 主题变量，自动跟随明暗主题
   ============================================================ */
.pdf-to-image {
  /* 形状 */
  --p2i-r-lg: 16px;
  --p2i-r-md: 12px;
  --p2i-r-sm: 9px;

  /* 语义色（全部继承站点主题） */
  --p2i-bg: var(--vp-c-bg, #ffffff);
  --p2i-bg-soft: var(--vp-c-bg-alt, #f6f6f7);
  --p2i-bg-elv: var(--vp-c-bg-elv, #ffffff);
  --p2i-line: var(--vp-c-divider, #e2e2e3);
  --p2i-line-strong: var(--vp-c-border, #c2c2c4);
  --p2i-t1: var(--vp-c-text, #3c3c43);
  --p2i-t2: var(--vp-c-text-mute, rgba(60, 60, 67, 0.78));
  --p2i-t3: var(--vp-c-text-subtle, rgba(60, 60, 67, 0.56));
  --p2i-accent: var(--vp-c-accent, #299764);
  --p2i-accent-soft: var(--vp-c-accent-soft, rgba(16, 185, 129, 0.14));
  --p2i-accent-ink: #14724c;
  --p2i-cta-bg: #1a7f5a;
  --p2i-cta-hover: #15694a;
  --p2i-cta-fg: #ffffff;
  --p2i-paper: #e3e6eb;
  --p2i-shadow-1: 0 1px 2px rgba(16, 24, 40, 0.05);
  --p2i-shadow-2: 0 12px 28px -16px rgba(16, 24, 40, 0.35);
  --p2i-ease: cubic-bezier(0.2, 0.7, 0.3, 1);

  width: 100%;
  margin: 24px 0 8px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: var(--p2i-t1);
  -webkit-font-smoothing: antialiased;
}

[data-theme='dark'] .pdf-to-image {
  /* 深色下内嵌块要比面板略亮，否则会像“挖空” */
  --p2i-bg-soft: rgba(255, 255, 255, 0.045);
  --p2i-t3: rgba(235, 235, 245, 0.6);
  --p2i-accent-ink: #4fe0a0;
  --p2i-cta-bg: #3dd68c;
  --p2i-cta-hover: #57e0a1;
  --p2i-cta-fg: #072b1d;
  --p2i-paper: rgba(255, 255, 255, 0.06);
  --p2i-shadow-1: 0 1px 2px rgba(0, 0, 0, 0.4);
  --p2i-shadow-2: 0 14px 30px -14px rgba(0, 0, 0, 0.75);
}

/* 统一盒模型 */
.pdf-to-image *,
.pdf-to-image *::before,
.pdf-to-image *::after {
  box-sizing: border-box;
}

/* 隐藏的原生输入：仍可被 label 激活 */
.p2i-file {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  white-space: nowrap;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
}

/* ============================================================
   面板
   ============================================================ */
.p2i-panel {
  border: 1px solid var(--p2i-line);
  border-radius: var(--p2i-r-lg);
  background: var(--p2i-bg-elv);
  box-shadow: var(--p2i-shadow-1);
  overflow: hidden;
}

.p2i-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 20px 18px;
}

.p2i-mark {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: var(--p2i-r-md);
  display: grid;
  place-items: center;
  color: var(--p2i-accent-ink);
  background: var(--p2i-accent-soft);
}

.p2i-mark svg {
  width: 22px;
  height: 22px;
}

.p2i-heading {
  min-width: 0;
  padding-top: 1px;
}

.p2i-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.2px;
  color: var(--p2i-t1);
}

.p2i-tag {
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0;
  padding: 4px 7px;
  border-radius: 6px;
  color: var(--p2i-accent-ink);
  background: var(--p2i-accent-soft);
}

.p2i-sub {
  margin: 4px 0 0;
  padding: 0;
  border: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--p2i-t2);
}

/* ============================================================
   选择区
   ============================================================ */
.p2i-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 0 20px;
  padding: 34px 24px;
  border: 1.5px dashed var(--p2i-line-strong);
  border-radius: var(--p2i-r-md);
  background: var(--p2i-bg-soft);
  text-align: center;
  cursor: pointer;
  transition:
    border-color 0.2s var(--p2i-ease),
    background 0.2s var(--p2i-ease),
    box-shadow 0.2s var(--p2i-ease);
}

.p2i-drop:hover {
  border-color: var(--p2i-accent);
  background: var(--p2i-accent-soft);
}

/* 键盘聚焦时给选择区一个可见焦点环 */
.p2i-file:focus-visible ~ .p2i-panel .p2i-drop {
  outline: 2px solid var(--p2i-accent);
  outline-offset: 2px;
}

.p2i-drop:active {
  transform: scale(0.998);
}

.p2i-drop-ico {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  color: var(--p2i-accent-ink);
  background: var(--p2i-bg-elv);
  box-shadow: var(--p2i-shadow-1);
  transition: transform 0.2s var(--p2i-ease);
}

.p2i-drop:hover .p2i-drop-ico {
  transform: translateY(-2px);
}

.p2i-drop-ico svg {
  width: 22px;
  height: 22px;
}

.p2i-drop-text {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.p2i-drop-title {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--p2i-t1);
}

.p2i-drop-hint {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--p2i-t2);
}

/* 已出图后的紧凑态 */
.p2i-drop.is-compact {
  flex-direction: row;
  align-items: center;
  margin-bottom: 18px;
  gap: 12px;
  padding: 12px 14px;
  border-style: solid;
  border-color: var(--p2i-line);
  text-align: left;
}

.p2i-drop.is-compact:hover {
  border-color: var(--p2i-accent);
}

.p2i-drop.is-compact .p2i-drop-ico {
  width: 34px;
  height: 34px;
  flex: none;
}

.p2i-drop.is-compact .p2i-drop-ico svg {
  width: 17px;
  height: 17px;
}

.p2i-drop.is-compact .p2i-drop-text {
  flex: 1;
  gap: 1px;
}

.p2i-drop.is-compact .p2i-drop-title {
  font-size: 13.5px;
}

.p2i-drop.is-compact .p2i-drop-hint {
  font-size: 12px;
}

.p2i-drop-cta {
  flex: none;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--p2i-accent-ink);
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--p2i-bg-soft);
  transition: background 0.2s var(--p2i-ease);
}

.p2i-drop.is-compact:hover .p2i-drop-cta {
  background: var(--p2i-bg-elv);
}

/* ============================================================
   空态步骤
   ============================================================ */
.p2i-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 16px 20px 20px;
}

.p2i-step {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border-radius: var(--p2i-r-sm);
  background: var(--p2i-bg-soft);
}

.p2i-step-no {
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  color: var(--p2i-t2);
  background: var(--p2i-bg-elv);
  box-shadow: inset 0 0 0 1px var(--p2i-line);
}

.p2i-step-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.p2i-step-t {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--p2i-t1);
}

.p2i-step-d {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--p2i-t2);
}

/* ============================================================
   转换中
   ============================================================ */
.p2i-busy {
  margin: 0 20px;
  padding: 22px 20px;
  margin-bottom: 18px;
  border: 1px solid var(--p2i-line);
  border-radius: var(--p2i-r-md);
  background: var(--p2i-bg-soft);
}

.p2i-busy-top {
  display: flex;
  align-items: center;
  gap: 9px;
}

.p2i-spin {
  flex: none;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 2px solid var(--p2i-line-strong);
  border-top-color: var(--p2i-accent);
  animation: p2i-spin 0.8s linear infinite;
}

@keyframes p2i-spin {
  to {
    transform: rotate(360deg);
  }
}

.p2i-busy-label {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--p2i-t1);
}

.p2i-busy-pct {
  margin-left: auto;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--p2i-accent-ink);
}

.p2i-bar {
  position: relative;
  height: 6px;
  margin-top: 12px;
  border-radius: 999px;
  background: var(--p2i-bg-elv);
  box-shadow: inset 0 0 0 1px var(--p2i-line);
  overflow: hidden;
}

.p2i-bar-fill {
  height: 100%;
  width: 0;
  border-radius: 999px;
  background: var(--p2i-accent);
  transition: width 0.3s var(--p2i-ease);
}

.p2i-busy-hint {
  margin: 10px 0 0;
  padding: 0;
  border: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--p2i-t2);
}

/* ============================================================
   结果区
   ============================================================ */
.p2i-result {
  margin-top: 18px;
}

.p2i-bar-row {
  position: sticky;
  top: calc(var(--navbar-height, 3.6rem) + 8px);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 2px 10px 0;
  border-bottom: 1px solid var(--p2i-line);
  background: var(--p2i-bg);
}

.p2i-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.p2i-meta-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
}

.p2i-count {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--p2i-t1);
}

.p2i-meta-strong {
  font-size: 13px;
  font-weight: 600;
  color: var(--p2i-t1);
}

.p2i-sep {
  width: 1px;
  height: 11px;
  margin: 0 4px;
  background: var(--p2i-line-strong);
  transform: translateY(1px);
}

.p2i-meta-dim {
  font-size: 12.5px;
  color: var(--p2i-t2);
}

.p2i-meta-note {
  font-size: 12px;
  line-height: 1.5;
  color: var(--p2i-t2);
}

/* 主按钮 */
.p2i-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--p2i-r-sm);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1;
  color: var(--p2i-cta-fg);
  background: var(--p2i-cta-bg);
  cursor: pointer;
  transition:
    background 0.18s var(--p2i-ease),
    box-shadow 0.18s var(--p2i-ease),
    transform 0.18s var(--p2i-ease);
}

.p2i-btn:hover:not(:disabled) {
  background: var(--p2i-cta-hover);
  box-shadow: var(--p2i-shadow-2);
}

.p2i-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.p2i-btn:focus-visible {
  outline: 2px solid var(--p2i-accent);
  outline-offset: 2px;
}

.p2i-btn:disabled {
  opacity: 0.55;
  cursor: progress;
}

.p2i-btn-ico {
  width: 15px;
  height: 15px;
}

/* ============================================================
   缩略图栅格
   ============================================================ */
.p2i-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(178px, 1fr));
  gap: 16px;
  padding: 18px 0 4px;
}

.p2i-card {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  border: 1px solid var(--p2i-line);
  border-radius: var(--p2i-r-md);
  background: var(--p2i-bg-elv);
  overflow: hidden;
  transition:
    border-color 0.2s var(--p2i-ease),
    box-shadow 0.2s var(--p2i-ease),
    transform 0.2s var(--p2i-ease);
}

.p2i-card:hover {
  border-color: var(--p2i-accent);
  box-shadow: var(--p2i-shadow-2);
  transform: translateY(-2px);
}

.p2i-thumb {
  position: relative;
  aspect-ratio: 8 / 11;
  background: var(--p2i-paper);
  border-bottom: 1px solid var(--p2i-line);
}

/* 绝对定位 + contain：无论页面横竖，卡片高度恒定 */
.p2i-thumb img {
  position: absolute;
  top: 10px;
  left: 10px;
  width: calc(100% - 20px);
  height: calc(100% - 20px);
  display: block;
  object-fit: contain;
  filter: drop-shadow(0 1px 2px rgba(16, 24, 40, 0.2)) drop-shadow(0 6px 12px rgba(16, 24, 40, 0.12));
}

.p2i-no {
  position: absolute;
  top: 8px;
  left: 8px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--p2i-t1);
  background: var(--p2i-bg-elv);
  box-shadow: var(--p2i-shadow-1);
}

.p2i-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 0;
  border: 0;
  padding: 9px 11px;
}

.p2i-page {
  font-size: 12.5px;
  color: var(--p2i-t2);
  font-variant-numeric: tabular-nums;
}

.p2i-dl {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  color: var(--p2i-accent-ink) !important;
  background: var(--p2i-accent-soft);
  text-decoration: none !important;
  transition: background 0.18s var(--p2i-ease);
}

.p2i-dl:hover {
  background: var(--p2i-bg-soft);
}

.p2i-dl:focus-visible {
  outline: 2px solid var(--p2i-accent);
  outline-offset: 2px;
}

.p2i-dl svg {
  width: 12px;
  height: 12px;
}

/* ============================================================
   宽屏：破格为工具面板宽度
   ============================================================ */
@media (min-width: 1180px) {
  .pdf-to-image {
    width: 900px;
    max-width: calc(100vw - 64px);
    margin-left: calc((100% - 900px) / 2);
  }

  .p2i-grid {
    grid-template-columns: repeat(auto-fill, minmax(196px, 1fr));
  }
}

@media (max-width: 719px) {
  .p2i-head {
    padding: 16px 16px 14px;
  }

  .p2i-drop,
  .p2i-busy {
    margin: 0 16px;
  }

  .p2i-drop {
    padding: 26px 18px;
  }

  .p2i-steps {
    grid-template-columns: 1fr;
    padding: 12px 16px 16px;
  }

  .p2i-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
  }

  .p2i-bar-row {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .p2i-btn {
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pdf-to-image *,
  .pdf-to-image *::before,
  .pdf-to-image *::after {
    transition: none !important;
    animation: none !important;
  }
}
</style>
