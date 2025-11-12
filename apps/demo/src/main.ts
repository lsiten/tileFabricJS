import { TileRenderer } from '../../../packages/tile-lib/src'
import type { Annotation } from '../../../packages/tile-lib/src'

const container = document.getElementById('canvas-container') as HTMLElement
const zoomVal = document.getElementById('zoom-val') as HTMLElement

const renderer = new TileRenderer({ width: 900, height: 600, tileSize: 256, initialZoom: 2, minZoom: 0.5, maxZoom: 6, maxTiles: 512, prefetchMargin: 2 })
renderer.mount(container)
renderer.setSource({ template: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' })

const zoomIn = document.getElementById('zoom-in') as HTMLButtonElement
const zoomOut = document.getElementById('zoom-out') as HTMLButtonElement
const panLeft = document.getElementById('pan-left') as HTMLButtonElement
const panRight = document.getElementById('pan-right') as HTMLButtonElement
const panUp = document.getElementById('pan-up') as HTMLButtonElement
const panDown = document.getElementById('pan-down') as HTMLButtonElement
const addPoint = document.getElementById('add-point') as HTMLButtonElement
const addPoly = document.getElementById('add-poly') as HTMLButtonElement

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
addPoint.onclick = () => {
  const a: Annotation = { id: 'p-' + Date.now(), type: 'point', x: 900/2, y: 600/2, radius: 6, fill: '#e11', stroke: '#222' }
  renderer.addAnnotation(a)
}
addPoly.onclick = () => {
  const cx = 900/2, cy = 600/2
  const a: Annotation = { id: 'g-' + Date.now(), type: 'polygon', points: [ {x: cx-60, y: cy-40}, {x: cx+60, y: cy-40}, {x: cx+60, y: cy+40}, {x: cx-60, y: cy+40} ], fill: 'rgba(255,200,0,0.3)', stroke: '#f90', strokeWidth: 2 }
  renderer.addAnnotation(a)
}
renderer.on('annotationClick', (payload) => {
  if (payload && payload.id) console.log('annotationClick', payload.id)
})
