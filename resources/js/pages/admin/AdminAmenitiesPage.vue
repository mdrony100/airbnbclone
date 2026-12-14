<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import DataTable from '@/components/DataTable.vue'
import { adminApi } from '@/services/adminApi'
import type { AdminAmenityRow } from '@/types/admin'

const rows = ref<AdminAmenityRow[]>([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const search = ref('')
const groupFilter = ref<'all' | 'essentials' | 'features' | 'safety'>('all')
const statusFilter = ref<'all' | 'published' | 'hidden'>('all')

const editingId = ref<string | null>(null)
const showForm = ref(false)

const form = reactive({
  label: '',
  icon: 'sparkles',
  group: 'essentials' as 'essentials' | 'features' | 'safety',
  status: 'published' as 'published' | 'hidden',
})

const iconOptions = [
  'wifi', 'kitchen', 'parking', 'ac', 'tv', 'pool', 'flame', 'sparkles',
  'shield', 'coffee', 'bath', 'paw', 'sun', 'home', 'key', 'check',
]

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return rows.value.filter((item) => {
    if (groupFilter.value !== 'all' && item.group !== groupFilter.value) return false
    if (statusFilter.value !== 'all' && item.status !== statusFilter.value) return false
    if (!q) return true
    return item.label.toLowerCase().includes(q)
      || item.id.toLowerCase().includes(q)
      || item.icon.toLowerCase().includes(q)
  })
})

const columns = [
  { key: 'label', label: 'Amenity' },
  { key: 'group', label: 'Group' },
  { key: 'icon', label: 'Icon' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', align: 'right' as const },
]

function resetForm(): void {
  editingId.value = null
  form.label = ''
  form.icon = 'sparkles'
  form.group = 'essentials'
  form.status = 'published'
}

function openCreate(): void {
  resetForm()
  showForm.value = true
  error.value = ''
  notice.value = ''
}

function openEdit(item: AdminAmenityRow): void {
  editingId.value = item.id
  form.label = item.label
  form.icon = item.icon || 'sparkles'
  form.group = (['essentials', 'features', 'safety'].includes(item.group) ? item.group : 'essentials') as 'essentials' | 'features' | 'safety'
  form.status = item.status === 'hidden' ? 'hidden' : 'published'
  showForm.value = true
  error.value = ''
  notice.value = ''
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.amenities()
    rows.value = res.data
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function save(): Promise<void> {
  if (!form.label.trim()) {
    error.value = 'Amenity label is required.'
    return
  }
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const payload = {
      label: form.label.trim(),
      icon: form.icon.trim() || 'sparkles',
      group: form.group,
      status: form.status,
    }
    if (editingId.value) {
      await adminApi.updateAmenity(editingId.value, payload)
      notice.value = 'Amenity updated.'
    } else {
      await adminApi.createAmenity(payload)
      notice.value = 'Amenity created.'
    }
    showForm.value = false
    resetForm()
    await load()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

async function toggleStatus(item: AdminAmenityRow): Promise<void> {
  error.value = ''
  notice.value = ''
  const nextStatus = item.status === 'published' ? 'hidden' : 'published'
  try {
    await adminApi.updateAmenity(item.id, { label: item.label, status: nextStatus })
    notice.value = nextStatus === 'published' ? `${item.label} published.` : `${item.label} hidden.`
    await load()
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function remove(item: AdminAmenityRow): Promise<void> {
  if (!window.confirm(`Delete amenity "${item.label}"?`)) return
  error.value = ''
  notice.value = ''
  try {
    await adminApi.deleteAmenity(item.id)
    notice.value = `${item.label} deleted.`
    await load()
  } catch (e) {
    error.value = (e as Error).message
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Amenities" subtitle="Manage listing amenities shown in search filters and property editors.">
      <template #actions>
        <button class="rounded-pill bg-ink px-4 py-2 text-sm font-semibold text-white hover:opacity-90" @click="openCreate">
          + Add amenity
        </button>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <section v-if="showForm" class="rounded-card border border-line bg-white p-5 shadow-soft">
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-display text-xl text-ink">{{ editingId ? 'Edit amenity' : 'New amenity' }}</h2>
        <button type="button" class="text-xs font-semibold text-muted hover:text-ink" @click="showForm = false; resetForm()">Cancel</button>
      </div>
      <form class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="save">
        <label class="block">
          <span class="label">Label</span>
          <input v-model="form.label" type="text" class="field mt-1 w-full" placeholder="e.g. Fast Wi-Fi" required maxlength="80" />
        </label>
        <label class="block">
          <span class="label">Group</span>
          <select v-model="form.group" class="field mt-1 w-full">
            <option value="essentials">Essentials</option>
            <option value="features">Features</option>
            <option value="safety">Safety</option>
          </select>
        </label>
        <label class="block">
          <span class="label">Icon</span>
          <select v-model="form.icon" class="field mt-1 w-full">
            <option v-for="icon in iconOptions" :key="icon" :value="icon">{{ icon }}</option>
          </select>
        </label>
        <label class="block">
          <span class="label">Status</span>
          <select v-model="form.status" class="field mt-1 w-full">
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
        <div class="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" :disabled="saving" class="rounded-pill bg-coral px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {{ saving ? 'Saving…' : editingId ? 'Save changes' : 'Create amenity' }}
          </button>
          <button type="button" class="rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-sand/60" @click="showForm = false; resetForm()">
            Cancel
          </button>
        </div>
      </form>
    </section>

    <div class="flex flex-wrap items-center gap-3">
      <input
        v-model="search"
        type="search"
        class="field min-w-[220px] flex-1 max-w-sm"
        placeholder="Search amenity label or icon…"
      />
      <select v-model="groupFilter" class="field w-auto">
        <option value="all">All groups</option>
        <option value="essentials">Essentials</option>
        <option value="features">Features</option>
        <option value="safety">Safety</option>
      </select>
      <select v-model="statusFilter" class="field w-auto">
        <option value="all">All statuses</option>
        <option value="published">Published</option>
        <option value="hidden">Hidden</option>
      </select>
    </div>

    <div v-if="loading" class="text-sm text-muted">Loading amenities…</div>
    <AdminEmpty v-else-if="!filtered.length" message="No amenities match your filters." />
    <DataTable
      v-else
      :items="filtered"
      :columns="columns"
      row-key="id"
      item-label="amenities"
    >
      <template #cell-label="{ item }">
        <p class="font-semibold text-ink">{{ item.label }}</p>
        <p class="text-xs text-muted">{{ item.id }}</p>
      </template>
      <template #cell-group="{ item }">
        <span class="capitalize text-ink/80">{{ item.group }}</span>
      </template>
      <template #cell-icon="{ item }">
        <code class="rounded bg-sand px-2 py-0.5 text-xs text-ink/80">{{ item.icon }}</code>
      </template>
      <template #cell-status="{ item }">
        <AdminPill :status="item.status" />
      </template>
      <template #cell-actions="{ item }">
        <div class="flex justify-end gap-2">
          <button class="rounded-pill border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60" @click="openEdit(item)">
            Edit
          </button>
          <button class="rounded-pill border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60" @click="toggleStatus(item)">
            {{ item.status === 'published' ? 'Hide' : 'Publish' }}
          </button>
          <button class="rounded-pill border border-coral/30 px-3 py-1 text-xs font-semibold text-coral-dark hover:bg-coral-soft" @click="remove(item)">
            Delete
          </button>
        </div>
      </template>
    </DataTable>
  </div>
</template>
