import * as FabricNS from 'fabric'
const fabric: any = (FabricNS as any).fabric ?? (FabricNS as any)

export type TileSource = {
  template?: string
  provider?: (z: number, x: number, y: number) => Promise<HTMLImageElement | ImageBitmap | any>
}

export type TileRendererOptions = {
  width?: number
  height?: number
  tileSize?: number
  initialZoom?: number
  minZoom?: number
  maxZoom?: number
}

type TileKey = string

export class TileRenderer {
  private canvas: fabric.Canvas | null = null
  private container: HTMLElement | null = null
  private width: number
  private height: number
  private tileSize: number
  private zoom: number
  private minZoom: number
  private maxZoom: number
  private dragging = false
  private lastPos: any | null = null
  private source: TileSource | null = null
  private tiles = new Map<TileKey, any>()

  constructor(options: TileRendererOptions = {}) {
    this.width = options.width ?? 800
    this.height = options.height ?? 600
    this.tileSize = options.tileSize ?? 256
    this.zoom = options.initialZoom ?? 1
    this.minZoom = options.minZoom ?? 0.5
    this.maxZoom = options.maxZoom ?? 4
  }

  mount(el: HTMLElement) {
    this.container = el
    const canvasEl = document.createElement('canvas')
    canvasEl.width = this.width
    canvasEl.height = this.height
    el.appendChild(canvasEl)
    this.canvas = new fabric.Canvas(canvasEl, { renderOnAddRemove: false, selection: false }) as any
    this.canvas.setZoom(this.zoom)
    this.attachInteractions()
    this.updateTiles()
  }

  unmount() {
    if (!this.canvas || !this.container) return
    this.canvas.dispose()
    this.container.innerHTML = ''
    this.canvas = null
    this.container = null
    this.tiles.clear()
  }

  setSource(source: TileSource) {
    this.source = source
    this.updateTiles()
  }

  zoomBy(delta: number) {
    if (!this.canvas) return
    const target = Math.min(this.maxZoom, Math.max(this.minZoom, this.canvas.getZoom() + delta))
    const center = new fabric.Point(this.width / 2, this.height / 2)
    this.canvas.zoomToPoint(center, target)
    this.zoom = this.canvas.getZoom()
    this.updateTiles()
  }

  zoomTo(level: number) {
    if (!this.canvas) return
    const target = Math.min(this.maxZoom, Math.max(this.minZoom, level))
    const center = new fabric.Point(this.width / 2, this.height / 2)
    this.canvas.zoomToPoint(center, target)
    this.zoom = this.canvas.getZoom()
    this.updateTiles()
  }

  translateBy(dx: number, dy: number) {
    if (!this.canvas) return
    this.canvas.relativePan(new fabric.Point(dx, dy))
    this.updateTiles()
  }

  panTo(worldPoint: { x: number; y: number }) {
    if (!this.canvas) return
    const vt = this.canvas.viewportTransform as any
    if (!vt) return
    const scale = this.canvas.getZoom()
    vt[4] = this.width / 2 - worldPoint.x * scale
    vt[5] = this.height / 2 - worldPoint.y * scale
    this.canvas.setViewportTransform(vt)
    this.updateTiles()
  }

  private attachInteractions() {
    if (!this.canvas) return
    this.canvas.on('mouse:down', (opt: any) => {
      this.dragging = true
      this.lastPos = opt.pointer ? new fabric.Point(opt.pointer.x, opt.pointer.y) : null
    })
    this.canvas.on('mouse:up', () => {
      this.dragging = false
      this.lastPos = null
    })
    this.canvas.on('mouse:move', (opt: any) => {
      if (!this.dragging || !this.lastPos || !opt.pointer) return
      const p = new fabric.Point(opt.pointer.x, opt.pointer.y)
      const dx = p.x - this.lastPos.x
      const dy = p.y - this.lastPos.y
      this.translateBy(dx, dy)
      this.lastPos = p
    })
    this.canvas.on('mouse:wheel', (opt: any) => {
      const e = opt.e as WheelEvent
      const delta = e.deltaY > 0 ? -0.1 : 0.1
      const pointer = this.canvas?.getPointer(e, true)
      const point = pointer ? new fabric.Point(pointer.x, pointer.y) : new fabric.Point(this.width / 2, this.height / 2)
      const target = Math.min(this.maxZoom, Math.max(this.minZoom, (this.canvas?.getZoom() ?? 1) + delta))
      this.canvas?.zoomToPoint(point, target)
      this.zoom = this.canvas?.getZoom() ?? this.zoom
      this.updateTiles()
      e.preventDefault()
      e.stopPropagation()
    })
  }

  private tileKey(z: number, x: number, y: number): TileKey {
    return `${z}:${x}:${y}`
  }

  private async drawTile(z: number, x: number, y: number) {
    if (!this.canvas) return
    const key = this.tileKey(z, x, y)
    if (this.tiles.has(key)) return
    const worldX = x * this.tileSize
    const worldY = y * this.tileSize
    if (this.source && this.source.provider) {
      try {
        const obj = await this.source.provider(z, x, y)
        if (obj && (obj as any).type) {
          obj.left = worldX
          obj.top = worldY
          obj.selectable = false
          this.canvas.add(obj)
          this.tiles.set(key, obj)
        } else if (obj instanceof HTMLImageElement || 'close' in obj || 'width' in obj) {
          const imageObj = obj as any
          const fabricImage = new fabric.Image(imageObj as any, { left: worldX, top: worldY, selectable: false })
          this.canvas.add(fabricImage)
          this.tiles.set(key, fabricImage)
        }
      } catch {
        const rect = new fabric.Rect({ left: worldX, top: worldY, width: this.tileSize, height: this.tileSize, fill: '#ddd', stroke: '#999' })
        this.canvas.add(rect)
        this.tiles.set(key, rect)
      }
    } else {
      const rect = new fabric.Rect({ left: worldX, top: worldY, width: this.tileSize, height: this.tileSize, fill: '#eee', stroke: '#bbb' })
      this.canvas.add(rect)
      this.tiles.set(key, rect)
    }
  }

  private removeTile(z: number, x: number, y: number) {
    if (!this.canvas) return
    const key = this.tileKey(z, x, y)
    const obj = this.tiles.get(key)
    if (obj) {
      this.canvas.remove(obj)
      this.tiles.delete(key)
    }
  }

  private updateTiles() {
    if (!this.canvas) return
    const vt = this.canvas.viewportTransform
    if (!vt) return
    const scale = this.canvas.getZoom()
    const e = vt[4]
    const f = vt[5]
    const viewW = this.width
    const viewH = this.height
    const worldLeft = -e / scale
    const worldTop = -f / scale
    const worldRight = worldLeft + viewW / scale
    const worldBottom = worldTop + viewH / scale
    const startX = Math.floor(worldLeft / this.tileSize) - 1
    const startY = Math.floor(worldTop / this.tileSize) - 1
    const endX = Math.floor(worldRight / this.tileSize) + 1
    const endY = Math.floor(worldBottom / this.tileSize) + 1
    const z = Math.round(this.zoom)
    const needed = new Set<TileKey>()
    for (let x = startX; x <= endX; x++) {
      for (let y = startY; y <= endY; y++) {
        const key = this.tileKey(z, x, y)
        needed.add(key)
      }
    }
    for (const key of Array.from(this.tiles.keys())) {
      if (!needed.has(key)) {
        const parts = key.split(':')
        const tz = parseInt(parts[0])
        const tx = parseInt(parts[1])
        const ty = parseInt(parts[2])
        this.removeTile(tz, tx, ty)
      }
    }
    const promises: Promise<void>[] = []
    for (let x = startX; x <= endX; x++) {
      for (let y = startY; y <= endY; y++) {
        const p = this.drawTile(z, x, y) as Promise<void> | void
        if (p instanceof Promise) promises.push(p)
      }
    }
    if (promises.length) {
      Promise.allSettled(promises).then(() => {
        this.canvas?.requestRenderAll()
      })
    } else {
      this.canvas.requestRenderAll()
    }
  }
}
