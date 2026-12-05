export interface ScoresPayload {
  EI: number
  SN: number
  TF: number
  JP: number
  AT: number
}

interface PosterParams {
  type: string
  typeName: string
  scores: ScoresPayload
  traits: string[]
  quote: string
  campColor: string
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [
    parseInt(clean.slice(0, 2), 16) || 99,
    parseInt(clean.slice(2, 4), 16) || 102,
    parseInt(clean.slice(4, 6), 16) || 241,
  ]
}

function rgba(rgb: [number, number, number], alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapChineseText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const char of text) {
    const test = current + char
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current)
      current = char
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export async function generatePosterBlob(params: PosterParams): Promise<Blob> {
  const W = 750
  const H = 1334
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 Canvas 绘图')

  const campRgb = hexToRgb(params.campColor)
  const fontStack = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif'

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H)
  bgGrad.addColorStop(0, `rgb(${Math.round(campRgb[0] * 0.25)}, ${Math.round(campRgb[1] * 0.25)}, ${Math.round(campRgb[2] * 0.25)})`)
  bgGrad.addColorStop(0.5, '#0f172a')
  bgGrad.addColorStop(1, '#030712')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, W, H)

  // Soft radial glow
  const glow = ctx.createRadialGradient(W / 2, 260, 20, W / 2, 260, 340)
  glow.addColorStop(0, rgba(campRgb, 0.35))
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, 620)

  // Decorative borders
  ctx.strokeStyle = rgba(campRgb, 0.4)
  ctx.lineWidth = 1.5
  for (let i = 0; i < 3; i++) {
    const offset = 12 + i * 5
    ctx.strokeRect(offset, offset, W - offset * 2, H - offset * 2)
  }

  // Top title
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = `bold 32px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.fillText('MBTI 深度性格测评', W / 2, 95)

  ctx.strokeStyle = rgba(campRgb, 0.7)
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(W / 2 - 100, 122)
  ctx.lineTo(W / 2 + 100, 122)
  ctx.stroke()

  // Avatar
  const code4 = params.type.slice(0, 4).toLowerCase()
  const avatarSrc = `${import.meta.env.BASE_URL}avatars/${code4}.png`
  const avatarImg = await loadImage(avatarSrc)
  const avatarY = 160
  if (avatarImg) {
    ctx.drawImage(avatarImg, (W - 210) / 2, avatarY, 210, 210)
  } else {
    ctx.fillStyle = rgba(campRgb, 0.5)
    ctx.beginPath()
    ctx.arc(W / 2, avatarY + 105, 95, 0, Math.PI * 2)
    ctx.fill()
  }

  // Type code & name
  ctx.fillStyle = '#ffffff'
  ctx.font = `900 62px ${fontStack}`
  ctx.fillText(params.type, W / 2, 435)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.font = `bold 32px ${fontStack}`
  ctx.fillText(params.typeName, W / 2, 488)

  // Traits
  if (params.traits.length > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.font = `22px ${fontStack}`
    ctx.fillText(params.traits.join('  ·  '), W / 2, 536)
  }

  // 5 dimension bars
  const dims: Array<[string, number, string]> = [
    ['E / I 外向·内向', params.scores.EI, '#4eace8'],
    ['S / N 实感·直觉', params.scores.SN, '#6ac482'],
    ['T / F 理智·情感', params.scores.TF, '#e89548'],
    ['J / P 计划·展望', params.scores.JP, '#b36dd7'],
    ['A / T 坚决·动荡', params.scores.AT, '#e85564'],
  ]

  const barLeft = 95
  const barWidth = W - 190
  const barHeight = 22
  const barStartY = 620
  const barGap = 86

  dims.forEach(([label, pct, color], idx) => {
    const y = barStartY + idx * barGap
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.font = `20px ${fontStack}`
    ctx.fillText(label, barLeft, y - 12)

    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.font = `bold 20px ${fontStack}`
    ctx.fillText(`${Math.round(pct)}%`, barLeft + barWidth, y - 12)

    // Track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    drawRoundedRect(ctx, barLeft, y, barWidth, barHeight, barHeight / 2)
    ctx.fill()

    // Fill
    const fillW = Math.max(Math.round((barWidth * pct) / 100), barHeight)
    ctx.fillStyle = color
    drawRoundedRect(ctx, barLeft, y, fillW, barHeight, barHeight / 2)
    ctx.fill()
  })

  // Quote
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
  ctx.font = `italic 24px ${fontStack}`
  const quoteLines = wrapChineseText(ctx, `「${params.quote}」`, W - 130)
  const quoteStartY = 1090
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, quoteStartY + idx * 36)
  })

  // Bottom divider & watermark
  ctx.strokeStyle = rgba(campRgb, 0.5)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(W / 2 - 90, H - 72)
  ctx.lineTo(W / 2 + 90, H - 72)
  ctx.stroke()

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.font = `18px ${fontStack}`
  ctx.fillText('MBTI 深度性格测评 · 纯前端静态版', W / 2, H - 40)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('海报图片导出失败'))
    }, 'image/png')
  })
}
