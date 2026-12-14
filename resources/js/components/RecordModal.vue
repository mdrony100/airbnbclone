<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * Compatibility bridge for all existing View buttons across Admin, Host, and
 * Guest tables. Instead of opening a cramped modal with raw JSON, passing a
 * record navigates to a dedicated full-page URL (/admin/view or /dashboard/view)
 * with full photo previews and cleanly formatted lists.
 */
const props = defineProps<{ record: Record<string, any> | null }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()
const router = useRouter()

watch(
  () => props.record,
  (record) => {
    if (!record) return
    const key = String(record.id ?? record.code ?? record.slug ?? Date.now())
    try {
      sessionStorage.setItem(
        `staynest.record.${key}`,
        JSON.stringify({ record, from: route.fullPath }),
      )
    } catch {
      // ignore storage quota issues
    }
    const target = route.path.startsWith('/admin') ? '/admin/view' : '/dashboard/view'
    emit('close')
    void router.push({ path: target, query: { key } })
  },
  { immediate: true },
)
</script>

<template>
  <span class="hidden" aria-hidden="true" />
</template>
