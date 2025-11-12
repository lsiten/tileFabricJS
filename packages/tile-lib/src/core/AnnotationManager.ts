import * as FabricNS from 'fabric'
import { Annotation } from './types'
const fabric: any = (FabricNS as any).fabric ?? (FabricNS as any)

export class AnnotationManager {
  private canvas: any
  private map = new Map<string, any>()
  constructor(canvas: any) { this.canvas = canvas }
  add(anno: Annotation) {
    if (this.map.has(anno.id)) return
    let obj: any
    if (anno.type === 'point') {
      obj = new fabric.Circle({ left: anno.x, top: anno.y, radius: anno.radius ?? 5, fill: anno.fill ?? '#f40', stroke: anno.stroke ?? '#000' })
    } else if (anno.type === 'polyline') {
      obj = new fabric.Polyline(anno.points, { left: 0, top: 0, stroke: anno.stroke ?? '#00a', fill: '', strokeWidth: anno.strokeWidth ?? 2 })
    } else if (anno.type === 'polygon') {
      obj = new fabric.Polygon(anno.points, { left: 0, top: 0, stroke: anno.stroke ?? '#0a0', fill: anno.fill ?? 'rgba(0,160,0,0.2)', strokeWidth: anno.strokeWidth ?? 2 })
    } else if (anno.type === 'text') {
      obj = new fabric.Text(anno.text, { left: anno.x, top: anno.y, fontSize: anno.fontSize ?? 14, fill: anno.fill ?? '#333' })
    }
    if (!obj) return
    obj.selectable = false
    obj.evented = true
    obj.isAnnotation = true
    obj.annoId = anno.id
    this.canvas.add(obj)
    obj.bringToFront()
    this.map.set(anno.id, obj)
  }
  remove(id: string) {
    const obj = this.map.get(id)
    if (obj) { this.canvas.remove(obj); this.map.delete(id) }
  }
}
