import { chromium } from 'playwright'

const TARGET_URL = 'http://localhost:5173/form-design'

;(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 80 })
  const page = await browser.newPage()
  await page.setViewportSize({ width: 1440, height: 900 })

  const logs = []
  page.on('console', (msg) => {
    if (msg.type() === 'log' && msg.text().includes('[FormItem DEBUG]')) {
      logs.push(msg.text())
    }
  })

  console.log('🚀 Loading page...')
  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 15000 })
  await page.evaluate(() => localStorage.removeItem('schema'))
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(3000)
  console.log('✅ Loaded')

  await page.screenshot({ path: 'D:/share18/vue-form-craft-master/01-before.png', fullPage: false })

  const inputPos = await page.evaluate(() => {
    const allEls = document.querySelectorAll('*')
    for (const el of allEls) {
      if (el.textContent?.trim() === '输入框') {
        const rect = el.getBoundingClientRect()
        if (rect.width > 50 && rect.height > 30) {
          const parent = el.closest('[class*="menu-Input"]')
          if (parent) {
            const pr = parent.getBoundingClientRect()
            return { x: Math.round(pr.x + pr.width / 2), y: Math.round(pr.y + pr.height / 2) }
          }
        }
      }
    }
    return null
  })
  if (!inputPos) {
    console.log('❌ Input not found')
    await browser.close()
    return
  }

  const canvasPos = await page.evaluate(() => {
    const el = document.querySelector('.vfc-canvas-group-draggable')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })

  await page.mouse.move(inputPos.x, inputPos.y)
  await page.waitForTimeout(200)
  await page.mouse.down()
  await page.waitForTimeout(300)
  await page.mouse.move(inputPos.x + 30, inputPos.y)
  await page.waitForTimeout(500)
  for (let i = 1; i <= 15; i++) {
    const t = i / 15
    const x = inputPos.x + 30 + (canvasPos.x - inputPos.x - 30) * t
    const y = inputPos.y + (canvasPos.y - inputPos.y) * t
    await page.mouse.move(x, y)
    await page.waitForTimeout(20)
  }
  await page.waitForTimeout(500)
  await page.mouse.up()
  await page.waitForTimeout(3000)

  const allCanvasElements = await page.evaluate(() => {
    const draggable = document.querySelector('.vfc-canvas-group-draggable')
    const results = []

    if (draggable) {
      const walker = document.createTreeWalker(draggable, NodeFilter.SHOW_ELEMENT)
      let node
      while ((node = walker.nextNode())) {
        const cn = typeof node.className === 'string' ? node.className : ''
        if (!cn || cn.includes('ghost') || cn.includes('sortable')) continue
        const rect = node.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          results.push({
            tag: node.tagName,
            className: cn.substring(0, 80),
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            w: Math.round(rect.width),
            h: Math.round(rect.height),
            html: node.innerHTML.substring(0, 200)
          })
        }
      }
    }

    const formItem = document.querySelector('.form-render-form-item')
    const computedStyles = formItem ? window.getComputedStyle(formItem) : null

    return {
      elements: results,
      formItemStyles: formItem
        ? {
            display: computedStyles?.display,
            height: computedStyles?.height,
            width: computedStyles?.width,
            marginTop: computedStyles?.marginTop,
            marginBottom: computedStyles?.marginBottom,
            paddingTop: computedStyles?.paddingTop,
            paddingBottom: computedStyles?.paddingBottom,
            position: computedStyles?.position,
            overflow: computedStyles?.overflow,
            minHeight: computedStyles?.minHeight,
            lineHeight: computedStyles?.lineHeight,
            boxSizing: computedStyles?.boxSizing
          }
        : null,
      formItemHTML: formItem ? formItem.innerHTML.substring(0, 500) : 'NOT FOUND',
      formItemRect: formItem
        ? (() => {
            const r = formItem.getBoundingClientRect()
            return {
              x: Math.round(r.x),
              y: Math.round(r.y),
              w: Math.round(r.width),
              h: Math.round(r.height)
            }
          })()
        : null
    }
  })

  console.log('\n🔍 Canvas elements:')
  allCanvasElements.elements.forEach((el) => {
    console.log(`  [${el.x}, ${el.y}] ${el.w}x${el.h} <${el.tag}> ${el.className}`)
  })

  console.log('\n🔍 FormItem styles:', JSON.stringify(allCanvasElements.formItemStyles))
  console.log('FormItem rect:', JSON.stringify(allCanvasElements.formItemRect))
  console.log('FormItem HTML:', allCanvasElements.formItemHTML?.substring(0, 300))

  console.log('\n🔍 Debug logs:')
  logs.forEach((l) => console.log('  ' + l))

  await page.screenshot({ path: 'D:/share18/vue-form-craft-master/02-after.png', fullPage: false })
  console.log('\n📸 02-after.png saved')

  await browser.close()
  console.log('\n🏁 Done!')
})()
