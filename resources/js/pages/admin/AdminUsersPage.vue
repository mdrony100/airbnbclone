<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import { adminApi, shortDate } from '@/services/adminApi'
import type { AccountStatus, AdminRole, AdminUserRow } from '@/types/admin'

const rows = ref<AdminUserRow[]>([])
const meta = ref({ total: 0, page: 1, pages: 1, perPage: 20 })
const search = ref('')
const role = ref<AdminRole | 'all'>('all')
const status = ref<AccountStatus | 'all'>('all')
const page = ref(1)
const loading = ref(true)
const error = ref('')
const notice = ref('')

const roleOptions: Array<AdminRole | 'all'> = ['all', 'customer', 'host', 'admin']

const filteredTotal = computed(() => meta.value.total)

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.users({ search: search.value, role: role.value, status: status.value, page: page.value })
    rows.value = res.data
    meta.value = res.meta
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => {
    page.value = 1
    load()
  }, 300)
})
watch([role, status], () => {
  page.value = 1
  load()
})

async function patch(user: AdminUserRow, body: { role?: AdminRole; status?: AccountStatus; hostStatus?: 'approved' | 'rejected' | 'pending' | 'none' }): Promise<void> {
  notice.value = ''
  error.value = ''
  try {
    const updated = await adminApi.updateUser(user.id, body)
    const index = rows.value.findIndex((row) => row.id === user.id)
    if (index >= 0) rows.value[index] = updated
    notice.value = `${updated.name} updated.`
  } catch (e) {
    error.value = (e as Error).message
  }
}

function go(next: number): void {
  if (next < 1 || next > meta.value.pages) return
  page.value = next
  load()
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="People" subtitle="Every account on the marketplace, with roles, suspension and host applications.">
      <template #actions>
        <span class="rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted">{{ filteredTotal }} accounts</span>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <div class="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-3 shadow-soft">
      <input v-model="search" type="search" placeholder="Search name or email" class="min-w-[220px] flex-1 rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
      <select v-model="role" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
        <option v-for="option in roleOptions" :key="option" :value="option">{{ option === 'all' ? 'All roles' : option }}</option>
      </select>
      <select v-model="status" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
        <option value="all">All statuses</option>
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
      </select>
    </div>

    <div v-if="loading" class="text-sm text-muted">Loading people…</div>
    <AdminEmpty v-else-if="!rows.length" message="No accounts match these filters." />
    <div v-else class="overflow-x-auto rounded-card border border-line bg-white shadow-soft">
      <table class="w-full min-w-[880px] text-left text-sm">
        <thead class="border-b border-line bg-sand/40 text-[11px] uppercase tracking-[0.12em] text-muted">
          <tr>
            <th class="px-4 py-3">Account</th>
            <th class="px-4 py-3">Role</th>
            <th class="px-4 py-3">Host status</th>
            <th class="px-4 py-3">Activity</th>
            <th class="px-4 py-3">Joined</th>
            <th class="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="user in rows" :key="user.id" class="align-top">
            <td class="px-4 py-4">
              <div class="flex items-center gap-3">
                <span class="grid h-9 w-9 place-items-center rounded-full bg-sand text-xs font-semibold text-ink">{{ user.initials }}</span>
                <div>
                  <p class="font-semibold text-ink">{{ user.name }}</p>
                  <p class="text-xs text-muted">{{ user.email }}</p>
                  <AdminPill v-if="user.status === 'suspended'" status="suspended" class="mt-1" />
                </div>
              </div>
            </td>
            <td class="px-4 py-4">
              <select :value="user.role" class="rounded-lg border border-line px-2 py-1.5 text-xs capitalize" @change="patch(user, { role: ($event.target as HTMLSelectElement).value as AdminRole })">
                <option value="customer">customer</option>
                <option value="host">host</option>
                <option value="admin">admin</option>
              </select>
            </td>
            <td class="px-4 py-4">
              <AdminPill :status="user.hostStatus" />
              <div v-if="user.hostStatus === 'pending'" class="mt-2 flex gap-1.5">
                <button class="rounded-pill bg-moss px-2.5 py-1 text-[11px] font-semibold text-white" @click="patch(user, { hostStatus: 'approved' })">Approve</button>
                <button class="rounded-pill border border-line px-2.5 py-1 text-[11px] font-semibold text-ink" @click="patch(user, { hostStatus: 'rejected' })">Reject</button>
              </div>
            </td>
            <td class="px-4 py-4 text-xs text-muted">
              {{ user.properties }} properties<br />{{ user.trips }} trips
            </td>
            <td class="px-4 py-4 text-xs text-muted">{{ shortDate(user.joined) }}</td>
            <td class="px-4 py-4 text-right">
              <button
                v-if="user.status === 'active'"
                class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand/60"
                @click="patch(user, { status: 'suspended' })"
              >
                Suspend
              </button>
              <button
                v-else
                class="rounded-pill bg-ink px-3 py-1.5 text-xs font-semibold text-paper"
                @click="patch(user, { status: 'active' })"
              >
                Restore
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="flex items-center justify-between text-xs text-muted">
      <span>Page {{ meta.page }} of {{ Math.max(1, meta.pages) }}</span>
      <div class="flex gap-2">
        <button class="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink disabled:opacity-40" :disabled="meta.page <= 1" @click="go(meta.page - 1)">Previous</button>
        <button class="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink disabled:opacity-40" :disabled="meta.page >= meta.pages" @click="go(meta.page + 1)">Next</button>
      </div>
    </div>
  </div>
</template>
