const puppeteer = require('puppeteer-core')
const base = 'http://127.0.0.1:8123'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const users = {
  admin: ['admin@staynest.demo', 'admin1234'],
  host: ['host@staynest.demo', 'host1234'],
  guest: ['guest@staynest.demo', 'guest1234'],
}
const pages = [
  ['public', '/'], ['public', '/search?destination=Big%20Sur'], ['public', '/stays/cypress-point-cabin'],
  ['public', '/help'], ['public', '/host'], ['public', '/about'], ['public', '/contact'],
  ['admin', '/admin'], ['admin', '/admin/users'], ['admin', '/admin/properties'], ['admin', '/admin/bookings'],
  ['admin', '/admin/reviews'], ['admin', '/admin/payouts'], ['admin', '/admin/support'], ['admin', '/admin/homepage'],
  ['admin', '/admin/settings'],
  ['host', '/dashboard/host'], ['host', '/dashboard/host/listings'], ['host', '/dashboard/host/reservations'],
  ['host', '/dashboard/host/earnings'], ['host', '/dashboard/host/reviews'], ['host', '/dashboard/host/settings'],
  ['guest', '/dashboard'], ['guest', '/dashboard/trips'], ['guest', '/dashboard/wishlists'],
  ['guest', '/dashboard/messages'], ['guest', '/dashboard/support'], ['guest', '/dashboard/account'], ['guest', '/dashboard/reviews'],
]
;(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const tokens = {}
  for (const [who, [email, password]] of Object.entries(users)) {
    const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email, password }) })
    const d = await r.json()
    tokens[who] = d
  }
  const out = []
  for (const [who, path] of pages) {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 1000 })
    const errs = []
    page.on('pageerror', (e) => errs.push('js:' + String(e.message).slice(0, 60)))
    page.on('console', (m) => { if (m.type() === 'error') errs.push('con:' + m.text().slice(0, 60)) })
    if (who !== 'public') {
      const t = tokens[who]
      await page.evaluateOnNewDocument((tok, acct, name, email, role) => {
        localStorage.setItem('staynest.token.v1', tok)
        localStorage.setItem('staynest.session.account.v1', acct)
        localStorage.setItem('staynest.session.v1', JSON.stringify({ name, email, verified: true, role }))
        localStorage.setItem('staynest.mode.v1', role === 'host' ? 'hosting' : 'traveling')
      }, t.token, t.account.id, t.account.name, t.account.email, t.account.role)
    }
    let status = 0
    try {
      const resp = await page.goto(base + path, { waitUntil: 'networkidle2', timeout: 30000 })
      status = resp.status()
    } catch (e) { errs.push('nav-fail') }
    await sleep(2200)
    const info = await page.evaluate(() => ({
      url: location.pathname,
      text: document.body.innerText.length,
      scroll: document.documentElement.scrollHeight > window.innerHeight,
      rows: document.querySelectorAll('tbody tr').length,
      faq: document.querySelectorAll('[aria-controls^="faq-"]').length,
      views: [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'View').length,
    }))
    out.push({ who, path, status, ...info, errs: errs.slice(0, 2) })
    await page.close()
  }
  await browser.close()
  for (const r of out) console.log(JSON.stringify(r))
})()
