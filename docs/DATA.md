# 数据说明

当前展示入口：[V4 暗场星图](https://pseudopau.github.io/Eveneedle/v4/)。V4 与保留的 V3 共用本文件所述数据；V4 的目录搜索只检索目录，不过滤画布。

## 收录范围

当前收录 520 个事件，从宇宙大爆炸到 2026 年，覆盖五类：

- **51 个手工锚点**：`src/events.js`，逐项来源、说明、精度和叙事线；侧面标签只标这 51 个。
- **449 个自动填充点**：`src/extras.js`，由 DBpedia 与 Wikidata 的带日期/坐标事件条目生成，用来填充现代段；标题优先中文，日期与坐标来自条目。
- **20 个第一批教科书填充点**：`src/textbook.js`，补东亚、美洲、非洲、中东和科学史；`anchor:false`。

自动填充点主要来自：

- DBpedia：`dbo:Event` / `dbo:MilitaryConflict` 中带 `dbo:date` 与 `geo:lat` / `geo:long` 的条目；来源链接指向英文 Wikipedia。
- Wikidata：`Q1190554`（occurrence）与 `Q1656682`（event）中带 `P585`（point in time）与 `P625`（coordinate location）的条目；来源链接指向 Wikidata。

这些数据用于填充时间装置；逐项来源在 `source` 中。当前自动点绝大多数落在 1500–2026，远古到 1600 的覆盖仍然稀疏。

当前记录都是“事件”。人物、地点、作品、概念等教科书条目需要另一套字段（例如人物生卒、角色、关联事件），不能靠继续增加事件条目解决。

| category | 中文 | 颜色 |
| --- | --- | --- |
| `cosmos` | 宇宙 | `#7954a0` |
| `earth` | 地球与生命 | `#3b7869` |
| `culture` | 聚落与文化 | `#225b91` |
| `history` | 社会与历史 | `#b83c61` |
| `science` | 科学与技术 | `#c45524` |
| `personal` | 我的事件 | `#272923`（保留给本地扩展） |

这是 520 个事件的第一版，后续继续扩充。收录标准是：跨时代叙事中有辨识度、能给出可核查来源、在时间或地点上能说明一个变化。

## 数据来源与许可说明

- Wikidata 主命名空间的结构化数据使用 [CC0](https://www.wikidata.org/wiki/Wikidata:Copyright)。这不包括其页面上所有文字或外链内容。
- DBpedia 公布的数据许可为 [CC BY-SA 3.0 / GFDL](https://www.dbpedia.org/imprint/)。本仓库保留逐项 Wikipedia 来源，并补充原 DBpedia 资源链接以便追溯；再分发时应保留归属与适用许可。
- Wikipedia 的文字内容适用其[使用条款](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use)。教科书补充条目已保留具体来源，不将它们统一声称为 CC0。
- 各机构原始文章保留其自己的许可。本项目链接资料，不复制来源图像；引用不等于取得第三方图像使用权。本说明不为整个仓库另行指定一个统一许可。

既有自动导入文件没有保留完整查询脚本、抓取批次或精确版本标识。当前只能按逐项来源追溯，不能声称可复现原始抓取，也不能以结构测试替代史实审核。后续数据维护应补充这些 provenance 字段。

## 时间字段

每条记录必须有且只有一个时间字段：

- `age: number`：距 2026 年的年数，用于宇宙、地质、考古等深时事件。例如 `13.8e9` 表示约 138 亿年前。映射到日历年时使用 `TOP_YEAR - age`。
- `year: integer`：日历年。负数使用天文纪年，`-220` 对应公元前 221 年；`0` 对应公元前 1 年。只给年份，不编造 1 月 1 日。
- `date: 'YYYY-MM-DD'`：有明确日期的事件。四位年份补零，例如 `0868-05-11`。

观察日期固定为 2026-12-08。时间轴不是等比例尺：

- 远古（≤ 0 年）用 `log(1 + 距今年数)` 压缩到 `ANCIENT_LEN`。
- 近现代（0–2026）用分段轴 `0 / 1000 / 1800 / 1900 / 1950 / 2000 / 2026`，拉伸 1900–2026。
- 公元 0 年是基准刻度所在位置，也是两段的接缝；悬停事件时会在这里的对应时间平面展开本地刻度盘。

具体参数在 `src/model.js`，页面底部和「数据与来源」里会明确标注“远古压缩 / 近现代拉伸”。

## 地点字段

`point: [纬度, 经度] | null`：

- 使用今日遗址、城市或机构的近似参考点；不还原板块漂移。
- 同日事件的参考点可以是城市中心、机构所在地、发射场、出土地或陨石坑；具体性质写在 `precision` 和 `note` 里。
- 没有单一地球坐标的事件（宇宙大爆炸、全球过程、跨地域协作、地外事件）使用 `null`，在时间轴上以空心菱形登记，不伪造 `(0,0)`。
- 声明、发布、发射、发现与事件本身的地点要区分；例如 WHO 的 COVID-19 声明钉在日内瓦，而不是病毒起源地。

## 等大圆盘与距离归一化

每个时间切片的圆盘半径相同；只有轴向时间间距被压缩/拉伸：

```text
maxDistance = ceil(当前所有事件的最大地表距离 / 500) × 500
r = WORLD_RADIUS × 地表大圆距离 / maxDistance
```

当前 520 个事件的最大距离约 18,500 km（默认安娜堡原点；改原点会重算）。最远事件因此落在盘边，不会留出一大圈空白。盘上的距离环是 `25% / 50% / 75% / 100%` 的最大距离；真实公里数保留在 `distance`、详情面板和悬停卡里。

## 关系线

每条事件还有一个 `threads` 数组，来自 `src/events.js` 末尾的 `threadMap`。可选值包括：

```text
cosmos deep-time earth life human cities writing china empire
africa asia americas print science space flight war nuclear
rights global health climate computing cern industry
```

悬停时，与当前事件共享至少一条 thread 的事件保持高亮；其余事件降到 20% 透明度。手工锚点使用上面的主题/地区线；自动填充点使用复合线 `${theme}-${era}`（例如 `war-19c`、`disaster-20c`、`politics-20c`），把同一主题、同一时代的事件聚在一起。关系是编辑线索，不是因果证明，也不代表历史学共识。

## 来源与精度

- `source` 必须是 `https://` 链接；`authority` 是来源机构或作者。
- `precision` 写清年代和地点的精度，例如「约 6600 万年前；今日遗址位置」「1945-08-06；市中心近似参考点」。
- `note` 用一两句话说明这个点代表什么、不代表什么。
- 页面和 `events.json` 保留逐项来源；不复制第三方图像。

## 新增事件

在 `src/events.js` 里按现有格式加一条 `record(...)`，并在 `threadMap` 里给它至少一条 thread：

```js
record(
  'new-event-id', '有来源的事件标题', {date: '2020-03-11'}, 'history',
  '瑞士日内瓦（声明机构参考点）', [46.23, 6.13],
  '说明：这个点代表什么，不代表什么。',
  'https://example.org/source', '来源机构',
  '1914-07-28；城市参考点'
)
```

然后：

```bash
npm run build
npm test
```

构建会检查 ID 唯一和模块语法，并生成输出文件；测试会检查时间字段、来源协议、日期范围、经纬度范围、时间轴单调性、关系图完整性和构建产物。新增或删除事件后，同步更新 `tests/model.test.mjs` 里的事件总数。

## 数据文件

- `src/events.js`：51 个手工锚点、来源、关系线，人工维护；合并 `src/extras.js` 后导出 `events`。
- `src/extras.js`：449 个自动填充点；`src/textbook.js`：20 个教科书填充点；字段结构与锚点一致，`anchor:false`。
- `events.json`：构建产物，schema 为 `eveneedle-events-v1`，包含 `origin`、全部 520 个事件、threads 和 `anchor` 标记，供下载与外部复用。
- `eveneedle.svg`：默认视角的静态矢量快照，带完整事件的 `<metadata>`。
