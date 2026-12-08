# 验收记录

日期：2026-12-08

## 截图

| 文件 | 是什么 |
| --- | --- |
| `desktop.png` | 1600×1200 默认视角，51 个事件同时呈现 |
| `selected.png` | 选中「柏林墙边境开放」后的详情面板与辅助线 |
| `mobile.png` | 390×844 窄屏，初始滚动到图心 |
| `static.png` | `eveneedle.svg` 静态矢量快照（1800×1440） |

截图来自本机 Chrome（headless / CDP），不是设计稿或合成图。

## 自动化检查

```text
$ npm test
✔ geography uses great-circle distance and a north-clockwise initial bearing
✔ radius is distance, height is time, and the two axes stay independent
✔ cosmic, global and extra-terrestrial records only register time
✔ every curated record is dated, traceable, spatially valid and inside the edition
✔ the observation origin validates dates and coordinates
✔ projection is deterministic, view-only and responds to yaw, pitch and zoom
✔ labels are escaped and every event gets exactly one label and one pin
✔ changing the observation date hides only the not-yet-happened events
✔ age and year labels stay readable at every scale
✔ the static export carries the same data and an accessible fallback
✔ the committed build artifacts are current and self-contained
ℹ tests 11 / pass 11 / fail 0
```

```text
$ npm run test:browser
PASS initial render: 51 labels, 51 pins, edition date
PASS origin date changes the set and reset restores all events
PASS label click opens the sourced event detail
PASS keyboard rotation changes the projection
PASS SVG and 3600×2880 PNG exports are real files
PASS mobile header, centered chart and pan controls
PASS no uncaught page or console errors
```

## 手工核对

- 51 条记录的 ID 唯一，每条有且只有一个时间字段，来源均为 `https://`。
- 地理事件的距离在 `0..πR` 内，方位在 `0..360°`；重合点和对跖点的方位为 `null`，不显示 0°。
- 轴标签、时间刻度、图钉和标签都从同一份 `coordinates()` 结果生成；拖动和缩放只改变投影，不改变数据。
- `SVG` 和 `PNG` 导出经浏览器真实下载检查；PNG 尺寸为 3600×2880。
- 窄屏 390×844 下标题、原点、日期不溢出；图心居中；`←` / `→` 可横向移动。
