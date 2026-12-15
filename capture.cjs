const puppeteer = require('puppeteer-core')
const base = 'http://127.0.0.1:8123'
const out = '/app/conversations/6b1923147b1ce9dc51ce1d28/staynest-video/shots'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: 'guest@staynest.demo', password: 'guest1234' }) })
  const d = await login.json()
  const token = d.token, account = d.account.id
  // one saved stay so the wishlist shot has real data
  await fetch(base + '/api/wishlist/cypress-point-cabin', { method: 'POST', headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } })
  const safe = async (url, opts) => {
    try {
      const r = await fetch(url, opts)
      const t = await r.text()
      return t.trim().startsWith('{') || t.trim().startsWith('[') ? JSON.parse(t) : null
    } catch { return null }
  }
  const bookings = await safe(base + '/api/bookings', { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } })
  const rows = (bookings && (bookings.data ?? bookings)) || []
  const code = (rows[0] && (rows[0].code || rows[0].reference)) || 'SN-DEMO1'

  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 2 })
  await page.evaluateOnNewDocument((tk, ac, codeRef) => {
    localStorage.setItem('staynest.token.v1', tk)
    localStorage.setItem('staynest.session.account.v1', ac)
    localStorage.setItem('staynest.session.v1', JSON.stringify({ name: 'Ada Lovelace', email: 'guest@staynest.demo', verified: true, role: 'customer' }))
    localStorage.setItem('staynest.mode.v1', 'traveling')
    localStorage.setItem('staynest.wishlist.v1', JSON.stringify(['cypress-point-cabin']))
  }, token, account)

  const shots = [
    ['01-home', '/'],
    ['02-search', '/search?destination=Big%20Sur'],
    ['03-property', '/stays/cypress-point-cabin'],
    ['04-checkout', '/checkout/cypress-point-cabin?checkIn=2027-01-15&checkOut=2027-01-18&guests=2'],
    ['05-confirmed', `/booking/${code}/success`],
    ['06-dashboard', '/dashboard'],
    ['07-trips', '/dashboard/trips'],
    ['08-wishlists', '/dashboard/wishlists'],
    ['09-messages', '/dashboard/messages'],
    ['10-support', '/dashboard/support'],
    ['11-reviews', '/dashboard/reviews'],
    ['12-account', '/dashboard/account'],
    ['13-host-apply', '/dashboard/host/apply'],
  ]
  const report = []
  for (const [name, path] of shots) {
    await page.goto(base + path, { waitUntil: 'networkidle2', timeout: 40000 })
    await sleep(2200)
    if (name === '04-checkout') {
      const fill = async (sel, value) => {
        await page.evaluate((s, v) => {
          const el = document.querySelector(s)
          if (!el) return
          el.value = v
          el.dispatchEvent(new Event('input', { bubbles: true }))
        }, sel, value)
      }
      await fill('#firstName', 'Ada')
      await fill('#lastName', 'Lovelace')
      await fill('#email', 'guest@staynest.demo')
      await fill('#phone', '+1 415 555 0134')
      await page.evaluate(() => window.scrollTo(0, 220))
      await sleep(1200)
    }
    await page.evaluate(() => { const b = document.querySelector('body'); if (b) b.style.caretColor = 'transparent' })
    await page.screenshot({ path: `${out}/${name}.png` })
    const info = await page.evaluate(() => ({ url: location.pathname, text: document.body.innerText.length }))
    report.push({ name, ...info })
  }
  await browser.close()
  console.log(JSON.stringify({ code, report }, null, 0))
})()
