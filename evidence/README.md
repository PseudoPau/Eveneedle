# 验收记录

日期：2026-12-08

## 截图

| 文件 | 是什么 |
| --- | --- |
| `desktop.png` | 1600×1200 初始视角：斜轴、公元 0 年淡刻度、等大的时间圆盘，500 个事件同时在场；51 个锚点有侧栏标签 |
| `hover.png` | 悬停「柏林墙边境开放」：公元 0 年刻度消失，事件所在平面出现本地刻度盘；关系事件高亮，其余 500 个点里无关的降到 20% |
| `lens.png` | 放大镜开启：1.9× 圆形镜头跟随光标，放大近代密集区；悬停卡不复制 |
| `orbit.png` | 绕盘心旋转后的另一侧：等大圆盘排成斜圆柱，500 个点同时在场 |
| `mobile.png` | 390×844 窄屏，初始滚动到装置中心 |
| `static.png` | `eveneedle.svg` 静态矢量快照（1800×1440） |

截图来自本机 Chrome（headless / CDP），不是设计稿或合成图。

## 自动化检查

```text
$ npm test
✔ the slanted axis and disk basis are orthonormal
✔ time is compressed in the deep past, stretched in the modern era and meets at year zero
✔ calendar years come from age, year and date without inventing a day
✔ geography uses great-circle distance and a north-clockwise initial bearing
✔ radius is local distance, axial position is time, and the envelope remains independent
✔ the year-zero disk carries the full distance scale and the axis center is fixed under orbit
✔ time-only events sit on the axis and never acquire a fake bearing
✔ every curated record has a time, a source and a non-empty relation thread
✔ relation threads are symmetric and meaningful at the cluster level
✔ the observation origin validates name, latitude, longitude and the fixed edition date
✔ projection is deterministic, zoomable and does not mutate the coordinates
✔ labels are escaped and every event gets exactly one label and one pin
✔ the rest dial is faint and the hover dial lives in the event plane
✔ the magnifier copies the scene without duplicating the hover card
✔ hovering one point dims unrelated annotations and keeps its thread visible
✔ selecting an event keeps its annotation pressed and exports the same data
✔ age and year labels stay readable at every scale and escape XML
✔ the committed build artifacts are current, self-contained and include the relation graph
ℹ tests 18 / pass 18 / fail 0
```

```text
$ npm run test:browser
PASS initial render: 51 labels, 51 pins, slanted spindle and year-zero disk
PASS direct zoom and a pointer-following magnifier that leaves the hover card single
PASS hover snaps to the nearest point, highlights its thread and dims the rest
PASS leaving the point restores every annotation
PASS dragging orbits the whole apparatus around the disk center
PASS label click opens the sourced event detail
PASS keyboard rotation changes the projection
PASS SVG and 3600×2880 PNG exports are real files
PASS mobile header, centered device and pan controls
PASS no uncaught page or console errors
```

## 手工核对

- 500 条记录的 ID 唯一；51 个手工锚点都有来源和 thread；449 个自动填充点也有来源与 thread。3 个填充点暂时没有同 thread 的伙伴。
- 时间轴：远古 `log` 压缩，近现代分段拉伸，公元 0 年接缝；`timeline()` 在测试中单调。
- 刻度盘：静止时只显示公元 0 年的一圈淡刻度和轴上的 `0`；悬停时基准刻度消失，事件所在平面出现本地刻度盘（有距离环、刻度和方位）；移开/换事件立即替换。
- 放大镜：1.9× 圆形镜头跟随光标；悬停卡不在镜头副本里重复。直接缩放范围 0.5×–4×。
- `SVG` / `PNG` 导出经浏览器真实下载检查；PNG 尺寸为 3600×2880。
- 窄屏 390×844 下标题、原点、日期不溢出；装置居中；`←` / `→` 可横向移动。

## V4 后续优化

上文保留第一轮白底版本与当时数据规模的检查记录。当前 520 条数据、暗场与窄屏修复的最新结果见 [V4 视觉与入口同步检查](V4-POLISH.md)。
