type Node<K, V> = { k: K; v: V; p?: Node<K, V>; n?: Node<K, V> }

export class LRUCache<K, V> {
  private map = new Map<K, Node<K, V>>()
  private head: Node<K, V> | undefined
  private tail: Node<K, V> | undefined
  private max: number
  constructor(max: number) { this.max = Math.max(1, max) }
  get size() { return this.map.size }
  get(k: K): V | undefined {
    const node = this.map.get(k)
    if (!node) return undefined
    this.moveToFront(node)
    return node.v
  }
  set(k: K, v: V) {
    let node = this.map.get(k)
    if (node) { node.v = v; this.moveToFront(node); return }
    node = { k, v }
    this.map.set(k, node)
    this.addToFront(node)
    if (this.map.size > this.max) this.evict()
  }
  has(k: K) { return this.map.has(k) }
  delete(k: K) {
    const node = this.map.get(k)
    if (!node) return false
    this.removeNode(node)
    this.map.delete(k)
    return true
  }
  private addToFront(node: Node<K, V>) {
    node.p = undefined
    node.n = this.head
    if (this.head) this.head.p = node
    this.head = node
    if (!this.tail) this.tail = node
  }
  private moveToFront(node: Node<K, V>) {
    if (node === this.head) return
    this.removeNode(node)
    this.addToFront(node)
  }
  private removeNode(node: Node<K, V>) {
    if (node.p) node.p.n = node.n
    if (node.n) node.n.p = node.p
    if (this.head === node) this.head = node.n
    if (this.tail === node) this.tail = node.p
    node.p = undefined
    node.n = undefined
  }
  private evict() {
    const node = this.tail
    if (!node) return
    this.removeNode(node)
    this.map.delete(node.k)
  }
}
