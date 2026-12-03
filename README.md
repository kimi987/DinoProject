# 恐龙谷 · DinoProject

一个低模实时 3D 网页恐龙园原型。全园可旋转、缩放并定位四个展区；三角龙林地开放限定步道的第一人称游览。

## 运行

在仓库根目录执行 `python -m http.server 8000 --directory dist`，然后打开 `http://localhost:8000`。无需安装 npm 依赖。

- 全园：拖动旋转，滚轮缩放；点地图标记或展区列表定位。
- 三角龙区：点「步行游览」，用 WASD／方向键移动、拖动观察；按 Esc 或点「返回全园」退出。
- 单元测试：`node --test tests/*.test.mjs`。

## 代码结构

- `dist/park-scene.mjs`：场景原型模型、材质颜色与展区定义，以 Y 为竖直轴。
- `dist/park-renderer.mjs`：实时 3D 渲染与屏幕坐标投影。
- `dist/park-controls.mjs`：俯视、展区定位、第一人称和步道边界。
- `dist/game.mjs`：页面、渲染循环、标记和模式切换。

这是验收用低模版，恐龙尚无骨骼动画，不含正式 PBR 资产或经营玩法。公开仓库仅包含程序和程序化低模；原画不在仓库内。
