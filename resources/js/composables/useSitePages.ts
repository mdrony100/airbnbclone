import { computed, ref } from 'vue'
import { apiFetch } from '@/services/api'

export interface SitePageSection {
  h: string
  p: string[]
}

export interface SitePage {
  slug: string
  navGroup: 'hosting' | 'company'
  menuLabel: string
  path: string
  eyebrow: string
  title: string
  lead: string
  updatedLabel: string
  sections: SitePageSection[]
  sort: number
  status: 'published' | 'hidden'
}

const DEFAULT_PAGES: SitePage[] = [
  { slug: 'become-a-host', navGroup: 'hosting', menuLabel: 'Become a host', path: '/host', eyebrow: 'Become a host', title: 'Become a host', lead: '', updatedLabel: '', sections: [], sort: 1, status: 'published' },
  { slug: 'host-resources', navGroup: 'hosting', menuLabel: 'Host resources', path: '/pages/host-resources', eyebrow: 'Hosting', title: 'Resources for hosts', lead: '', updatedLabel: '', sections: [], sort: 2, status: 'published' },
  { slug: 'contact', navGroup: 'hosting', menuLabel: 'Contact us', path: '/contact', eyebrow: 'Contact', title: 'Contact us', lead: '', updatedLabel: '', sections: [], sort: 3, status: 'published' },
  { slug: 'about', navGroup: 'company', menuLabel: 'About', path: '/about', eyebrow: 'About', title: 'About StayNest', lead: '', updatedLabel: '', sections: [], sort: 1, status: 'published' },
  { slug: 'help', navGroup: 'company', menuLabel: 'Help centre', path: '/help', eyebrow: 'Help centre', title: 'How can we help?', lead: '', updatedLabel: '', sections: [], sort: 2, status: 'published' },
  { slug: 'terms', navGroup: 'company', menuLabel: 'Terms', path: '/terms', eyebrow: 'Legal', title: 'Terms of service', lead: '', updatedLabel: '', sections: [], sort: 3, status: 'published' },
  { slug: 'privacy', navGroup: 'company', menuLabel: 'Privacy', path: '/privacy', eyebrow: 'Legal', title: 'Privacy policy', lead: '', updatedLabel: '', sections: [], sort: 4, status: 'published' },
  { slug: 'cancellation-policy', navGroup: 'company', menuLabel: 'Cancellation policy', path: '/cancellation-policy', eyebrow: 'Legal', title: 'Cancellation policy', lead: '', updatedLabel: '', sections: [], sort: 5, status: 'published' },
]

const pages = ref<SitePage[]>(DEFAULT_PAGES)
let loadedOnce = false

export function useSitePages() {
  const refresh = async (): Promise<void> => {
    try {
      const rows = await apiFetch<SitePage[]>('/pages')
      if (Array.isArray(rows)) {
        pages.value = rows
      }
    } catch {
      // keep fallback links when API unavailable
    }
  }

  if (!loadedOnce) {
    loadedOnce = true
    void refresh()
  }

  const hostingLinks = computed(() => pages.value.filter((p) => p.navGroup === 'hosting' && p.status === 'published'))
  const companyLinks = computed(() => pages.value.filter((p) => p.navGroup === 'company' && p.status === 'published'))

  const pageBySlug = (slug: string): SitePage | undefined => pages.value.find((p) => p.slug === slug)

  return { pages, hostingLinks, companyLinks, pageBySlug, refresh }
}
