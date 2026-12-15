const puppeteer = require('puppeteer-core')
const fs = require('fs')
const base = 'http://127.0.0.1:8123'
const root = '/app/conversations/6b1923147b1ce9dc51ce1d28/staynest-video/admin/frames'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pages = [
  ['01-overview', '/admin', 5.0],
  ['02-analytics', '/admin/analytics', 5.0],
  ['03-people', '/admin/users', 5.0],
  ['04-properties', '/admin/properties', 5.5],
  ['05-amenities', '/admin/amenities', 5.0],
  ['06-bookings', '/admin/bookings', 5.5],
  ['07-promotions', '/admin/promotions', 5.0],
  ['08-payouts', '/admin/payouts', 5.0],
  ['09-reviews', '/admin/reviews', 5.5],
  ['10-support', '/admin/support', 5.0],
  ['11-homepage', '/admin/homepage', 5.5],
  ['12-frontend', '/admin/frontend', 5.0],
  ['13-settings', '/admin/settings', 5.5],
]
const FPS = 16
;(async () => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: 'admin@staynest.demo', password: 'admin1234' }) })
  const d = await r.json()
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument((tk, ac) => {
    localStorage.setItem('staynest.token.v1', tk)
    localStorage.setItem('staynest.session.account.v1', ac)
    localStorage.setItem('staynest.session.v1', JSON.stringify({ name: 'Admin', email: 'admin@staynest.demo', verified: true, role: 'admin' }))
  }, d.token, d.account.id)
  for (const [name, path, dur] of pages) {
    const dir = `${root}/${name}`
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
    await page.goto(base + path, { waitUntil: 'networkidle2', timeout: 45000 })
    await sleep(1700)
    const target = await page.evaluate(() => {
      const cands = [document.scrollingElement, ...document.querySelectorAll('main, div, section')]
      let best = document.scrollingElement, bestDelta = document.scrollingElement.scrollHeight - window.innerHeight
      for (const el of cands) {
        if (!el) continue
        const cs = getComputedStyle(el)
        const scrollable = (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight - el.clientHeight > 40
        if (scrollable && el.scrollHeight - el.clientHeight > bestDelta) { best = el; bestDelta = el.scrollHeight - el.clientHeight }
      }
      window.__target = best
      return { delta: Math.max(0, bestDelta), tag: best.tagName, isDoc: best === document.scrollingElement }
    })
    const n = Math.max(40, Math.round(dur * FPS))
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 1 : i / (n - 1)
      const y = target.delta * (0.5 - 0.5 * Math.cos(Math.PI * u))
      await page.evaluate((yy) => {
        const el = window.__target
        if (el === document.scrollingElement) window.scrollTo(0, Math.round(yy))
        else el.scrollTop = Math.round(yy)
      }, y)
      await page.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 84 })
    }
    console.log(JSON.stringify({ name, frames: n, ...target }))
  }
  await browser.close()
})()
