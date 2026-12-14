const puppeteer = require('puppeteer-core')
const base = 'http://127.0.0.1:8123'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const users = { admin: ['admin@staynest.demo','admin1234'], host: ['host@staynest.demo','host1234'], guest: ['guest@staynest.demo','guest1234'] }
const pages = [
  ['public','/'],['public','/search'],['public','/stays/cypress-point-cabin'],['public','/help'],['public','/host'],
  ['public','/about'],['public','/contact'],['public','/terms'],['public','/privacy'],['public','/cancellation-policy'],['public','/host-resources'],
  ['admin','/admin'],['admin','/admin/analytics'],['admin','/admin/users'],['admin','/admin/properties'],['admin','/admin/amenities'],
  ['admin','/admin/bookings'],['admin','/admin/promotions'],['admin','/admin/payouts'],['admin','/admin/reviews'],['admin','/admin/support'],
  ['admin','/admin/homepage'],['admin','/admin/frontend'],['admin','/admin/frontend/terms'],['admin','/admin/settings'],
  ['host','/dashboard/host'],['host','/dashboard/host/listings'],['host','/dashboard/host/calendar'],['host','/dashboard/host/reservations'],
  ['host','/dashboard/host/earnings'],['host','/dashboard/host/reviews'],['host','/dashboard/host/settings'],
  ['guest','/dashboard'],['guest','/dashboard/trips'],['guest','/dashboard/wishlists'],['guest','/dashboard/messages'],
  ['guest','/dashboard/support'],['guest','/dashboard/account'],['guest','/dashboard/reviews'],
]
;(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] })
  const tok = {}
  for (const [who,[email,password]] of Object.entries(users)) {
    const r = await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({email,password})})
    tok[who] = await r.json()
  }
  const out = []
  for (const [who, path] of pages) {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 1000 })
    const errs = []
    page.on('pageerror', e => errs.push('js:'+String(e.message).slice(0,60)))
    page.on('response', r => { if (r.status() >= 400) errs.push(r.status()+' '+r.url().replace(base,'')) })
    if (who !== 'public') {
      const t = tok[who]
      await page.evaluateOnNewDocument((tk,ac,nm,em,rl)=>{localStorage.setItem('staynest.token.v1',tk);localStorage.setItem('staynest.session.account.v1',ac);localStorage.setItem('staynest.session.v1',JSON.stringify({name:nm,email:em,verified:true,role:rl}));localStorage.setItem('staynest.mode.v1', rl==='host'?'hosting':'traveling')}, t.token, t.account.id, t.account.name, t.account.email, t.account.role)
    }
    let status = 0
    try { const resp = await page.goto(base+path,{waitUntil:'networkidle2',timeout:30000}); status = resp.status() } catch(e) { errs.push('nav-fail') }
    await sleep(2000)
    const info = await page.evaluate(() => ({ url: location.pathname, text: document.body.innerText.length, rows: document.querySelectorAll('tbody tr').length }))
    out.push({ who, path, status, url: info.url, text: info.text, rows: info.rows, errs: [...new Set(errs)].slice(0,3) })
    await page.close()
  }
  await browser.close()
  for (const r of out) console.log(JSON.stringify(r))
})()
