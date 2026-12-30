<template>
  <div class="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
    <!-- Rich Formatting Toolbar -->
    <div class="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-50/90 border-b border-slate-200 select-none">
      <!-- Block Headings -->
      <div class="flex items-center gap-0.5 pl-1.5 border-l border-slate-200">
        <button type="button" @mousedown.prevent="applyBlock('h2')" class="tb-btn font-extrabold" title="تیتر اصلی بخش (H2)">H2</button>
        <button type="button" @mousedown.prevent="applyBlock('h3')" class="tb-btn font-bold" title="تیتر فرعی (H3)">H3</button>
        <button type="button" @mousedown.prevent="applyBlock('p')" class="tb-btn" title="پاراگراف عادی">P</button>
      </div>

      <!-- Inline Styles -->
      <div class="flex items-center gap-0.5 pl-1.5 border-l border-slate-200">
        <button type="button" @mousedown.prevent="exec('bold')" class="tb-btn font-extrabold" title="ضخیم (Bold)">B</button>
        <button type="button" @mousedown.prevent="exec('italic')" class="tb-btn italic font-serif" title="مورب (Italic)">I</button>
        <button type="button" @mousedown.prevent="exec('underline')" class="tb-btn underline" title="زیرخط (Underline)">U</button>
      </div>

      <!-- Lists & Quote -->
      <div class="flex items-center gap-0.5 pl-1.5 border-l border-slate-200">
        <button type="button" @mousedown.prevent="exec('insertUnorderedList')" class="tb-btn" title="لیست نقطه‌ای">• لیست</button>
        <button type="button" @mousedown.prevent="exec('insertOrderedList')" class="tb-btn" title="لیست شماره‌دار">۱. لیست</button>
        <button type="button" @mousedown.prevent="applyBlock('blockquote')" class="tb-btn" title="نقل‌قول / نکته برجسته">❝ نکته</button>
      </div>

      <!-- Link & Inline Image -->
      <div class="flex items-center gap-1 pl-1.5 border-l border-slate-200">
        <button type="button" @mousedown.prevent="promptLink" class="tb-btn text-sky-700 hover:bg-sky-50" title="درج پیوند (لینک)">🔗 لینک</button>
        <button
          type="button"
          @mousedown.prevent="openImagePicker"
          class="tb-btn bg-emerald-50 text-najmgreen border border-emerald-200/80 hover:bg-emerald-100 font-bold"
          title="درج تصویر داخل متن مقاله"
        >
          🖼 درج عکس در متن
        </button>
      </div>

      <!-- Utilities -->
      <div class="flex items-center gap-1 mr-auto">
        <button type="button" @mousedown.prevent="exec('removeFormat')" class="tb-btn text-slate-500" title="پاک کردن قالب‌بندی">پاک‌سازی</button>
        <button
          type="button"
          @click="toggleHtmlMode"
          class="tb-btn font-mono text-[11px]"
          :class="htmlMode ? 'bg-slate-900 text-white hover:bg-slate-800' : 'text-slate-600'"
          title="تغییر بین نمای دیداری و کد HTML"
        >
          {{ htmlMode ? 'نمای دیداری' : '</> HTML' }}
        </button>
      </div>
    </div>

    <!-- Inline Image Picker Drawer -->
    <div v-if="showImagePicker" class="p-3 bg-emerald-50/50 border-b border-emerald-200/70 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-bold text-najmgreen font-d4">درج تصویر در محل نشانگر متن</span>
        <div class="flex items-center gap-1.5 flex-1 sm:flex-initial">
          <input
            v-model="imgSearch"
            type="text"
            placeholder="جستجو در گالری..."
            class="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs w-40 focus:outline-none focus:border-najmgreen"
          />
          <input
            v-model="imgAlt"
            type="text"
            placeholder="متن جایگزین (Alt / توضیح زیر عکس)"
            class="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs w-48 focus:outline-none focus:border-najmgreen"
          />
          <button type="button" @click="showImagePicker = false" class="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-500 hover:text-slate-900 cursor-pointer">✕</button>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <input
          v-model="customImgUrl"
          type="text"
          dir="ltr"
          placeholder="یا آدرس مستقیم تصویر (/images/... یا https://...)"
          class="flex-1 h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-najmgreen"
        />
        <button
          type="button"
          :disabled="!customImgUrl.trim()"
          @click="insertImageIntoBody(customImgUrl.trim())"
          class="h-8 px-3 rounded-lg bg-najmgreen text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
        >
          درج آدرس
        </button>
      </div>

      <div class="max-h-44 overflow-y-auto grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2 auto-rows-max p-1">
        <button
          v-for="asset in filteredGallery"
          :key="asset.url"
          type="button"
          @click="insertImageIntoBody(asset.url)"
          class="h-16 rounded-xl bg-white border border-slate-200 hover:border-najmgreen hover:ring-2 hover:ring-emerald-500/20 overflow-hidden p-1 flex items-center justify-center cursor-pointer transition"
          :title="asset.filename"
        >
          <img :src="asset.url" :alt="asset.filename" loading="lazy" class="max-w-full max-h-full object-contain" />
        </button>
      </div>
    </div>

    <!-- HTML Source Mode -->
    <textarea
      v-if="htmlMode"
      :value="modelValue"
      @input="onRawHtmlInput"
      rows="14"
      dir="ltr"
      class="w-full p-4 font-mono text-xs text-slate-800 bg-slate-50/40 focus:outline-none leading-6 resize-y"
    />

    <!-- Visual WYSIWYG ContentEditable Surface -->
    <div
      v-else
      ref="editorRef"
      contenteditable="true"
      :dir="dir"
      :data-placeholder="placeholder"
      @input="emitCurrentHtml"
      @blur="saveSelection"
      @keyup="saveSelection"
      @mouseup="saveSelection"
      class="blog-wysiwyg min-h-[300px] max-h-[620px] overflow-y-auto p-4 sm:p-5 text-sm text-slate-800 leading-8 focus:outline-none"
    />

    <!-- Bottom Live Stats Footer -->
    <div class="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
      <span>{{ stats.words }} کلمه · {{ stats.chars }} کاراکتر</span>
      <span>زمان مطالعه تقریبی: <strong class="text-slate-700">{{ stats.readMins }} دقیقه</strong></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'

const props = withDefaults(defineProps<{
  modelValue: string
  dir?: 'rtl' | 'ltr'
  placeholder?: string
  gallery?: Array<{ url: string; filename?: string }>
}>(), {
  modelValue: '',
  dir: 'rtl',
  placeholder: 'متن مقاله را اینجا بنویسید...',
  gallery: () => []
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const editorRef = ref<HTMLDivElement | null>(null)
const htmlMode = ref(false)
const showImagePicker = ref(false)
const imgSearch = ref('')
const imgAlt = ref('')
const customImgUrl = ref('')
let savedRange: Range | null = null

const filteredGallery = computed(() => {
  const q = imgSearch.value.trim().toLowerCase()
  const list = props.gallery || []
  if (!q) return list.slice(0, 64)
  return list.filter((a) => (a.filename || a.url || '').toLowerCase().includes(q)).slice(0, 64)
})

const stats = computed(() => {
  const plain = String(props.modelValue || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const words = plain ? plain.split(' ').length : 0
  return { words, chars: plain.length, readMins: Math.max(1, Math.ceil(words / 180)) }
})

function syncDomFromProp() {
  if (htmlMode.value || !editorRef.value) return
  if (editorRef.value.innerHTML !== (props.modelValue || '')) {
    editorRef.value.innerHTML = props.modelValue || ''
  }
}

onMounted(() => syncDomFromProp())
watch(() => props.modelValue, () => syncDomFromProp())

function saveSelection() {
  const sel = window.getSelection()
  if (sel && sel.rangeCount > 0 && editorRef.value?.contains(sel.anchorNode)) {
    savedRange = sel.getRangeAt(0).cloneRange()
  }
}

function restoreSelection() {
  if (!editorRef.value) return
  editorRef.value.focus()
  if (savedRange) {
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(savedRange)
  }
}

function emitCurrentHtml() {
  if (!editorRef.value) return
  emit('update:modelValue', editorRef.value.innerHTML)
}

function exec(cmd: string, val?: string) {
  if (htmlMode.value) return
  restoreSelection()
  document.execCommand(cmd, false, val)
  emitCurrentHtml()
}

function applyBlock(tag: string) {
  exec('formatBlock', `<${tag}>`)
}

function promptLink() {
  if (htmlMode.value) return
  saveSelection()
  const url = window.prompt('آدرس لینک (مثال: /consultation یا https://...):', '/consultation')
  if (!url || !url.trim()) return
  exec('createLink', url.trim())
}

function openImagePicker() {
  saveSelection()
  showImagePicker.value = !showImagePicker.value
}

function insertImageIntoBody(url: string) {
  const safeUrl = url.replace(/"/g, '&quot;')
  const alt = imgAlt.value.trim().replace(/"/g, '&quot;')
  const figureHtml = `<figure class="my-5"><img src="${safeUrl}" alt="${alt}" style="max-width:100%;border-radius:16px;" />${alt ? `<figcaption style="font-size:12px;color:#64748b;margin-top:6px;text-align:center;">${alt}</figcaption>` : ''}</figure><p><br></p>`
  if (htmlMode.value) {
    emit('update:modelValue', `${props.modelValue || ''}\n${figureHtml}`)
  } else {
    restoreSelection()
    document.execCommand('insertHTML', false, figureHtml)
    emitCurrentHtml()
  }
  imgAlt.value = ''
  customImgUrl.value = ''
  showImagePicker.value = false
}

function toggleHtmlMode() {
  htmlMode.value = !htmlMode.value
  if (!htmlMode.value) nextTick(() => syncDomFromProp())
}

function onRawHtmlInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLTextAreaElement).value)
}
</script>

<style scoped>
.tb-btn {
  padding: 0.3rem 0.55rem;
  border-radius: 0.5rem;
  font-size: 12px;
  color: #334155;
  cursor: pointer;
  transition: background-color 0.15s;
}
.tb-btn:hover {
  background-color: #e2e8f0;
}
.blog-wysiwyg:empty::before {
  content: attr(data-placeholder);
  color: #94a3b8;
  pointer-events: none;
}
.blog-wysiwyg :deep(h2) {
  font-size: 1.2rem;
  font-weight: 800;
  color: #0f172a;
  margin: 1.25rem 0 0.5rem;
}
.blog-wysiwyg :deep(h3) {
  font-size: 1.05rem;
  font-weight: 700;
  color: #1e293b;
  margin: 1rem 0 0.4rem;
}
.blog-wysiwyg :deep(p) {
  margin-bottom: 0.75rem;
}
.blog-wysiwyg :deep(blockquote) {
  border-right: 3px solid #014439;
  padding: 0.5rem 0.9rem;
  margin: 0.85rem 0;
  background: #f0fdf4;
  border-radius: 0.5rem;
  color: #1e293b;
}
.blog-wysiwyg :deep(ul),
.blog-wysiwyg :deep(ol) {
  padding-inline-start: 1.5rem;
  margin-bottom: 0.75rem;
}
.blog-wysiwyg :deep(a) {
  color: #014439;
  text-decoration: underline;
  font-weight: 600;
}
.blog-wysiwyg :deep(img) {
  max-width: 100%;
  border-radius: 0.75rem;
  margin: 0.5rem auto;
  display: block;
}
</style>
