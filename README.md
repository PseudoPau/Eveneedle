# Eveneedle · 以此刻为原点

[打开 V4 暗场星图](https://pseudopau.github.io/Eveneedle/v4/) · [数据与许可](docs/DATA.md) · [设计与交互](docs/V4.md) · [保留的 V3 白底刻度版](https://pseudopau.github.io/Eveneedle/)

将宇宙大爆炸到 2026 年的 **520 个事件**放进同一张可旋转的三维事件图。距离决定半径，方位决定角度，时间沿斜轴展开。原点默认为作者提供的安娜堡坐标 **42.28°N、83.74°W**，可切换城市或自行修改。

![V4 暗场星图：斜置时间轴与全部事件](evidence/v4-polish-desktop.png)

当前入口是 **V4 暗场星图**。它保留一根时间轴、事件点和随视角旋转的方位参照；目录默认收起，所有事件始终在场。根目录的白底 V3、静态 SVG 与早期截图继续保留。

## 怎样读这张图

| 维度 | 编码 |
| --- | --- |
| 半径 r | 从观察原点到地理参考点的地表大圆距离；按当前数据的最大距离归一化 |
| 方位 θ | 从正北顺时针计量的初始方位角 |
| 时间 t | 沿斜轴从远古走向 2026；远古压缩、近现代拉伸，**不是等比例时间尺** |
| 公元 0 年 | 时间轴的基准位置；V4 用刻度和原点标识，V3 保留薄刻度盘 |
| 实心点 / 空心菱形 | 地理参考点 / 仅有时间定位的事件；菱形不表示距离为零 |

改变原点会重算距离、方位和归一化尺度，事件年代不变。坐标采用今日遗址、城市或机构的近似参考点，不模拟板块漂移。声明地、发射地、发现地与事件本身的地点在逐项说明中区分。

## V4 的交互

- 拖动旋转，滚轮或 `+` / `-` 缩放；画布聚焦后也可用方向键观察、`0` 复位。
- 悬停星点或目录条目，读取日期、地点、距离和说明；共享叙事线的事件保持高亮。叙事线是编辑关联，不是因果证明。
- 点选事件打开来源与年代精度。目录条目支持键盘聚焦和 Enter；`Esc` 关闭面板。
- 「类别着色 / 地区着色」切换同一批事件的颜色；「修改原点」重新定位。
- 目录搜索只检索索引，**不会隐藏图上的事件**。手机目录以底部面板打开。
- 「说明」汇集数据下载、许可、源码、历史版本与相关作品入口。

V4 在浏览器中加载仓库自己的 `events.json` 和 `src/model.js`，需要通过 HTTP 运行。它没有外部运行时库、字体或图片依赖。

## 运行与修改

```bash
npm start         # http://127.0.0.1:4361/v4/
npm run build     # 更新 V3 单文件 HTML、静态 SVG、共享 events.json
npm test          # 模型、投影、来源结构、关系与构建一致性
npm run test:v4   # V4 实际 Chrome：桌面/手机、目录、原点、触摸与链接
npm run test:browser # 保留的 V3 浏览器回归，包括放大镜与 SVG/PNG 导出
```

无需安装运行时依赖。浏览器测试使用本机 Chrome/Chromium；可用 `CHROME_PATH=/path/to/chrome` 指定。截图和检查记录见 [V4 优化记录](evidence/V4-POLISH.md)。技术检查不代表视觉验收。

| 文件 | 职责 |
| --- | --- |
| `v4/index.html` / `v4/style.css` / `v4/app.js` | 当前暗场页面、布局与 Canvas 交互 |
| `src/model.js` | 两个版本共用的时间轴、地理距离、方位和投影 |
| `src/events.js` | 51 个手工锚点、叙事线，并汇总其他数据 |
| `src/extras.js` / `src/textbook.js` | 449 个自动条目 / 20 个教科书补充条目 |
| `events.json` | 两个版本共用的 520 项数据与逐项来源 |
| `src/page.html` / `src/style.css` / `src/app.js` / `src/drawing.js` | 保留的 V3 白底 SVG 版本 |
| `scripts/build.mjs` | 生成 V3 `index.html`、`eveneedle.svg` 与共享 JSON |
| `eveneedle.svg` | V3 默认视角的静态快照，**不是 V4 截图** |

V3 的根目录 `index.html` 是自包含文件，可直接双击；支持本地刻度盘、放大镜与 SVG / 3600×2880 PNG 导出。V4 尚未提供图像导出按钮，浏览器中的「下载数据」是完整 JSON。

## 数据与边界

当前数据是 **51 个手工锚点 + 449 个 DBpedia / Wikidata 条目 + 20 个教科书补充条目**。所有对象同时呈现；V4 不显示 V3 的两列常驻锚点标签，通过悬停、点选和目录读取。

- 每项保留时间、地点、来源、精度说明和叙事线。自动条目仍需逐项校订；结构测试不等于史实审核。
- 449 个自动条目主要集中在 1500–2026，社会历史事件占比较高；颜色密度反映收录分布，不等于历史重要性。
- 深时、全球过程、跨地域协作与地外事件不编造单一地球位置。
- 年代可能是约数、阶段代表年或明确日期。时间轴的压缩与拉伸服务于阅读。
- 这是可扩充的事件选集，不是全部历史或重要性排名。来源、许可和添加方式见 [数据说明](docs/DATA.md)。

## 部署与相关链接

GitHub Pages 使用 `main` 分支根目录，当前入口是 [`/Eveneedle/v4/`](https://pseudopau.github.io/Eveneedle/v4/)。发布前运行构建与相关检查；只有开发分支的修改不会自动更新线上 Pages。

- [Atlas 作品索引](https://pseudopau.github.io/Atlas/)：独立作品入口。
- [Spark《投影与位置》](https://pseudopau.github.io/Spark/editorial-preview/#chapter-04)：原始事件坐标图及相关论述；[保留的原图](https://pseudopau.github.io/Spark/exports/graybox/assets/event-coordinate-map.png)。
- [GitHub 主页](https://github.com/PseudoPau)：项目入口；[Eveneedle 仓库](https://github.com/PseudoPau/Eveneedle)。

Eveneedle 是独立项目；Spark 的原图与 Graybox 中的历史引用继续保留。
