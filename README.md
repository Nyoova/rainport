# 织法之书 · 雨港浮咏

## 持伞动作怎么调

从 [Epic 的 Game Animation Sample](https://dev.epicgames.com/documentation/unreal-engine/game-animation-sample-project-in-unreal-engine) 借鉴轨迹、角色朝向和脚步衔接的处理思路。这里用程序驱动体素骨架，没有引入 UE 或动作捕捉数据库。

- 先定脚，再看身体。按碰撞后整帧的水平位移计算步幅，脚落地时在世界坐标上固定支撑点，抬脚后再松开。只读物理子步的最后一次位移，会把数值舍入误判成突然停步。
- 正走、倒退、横移各有速度上限。起步重心略后，停步向前回收，换向先减速。髋与肩反向扭转，头部跟随目标提前转动。角色展示间的原地跑只适合看姿态，判断滑步需要在移动的角色上测脚底。
- 右手带动伞，左腕根据伞柄位置反解，手肘向外下方弯曲。只有施法才松开辅助手。慢走时降低裙摆和发梢受到的风力，起跳、下落和收伞各有自己的惯性。
- 用 `node src/foot-check.cjs 60` 和 `node src/foot-check.cjs 30` 回放同一组骨架轨迹。鞋底离地不超过 0.65 厘米计为接触。Duty 表示至少一只鞋着地的帧占比，Slip 和 Worst 分别是每次触地的平均、最大水平滑移，单位为厘米。测试把鞋跟滚到前掌的动作与打滑分开统计。八向稳定慢走、急停、转身和跑跳要分别看。

## 画面开销

主视角和角色展示间保留原始网格。只有水面倒影与投影使用简化外形，继续跟随原骨架动画。种子 233、960 × 540、四种法术共 12 个采样帧，平均每帧提交的三角面从 233 万降为 155 万。SwiftShader 同机软件渲染的帧耗时中位数从 1038 毫秒降到 960 毫秒，仅用于比较两版开销，不能据此推断显卡帧率。

[进入雨港](https://nyoova.github.io/rainport/) · [身法演示](https://nyoova.github.io/rainport/#motion) · [持伞施法](https://nyoova.github.io/rainport/#cast)

一段第三人称体素动作实验。雨中的街区有三道封锁线，最后由天线术士守关。长按吟唱、松开施法，短按可以快速打断敌人。法术持续期间再次按下，可以提前发动终结。

| 数字键 | 法术 | 表现 |
| --- | --- | --- |
| 1 | 大风暴 | 卷起敌人和车辆，再将它们砸回街面 |
| 2 | 血之箭雨 | 展开空中法阵，连续射落血晶箭 |
| 3 | 陨石雨来临 | 沿不同轨迹轰击街区，最后一颗巨岩压场 |
| 4 | 冰之激流 | 从手边推进冰浪，冻结并击碎目标周围的冰晶 |

WASD 移动，按住 X 慢走，空格跳跃，Shift 或轻点鼠标右键瞬步。左键或 J 吟唱，右键拖动环视，Tab 换锁。支持在空中吟唱和瞬步。C 切换镜头，Esc 暂停。

V 进入角色展示间。G 持伞，X 试演身法，空格试演施法，B 切换材质，C 查看素模，R 自动旋转，鼠标拖动旋转视角。

## 构建

使用 Node.js 在仓库根目录运行 `node src/build.cjs`，即可重新生成自包含的 `docs/index.html`。这个文件也可以直接在支持 WebGL 2 的浏览器中打开。GitHub Pages 从 main 分支的 docs 目录发布。

## 离线验证

安装 Playwright 和 Microsoft Edge 后，运行 `node src/motion-check.cjs`、`node src/camera-check.cjs`、`node src/arsenal-check.cjs`。可用 RAIN_QA 指定已有的截图输出目录。运行 `node src/arsenal-check.cjs --bench` 可对比固定种子下的绘制调用和三角面数量。软件渲染计时仅适合同机比较。

## 说明

这是独立的非官方技术演示。角色造型参考《苍翼默示录》中的蕾琪尔，原角色权益归相应权利人。Three.js 的许可证收录在 [runtime/LICENSE](runtime/LICENSE)。
