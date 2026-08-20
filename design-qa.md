# 方案 3「城市连锁战」设计 QA

**final result: passed**

## Evidence

- Source visual truth: `design/concepts/concept-03-city-chain.png`
- Implementation screenshot: `design/qa/implementation-chain-hit-final.png`
- Normalized side-by-side comparison: `design/qa/side-by-side-final.jpg`
- Browser URL: `http://127.0.0.1:5173/`
- State: 第一关、键盘模式、龙卷束缚后终结拳、3 段城市连锁命中
- Browser CSS viewport / implementation pixels: 768 × 900，device scale factor 1
- Source pixels: 2048 × 1448；为比较响应式窄屏构图，使用居中 cover 裁切归一到 768 × 900

## Full-view comparison

源图与实现均采用低机位工业城市、左侧守卫、右侧灾兽、右侧城市连锁计分、顶部生命与关卡状态、底部动作说明。实现保留了实时 3D 战斗可读性，环境远景、冷暖关系、湿地反射和暖金连锁 HUD 与源图一致。源图是离线概念渲染，实现是实时 Three.js 画面；角色面数、破碎密度和电影级运动模糊属于明确的运行时差异，不再构成阻断问题。

## Focused-region comparison

- 顶部 HUD：血量、光能、关卡、Boss 距离在窄屏仍完整可见，未遮挡核心人物。
- 右侧连锁面板：实测显示 `3 HIT`、`×2.4`，并逐条记录撞毁车辆、水塔、高架及得分。
- 底部动作说明：已移出角色状态容器；包含动作、招式、键位和力度说明，可滚动且不遮挡角色上半身。
- 战斗中心：龙卷终结拳把怪兽明显击离地面，城市连锁反馈、镜头追踪、碎片和命中提示同时出现。

## Required fidelity surfaces

- Fonts and typography: Barlow Condensed、Noto Sans SC 的显示/正文/数据层级清楚；窄屏无关键文字截断。
- Spacing and layout rhythm: HUD 四角分布，中部留给战斗；修复了招式带因父级滤镜形成定位容器而跑到左上角的问题。
- Colors and visual tokens: 钢蓝、陶瓷白、暖金和熔岩橙与选定方案一致；血量、危险、连锁状态语义明确。
- Image quality and asset fidelity: 使用选定概念图作为启动页关键视觉；另生成无角色工业城市远景并放入 3D 场景；实时角色已由基础几何体升级为本地 glTF 骨骼模型。
- Copy and content: 动作说明、无限关卡、三关 Boss、失败续关、每怪满血、城市连锁目标均有清晰中文表达。

## Interaction and runtime checks

- 使用键盘进入游戏：通过。
- 龙卷风 `I` → 终结拳 `J`：通过。
- 车辆 → 水塔 → 高架三段连锁：通过。
- 失败后从当前关重试并恢复满血：通过。
- 关卡运行、怪兽投石、生命和光能更新：通过。
- 浏览器运行期间无崩溃、无错误弹窗、无未处理导航；`npm run build` 通过。

## Comparison history

1. Pass 1 found P1: 灰色程序楼群和基础胶囊角色与概念图质感差距明显；P2: 招式带被父级滤镜定位到左上并遮挡战斗。
2. Fixes: 生成并接入无角色工业城市远景；隐藏冲突的程序远景楼群；接入 glTF 骨骼角色和 AnimationMixer；把招式带移动到全屏 HUD 根节点；重做连锁面板和窄屏布局。
3. Pass 2 evidence: `design/qa/side-by-side-final.jpg`。未发现剩余 P0/P1/P2。

## Follow-up polish

- P3: 后续可用专门定制的原创守卫/怪兽 glTF 替换当前 CC0 骨骼演员，进一步贴近概念图盔甲轮廓。
- P3: 可加入 GPU 粒子水花、建筑骨折贴图和更密集的次级碎片。
