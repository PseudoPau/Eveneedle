# 验收记录

日期：2026-12-08

## 截图

| 文件 | 是什么 |
| --- | --- |
| `desktop.png` | 1600×1200 初始视角：斜轴、公元 0 年时间盘、远古倒锥、近现代梭形，51 个事件同时在场 |
| `hover.png` | 悬停「柏林墙边境开放」：最近点吸附，关系线高亮，其余点和标签降到 20% 透明度 |
| `orbit.png` | 绕盘心旋转后的另一侧：时间盘打开，倒锥/梭形关系更明显 |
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
✔ hovering one point dims unrelated annotations and keeps its thread visible
✔ selecting an event keeps its annotation pressed and exports the same data
✔ age and year labels stay readable at every scale and escape XML
✔ the committed build artifacts are current, self-contained and include the relation graph
ℹ tests 16 / pass 16 / fail 0
```

```text
$ npm run test:browser
PASS initial render: 51 labels, 51 pins, slanted spindle and year-zero disk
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

- 51 条记录的 ID 唯一，每条有且只有一个时间字段，来源均为 `https://`，每条至少挂在一条 thread 上。
- 时间轴：远古 `log` 压缩，近现代分段拉伸，公元 0 年接缝；`timeline()` 在测试中单调。
- 半径：公元 0 年盘上是完整地表距离；向上/向下按时间包络收窄，形状为倒锥 + 梭形。
- 悬停：51 个投影点中按 24px 阈值取最近点；标签是独立命中目标；相关标签保持主题色，其余 20% 透明度。
- `SVG` / `PNG` 导出经浏览器真实下载检查；PNG 尺寸为 3600×2880。
- 窄屏 390×844 下标题、原点、日期不溢出；装置居中；`←` / `→` 可横向移动。
