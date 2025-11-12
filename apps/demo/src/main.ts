import { TileRenderer } from '../../../packages/tile-lib/src'

const container = document.getElementById('canvas-container') as HTMLElement
const zoomVal = document.getElementById('zoom-val') as HTMLElement

const renderer = new TileRenderer({ width: 900, height: 600, tileSize: 256, initialZoom: 1, minZoom: 0.5, maxZoom: 4 })
renderer.mount(container)

const zoomIn = document.getElementById('zoom-in') as HTMLButtonElement
const zoomOut = document.getElementById('zoom-out') as HTMLButtonElement
const panLeft = document.getElementById('pan-left') as HTMLButtonElement
const panRight = document.getElementById('pan-right') as HTMLButtonElement
const panUp = document.getElementById('pan-up') as HTMLButtonElement
const panDown = document.getElementById('pan-down') as HTMLButtonElement

zoomIn.onclick = () => {
  renderer.zoomBy(0.2)
  zoomVal.textContent = String((renderer as any).zoom)
}
zoomOut.onclick = () => {
  renderer.zoomBy(-0.2)
  zoomVal.textContent = String((renderer as any).zoom)
}
panLeft.onclick = () => renderer.translateBy(80, 0)
panRight.onclick = () => renderer.translateBy(-80, 0)
panUp.onclick = () => renderer.translateBy(0, 80)
panDown.onclick = () => renderer.translateBy(0, -80)
