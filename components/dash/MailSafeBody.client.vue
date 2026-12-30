<template>
  <div class="w-full min-w-0">
    <template v-if="isHtmlContent">
      <div
        v-if="hasBlockedImages && !showExternalImages"
        class="mb-2.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-800 flex items-center justify-between gap-2 flex-wrap"
      >
        <span>تصاویر بیرونی این ایمیل برای حفظ امنیت به صورت پیش‌فرض بسته شده‌اند.</span>
        <button
          type="button"
          @click="showExternalImages = true"
          class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 transition cursor-pointer"
        >
          نمایش تصاویر
        </button>
      </div>
      <iframe
        :srcdoc="safeSrcDoc"
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        referrerpolicy="no-referrer"
        class="w-full min-h-[240px] rounded-xl border border-slate-100 bg-white"
        :style="{ height: iframeHeight + 'px' }"
        title="محتوای ایمیل"
      />
    </template>
    <div
      v-else
      dir="auto"
      class="text-[14px] sm:text-[15px] text-slate-800 leading-7 whitespace-pre-wrap select-text cursor-text break-words"
    >
      {{ body || '' }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import DOMPurify from 'dompurify'

const props = defineProps<{
  body?: string
  htmlBody?: string
}>()

const showExternalImages = ref(false)
const hasBlockedImages = ref(false)

watch(() => [props.body, props.htmlBody], () => {
  showExternalImages.value = false
})

const HTML_TAG_RE = /<(?:!doctype|html|head|body|table|thead|tbody|tr|td|th|div|p|br|span|a|img|style|h[1-6]|ul|ol|li|font|center|blockquote|section|article|header|footer|strong|em|b|i|hr)\b[^>]*>/i

const rawHtmlCandidate = computed(() => {
  const hb = String(props.htmlBody || '').trim()
  if (hb) return hb
  const tb = String(props.body || '').trim()
  if (tb && HTML_TAG_RE.test(tb)) return tb
  return ''
})

const isHtmlContent = computed(() => Boolean(rawHtmlCandidate.value))

const sanitizedHtml = computed(() => {
  const raw = rawHtmlCandidate.value
  if (!raw) {
    hasBlockedImages.value = false
    return ''
  }
  const clean = DOMPurify.sanitize(raw, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'meta', 'base', 'link', 'applet', 'svg'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'formaction'],
    ALLOW_DATA_ATTR: false
  })

  if (showExternalImages.value) {
    hasBlockedImages.value = false
    return clean
  }

  let blocked = false
  const noExtImg = clean
    .replace(/(<img\b[^>]*?)\s+src\s*=\s*(["'])(https?:\/\/[^"']*)\2/gi, (_m, pre) => {
      blocked = true
      return `${pre} data-blocked="1"`
    })
    .replace(/url\(\s*(['"]?)https?:\/\/[^)]+\1\s*\)/gi, () => {
      blocked = true
      return 'none'
    })
  hasBlockedImages.value = blocked
  return noExtImg
})

const iframeHeight = computed(() => {
  const textLen = sanitizedHtml.value.replace(/<[^>]+>/g, '').trim().length
  return Math.min(760, Math.max(240, 180 + Math.ceil(textLen / 3)))
})

const safeSrcDoc = computed(() => {
  const csp = showExternalImages.value
    ? "default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline';"
    : "default-src 'none'; img-src data:; style-src 'unsafe-inline';"
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{margin:0;padding:14px;font-family:Tahoma,system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.8;color:#1e293b;word-break:break-word;background:#fff}img{max-width:100%;height:auto}table{max-width:100%;border-collapse:collapse}a{color:#014439;text-decoration:underline}</style></head><body dir="auto">${sanitizedHtml.value}</body></html>`
})
</script>
