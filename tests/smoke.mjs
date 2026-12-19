import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'

const chrome =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((p) => existsSync(p))
const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function setup(mobile = false, fallback = false) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: fallback ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(6500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  if (fallback)
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args)
      }
    })
  await page.route('http://portfolio.test/**', (route) => {
    const url = new URL(route.request().url())
    return route.fulfill({
      path: path.join(
        'dist',
        url.pathname === '/' ? 'index.html' : url.pathname,
      ),
    })
  })
  await page.goto('http://portfolio.test/')
  await page.waitForSelector('body.ready')
  assert.equal(
    await page.locator('.brand, #sound, .counter, #home .identity').count(),
    0,
  )
  assert.equal(await page.locator('#home .action').count(), 1)
  return page
}
const settled = (page, i) =>
  page.waitForFunction((n) => Math.abs(scrollY - n * innerHeight) < 1, i)
// Sample the actual portrait layer after rendering, without the moving background.
async function sample(page, x, y) {
  return page.evaluate(
    ([x, y]) =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          const ctx = document.createElement('canvas').getContext('2d')
          ctx.drawImage(
            document.querySelector('#world'),
            x - 12,
            y - 12,
            24,
            24,
            0,
            0,
            24,
            24,
          )
          resolve(Array.from(ctx.getImageData(0, 0, 24, 24).data))
        })
      }),
    [x, y],
  )
}
async function checkReveal(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mouse.move(1210, 90)
  for (const [x, y] of [
    [683, 245],
    [683, 390],
    [683, 548],
    [547, 375],
    [820, 375],
  ]) {
    const before = await sample(page, x, y)
    await page.mouse.move(x, y)
    const during = await sample(page, x, y)
    assert(
      during.some((v, i) => Math.abs(v - before[i]) > 20),
      `No reveal at ${x},${y}`,
    )
    await page.mouse.move(1210, 90)
    const after = await sample(page, x, y)
    assert(
      after.every((v, i) => Math.abs(v - before[i]) < 3),
      `Did not restore at ${x},${y}`,
    )
  }
  for (const [x, y] of [
    [445, 694],
    [936, 680],
  ]) {
    const before = await sample(page, x, y)
    await page.mouse.move(x, y)
    assert.deepEqual(
      await sample(page, x, y),
      before,
      'Jacket should stay in place',
    )
  }
}
async function door(page, i) {
  const title = ['Development', 'Ethical Hacking', 'Achievements'][i]
  await page.locator('.door').nth(i).click()
  await page.waitForSelector('dialog[open]')
  assert.equal(await page.locator('#detail-title').textContent(), title + '.')
  assert.equal(await page.locator('article').count(), 4)
  if (i === 0) {
    for (const title of [
      'Tech Stack',
      'Projects',
      'Workflows',
      'Learnings',
      'Overview',
    ]) {
      await page.getByRole('button', { name: title, exact: true }).click()
      assert.equal(
        await page.locator('.tabs [aria-pressed="true"]').textContent(),
        title,
      )
      if (title === 'Projects')
        assert.match(
          await page.locator('.dev-panel').textContent(),
          /SatQuery AI/,
        )
    }
  }
  if (i === 1) {
    await page.click('.labs summary')
    assert.equal(await page.locator('.labs a:visible').count(), 6)
  }
  if (i === 2) assert.equal(await page.locator('.timeline li').count(), 4)
  if (i === 1) await page.keyboard.press('Escape')
  else await page.click('.back')
  await page.waitForSelector('dialog[open]', { state: 'detached' })
}
try {
  const desktop = await setup()
  await desktop.waitForTimeout(2450)
  assert(
    await desktop.evaluate(
      () => !!document.querySelector('#world').getContext('webgl2'),
    ),
  )
  await desktop.mouse.move(644, 390)
  await desktop.waitForTimeout(600)
  await checkReveal(desktop)
  await desktop.emulateMedia({ reducedMotion: 'no-preference' })
  await desktop.click('.hint')
  assert.equal(await desktop.getAttribute('.hint', 'aria-pressed'), 'true')
  await desktop.mouse.wheel(0, 120)
  await settled(desktop, 1)
  for (const i of [0, 1, 2]) await door(desktop, i)
  await desktop.keyboard.press('ArrowDown')
  await settled(desktop, 2)
  await desktop.reload()
  await desktop.waitForSelector('body.ready')
  await settled(desktop, 0)
  await desktop.close()
  console.log('Desktop passed')
  const phone = await setup(true)
  await phone.waitForTimeout(2100)
  await phone.touchscreen.tap(193, 340)
  assert.equal(await phone.getAttribute('.hint', 'aria-pressed'), 'true')
  await phone.touchscreen.tap(70, 570)
  assert.equal(await phone.getAttribute('.hint', 'aria-pressed'), 'true')
  await phone.touchscreen.tap(193, 340)
  assert.equal(await phone.getAttribute('.hint', 'aria-pressed'), 'false')
  const session = await phone.context().newCDPSession(phone)
  for (const [type, y] of [
    ['touchStart', 640],
    ['touchMove', 530],
    ['touchMove', 405],
    ['touchMove', 265],
    ['touchEnd', 0],
  ]) {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y ? [{ x: 180, y }] : [],
    })
    await phone.waitForTimeout(85)
  }
  await settled(phone, 1)
  await phone.tap('.doors-nav button:last-child')
  await door(phone, 2)
  await phone.tap('.doors-nav button:last-child')
  await door(phone, 0)
  await phone.tap('body > header .menu')
  await phone.tap('body > header a[href="#about"]')
  await settled(phone, 2)
  await phone.close()
  console.log('Touch passed')
  const fallback = await setup(false, true)
  await checkReveal(fallback)
  await fallback.click('#home .action')
  await settled(fallback, 1)
  await door(fallback, 1)
  await fallback.click('nav a[href="#about"]')
  await settled(fallback, 2)
  await fallback.click('body > header a[href="#projects"]')
  assert.match(
    await fallback.locator('.dev-panel').textContent(),
    /SatQuery AI/,
  )
  await fallback.click('dialog a[href="#codeincave"]')
  assert.equal(
    await fallback.locator('#detail-title').textContent(),
    'CodeInCave.',
  )
  await fallback.click('dialog a[href="#connect"]')
  assert.deepEqual(
    await fallback
      .locator('.connect-actions a')
      .evaluateAll((links) => links.map((link) => link.href)),
    [
      'https://www.linkedin.com/in/rethesh-narayanagiri/',
      'https://github.com/ngrethesh',
    ],
  )
  await fallback.click('dialog nav a[href="#home"]')
  await settled(fallback, 0)
  console.log('WebGL fallback and reduced motion passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
