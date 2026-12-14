<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { apiFetch } from '@/services/api'
import type { SitePage } from '@/composables/useSitePages'
import LegalDoc from '@/components/LegalDoc.vue'
import PageHeader from '@/components/PageHeader.vue'

const route = useRoute()
const page = ref<SitePage | null>(null)
const loading = ref(true)
const notFound = ref(false)

async function load(): Promise<void> {
  loading.value = true
  notFound.value = false
  try {
    page.value = await apiFetch<SitePage>(`/pages/${encodeURIComponent(String(route.params.slug ?? ''))}`)
  } catch {
    page.value = null
    notFound.value = true
  } finally {
    loading.value = false
  }
}

watch(() => route.params.slug, load)
onMounted(load)
</script>

<template>
  <div>
    <div v-if="loading" class="shell py-16 text-sm text-muted">Loading page…</div>
    <div v-else-if="notFound || !page" class="shell py-16">
      <PageHeader eyebrow="Not found" title="Page not found" lead="This page may have been hidden or removed." />
    </div>
    <LegalDoc
      v-else
      :eyebrow="page.eyebrow || 'Information'"
      :title="page.title"
      :updated="page.updatedLabel || 'December 2026'"
      :sections="page.sections"
    />
  </div>
</template>
