<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import DataTable from '@/components/DataTable.vue'
import { adminApi } from '@/services/adminApi'
import { useSitePages } from '@/composables/useSitePages'
import type { AdminPageRow, AdminPageSection } from '@/types/admin'

const route = useRoute()
const router = useRouter()
const sitePages = useSitePages()

const rows = ref<AdminPageRow[]>([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const groupFilter = ref<'all' | 'hosting' | 'company'>('all')
const showCreate = ref(false)

const activeSlug = computed(() => (route.params.slug ? String(route.params.slug) : ''))
const activePage = computed(() => rows.value.find((p) => p.slug === activeSlug.value) ?? null)

const createForm = reactive({
  menuLabel: '',
  slug: '',
  navGroup: 'company' as 'hosting' | 'company',
  path: '',
  title: '',
  eyebrow: '',
  lead: '',
  status: 'published' as 'published' | 'hidden',
})

const editForm = reactive<{
  menuLabel: string
  navGroup: 'hosting' | 'company'
  path: string
  eyebrow: string
  title: string
  lead: string
  updatedLabel: string
  sort: number
  status: 'published' | 'hidden'
  sections: AdminPageSection[]
}>({
  menuLabel: '',
  navGroup: 'company',
  path: '',
  eyebrow: '',
  title: '',
  lead: '',
  updatedLabel: '',
  sort: 0,
  status: 'published',
  sections: [],
})

function syncEditForm(page: AdminPageRow | null): void {
  if (!page) return
  editForm.menuLabel = page.menuLabel
  editForm.navGroup = page.navGroup
  editForm.path = page.path
  editForm.eyebrow = page.eyebrow
  editForm.title = page.title
  editForm.lead = page.lead
  editForm.updatedLabel = page.updatedLabel
  editForm.sort = page.sort
  editForm.status = page.status
  editForm.sections = (page.sections ?? []).map((s) => ({ h: s.h, p: [...s.p] }))
}

watch(activePage, (p) => syncEditForm(p), { immediate: true })

const filteredRows = computed(() => {
  if (groupFilter.value === 'all') return rows.value
  return rows.value.filter((r) => r.navGroup === groupFilter.value)
})

const columns = [
  { key: 'menuLabel', label: 'Menu label' },
  { key: 'navGroup', label: 'Footer column' },
  { key: 'path', label: 'Route' },
  { key: 'sort', label: 'Order', align: 'center' as const },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', align: 'right' as const },
]

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.pages()
    rows.value = res.data
    syncEditForm(activePage.value)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function createPage(): Promise<void> {
  if (!createForm.menuLabel.trim() || !createForm.title.trim()) {
    error.value = 'Menu label and page title are required.'
    return
  }
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const created = await adminApi.createPage({
      menuLabel: createForm.menuLabel.trim(),
      slug: createForm.slug.trim() || undefined,
      navGroup: createForm.navGroup,
      path: createForm.path.trim() || undefined,
      title: createForm.title.trim(),
      eyebrow: createForm.eyebrow.trim() || undefined,
      lead: createForm.lead.trim() || undefined,
      status: createForm.status,
      sections: [],
    })
    rows.value.push(created)
    showCreate.value = false
    createForm.menuLabel = ''
    createForm.slug = ''
    createForm.path = ''
    createForm.title = ''
    createForm.eyebrow = ''
    createForm.lead = ''
    notice.value = `"${created.menuLabel}" added to the footer.`
    await sitePages.refresh()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

async function savePage(): Promise<void> {
  if (!activeSlug.value) return
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const cleanedSections = editForm.sections
      .filter((s) => s.h.trim() !== '')
      .map((s) => ({
        h: s.h.trim(),
        p: s.p.map((x) => x.trim()).filter(Boolean),
      }))
    const updated = await adminApi.updatePage(activeSlug.value, {
      menuLabel: editForm.menuLabel.trim(),
      navGroup: editForm.navGroup,
      path: editForm.path.trim(),
      eyebrow: editForm.eyebrow.trim(),
      title: editForm.title.trim(),
      lead: editForm.lead.trim(),
      updatedLabel: editForm.updatedLabel.trim(),
      sort: Number(editForm.sort) || 0,
      status: editForm.status,
      sections: cleanedSections,
    })
    const idx = rows.value.findIndex((r) => r.slug === updated.slug)
    if (idx >= 0) rows.value[idx] = updated
    notice.value = `${updated.menuLabel} saved.`
    await sitePages.refresh()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row: AdminPageRow): Promise<void> {
  error.value = ''
  notice.value = ''
  const nextStatus = row.status === 'published' ? 'hidden' : 'published'
  try {
    const updated = await adminApi.updatePage(row.slug, { status: nextStatus })
    const idx = rows.value.findIndex((r) => r.slug === updated.slug)
    if (idx >= 0) rows.value[idx] = updated
    notice.value = `${updated.menuLabel} is now ${nextStatus}.`
    await sitePages.refresh()
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function removePage(row: AdminPageRow): Promise<void> {
  if (!window.confirm(`Delete footer link "${row.menuLabel}"?`)) return
  error.value = ''
  notice.value = ''
  try {
    await adminApi.deletePage(row.slug)
    rows.value = rows.value.filter((r) => r.slug !== row.slug)
    notice.value = `${row.menuLabel} deleted.`
    await sitePages.refresh()
    if (activeSlug.value === row.slug) void router.push('/admin/frontend')
  } catch (e) {
    error.value = (e as Error).message
  }
}

function addSection(): void {
  editForm.sections.push({ h: 'New section', p: [''] })
}

function removeSection(idx: number): void {
  editForm.sections.splice(idx, 1)
}

function addParagraph(sectionIdx: number): void {
  editForm.sections[sectionIdx].p.push('')
}

function removeParagraph(sectionIdx: number, pIdx: number): void {
  editForm.sections[sectionIdx].p.splice(pIdx, 1)
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <!-- Single Page Editor Mode (/admin/frontend/:slug) -->
    <template v-if="activeSlug">
      <AdminPageHeader
        :title="activePage?.menuLabel ?? 'Edit page'"
        :subtitle="`Manage footer menu settings and live content for ${activePage?.path ?? activeSlug}.`"
      >
        <template #actions>
          <RouterLink to="/admin/frontend" class="rounded-pill border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-sand/60">
            All footer menus
          </RouterLink>
          <a
            v-if="editForm.path"
            :href="editForm.path"
            target="_blank"
            rel="noopener"
            class="rounded-pill border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-sand/60"
          >
            Preview page
          </a>
          <button class="rounded-pill bg-ink px-5 py-2 text-xs font-semibold text-white disabled:opacity-60" :disabled="saving" @click="savePage">
            {{ saving ? 'Saving…' : 'Save changes' }}
          </button>
        </template>
      </AdminPageHeader>

      <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
      <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

      <div v-if="loading" class="text-sm text-muted">Loading page…</div>
      <AdminEmpty v-else-if="!activePage" message="That frontend page was not found." />

      <form v-else class="space-y-6" @submit.prevent="savePage">
        <section class="rounded-card border border-line bg-white p-5 shadow-soft">
          <h2 class="font-display text-xl text-ink">Footer link & visibility</h2>
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label class="block">
              <span class="label">Menu label</span>
              <input v-model="editForm.menuLabel" type="text" class="field mt-1 w-full" required />
            </label>
            <label class="block">
              <span class="label">Footer column</span>
              <select v-model="editForm.navGroup" class="field mt-1 w-full">
                <option value="hosting">Hosting</option>
                <option value="company">Company</option>
              </select>
            </label>
            <label class="block">
              <span class="label">Route / URL path</span>
              <input v-model="editForm.path" type="text" class="field mt-1 w-full font-mono text-xs" required />
            </label>
            <label class="block">
              <span class="label">Status</span>
              <select v-model="editForm.status" class="field mt-1 w-full">
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>
          </div>
          <div class="mt-4 grid gap-4 sm:grid-cols-3">
            <label class="block">
              <span class="label">Eyebrow</span>
              <input v-model="editForm.eyebrow" type="text" class="field mt-1 w-full" placeholder="e.g. Legal, About" />
            </label>
            <label class="block">
              <span class="label">Updated label</span>
              <input v-model="editForm.updatedLabel" type="text" class="field mt-1 w-full" placeholder="December 2026" />
            </label>
            <label class="block">
              <span class="label">Sort order</span>
              <input v-model.number="editForm.sort" type="number" min="0" class="field mt-1 w-full" />
            </label>
          </div>
        </section>

        <section class="rounded-card border border-line bg-white p-5 shadow-soft space-y-4">
          <h2 class="font-display text-xl text-ink">Page heading</h2>
          <label class="block">
            <span class="label">Title</span>
            <input v-model="editForm.title" type="text" class="field mt-1 w-full" required />
          </label>
          <label class="block">
            <span class="label">Lead / subtitle</span>
            <textarea v-model="editForm.lead" rows="2" class="field mt-1 w-full" />
          </label>
        </section>

        <section class="rounded-card border border-line bg-white p-5 shadow-soft space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-display text-xl text-ink">Content sections</h2>
              <p class="text-xs text-muted">Rendered on Terms, Privacy, Cancellation, About, and custom `/pages/:slug` routes.</p>
            </div>
            <button type="button" class="rounded-pill border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-sand/60" @click="addSection">
              + Add section
            </button>
          </div>

          <p v-if="!editForm.sections.length" class="text-sm text-muted">No custom sections yet.</p>

          <div v-for="(section, sIdx) in editForm.sections" :key="sIdx" class="rounded-xl border border-line bg-paper p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <input v-model="section.h" type="text" class="field flex-1 font-semibold" placeholder="Section heading" />
              <button type="button" class="rounded-pill border border-coral/30 px-3 py-1 text-xs font-semibold text-coral-dark hover:bg-coral-soft" @click="removeSection(sIdx)">
                Remove
              </button>
            </div>
            <div v-for="(_para, pIdx) in section.p" :key="pIdx" class="flex items-start gap-2">
              <textarea v-model="section.p[pIdx]" rows="2" class="field flex-1 text-sm" placeholder="Paragraph text…" />
              <button v-if="section.p.length > 1" type="button" class="mt-1 rounded-pill border border-line px-2.5 py-1 text-xs text-muted hover:text-ink" @click="removeParagraph(sIdx, pIdx)">
                &times;
              </button>
            </div>
            <button type="button" class="text-xs font-semibold text-coral-dark hover:underline" @click="addParagraph(sIdx)">
              + Add paragraph
            </button>
          </div>
        </section>

        <div class="flex justify-end">
          <button type="submit" class="rounded-pill bg-coral px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save changes' }}
          </button>
        </div>
      </form>
    </template>

    <!-- All Footer Menus & Pages List (/admin/frontend) -->
    <template v-else>
      <AdminPageHeader title="Frontend footer & pages" subtitle="Control all Hosting and Company footer links and edit their live page content.">
        <template #actions>
          <button class="rounded-pill bg-ink px-4 py-2 text-sm font-semibold text-white hover:opacity-90" @click="showCreate = !showCreate">
            {{ showCreate ? 'Close form' : '+ Add footer page' }}
          </button>
        </template>
      </AdminPageHeader>

      <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
      <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

      <section v-if="showCreate" class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-xl text-ink">Add new footer link / page</h2>
        <form class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="createPage">
          <label class="block">
            <span class="label">Menu label</span>
            <input v-model="createForm.menuLabel" type="text" class="field mt-1 w-full" placeholder="e.g. Safety guide" required />
          </label>
          <label class="block">
            <span class="label">Footer column</span>
            <select v-model="createForm.navGroup" class="field mt-1 w-full">
              <option value="hosting">Hosting</option>
              <option value="company">Company</option>
            </select>
          </label>
          <label class="block">
            <span class="label">Page title</span>
            <input v-model="createForm.title" type="text" class="field mt-1 w-full" placeholder="Safety guide for guests" required />
          </label>
          <label class="block">
            <span class="label">Custom path (optional)</span>
            <input v-model="createForm.path" type="text" class="field mt-1 w-full font-mono text-xs" placeholder="/pages/safety-guide" />
          </label>
          <div class="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
            <button type="submit" :disabled="saving" class="rounded-pill bg-coral px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {{ saving ? 'Creating…' : 'Create page' }}
            </button>
          </div>
        </form>
      </section>

      <div class="flex flex-wrap items-center gap-3">
        <select v-model="groupFilter" class="field w-auto">
          <option value="all">All footer columns</option>
          <option value="hosting">Hosting</option>
          <option value="company">Company</option>
        </select>
      </div>

      <div v-if="loading" class="text-sm text-muted">Loading footer pages…</div>
      <AdminEmpty v-else-if="!filteredRows.length" message="No footer pages yet." />
      <DataTable v-else :items="filteredRows" :columns="columns" row-key="slug" item-label="pages">
        <template #cell-menuLabel="{ item }">
          <p class="font-semibold text-ink">{{ item.menuLabel }}</p>
          <p class="text-xs text-muted">{{ item.title }}</p>
        </template>
        <template #cell-navGroup="{ item }">
          <span class="capitalize text-ink/80">{{ item.navGroup }}</span>
        </template>
        <template #cell-path="{ item }">
          <code class="rounded bg-sand px-2 py-0.5 text-xs text-ink/80">{{ item.path }}</code>
        </template>
        <template #cell-status="{ item }">
          <AdminPill :status="item.status" />
        </template>
        <template #cell-actions="{ item }">
          <div class="flex justify-end gap-2">
            <RouterLink :to="`/admin/frontend/${encodeURIComponent(item.slug)}`" class="rounded-pill border border-line bg-white px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60">
              Edit
            </RouterLink>
            <button type="button" class="rounded-pill border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60" @click="toggleStatus(item)">
              {{ item.status === 'published' ? 'Hide' : 'Publish' }}
            </button>
            <button type="button" class="rounded-pill border border-coral/30 px-3 py-1 text-xs font-semibold text-coral-dark hover:bg-coral-soft" @click="removePage(item)">
              Delete
            </button>
          </div>
        </template>
      </DataTable>
    </template>
  </div>
</template>
