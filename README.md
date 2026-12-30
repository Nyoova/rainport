# 织法之书 · 雨港浮咏

[进入雨港](https://nyoova.github.io/rainport/) · [身法演示](https://nyoova.github.io/rainport/#motion) · [持伞施法](https://nyoova.github.io/rainport/#cast)

一段第三人称体素动作实验。雨中的街区有三道封锁线，最后由天线术士守关。长按吟唱、松开施法，短按可以快速打断敌人。法术持续期间再次按下，可以提前发动终结。

| 数字键 | 法术 | 表现 |
| --- | --- | --- |
| 1 | 大风暴 | 卷起敌人和车辆，再将它们砸回街面 |
| 2 | 血之箭雨 | 展开空中法阵，连续射落血晶箭 |
| 3 | 陨石雨来临 | 沿不同轨迹轰击街区，最后一颗巨岩压场 |
| 4 | 冰之激流 | 从手边推进冰浪，冻结并击碎目标周围的冰晶 |

WASD 移动，空格跳跃，Shift 或轻点鼠标右键瞬步。左键或 J 吟唱，右键拖动环视，Tab 换锁。支持在空中吟唱和瞬步。C 切换镜头，Esc 暂停。

V 进入角色展示间。G 持伞，X 试演身法，空格试演施法，B 切换材质，C 查看素模，R 自动旋转，鼠标拖动旋转视角。

## 构建

使用 Node.js 在仓库根目录运行 `node src/build.cjs`，即可重新生成自包含的 `docs/index.html`。这个文件也可以直接在支持 WebGL 2 的浏览器中打开。GitHub Pages 从 main 分支的 docs 目录发布。

## 离线验证

安装 Playwright 和 Microsoft Edge 后，运行 `node src/motion-check.cjs`、`node src/camera-check.cjs`、`node src/arsenal-check.cjs`。可用 RAIN_QA 指定已有的截图输出目录。运行 `node src/arsenal-check.cjs --bench` 可对比固定种子下的绘制调用和三角面数量。软件渲染计时仅适合同机比较。

## 说明

这是独立的非官方技术演示。角色造型参考《苍翼默示录》中的蕾琪尔，原角色权益归相应权利人。Three.js 的许可证收录在 [runtime/LICENSE](runtime/LICENSE)。
