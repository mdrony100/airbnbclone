const puppeteer = require('puppeteer-core')
const fs = require('fs')
const base = 'http://127.0.0.1:8123'
const root = '/app/conversations/6b1923147b1ce9dc51ce1d28/staynest-video/frames'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const shots = [
  ['01-home', '/', 9.0],
  ['02-search', '/search?destination=Big%20Sur', 7.0],
  ['03-property', '/stays/cypress-point-cabin', 9.5],
  ['04-checkout', '/checkout/cypress-point-cabin?checkIn=2027-01-15&checkOut=2027-01-18&guests=2', 7.0],
  ['05-confirmed', '/booking/SN-SAVAN3/success', 6.5],
  ['06-dashboard', '/dashboard', 7.5],
  ['07-trips', '/dashboard/trips', 7.0],
  ['08-wishlists', '/dashboard/wishlists', 6.5],
  ['09-messages', '/dashboard/messages', 7.0],
  ['10-support', '/dashboard/support', 6.5],
  ['11-reviews', '/dashboard/reviews', 6.5],
  ['12-account', '/dashboard/account', 8.0],
  ['13-host-apply', '/dashboard/host/apply', 6.5],
]
const FPS = 20
;(async () => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: 'guest@staynest.demo', password: 'guest1234' }) })
  const d = await r.json()
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument((tk, ac) => {
    localStorage.setItem('staynest.token.v1', tk)
    localStorage.setItem('staynest.session.account.v1', ac)
    localStorage.setItem('staynest.session.v1', JSON.stringify({ name: 'Ada Lovelace', email: 'guest@staynest.demo', verified: true, role: 'customer' }))
    localStorage.setItem('staynest.mode.v1', 'traveling')
    localStorage.setItem('staynest.wishlist.v1', JSON.stringify(['cypress-point-cabin']))
  }, d.token, d.account.id)
  for (const [name, path, dur] of shots) {
    const dir = `${root}/${name}`
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
    await page.goto(base + path, { waitUntil: 'networkidle2', timeout: 45000 })
    await sleep(1600)
    if (name === '04-checkout') {
      const fill = async (sel, v) => page.evaluate((s, val) => { const el = document.querySelector(s); if (el) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })) } }, sel, v)
      await fill('#firstName', 'Ada'); await fill('#lastName', 'Lovelace'); await fill('#email', 'guest@staynest.demo'); await fill('#phone', '+1 415 555 0134')
      await sleep(700)
    }
    // pre-walk so lazy media loads, then back to top
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.9
      for (let y = 0; y < document.body.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)) }
      window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 500))
    })
    await sleep(600)
    const maxScroll = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - window.innerHeight))
    const n = Math.max(30, Math.round(dur * FPS))
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 1 : i / (n - 1)
      const y = maxScroll * (0.5 - 0.5 * Math.cos(Math.PI * u))
      await page.evaluate((yy) => window.scrollTo(0, Math.round(yy)), y)
      await page.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 82 })
    }
    console.log(JSON.stringify({ name, frames: n, maxScroll }), flush = true)
  }
  await browser.close()
})()
