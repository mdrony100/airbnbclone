<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import DataTable from '@/components/DataTable.vue'
import { adminApi, shortDate, usd } from '@/services/adminApi'
import type { AdminCouponRow } from '@/types/admin'

const rows = ref<AdminCouponRow[]>([])
const totals = ref({ total: 0, active: 0, paused: 0, used: 0 })
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const search = ref('')
const statusFilter = ref<'all' | 'active' | 'paused'>('all')

const showForm = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  code: '',
  title: '',
  description: '',
  discountType: 'percent' as 'percent' | 'fixed',
  discountValue: 10,
  minSubtotal: 0,
  maxDiscount: '' as string | number,
  usageLimit: '' as string | number,
  startsAt: '',
  expiresAt: '',
  status: 'active' as 'active' | 'paused',
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return rows.value.filter((item) => {
    if (statusFilter.value !== 'all' && item.status !== statusFilter.value) return false
    if (!q) return true
    return item.code.toLowerCase().includes(q) || item.title.toLowerCase().includes(q)
  })
})

const columns = [
  { key: 'code', label: 'Code' },
  { key: 'discount', label: 'Discount' },
  { key: 'rules', label: 'Rules' },
  { key: 'usage', label: 'Usage' },
  { key: 'validity', label: 'Valid dates' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', align: 'right' as const },
]

function resetForm(): void {
  editingId.value = null
  form.code = ''
  form.title = ''
  form.description = ''
  form.discountType = 'percent'
  form.discountValue = 10
  form.minSubtotal = 0
  form.maxDiscount = ''
  form.usageLimit = ''
  form.startsAt = ''
  form.expiresAt = ''
  form.status = 'active'
}

function openCreate(): void {
  resetForm()
  showForm.value = true
  error.value = ''
  notice.value = ''
}

function openEdit(item: AdminCouponRow): void {
  editingId.value = item.id
  form.code = item.code
  form.title = item.title
  form.description = item.description ?? ''
  form.discountType = item.discountType
  form.discountValue = item.discountValue
  form.minSubtotal = item.minSubtotal
  form.maxDiscount = item.maxDiscount ?? ''
  form.usageLimit = item.usageLimit ?? ''
  form.startsAt = item.startsAt ?? ''
  form.expiresAt = item.expiresAt ?? ''
  form.status = item.status
  showForm.value = true
  error.value = ''
  notice.value = ''
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.coupons()
    rows.value = res.data
    totals.value = res.totals
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function save(): Promise<void> {
  if (!form.code.trim() || !form.title.trim()) {
    error.value = 'Code and title are required.'
    return
  }
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const payload = {
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minSubtotal: Number(form.minSubtotal) || 0,
      maxDiscount: form.maxDiscount !== '' ? Number(form.maxDiscount) : null,
      usageLimit: form.usageLimit !== '' ? Number(form.usageLimit) : null,
      startsAt: form.startsAt || null,
      expiresAt: form.expiresAt || null,
      status: form.status,
    }
    if (editingId.value) {
      await adminApi.updateCoupon(editingId.value, payload)
      notice.value = `Coupon ${payload.code} updated.`
    } else {
      await adminApi.createCoupon(payload)
      notice.value = `Coupon ${payload.code} created.`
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

async function toggleStatus(item: AdminCouponRow): Promise<void> {
  error.value = ''
  notice.value = ''
  const nextStatus = item.status === 'active' ? 'paused' : 'active'
  try {
    await adminApi.updateCoupon(item.id, {
      code: item.code,
      title: item.title,
      description: item.description || undefined,
      discountType: item.discountType,
      discountValue: item.discountValue,
      minSubtotal: item.minSubtotal,
      maxDiscount: item.maxDiscount,
      usageLimit: item.usageLimit,
      startsAt: item.startsAt,
      expiresAt: item.expiresAt,
      status: nextStatus,
    })
    notice.value = `${item.code} is now ${nextStatus}.`
    await load()
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function remove(item: AdminCouponRow): Promise<void> {
  if (!window.confirm(`Delete promo code "${item.code}"?`)) return
  error.value = ''
  notice.value = ''
  try {
    await adminApi.deleteCoupon(item.id)
    notice.value = `${item.code} deleted.`
    await load()
  } catch (e) {
    error.value = (e as Error).message
  }
}

function discountLabel(item: AdminCouponRow): string {
  return item.discountType === 'percent'
    ? `${item.discountValue}% off`
    : `${usd(item.discountValue)} off`
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Promotions & coupons" subtitle="Create promo codes, set discount rules, expiry dates, and usage limits.">
      <template #actions>
        <button class="rounded-pill bg-ink px-4 py-2 text-sm font-semibold text-white hover:opacity-90" @click="openCreate">
          + New coupon
        </button>
      </template>
    </AdminPageHeader>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <AdminStatCard label="Total coupons" :value="totals.total" hint="All promo codes" />
      <AdminStatCard label="Active" :value="totals.active" hint="Usable by guests" tone="moss" />
      <AdminStatCard label="Paused" :value="totals.paused" hint="Temporarily disabled" />
      <AdminStatCard label="Redemptions" :value="totals.used" hint="Total uses" tone="coral" />
    </div>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <section v-if="showForm" class="rounded-card border border-line bg-white p-5 shadow-soft">
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-display text-xl text-ink">{{ editingId ? 'Edit coupon' : 'Create coupon' }}</h2>
        <button type="button" class="text-xs font-semibold text-muted hover:text-ink" @click="showForm = false; resetForm()">Cancel</button>
      </div>
      <form class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="save">
        <label class="block">
          <span class="label">Promo code</span>
          <input v-model="form.code" type="text" class="field mt-1 w-full uppercase" placeholder="WELCOME10" required maxlength="40" />
        </label>
        <label class="block sm:col-span-2 lg:col-span-2">
          <span class="label">Title</span>
          <input v-model="form.title" type="text" class="field mt-1 w-full" placeholder="Welcome 10% off first stay" required maxlength="120" />
        </label>
        <label class="block">
          <span class="label">Status</span>
          <select v-model="form.status" class="field mt-1 w-full">
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </select>
        </label>
        <label class="block">
          <span class="label">Discount type</span>
          <select v-model="form.discountType" class="field mt-1 w-full">
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed USD ($)</option>
          </select>
        </label>
        <label class="block">
          <span class="label">{{ form.discountType === 'percent' ? 'Percent value' : 'Discount amount ($)' }}</span>
          <input v-model.number="form.discountValue" type="number" min="1" :max="form.discountType === 'percent' ? 100 : 100000" class="field mt-1 w-full" required />
        </label>
        <label class="block">
          <span class="label">Min subtotal ($)</span>
          <input v-model.number="form.minSubtotal" type="number" min="0" class="field mt-1 w-full" />
        </label>
        <label class="block">
          <span class="label">Max discount ($)</span>
          <input v-model="form.maxDiscount" type="number" min="1" class="field mt-1 w-full" placeholder="Optional" />
        </label>
        <label class="block">
          <span class="label">Usage limit</span>
          <input v-model="form.usageLimit" type="number" min="1" class="field mt-1 w-full" placeholder="Unlimited" />
        </label>
        <label class="block">
          <span class="label">Starts at</span>
          <input v-model="form.startsAt" type="date" class="field mt-1 w-full" />
        </label>
        <label class="block">
          <span class="label">Expires at</span>
          <input v-model="form.expiresAt" type="date" class="field mt-1 w-full" />
        </label>
        <label class="block sm:col-span-2 lg:col-span-4">
          <span class="label">Description (optional)</span>
          <input v-model="form.description" type="text" class="field mt-1 w-full" placeholder="Short internal or guest-facing note" maxlength="500" />
        </label>
        <div class="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" :disabled="saving" class="rounded-pill bg-coral px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {{ saving ? 'Saving…' : editingId ? 'Save changes' : 'Create coupon' }}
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
        placeholder="Search promo code or title…"
      />
      <select v-model="statusFilter" class="field w-auto">
        <option value="all">All statuses</option>
        <option value="active">Active</option>
        <option value="paused">Paused</option>
      </select>
    </div>

    <div v-if="loading" class="text-sm text-muted">Loading coupons…</div>
    <AdminEmpty v-else-if="!filtered.length" message="No promo codes yet. Create your first campaign above." />
    <DataTable
      v-else
      :items="filtered"
      :columns="columns"
      row-key="id"
      item-label="coupons"
    >
      <template #cell-code="{ item }">
        <p class="font-mono text-sm font-bold text-ink">{{ item.code }}</p>
        <p class="text-xs text-muted">{{ item.title }}</p>
      </template>
      <template #cell-discount="{ item }">
        <span class="font-semibold text-coral-dark">{{ discountLabel(item) }}</span>
      </template>
      <template #cell-rules="{ item }">
        <p class="text-xs text-ink/80">Min {{ usd(item.minSubtotal) }}</p>
        <p v-if="item.maxDiscount" class="text-xs text-muted">Cap {{ usd(item.maxDiscount) }}</p>
      </template>
      <template #cell-usage="{ item }">
        <span class="text-xs font-medium text-ink">
          {{ item.usedCount }} / {{ item.usageLimit ?? '∞' }}
        </span>
      </template>
      <template #cell-validity="{ item }">
        <p class="text-xs text-muted">
          {{ item.startsAt ? shortDate(item.startsAt) : 'Anytime' }} → {{ item.expiresAt ? shortDate(item.expiresAt) : 'No expiry' }}
        </p>
      </template>
      <template #cell-status="{ item }">
        <AdminPill :status="item.status === 'active' ? 'published' : 'paused'" />
      </template>
      <template #cell-actions="{ item }">
        <div class="flex justify-end gap-2">
          <button class="rounded-pill border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60" @click="openEdit(item)">
            Edit
          </button>
          <button class="rounded-pill border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60" @click="toggleStatus(item)">
            {{ item.status === 'active' ? 'Pause' : 'Activate' }}
          </button>
          <button class="rounded-pill border border-coral/30 px-3 py-1 text-xs font-semibold text-coral-dark hover:bg-coral-soft" @click="remove(item)">
            Delete
          </button>
        </div>
      </template>
    </DataTable>
  </div>
</template>
