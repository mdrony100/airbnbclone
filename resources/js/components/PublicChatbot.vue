<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'

type Msg = { id: number; from: 'bot' | 'guest'; text: string }

const open = ref(false)
const busy = ref(false)
const draft = ref('')
const box = ref<HTMLElement | null>(null)
const suggestions = ref<string[]>(['What is StayNest?', 'How do I book a stay?', 'Cancellation policy', 'How do I become a host?'])
let seq = 0
const messages = ref<Msg[]>([
  {
    id: ++seq,
    from: 'bot',
    text: 'Hi, I am the StayNest assistant. Ask me anything about the project: booking, prices, cancellation, hosting or the stays we list.',
  },
])

async function scrollDown(): Promise<void> {
  await nextTick()
  if (box.value) box.value.scrollTop = box.value.scrollHeight
}

async function send(text?: string): Promise<void> {
  const message = (text ?? draft.value).trim()
  if (!message || busy.value) return
  draft.value = ''
  messages.value.push({ id: ++seq, from: 'guest', text: message })
  busy.value = true
  void scrollDown()
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ message }),
    })
    const data = await res.json().catch(() => null)
    messages.value.push({
      id: ++seq,
      from: 'bot',
      text: data?.answer ?? 'I could not reach the assistant just now. Please try again, or email support@staynest.demo.',
    })
    if (Array.isArray(data?.suggestions) && data.suggestions.length) suggestions.value = data.suggestions
  } catch {
    messages.value.push({ id: ++seq, from: 'bot', text: 'I could not reach the assistant just now. Please try again in a moment.' })
  } finally {
    busy.value = false
    void scrollDown()
  }
}

watch(open, (value) => {
  if (value) void scrollDown()
})

function close(): void {
  open.value = false
}
</script>

<template>
  <div class="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
    <!-- panel -->
    <section
      v-if="open"
      class="flex h-[min(78vh,540px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-[26px] border border-line bg-white shadow-[0_24px_60px_-24px_rgba(27,26,23,0.45)]"
      role="dialog"
      aria-modal="false"
      aria-label="StayNest assistant"
    >
      <header class="flex items-start justify-between gap-3 border-b border-line bg-sand/60 px-4 py-3">
        <div>
          <p class="font-display text-base font-semibold text-ink">StayNest assistant</p>
          <p class="text-[11px] text-muted">Answers about the whole project, from the database</p>
        </div>
        <button type="button" class="grid h-8 w-8 place-items-center rounded-full border border-line text-ink transition hover:bg-white" aria-label="Close chat" @click="close">
          <AppIcon name="x" :size="14" />
        </button>
      </header>

      <div ref="box" class="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <div
          v-for="m in messages"
          :key="m.id"
          class="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
          :class="m.from === 'guest' ? 'ml-auto bg-ink text-paper' : 'bg-sand/70 text-ink'"
        >
          {{ m.text }}
        </div>
        <p v-if="busy" class="w-fit rounded-2xl bg-sand/70 px-3.5 py-2.5 text-sm text-muted">Thinking…</p>
      </div>

      <div class="border-t border-line px-3 pb-3 pt-2">
        <div class="mb-2 flex flex-wrap gap-1.5">
          <button
            v-for="s in suggestions.slice(0, 3)"
            :key="s"
            type="button"
            class="rounded-pill border border-line px-2.5 py-1 text-[11px] font-medium text-ink transition hover:bg-sand"
            @click="send(s)"
          >
            {{ s }}
          </button>
        </div>
        <form class="flex items-center gap-2" @submit.prevent="send()">
          <input
            v-model="draft"
            class="field !py-2 text-sm"
            placeholder="Ask about booking, prices, hosting…"
            aria-label="Your question"
            maxlength="400"
          />
          <button type="submit" class="btn-primary !px-3.5 !py-2 text-xs" :disabled="busy || !draft.trim()">Send</button>
        </form>
      </div>
    </section>

    <!-- launcher -->
    <button
      type="button"
      class="flex items-center gap-2 rounded-pill bg-ink px-4 py-3 text-sm font-semibold text-paper shadow-[0_18px_36px_-16px_rgba(27,26,23,0.6)] transition hover:bg-coral-dark"
      :aria-expanded="open"
      aria-label="Open the StayNest assistant"
      @click="open = !open"
    >
      <AppIcon :name="open ? 'x' : 'chat'" :size="16" />
      <span>{{ open ? 'Close' : 'Ask StayNest' }}</span>
    </button>
  </div>
</template>
