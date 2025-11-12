# 基于 FabricJS 的通用瓦片渲染器技术方案

## 1. 目标与范围
- 输出与现有《通用WebGL瓦片渲染器方案》一致的能力与流程，但以 FabricJS 为核心实现。
- 保留模块分层与数据流：瓦片内容、世界空间标注、叠加层 UI，统一坐标系与缩放/平移控制。
- 达到 60FPS 的交互体验、可视区域虚拟化渲染、LRU 缓存管理、批量更新与降级策略。

## 2. 技术选型与兼容性
- 核心库：FabricJS（`fabric.Canvas` 与 `fabric.StaticCanvas`）。
- 坐标与变换：使用 `viewportTransform` 实现统一世界坐标缩放/平移，对齐原方案 MVP 的视图/投影功能。
- 图层策略：多 Canvas 分层叠加（底层瓦片、世界标注、顶部交互 UI），通过 DOM 叠加与 Fabric 渲染顺序保证视觉与交互分离。
- 浏览器支持：Firefox ≥ 58，Safari ≥ 11，Chrome ≥ 64，Edge（Chromium），Node ≥ 18。

## 3. 架构总览
- FabricTileRenderer（替代 UniversalTileRenderer）：
  - 管理三个 Fabric 画布：`tileCanvas`、`worldAnnoCanvas`、`uiOverlayCanvas`。
  - 维护视图状态：缩放、平移、设备像素比、视窗尺寸。
  - 统一事件总线：Pointer、Wheel、Keyboard 绑定在 `uiOverlayCanvas`，驱动视图状态与渲染更新。
- TileManager（瓦片管理）：
  - 计算可见瓦片范围，创建/复用 `fabric.Image` 对象。
  - LRU 管理 `HTMLImageElement` 与 Fabric 对象实例，控制内存占用与加载并发。
- VirtualizationManager（虚拟化）：
  - 基于当前 `viewportTransform` 与画布尺寸计算可见世界范围，推导可见瓦片集合与标注集合。
  - 批量增删对象并控制 `renderOnAddRemove=false` 下的手动批渲染。
- AnnotationManager（标注管理）：
  - 世界空间标注使用 `fabric.Rect`/`fabric.Circle`/`fabric.Text` 等对象，挂接到 `worldAnnoCanvas`。
  - 叠加层 UI 标注（不参与缩放）放置在 `uiOverlayCanvas`，用屏幕坐标渲染。

## 4. 图层与坐标系
- 底层瓦片层：`fabric.StaticCanvas`，禁用选择与目标命中，专注位图瓦片渲染。
- 世界标注层：`fabric.StaticCanvas`，与瓦片共享 `viewportTransform`，标注随缩放/平移变换。
- 顶部交互层：`fabric.Canvas`，用于选择框、悬浮交互、临时绘制；不随世界缩放的 UI 使用屏幕坐标。
- 统一坐标约定：世界坐标以瓦片网格为基准，缩放等于层级缩放；`viewportTransform=[scale,0,0,scale,translateX,translateY]`。

## 5. 核心模块与职责
- FabricTileRenderer：初始化分层画布、注册事件、统一设置 `renderOnAddRemove=false`；维护 `zoom`、`pan`；提供 `setZoom`、`setPan`、`resize`、`renderIntegratedContent`。
- TileManager：`updateVisibleTiles(bounds, zoom)` 计算行列范围与瓦片索引；`ensureTile(tileId)` 加载/复用位图；`batchMountTiles(images)` 合并添加至瓦片层。
- VirtualizationManager：`computeVisibleWorldBounds(viewportTransform, canvasSize)` 计算可见世界范围；`diffAndPlan(currentSet, nextSet)` 生成增删计划。
- AnnotationManager：`updateWorldAnnotations(visibleBounds)` 基于业务数据筛选并批量渲染；`updateOverlayUI(state)` 更新叠加层 UI 标注。

## 6. 渲染流程
- 输入事件：`mouse:wheel` 缩放；`mouse:down/move/up` 平移/选择；键盘模式切换。
- 视图状态：更新 `zoom` 与 `pan`，设置各层 `viewportTransform`。
- 虚拟化：计算可见世界范围→ 可见瓦片与标注集合。
- 批处理：
  - 暂停自动渲染：`renderOnAddRemove=false`。
  - 批量增删对象：瓦片层与世界标注层独立批量更新。
  - 统一触发渲染：分别 `requestRenderAll()`。

## 7. 性能优化
- 图层选择：瓦片与世界标注使用 `fabric.StaticCanvas`，避免事件命中与控件开销。
- 渲染控制：统一 `renderOnAddRemove=false` 并手动 `requestRenderAll`，合并帧内更新。
- 对象缓存：关闭大规模动态对象的 `objectCaching`，复杂矢量按需开启。
- 命中优化：瓦片层 `skipTargetFind=true`，叠加层按需开启 `perPixelTargetFind`。
- LRU 策略：限制驻留 Tile 位图数量（如 100–200），淘汰远离可视范围的对象。
- 降级策略：高缩放或高并发加载下，优先显示低级 LOD 或占位，保证交互连贯性。
- DPI 适配：依据 `devicePixelRatio` 设置画布尺寸与缩放，平衡清晰度与性能。

## 8. 事件与交互
- 平移：在 `uiOverlayCanvas` 上拖拽修改 `viewportTransform` 的平移分量。
- 缩放：`mouse:wheel` 以鼠标点为中心缩放并修正平移，实现就地缩放。
- 选择与框选：在叠加层绘制选择框，不影响世界层对象。
- 命中控制：交互仅在顶部层发生，避免海量瓦片命中计算。

## 9. 缓存与内存
- Tile 位图缓存：`HTMLImageElement` LRU（key=zoom/x/y），与 `fabric.Image` 对象映射。
- 对象生命周期：进入视窗创建并挂载；离开视窗从画布移除，并按 LRU 淘汰位图。
- 并发加载：限制并发请求，失败重试与熔断；跨域资源启用 `crossOrigin='anonymous'`。

## 10. 兼容性与质量门禁
- 浏览器支持：Firefox ≥ 58、Safari ≥ 11、Chrome ≥ 64、Edge（Chromium）、Node ≥ 18。
- 规范门禁：ESLint/Prettier、帧率与耗时度量、内存上限、事件一致性测试。
- 监控指标：平均帧耗时、可见对象数量、瓦片命中率、加载失败比、LRU 命中率。

## 11. 示例代码片段

### 11.1 初始化分层画布
```js
const tileCanvas = new fabric.StaticCanvas('tile-canvas', {
  renderOnAddRemove: false,
  skipTargetFind: true,
  selection: false
})
const worldAnnoCanvas = new fabric.StaticCanvas('world-anno-canvas', {
  renderOnAddRemove: false,
  skipTargetFind: true,
  selection: false
})
const uiOverlayCanvas = new fabric.Canvas('ui-overlay-canvas', {
  renderOnAddRemove: false,
  selection: false
})
```

### 11.2 统一设置视图变换
```js
function setViewportTransform(scale, tx, ty) {
  const vt = [scale, 0, 0, scale, tx, ty]
  tileCanvas.setViewportTransform(vt)
  worldAnnoCanvas.setViewportTransform(vt)
  // 顶部 UI 使用屏幕坐标
  uiOverlayCanvas.setViewportTransform([1, 0, 0, 1, 0, 0])
}
```

### 11.3 缩放（以鼠标点为中心）
```js
function setZoom(nextZoom, anchorX, anchorY) {
  const prevZoom = tileCanvas.getZoom()
  const scale = nextZoom
  const vt = tileCanvas.viewportTransform.slice()
  const ox = anchorX
  const oy = anchorY
  vt[4] = ox - (ox - vt[4]) * (scale / prevZoom)
  vt[5] = oy - (oy - vt[5]) * (scale / prevZoom)
  const nextVT = [scale, 0, 0, scale, vt[4], vt[5]]
  tileCanvas.setViewportTransform(nextVT)
  worldAnnoCanvas.setViewportTransform(nextVT)
}
```

### 11.4 瓦片加载与挂载
```js
async function ensureTile({ z, x, y, url, tileSize }) {
  const img = await new Promise((resolve, reject) => {
    fabric.Image.fromURL(url, i => resolve(i), { crossOrigin: 'anonymous' })
  })
  img.selectable = false
  img.evented = false
  img.objectCaching = false
  img.left = x * tileSize
  img.top = y * tileSize
  return img
}
function batchMountTiles(images, canvas) {
  canvas.add(...images)
  canvas.requestRenderAll()
}
```

### 11.5 世界标注示例
```js
function addWorldPoint({ x, y, text }) {
  const c = new fabric.Circle({ left: x, top: y, radius: 4, fill: '#18a058', selectable: false, evented: false, objectCaching: false })
  const t = new fabric.Text(text, { left: x + 8, top: y - 8, fontSize: 12, fill: '#111', selectable: false, evented: false, objectCaching: false })
  worldAnnoCanvas.add(c, t)
}
```

## 12. 与现有方案的映射关系
- MVP 变换 → `viewportTransform`（统一缩放/平移）。
- 深度测试 → 通过分层 Canvas 与对象添加顺序确定“z 序”，不进行真实深度测试。
- 批量渲染 → `renderOnAddRemove=false` + 合并 `requestRenderAll`。
- 虚拟化渲染 → 计算可见世界范围与集合差异，批量增删对象。
- 标注分层 → 世界标注随 `viewportTransform`，叠加 UI 不变换。

## 13. 度量与验证建议
- 指标：FPS、单帧对象数、批量更新耗时、瓦片加载时间、内存占用。
- 压测：扩大瓦片密度与标注数量，观察帧率与交互延迟。
- 兼容性：Chrome、Firefox、Edge、Safari 覆盖缩放/拖拽/选择流程。
- 质量门禁：禁用海量对象的选择与命中；批量更新必须走统一渲染入口。

## 14. 对仓库的对齐
- 现有文档：`docs/需求文档.md`（WebGL 方案）。
- 本方案：`docs/FabricJS瓦片渲染器方案.md`，沿用原文档模块与流程，替换底层渲染为 FabricJS，并给出 API 对应与实现要点。
