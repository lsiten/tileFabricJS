## 目标与范围
- 将项目拆分为：
  - 库项目（packages/tile-lib）：实现基于 FabricJS 的瓦片渲染、虚拟化、LRU 缓存、标注渲染与交互事件的通用能力。
  - 演示项目（apps/demo）：集成库项目，提供可运行的示例页面与交互控件，用于验证与展示能力。

## 技术选型
- 库项目：`TypeScript + Vite(库模式)` 构建，输出 `ESM + UMD` 与 `.d.ts` 类型；核心依赖 `fabric`。
- 演示项目：`Vite + TypeScript + fabric`，纯前端静态应用。
- 质量保障：`ESLint + Prettier`、`Vitest`（库侧单元测试），可选 `Playwright`（演示侧冒烟）。

## 目录结构（monorepo）
- `packages/tile-lib/`
  - `src/core/`：`TileRenderer.ts`、`TileManager.ts`、`VirtualizationManager.ts`、`AnnotationManager.ts`
  - `src/utils/`：`LRUCache.ts`、`transform.ts`、`eventBus.ts`
  - `src/types.ts`：公共类型与接口
  - `index.ts`：导出公共 API
  - `tests/*`：库侧单测
- `apps/demo/`
  - `public/index.html`：演示页面容器
  - `src/main.ts`：引入库并初始化示例
  - `src/components/*`：简单控件（缩放、居中、清缓存、标注示例）
- `docs/`：保留现有技术方案文档

## 库项目公共 API
- `new TileRenderer(options)`：创建渲染器（容器、初始中心/缩放、数据源、内存上限、并发策略）。
- `mount(el)` / `unmount()`：挂载/卸载。
- `setSource(source | template)`：设置瓦片数据源（URL 模板或自定义 provider）。
- 视图控制：`setZoom(min,max)`、`zoomTo(level)`、`zoomBy(delta)`、`panTo(worldPoint)`、`translateBy(dx,dy)`。
- 标注：`addAnnotation(anno)`、`removeAnnotation(id)`、`updateAnnotation(id,patch)`。
- 事件：`on(event, handler)` / `off(event, handler)`，事件包含 `move`、`zoom`、`tileLoaded`、`tileEvicted`、`annotationClick`、`error`。
- 调试：`getStats()`（帧率、命中率、内存占用、并发数）。

## 数据与变换约定
- 坐标体系：世界坐标（可默认墨卡托投影或自定义网格），与屏幕坐标分离；统一在 `transform.ts`。
- 瓦片模板：默认 `/{z}/{x}/{y}.png`；支持自定义 provider（返回 `ImageBitmap`/`HTMLImageElement`）。
- 渲染模式：瓦片层用 `fabric.StaticCanvas`；交互层用 `fabric.Canvas`；统一 `viewportTransform`。
- 性能策略：`renderOnAddRemove=false` + `requestRenderAll()` 控制帧；预取与扩展视口；并发可取消与退避重试。
- 缓存：`LRUCache` 支持上限、权重与淘汰回调。

## 演示项目功能
- 交互控件：缩放（滑杆/快捷键）、居中定位、清缓存、切换数据源、添加/删除标注。
- 调试面板：显示缩放等级、视口范围、可见瓦片计数、缓存命中率、帧率。
- 示例场景：占位瓦片源 + 公共在线瓦片源（可选，跨域受限时回退占位）。

## 里程碑（6A 对齐）
- Analyze：细化需求与坐标/数据源边界；确认库与演示的职责分离。
- Architect：确定分层画布与模块边界；事件总线与类型设计；构建与输出格式（ESM/UMD）。
- Agree：统一 API 契约、错误码与事件枚举；约定瓦片模板与 provider 接口；代码规范与测试门槛。
- Act（迭代推进）
  - P0：
    - 库：基础渲染器、平移/缩放、可见范围计算、占位瓦片绘制、统一变换；导出最小 API。
    - 演示：初始化页面与控件，集成最小 API，验证交互与渲染。
  - P1：
    - 库：LRU 缓存、预取与并发取消、错误与降级策略、标注层与命中测试。
    - 演示：调试面板、标注示例、切换数据源、统计展示。
  - P2：
    - 库：多图层与高 DPI、性能基线与统计、事件完善。
    - 演示：端到端流程与场景化示例。
- Align：每迭代评审 API 与行为；演示侧及时对齐库变更与版本。
- Assure：单测覆盖（LRU/可见范围/变换/事件）；性能门槛与浏览器兼容；规范检查全量通过。

## 验收标准
- 库 P0：在演示项目中实现流畅平移/缩放与稳定瓦片渲染（≥60fps，空闲时）。
- 库 P1：缓存命中率与内存受控，失败瓦片可降级；标注交互正确。
- 库 P2：多图层与高 DPI 正常；统计与事件完整。
- 演示：控件与面板工作正常，示例场景可复现能力。

## 发布与版本策略
- 库遵循 `SemVer`：`0.x` 开发期，稳定后 `1.0.0`。
- 输出格式与入口字段：`package.json` 暴露 `main`(UMD)/`module`(ESM)/`types`。

## 下一步（确认后执行）
- 初始化 monorepo 结构与工程配置；实现库 P0 与演示最小集成；提供本地启动命令与预览地址，并输出测试与统计结果（简版）。