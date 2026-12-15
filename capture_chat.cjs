const puppeteer = require('puppeteer-core')
const fs = require('fs')
const dir = '/app/conversations/6b1923147b1ce9dc51ce1d28/staynest-video/chatbot/frames'
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] })
  const pg = await b.newPage()
  await pg.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
  await pg.goto('http://127.0.0.1:8123/', { waitUntil: 'networkidle2' })
  await sleep(2500)
  let i = 0, stop = false
  const loop = (async () => {
    while (!stop) {
      await pg.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 84 })
      i++
      await sleep(80)
    }
  })()
  // open the assistant
  await pg.click('button[aria-label="Open the StayNest assistant"]')
  await sleep(1100)
  // first suggestion
  const chips = await pg.$$('section[aria-label="StayNest assistant"] button')
  for (const c of chips) {
    const t = await pg.evaluate((el) => el.textContent.trim(), c)
    if (t === 'What is StayNest?') { await c.click(); break }
  }
  await sleep(2400)
  // typed question
  const input = await pg.$('input[aria-label="Your question"]')
  await input.click()
  await pg.type('input[aria-label="Your question"]', 'How do I book a stay?', { delay: 55 })
  await sleep(500)
  await pg.evaluate(() => { const f = document.querySelector('section[aria-label="StayNest assistant"] form'); if (f) f.requestSubmit() })
  await sleep(2600)
  // third question via chip
  const chips2 = await pg.$$('section[aria-label="StayNest assistant"] button')
  for (const c of chips2) {
    const t = await pg.evaluate((el) => el.textContent.trim(), c)
    if (t === 'Cancellation policy') { await c.click(); break }
  }
  await sleep(2600)
  await sleep(1500)
  await pg.click('button[aria-label="Close chat"]')
  await sleep(1200)
  stop = true
  await loop
  await b.close()
  console.log(JSON.stringify({ frames: i, fps: 12 }))
})()
