# 曜星与砾咚：角色建模和动画交付

本目录保存《光铸：灾变共鸣》第一组正式角色生产参考。图片由 Codex 内置 `imagegen` 生成，既用于后续建模、绑定和动画制作，也已转换为透明动作精灵表接入当前网页版本。

当前网页版本直接显示 `public/assets/characters/` 下的曜星与砾咚动作精灵；程序化 3D 骨架继续负责碰撞、位移、阴影和动作状态。原有 `Soldier.glb` 不再作为英雄与怪兽共用的运行时占位模型。下面列出的 GLB 仍是后续精细建模交付目标。

运行时会把每次攻击拆成准备、命中和恢复阶段，并对精灵位置、呼吸缩放、后坐、受击震动和残影进行基于 `delta time` 的连续补间；因此动作表不是单纯瞬时换图。

## 资产

| 文件 | 用途 |
|---|---|
| `hero-yaoxing-turnaround.png` | 曜星正面、侧面、背面和三分之四视图 |
| `kaiju-lidong-turnaround.png` | 砾咚正面、侧面、背面和三分之四视图 |
| `hero-yaoxing-combat-poses.png` | 曜星 8 个战斗动画关键姿势 |
| `kaiju-lidong-combat-poses.png` | 砾咚 8 个战斗动画关键姿势 |
| `hero-vs-kaiju-choreography.png` | 双角色接触、格挡、闪避、尾扫、光束和击飞编排 |
| `public/assets/characters/hero-yaoxing-actions-v2.png` | 曜星 4×2 透明运行时动作精灵表 |
| `public/assets/characters/kaiju-lidong-actions-v2.png` | 砾咚 4×2 透明运行时动作精灵表 |

## 运行时模型目标

- 英雄：`public/models/chr_hero_yaoxing.glb`
- 怪兽：`public/models/chr_kaiju_lidong.glb`
- 坐标：Y 轴向上，脚底位于原点，面向本地 `-Z`
- 比例：英雄高约 8 单位；怪兽高约 7.5–8 单位
- 帧率：30 fps；位移动画默认原地播放，由游戏逻辑控制角色根节点
- 模型预算：英雄 18k–25k 三角面；怪兽 16k–22k 三角面
- 纹理预算：每个角色最多一组 2048² BaseColor、ORM 和 Emissive

## 动画片段清单

### 曜星

| GLB AnimationClip | 当前运行时姿势名 | 循环 | 说明 |
|---|---|---:|---|
| `idle` | `Idle` | 是 | 战斗待机，重心稳定，胸核轻微呼吸 |
| `walk_forward` | `Walk` | 是 | 原地步行循环，不含 Root Motion |
| `run_forward` | `Run` | 是 | 原地冲刺循环，不含 Root Motion |
| `attack_punch_r` | `PunchRight` | 否 | 右直拳，命中帧约 0.12–0.20 秒 |
| `attack_punch_l` | `PunchLeft` | 否 | 左钩拳连段 |
| `attack_launch_finisher` | `HeavyPunch` | 否 | 上挑击飞，蓄力和跟随动作必须清楚 |
| `guard` | `Block` | 可保持 | 双掌前推，六边形护盾由代码生成 |
| `attack_beam` | `Beam` | 否 | 双手在胸前构成菱形，禁止经典交叉手势 |
| `attack_dart` | `DartSlash` | 否 | 单臂横挥，飞镖由代码生成 |
| `attack_spiral` | `SpinSlash` | 否 | 低重心水平旋斩 |
| `attack_tornado` | `Tornado` | 否 | 双臂引导龙卷控制技能 |
| `attack_stink` | `StinkSlam` | 否 | 双臂下砸的趣味控制技 |
| `hurt` | `Hurt` | 否 | 后仰受击，保持脚底接触 |
| `victory` | `Victory` | 否 | 单臂向天的原创胜利姿势 |
| `defeat` | `Defeat` | 否 | 后仰受创动作帧 |

### 砾咚

| GLB AnimationClip | 当前运行时姿势名 | 循环 | 说明 |
|---|---|---:|---|
| `idle` | `Idle` | 是 | 低重心待机和轻微咆哮 |
| `walk_forward` | `Walk` | 是 | 沉重踏步，不含 Root Motion |
| `attack_punch` | `MonsterPunch` | 否 | 大幅右臂钩拳 |
| `attack_smash` | `MonsterSmash` | 否 | 双拳举起后砸地，命中约 0.72–0.84 秒 |
| `attack_throw` | `MonsterThrow` | 否 | 举岩并投掷，岩石由代码生成 |
| `attack_tail_sweep` | `MonsterTailSweep` | 否 | 锤尾水平扫击，保持明显预警 |
| `attack_charge` | `MonsterCharge` | 否 | 低头冲撞，位移由战斗逻辑控制 |
| `hurt` | `MonsterHurt` | 否 | 夸张后仰受击 |
| `stunned` | `MonsterStunned` | 可循环 | 跪地眩晕，星形特效由代码生成 |
| `knockback` | 待接入 | 否 | 被终结拳击飞，根节点位移由代码控制 |
| `get_up` | 待接入 | 否 | 从坐倒状态恢复 |
| `defeat` | `MonsterDefeat` | 否 | 后仰倒地动作帧 |

## 动画验收

- 每个攻击至少包含蓄力、命中、跟随和恢复四段。
- 命中帧的手、拳、尾或光束发射点不能穿过自身装甲。
- 英雄与怪兽的接触高度参照 `hero-vs-kaiju-choreography.png`。
- 循环动画首尾姿势一致；非循环动画最后恢复到待机兼容姿势。
- 手指可简化为拳、掌、刀手三种形态。
- 关闭 VFX 后仍能只凭剪影看懂攻击方向和受击结果。

## 生成提示概要

- 分类：`stylized-concept`
- 角色板：锁定现有头像的脸部、配色和材质语言，生成四视图、纯工作室背景、无文字和商标。
- 动作板：以角色板作为身份锚点，分别生成 8 个可绑定骨骼的战斗关键姿势。
- 对打板：同时锁定两张角色板，生成拳击接触、闪避、投石格挡、尾扫跳跃、光束命中和上挑击飞六组编排。
- 约束：角色和动作全部原创，不复刻奥特曼、哥斯拉或其他已知角色的轮廓、标志与招牌动作。
