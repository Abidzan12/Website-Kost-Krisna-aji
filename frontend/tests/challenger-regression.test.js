import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const homeCssPath = path.resolve(__dirname, '..', 'src', 'styles', 'home.css')

function relLuminance([r, g, b]) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}

function contrastRatio(rgb1, rgb2) {
  const l1 = relLuminance(rgb1)
  const l2 = relLuminance(rgb2)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

function blendOver([r, g, b, a = 1], bg) {
  return [r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a)]
}

function parseStops(gradientBody) {
  const stops = []
  const stopRegex = /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)\s+(\d+(?:\.\d+)?)%/g
  let match
  while ((match = stopRegex.exec(gradientBody)) !== null) {
    stops.push({
      color: [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])],
      pos: Number(match[5]),
    })
  }
  return stops
}

function extractLinearGradients(block) {
  const gradients = []
  const marker = 'linear-gradient('
  let idx = 0
  while ((idx = block.indexOf(marker, idx)) !== -1) {
    let depth = 1
    let pos = idx + marker.length
    while (pos < block.length && depth > 0) {
      if (block[pos] === '(') depth += 1
      else if (block[pos] === ')') depth -= 1
      pos += 1
    }
    const inner = block.slice(idx + marker.length, pos - 1)
    const angleMatch = inner.match(/^\s*(\d+(?:\.\d+)?)deg\s*,/)
    gradients.push({
      angle: angleMatch ? Number(angleMatch[1]) : 180,
      stops: parseStops(inner),
    })
    idx = pos
  }
  return gradients
}

function evalGradient(stops, pct) {
  if (pct <= stops[0].pos) return stops[0].color
  if (pct >= stops[stops.length - 1].pos) return stops[stops.length - 1].color
  for (let i = 0; i < stops.length - 1; i += 1) {
    const a = stops[i]
    const b = stops[i + 1]
    if (pct >= a.pos && pct <= b.pos) {
      const t = (pct - a.pos) / (b.pos - a.pos)
      return [
        a.color[0] + (b.color[0] - a.color[0]) * t,
        a.color[1] + (b.color[1] - a.color[1]) * t,
        a.color[2] + (b.color[2] - a.color[2]) * t,
        a.color[3] + (b.color[3] - a.color[3]) * t,
      ]
    }
  }
  return stops[stops.length - 1].color
}

function compositeLayersOver(layers, xPct, yPct, baseRgb) {
  let current = baseRgb
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    const layer = layers[i]
    const isHorizontal = layer.angle >= 45 && layer.angle <= 135
    const sample = evalGradient(layer.stops, isHorizontal ? xPct : yPct)
    current = blendOver(sample, current)
  }
  return current
}

test('desktop and mobile hero scrims preserve >= 4.5:1 text contrast over dark photo pixels', () => {
  const homeCss = readFileSync(homeCssPath, 'utf8')
  const desktopScrimMatch = homeCss.match(/\.lp-hero-scrim\s*\{([\s\S]*?)\}/)
  assert.ok(desktopScrimMatch, 'Expected desktop .lp-hero-scrim rule')

  const desktopLayers = extractLinearGradients(desktopScrimMatch[1]).filter((g) => g.stops.length >= 2)
  assert.ok(desktopLayers.length >= 1, 'Expected at least one linear-gradient in .lp-hero-scrim')

  const blackPixel = [0, 0, 0]
  const textColors = [
    ['--ink-primary', [31, 27, 22]],
    ['--ink-secondary', [74, 66, 56]],
    ['--accent-olive', [46, 90, 68]],
  ]

  for (const [viewport, xPct] of [
    ['1440px', 47],
    ['1280px', 50],
    ['1024px', 62],
  ]) {
    const bg = compositeLayersOver(desktopLayers, xPct, 50, blackPixel)
    for (const [token, rgb] of textColors) {
      const ratio = contrastRatio(rgb, bg)
      assert.ok(
        ratio >= 4.5,
        `Desktop hero ${viewport} (${xPct}%) ${token} over #000 contrast ${ratio.toFixed(2)}:1 < 4.5:1`,
      )
    }
  }

  const mobileBlockMatch = homeCss.match(
    /@media\s*\(max-width:\s*780px\)\s*\{[\s\S]*?\.lp-hero-scrim\s*\{([\s\S]*?)\}/,
  )
  assert.ok(mobileBlockMatch, 'Expected mobile .lp-hero-scrim override')
  const mobileLayers = extractLinearGradients(mobileBlockMatch[1]).filter((g) => g.stops.length >= 2)
  assert.ok(mobileLayers.length >= 1)

  const mobileBgBottom = compositeLayersOver(mobileLayers, 50, 100, blackPixel)
  for (const [token, rgb] of textColors) {
    const ratio = contrastRatio(rgb, mobileBgBottom)
    assert.ok(
      ratio >= 4.5,
      `Mobile hero bottom ${token} over #000 contrast ${ratio.toFixed(2)}:1 < 4.5:1`,
    )
  }
})

test('bento caption scrim preserves >= 4.5:1 white text contrast across 2-line captions over white pixels', () => {
  const homeCss = readFileSync(homeCssPath, 'utf8')
  const bentoMatch = homeCss.match(/\.lp-bento-scrim\s*\{([\s\S]*?)\}/)
  assert.ok(bentoMatch, 'Expected .lp-bento-scrim rule')

  const heightMatch = bentoMatch[1].match(/height:\s*(\d+(?:\.\d+)?)%/)
  assert.ok(heightMatch, 'Expected percentage height on .lp-bento-scrim')
  const scrimHeightPx = (Number(heightMatch[1]) / 100) * 210
  const twoLineTopOffsetFromBottom = 50
  const pctFromTopOfScrim = Math.max(
    0,
    ((scrimHeightPx - twoLineTopOffsetFromBottom) / scrimHeightPx) * 100,
  )

  const layers = extractLinearGradients(bentoMatch[1]).filter((g) => g.stops.length >= 2)
  assert.ok(layers.length >= 1)

  const bgOverWhite = compositeLayersOver(layers, 50, pctFromTopOfScrim, [255, 255, 255])
  const ratio = contrastRatio([255, 255, 255], bgOverWhite)
  assert.ok(
    ratio >= 4.5,
    `Bento 2-line caption top white text over #fff contrast ${ratio.toFixed(2)}:1 < 4.5:1`,
  )
})
