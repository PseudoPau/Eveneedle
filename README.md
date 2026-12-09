# Eveneedle

**这是一个有关事件的可视化项目。**

**此时此刻，你站在世界的正中间，像观看星空一样，体验事件。**

**在线打开：<https://pseudopau.github.io/Eveneedle/>**

![FIELD · 从此刻望向事件星海](evidence/field.png)

## 打开时看到什么

打开链接默认进入 **FIELD / 沉浸**：

- 视点在 **2026 年、Ann Arbor**。你从“此时此刻”向历史望去。
- 星星是事件。近处更亮，远处更暗；星点向边缘淡出。
- 金色时间轴从 `NOW / 2026` 延伸到 `0` 和 `远古`。
- 顶部是东南西北罗盘，四周是事件星海。
- 中心是你的视线 reticle。它标记“我在这里”，不是地图上的一个标签。

点右上角「返回星图」进入 **MAP / 全览**；右上角只保留「沉浸」作为回到 FIELD 的入口。

## 操作

| 动作 | FIELD | MAP |
| --- | --- | --- |
| 单指拖动 | 转头 | 旋转全览 |
| 双指捏合 / 滚轮 | 向星海推进 / 后退 | 缩放 |
| 点击星点 | 锁定事件 | 固定事件卡片 |
| 空白处 | 取消锁定 | 取消固定 |
| `ESC` | 返回 MAP | 关闭目录 / 弹窗 |

FIELD 里锁定事件后，事件卡片固定在左侧，相关锚点保持点亮，虚线从锁定点连向关联点。

## 数据

当前是 **10,000 个事件**：

```text
51 个手工锚点
+ 9,449 个 Wikidata 扩展事件
+ 449 个 DBpedia / Wikidata 自动填充点
+ 20 个第一批教科书点
+ 31 个科技 / 金融点
= 10,000
```

- 手工锚点有逐项说明与来源。
- Wikidata 扩展点覆盖战争、条约、选举、革命、抗议、地震、饥荒和疫情，带日期、坐标和条目链接。
- 科技 / 金融批次覆盖 19 世纪到当代。
- 每条事件都有 `source`；来源在事件详情、悬停卡和 `events.json` 里。

## 本地运行

```bash
npm install       # 无外部运行时依赖；这一步只准备 npm 脚本
npm start         # http://127.0.0.1:4361/
```

`npm start` 会直接服务仓库根目录；`index.html` 是构建产物。

## 构建与测试

```bash
npm run build     # 生成 index.html / events.json / eveneedle.svg
npm test          # 18 组模型、几何、关系、LOD 与构建产物测试
npm run test:browser  # 可选：需要本机 Chrome/Chromium（8 项）
```

线上根页面是 FIELD；`?map=1` 可以直接打开 MAP，`?field=1` 可以显式打开 FIELD。旧 `/v4/` 已移除。

## 文件

```text
src/v4.html          FIELD + MAP 的公开页面外壳
src/events.js        手工锚点、合并与关系图
src/extras.js        449 个自动填充点
src/world-events.js  9,449 个 Wikidata 扩展事件
src/textbook.js      20 个第一批教科书点
src/contemporary.js  31 个科技 / 金融点
src/model.js         时间、距离、方位、投影
index.html           构建后的公开入口
events.json          10,000 个事件与来源
eveneedle.svg        静态矢量快照
```

## 设计

- 时间轴：远古短而粗，近现代长而细。
- 位置：轴向是时间，径向是地表距离，角度是初始方位。
- FIELD：透视相机、LOD、深度雾化、罗盘与时间尺。
- MAP：全览星图、锚点标签、LOD、可编辑原点、固定卡片。

这不是一张已经完成的历史全图，而是一台可以继续往里面放事件的观星仪。
