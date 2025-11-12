export type PointAnno = { id: string; type: 'point'; x: number; y: number; radius?: number; fill?: string; stroke?: string }
export type PolylineAnno = { id: string; type: 'polyline'; points: { x: number; y: number }[]; stroke?: string; strokeWidth?: number }
export type PolygonAnno = { id: string; type: 'polygon'; points: { x: number; y: number }[]; fill?: string; stroke?: string; strokeWidth?: number }
export type TextAnno = { id: string; type: 'text'; x: number; y: number; text: string; fontSize?: number; fill?: string }
export type Annotation = PointAnno | PolylineAnno | PolygonAnno | TextAnno
