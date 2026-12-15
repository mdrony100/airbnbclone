const puppeteer = require('puppeteer-core')
const base = 'http://127.0.0.1:8123'
const out = '/app/conversations/6b1923147b1ce9dc51ce1d28/staynest-video/full'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const shots = [
  ['01-home', '/'],
  ['02-search', '/search?destination=Big%20Sur'],
  ['03-property', '/stays/cypress-point-cabin'],
  ['04-checkout', '/checkout/cypress-point-cabin?checkIn=2027-01-15&checkOut=2027-01-18&guests=2'],
  ['05-confirmed', '/booking/SN-SAVAN3/success'],
  ['06-dashboard', '/dashboard'],
  ['07-trips', '/dashboard/trips'],
  ['08-wishlists', '/dashboard/wishlists'],
  ['09-messages', '/dashboard/messages'],
  ['10-support', '/dashboard/support'],
  ['11-reviews', '/dashboard/reviews'],
  ['12-account', '/dashboard/account'],
  ['13-host-apply', '/dashboard/host/apply'],
]
;(async () => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: 'guest@staynest.demo', password: 'guest1234' }) })
  const d = await r.json()
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 })
  await page.evaluateOnNewDocument((tk, ac) => {
    localStorage.setItem('staynest.token.v1', tk)
    localStorage.setItem('staynest.session.account.v1', ac)
    localStorage.setItem('staynest.session.v1', JSON.stringify({ name: 'Ada Lovelace', email: 'guest@staynest.demo', verified: true, role: 'customer' }))
    localStorage.setItem('staynest.mode.v1', 'traveling')
    localStorage.setItem('staynest.wishlist.v1', JSON.stringify(['cypress-point-cabin']))
  }, d.token, d.account.id)
  const report = []
  for (const [name, path] of shots) {
    await page.goto(base + path, { waitUntil: 'networkidle2', timeout: 45000 })
    await sleep(1500)
    if (name === '04-checkout') {
      const fill = async (sel, v) => page.evaluate((s, val) => { const el = document.querySelector(s); if (el) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })) } }, sel, v)
      await fill('#firstName', 'Ada'); await fill('#lastName', 'Lovelace'); await fill('#email', 'guest@staynest.demo'); await fill('#phone', '+1 415 555 0134')
      await sleep(600)
    }
    // walk the page so lazy content loads, then return to the top
    const h = await page.evaluate(async () => {
      const step = window.innerHeight * 0.8
      for (let y = 0; y < document.body.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 180)) }
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 400))
      return document.body.scrollHeight
    })
    await sleep(900)
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true })
    report.push({ name, height: h })
  }
  await browser.close()
  console.log(JSON.stringify(report))
})()
