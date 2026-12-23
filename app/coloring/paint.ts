export const WIDTH = 1200
export const HEIGHT = 900

export type Tool = 'fill' | 'brush' | 'crayon' | 'stars' | 'eraser'
export type PaintOptions = { tool: Tool; color: string; size: number }

const PIXELS = WIDTH * HEIGHT
const HISTORY_LIMIT = 7

export function buildRegionLabels(ink: Uint8Array | Uint8ClampedArray, width = WIDTH, height = HEIGHT) {
  const pixels = width * height
  const labels = new Uint32Array(pixels)
  const queue = new Int32Array(pixels)
  let nextLabel = 0
  for (let seed = 0; seed < pixels; seed++) {
    if (ink[seed] || labels[seed]) continue
    nextLabel++
    let head = 0, tail = 0
    queue[tail++] = seed
    labels[seed] = nextLabel
    while (head < tail) {
      const index = queue[head++]
      const x = index % width
      const up = index - width, down = index + width
      if (x > 0 && !ink[index - 1] && !labels[index - 1]) { labels[index - 1] = nextLabel; queue[tail++] = index - 1 }
      if (x + 1 < width && !ink[index + 1] && !labels[index + 1]) { labels[index + 1] = nextLabel; queue[tail++] = index + 1 }
      if (index >= width && !ink[up] && !labels[up]) { labels[up] = nextLabel; queue[tail++] = up }
      if (index < pixels - width && !ink[down] && !labels[down]) { labels[down] = nextLabel; queue[tail++] = down }
    }
  }
  // Let paint reach antialiased outline pixels. The outline is composited over
  // the color layer, so assigning its pixels to the nearest region cannot hide it.
  let head = 0
  let tail = 0
  for (let i = 0; i < pixels; i++) if (ink[i] > 0 && ink[i] < 255 && labels[i] === 0) {
    const x = i % width
    const neighbor = (x > 0 ? labels[i - 1] : 0) || (x + 1 < width ? labels[i + 1] : 0) || (i >= width ? labels[i - width] : 0) || (i < pixels - width ? labels[i + width] : 0)
    if (neighbor) { labels[i] = neighbor; queue[tail++] = i }
  }
  while (head < tail) {
    const index = queue[head++]
    const x = index % width
    const label = labels[index]
    const left = index - 1, right = index + 1, up = index - width, down = index + width
    if (x > 0 && ink[left] > 0 && ink[left] < 255 && labels[left] === 0) { labels[left] = label; queue[tail++] = left }
    if (x + 1 < width && ink[right] > 0 && ink[right] < 255 && labels[right] === 0) { labels[right] = label; queue[tail++] = right }
    if (index >= width && ink[up] > 0 && ink[up] < 255 && labels[up] === 0) { labels[up] = label; queue[tail++] = up }
    if (index < pixels - width && ink[down] > 0 && ink[down] < 255 && labels[down] === 0) { labels[down] = label; queue[tail++] = down }
  }
  return labels
}

function starPath(context: CanvasRenderingContext2D, cx: number, cy: number, outer: number) {
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5
    const radius = i % 2 ? outer * 0.44 : outer
    const x = cx + Math.cos(angle) * radius
    const y = cy + Math.sin(angle) * radius
    if (i === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.closePath()
}

export class ColoringEngine {
  private readonly context: CanvasRenderingContext2D
  private readonly mask: Uint32Array
  private readonly ink: Uint8ClampedArray
  private readonly scratch: HTMLCanvasElement
  private readonly scratchContext: CanvasRenderingContext2D
  private layerData: Uint8ClampedArray
  private readonly history: ImageData[] = []
  private redoStack: ImageData[] = []
  private active = false
  private changed = false
  private historySaved = false
  private region = 0
  private options: PaintOptions = { tool: 'brush', color: '#ff5b75', size: 18 }
  private lastX = 0
  private lastY = 0
  private distance = 0

  constructor(private readonly canvas: HTMLCanvasElement, private readonly outline: HTMLCanvasElement, saved?: CanvasImageSource) {
    if (canvas.width !== WIDTH) canvas.width = WIDTH
    if (canvas.height !== HEIGHT) canvas.height = HEIGHT
    if (outline.width !== WIDTH || outline.height !== HEIGHT) throw new Error('轮廓图必须是 1200×900')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const outlineContext = outline.getContext('2d', { willReadFrequently: true })
    if (!context || !outlineContext) throw new Error('无法创建画布')
    this.context = context
    this.context.clearRect(0, 0, WIDTH, HEIGHT)
    const outlineData = outlineContext.getImageData(0, 0, WIDTH, HEIGHT).data
    this.ink = new Uint8ClampedArray(PIXELS)
    for (let i = 0; i < PIXELS; i++) this.ink[i] = outlineData[i * 4 + 3]
    this.mask = this.createRegions()
    this.scratch = document.createElement('canvas')
    this.scratch.width = WIDTH
    this.scratch.height = HEIGHT
    const scratchContext = this.scratch.getContext('2d', { willReadFrequently: true })
    if (!scratchContext) throw new Error('无法创建画笔图层')
    this.scratchContext = scratchContext
    if (saved) this.scratchContext.drawImage(saved, 0, 0, WIDTH, HEIGHT)
    this.layerData = this.scratchContext.getImageData(0, 0, WIDTH, HEIGHT).data
    this.render()
  }

  private createRegions() {
    return buildRegionLabels(this.ink)
  }

  private labelAt(x: number, y: number) {
    const px = Math.max(0, Math.min(WIDTH - 1, Math.floor(x)))
    const py = Math.max(0, Math.min(HEIGHT - 1, Math.floor(y)))
    let label = this.mask[py * WIDTH + px]
    if (label) return label
    // A tap on an ink stroke should select the nearest open region.
    for (let radius = 1; radius <= 5; radius++) {
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue
        const nx = px + dx, ny = py + dy
        if (nx >= 0 && nx < WIDTH && ny >= 0 && ny < HEIGHT) {
          label = this.mask[ny * WIDTH + nx]
          if (label) return label
        }
      }
    }
    return 0
  }

  private remember() {
    this.history.push(new ImageData(new Uint8ClampedArray(this.layerData), WIDTH, HEIGHT))
    if (this.history.length > HISTORY_LIMIT) this.history.shift()
    this.redoStack = []
  }

  private rememberStroke() {
    if (this.historySaved) return
    this.remember()
    this.historySaved = true
  }

  private render() {
    this.context.clearRect(0, 0, WIDTH, HEIGHT)
    this.context.fillStyle = '#ffffff'
    this.context.fillRect(0, 0, WIDTH, HEIGHT)
    this.context.drawImage(this.scratch, 0, 0)
    this.context.drawImage(this.outline, 0, 0)
  }

  get canUndo() { return this.history.length > 0 }
  get canRedo() { return this.redoStack.length > 0 }

  begin(x: number, y: number, options: PaintOptions) {
    this.options = options
    this.region = this.labelAt(x, y)
    this.active = true
    this.changed = false
    this.historySaved = false
    this.lastX = x
    this.lastY = y
    this.distance = 0
    if (!this.region) {
      this.active = false
      return
    }
    if (options.tool === 'fill') {
      this.paintFill(this.region, options.color)
      this.active = false
      return
    }
    this.stamp(x, y)
    this.render()
  }

  move(x: number, y: number) {
    if (!this.active) return
    const dx = x - this.lastX, dy = y - this.lastY
    const length = Math.hypot(dx, dy)
    const spacing = this.options.tool === 'stars' ? Math.max(12, this.options.size * 0.75) : Math.max(3, this.options.size * 0.22)
    const steps = Math.max(1, Math.ceil((this.distance + length) / spacing))
    const startDistance = this.distance
    for (let i = 1; i <= steps; i++) {
      const along = i * (startDistance + length) / steps
      if (along + 0.001 < spacing) continue
      this.stamp(this.lastX + dx * i / steps, this.lastY + dy * i / steps)
    }
    this.distance = (startDistance + length) % spacing
    this.lastX = x
    this.lastY = y
    this.render()
  }

  end() {
    this.active = false
    return this.changed
  }

  private stamp(x: number, y: number) {
    const size = Math.max(2, this.options.size)
    const radius = size / 2
    const left = Math.max(0, Math.floor(x - radius - 1)), top = Math.max(0, Math.floor(y - radius - 1))
    const right = Math.min(WIDTH, Math.ceil(x + radius + 1)), bottom = Math.min(HEIGHT, Math.ceil(y + radius + 1))
    const boxWidth = right - left, boxHeight = bottom - top
    const base = new ImageData(boxWidth, boxHeight)
    for (let py = 0; py < boxHeight; py++) {
      const from = ((top + py) * WIDTH + left) * 4
      base.data.set(this.layerData.subarray(from, from + boxWidth * 4), py * boxWidth * 4)
    }
    this.scratchContext.clearRect(left, top, right - left, bottom - top)
    const ctx = this.scratchContext
    ctx.save()
    ctx.beginPath()
    if (this.options.tool === 'stars') starPath(ctx, x, y, radius)
    else ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.clip()
    if (this.options.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = this.options.color
    }
    if (this.options.tool === 'crayon') {
      ctx.fill()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
      for (let i = 0; i < size * 1.8; i++) {
        const angle = Math.random() * Math.PI * 2
        const r = Math.random() * radius
        ctx.beginPath()
        ctx.arc(x + Math.cos(angle) * r, y + Math.sin(angle) * r, 0.45 + Math.random() * 0.7, 0, Math.PI * 2)
        ctx.fill()
      }
    } else ctx.fill()
    ctx.restore()
    const stamp = ctx.getImageData(left, top, boxWidth, boxHeight)
    const image = base
    let hasPixel = false
    for (let py = 0; py < boxHeight; py++) for (let px = 0; px < boxWidth; px++) {
      const pixel = (top + py) * WIDTH + left + px
      const offset = (py * boxWidth + px) * 4
      const alpha = this.mask[pixel] === this.region ? stamp.data[offset + 3] / 255 : 0
      if (this.options.tool === 'eraser') {
        if (alpha > 0 && image.data[offset + 3]) {
          image.data[offset + 3] = Math.round(image.data[offset + 3] * (1 - alpha))
          hasPixel = true
        }
      } else if (alpha > 0) {
        const oldAlpha = image.data[offset + 3] / 255
        const outAlpha = alpha + oldAlpha * (1 - alpha)
        for (let channel = 0; channel < 3; channel++) image.data[offset + channel] = Math.round((stamp.data[offset + channel] * alpha + image.data[offset + channel] * oldAlpha * (1 - alpha)) / outAlpha)
        image.data[offset + 3] = Math.round(outAlpha * 255)
        hasPixel = true
      }
    }
    if (hasPixel) this.rememberStroke()
    for (let py = 0; py < boxHeight; py++) {
      const to = ((top + py) * WIDTH + left) * 4
      this.layerData.set(image.data.subarray(py * boxWidth * 4, (py + 1) * boxWidth * 4), to)
    }
    ctx.putImageData(image, left, top)
    this.changed ||= hasPixel
  }

  private paintFill(label: number, color: string) {
    const image = new ImageData(new Uint8ClampedArray(this.layerData), WIDTH, HEIGHT)
    const r = Number.parseInt(color.slice(1, 3), 16), g = Number.parseInt(color.slice(3, 5), 16), b = Number.parseInt(color.slice(5, 7), 16)
    let changed = false
    for (let pixel = 0, offset = 0; pixel < PIXELS; pixel++, offset += 4) if (this.mask[pixel] === label) {
      if (image.data[offset] !== r || image.data[offset + 1] !== g || image.data[offset + 2] !== b || image.data[offset + 3] !== 255) changed = true
      image.data[offset] = r; image.data[offset + 1] = g; image.data[offset + 2] = b; image.data[offset + 3] = 255
    }
    if (!changed) return
    this.remember()
    this.layerData = image.data
    this.scratchContext.putImageData(image, 0, 0)
    this.changed = true
    this.render()
  }

  undo() {
    const previous = this.history.pop()
    if (!previous) return false
    this.redoStack.push(new ImageData(new Uint8ClampedArray(this.layerData), WIDTH, HEIGHT))
    this.scratchContext.putImageData(previous, 0, 0)
    this.layerData = previous.data
    this.render()
    return true
  }

  redo() {
    const next = this.redoStack.pop()
    if (!next) return false
    this.history.push(new ImageData(new Uint8ClampedArray(this.layerData), WIDTH, HEIGHT))
    if (this.history.length > HISTORY_LIMIT) this.history.shift()
    this.scratchContext.putImageData(next, 0, 0)
    this.layerData = next.data
    this.render()
    return true
  }

  clear() {
    if (!this.layerData.some(value => value !== 0)) return false
    this.remember()
    this.layerData = new Uint8ClampedArray(PIXELS * 4)
    this.scratchContext.clearRect(0, 0, WIDTH, HEIGHT)
    this.render()
    return true
  }

  snapshot() {
    return new Promise<Blob>((resolve, reject) => this.scratch.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法保存画作')), 'image/png'))
  }
}
