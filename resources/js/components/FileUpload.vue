<script setup lang="ts">
import { ref } from 'vue'
import { uploadFiles } from '@/services/api'
import AppIcon from './AppIcon.vue'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    multiple?: boolean
    folder?: 'general' | 'listings' | 'destinations' | 'homepage'
    label?: string
    compact?: boolean
    accept?: string
    disabled?: boolean
  }>(),
  {
    modelValue: '',
    multiple: false,
    folder: 'general',
    label: 'Upload photo',
    compact: false,
    accept: 'image/jpeg,image/png,image/webp,image/gif',
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [url: string]
  uploaded: [urls: string[]]
}>()

const inputEl = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const dragging = ref(false)
const error = ref('')

function pick(): void {
  if (props.disabled || uploading.value) return
  inputEl.value?.click()
}

async function handleFiles(fileList: FileList | null): Promise<void> {
  if (!fileList || !fileList.length) return
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
  if (!files.length) {
    error.value = 'Please select image files (JPG, PNG, WebP or GIF).'
    return
  }
  const oversized = files.find((f) => f.size > 5 * 1024 * 1024)
  if (oversized) {
    error.value = 'Each image must be 5MB or smaller.'
    return
  }

  error.value = ''
  uploading.value = true
  try {
    const urls = await uploadFiles(props.multiple ? files : [files[0]], props.folder)
    if (urls.length) {
      if (!props.multiple) {
        emit('update:modelValue', urls[0])
      }
      emit('uploaded', urls)
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Upload failed.'
  } finally {
    uploading.value = false
    if (inputEl.value) inputEl.value.value = ''
  }
}

function onDrop(e: DragEvent): void {
  dragging.value = false
  if (props.disabled || uploading.value) return
  handleFiles(e.dataTransfer?.files ?? null)
}

function clear(): void {
  error.value = ''
  emit('update:modelValue', '')
}
</script>

<template>
  <div class="space-y-1.5">
    <input
      ref="inputEl"
      type="file"
      class="hidden"
      :accept="accept"
      :multiple="multiple"
      @change="handleFiles(($event.target as HTMLInputElement).files)"
    />

    <!-- Compact inline button mode -->
    <div v-if="compact" class="flex items-center gap-1.5 whitespace-nowrap">
      <img
        v-if="!multiple && modelValue"
        :src="modelValue"
        alt="Preview"
        class="h-8 w-10 shrink-0 rounded-lg border border-line object-cover"
      />
      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/30 hover:bg-sand/40 disabled:opacity-50"
        :disabled="disabled || uploading"
        @click="pick"
      >
        <AppIcon name="upload" :size="13" />
        <span>{{ uploading ? 'Uploading…' : !multiple && modelValue ? 'Change' : label }}</span>
      </button>
      <button
        v-if="!multiple && modelValue"
        type="button"
        class="shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold text-coral-dark hover:bg-coral-soft"
        @click="clear"
      >
        Remove
      </button>
    </div>

    <!-- Standard dropzone / upload card mode -->
    <div
      v-else
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-5 text-center transition"
      :class="dragging ? 'border-coral bg-coral-soft/40' : 'border-line bg-paper/50 hover:border-ink/30'"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <template v-if="!multiple && modelValue">
        <img :src="modelValue" alt="Uploaded preview" class="mb-3 h-28 w-44 rounded-xl border border-line object-cover" />
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn-ghost !px-3 !py-1.5 text-xs"
            :disabled="disabled || uploading"
            @click="pick"
          >
            {{ uploading ? 'Uploading…' : 'Replace photo' }}
          </button>
          <button
            type="button"
            class="rounded-pill px-3 py-1.5 text-xs font-semibold text-coral-dark hover:bg-coral-soft"
            @click="clear"
          >
            Remove
          </button>
        </div>
      </template>

      <template v-else>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper transition hover:opacity-90 disabled:opacity-50"
          :disabled="disabled || uploading"
          @click="pick"
        >
          <AppIcon name="upload" :size="14" />
          {{ uploading ? 'Uploading…' : label }}
        </button>
        <p class="mt-2 text-[11px] text-muted">
          {{ multiple ? 'Select or drop one or more images' : 'Select or drop an image' }} (JPG, PNG, WebP, GIF · max 5MB)
        </p>
      </template>
    </div>

    <p v-if="error" class="text-xs font-medium text-coral">{{ error }}</p>
  </div>
</template>
