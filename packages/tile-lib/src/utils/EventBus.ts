type Handler = (payload?: any) => void

export class EventBus {
  private map = new Map<string, Set<Handler>>()
  on(event: string, handler: Handler) {
    let set = this.map.get(event)
    if (!set) { set = new Set(); this.map.set(event, set) }
    set.add(handler)
  }
  off(event: string, handler: Handler) {
    const set = this.map.get(event)
    if (!set) return
    set.delete(handler)
    if (set.size === 0) this.map.delete(event)
  }
  emit(event: string, payload?: any) {
    const set = this.map.get(event)
    if (!set) return
    for (const h of Array.from(set)) h(payload)
  }
}
