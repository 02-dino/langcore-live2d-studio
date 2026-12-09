<p align="center">
  <a href="./README.md">English</a> ·
  <strong>简体中文</strong> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a>
</p>

# 语核酱 Live2D Studio

基于 **Nano Banana 3** 精细拆件与零官方 SDK 自研 **WebGL2** 引擎打造的纯浏览器端 Live2D 互动工作台，将一张角色设定图拆解为 **47 组像素级对齐的 RGBA 图层**，支持多段耦合摆锤物理与纯本地 ARKit 52 实时面捕。

- **在线体验（桌面 & 移动端）**：https://langcore-live2d-studio.togetherconsider.workers.dev
- **X（Twitter）展示推文**：https://x.com/misakagogogo/status/2130546112713179347
- **关于语核科技 / Noumi**：角色形象基于**语核科技（LangCore）**品牌形象「语核酱」创作，欢迎访问 [语核科技官网 (langcore.cn)](https://langcore.cn/?s=misaka) 或海外站 [Noumi (noumi.ai)](https://noumi.ai/?s=misaka) 了解背后的 AI 产品生态。

---

## 核心特性

- **Nano Banana 3 47 层精细拆件**：每眼 7 层果冻眼结构（眼白 Stencil 蒙版、虹膜、双层高光、星星眼、上下睫毛、双眼皮、微笑闭眼）、6 层 AIUEO + VBridger 口腔、无耳脸模 + 反视差双耳 + 高视差鼻尖、分层刘海/侧发/后发/呆毛、发光机械猫耳、独立双臂、百褶裙摆与垂坠飘带。
- **零 SDK 自研 WebGL2 2.5D 引擎**（`src/engine/`）：不依赖闭源 Cubism SDK；实现 4×4 三次贝塞尔曲面变形（FFD）、1D 贝塞尔路径变形、`Body → Neck → Head` 统一前向运动学（大幅转头零头颈错位），以及地道二次元渲染约定（**透眉、透眼、动态刘海额头投影**）。
- **Physics3 耦合多段摆锤物理**（`src/engine/physics.ts`）：10 组耦合摆锤实时驱动刘海、三段侧发/后发、高弹呆毛、机械猫耳、2D 果冻眼高光晃动、外眼角睫毛微颤、百褶裙摆与机能飘带。
- **纯本地隐私面捕**（`src/engine/faceTracker.ts`）：离线打包 MediaPipe Face Landmarker（ARKit 52）+ 逐通道 One-Euro 自适应滤波 + 麦克风音频口型 + **隐私模式**（隐藏摄像头画面，仅渲染暗色面部捕捉点云）。
- **全端适配与 5 语言切换**：遵循 Material Design 3 + Apple HIG 毛玻璃设计规范，内置 **简体中文 / 繁體中文 / English / 日本語 / 한국어** 一键切换、明暗双主题、移动端多点触控捏合缩放与非阻塞半高抽屉。
- **附带完整可复用 Agent Skill**：整套端到端工作流已封装在 [`.agents/skills/nb3-live2d-studio/SKILL.md`](./.agents/skills/nb3-live2d-studio/SKILL.md)，可供 AI Agent 直接复用并迁移到任意新角色。

---

## 附带可复用 Agent Skill（`nb3-live2d-studio`）

本仓库内置了一套完整封装、经过实战验证的 **Agent Skill**：[`.agents/skills/nb3-live2d-studio/SKILL.md`](./.agents/skills/nb3-live2d-studio/SKILL.md)。任何支持 Skill 的 AI Coding Agent（如 Antigravity、Claude Code、Cursor 等）都可以直接读取它，将**任意一张角色设定图**端到端复现为商用级 Web Live2D Studio：

- **主流程入口**：[`.agents/skills/nb3-live2d-studio/SKILL.md`](./.agents/skills/nb3-live2d-studio/SKILL.md) — 6 阶段端到端执行编排与 6 项硬性质量门禁。
- **4 份模块化技术参考（按需渐进式加载）**：
  - [`nb3-part-decomposition.md`](./.agents/skills/nb3-live2d-studio/references/nb3-part-decomposition.md) — 商用 47 层拆件 `zIndex` 规范、Nano Banana 3 提示词策略与 `pngjs` 像素对齐提取。
  - [`webgl2-rig-physics-anime.md`](./.agents/skills/nb3-live2d-studio/references/webgl2-rig-physics-anime.md) — 零 SDK WebGL2 贝塞尔曲面变形、硬件 Stencil 蒙版、`Body → Neck → Head` 防头颈错位、防斜眼畸变与二次元透眉/透眼/刘海投影。
  - [`studio-ui-tracking-mobile.md`](./.agents/skills/nb3-live2d-studio/references/studio-ui-tracking-mobile.md) — MD3 + Apple HIG 桌面/移动端双工作台、纯本地 MediaPipe ARKit 52 + One-Euro 滤波、隐私点云模式与多点触控交互。
  - [`packaging-qa-cloudflare.md`](./.agents/skills/nb3-live2d-studio/references/packaging-qa-cloudflare.md) — 零外部 CDN 静态打包、Playwright WebGL 视觉验收、演示录屏与 Cloudflare Workers Static Assets 部署。

**复用方式**：将 `.agents/skills/nb3-live2d-studio/` 复制到你的项目 `.agents/skills/`（或全局 `~/.gemini/config/skills/`）目录，发给 Agent 一张人设图并让它按 `nb3-live2d-studio` 执行即可。

---

## 快速开始

```bash
npm install
npm run dev
```

构建 100% 离线自包含静态产物（`base: './'`，零外部 CDN 依赖）：

```bash
npm run build
```

一键部署至 Cloudflare Workers Static Assets：

```bash
npx wrangler deploy
```

---

## 目录结构

```text
.
├── .agents/skills/nb3-live2d-studio/  # 完整可复用的端到端 Agent Skill 与技术参考
├── public/
│   ├── model/                         # 语核酱 47 拆件 RGBA 纹理与 rig.json
│   └── mediapipe/                     # 纯本地 MediaPipe Vision WASM 与人脸模型
├── scripts/
│   └── process_rig.mjs                # 像素对齐 RGBA 提取与清单生成脚本
├── src/
│   ├── engine/                        # WebGL2 渲染器、贝塞尔变形、Physics3 物理、面捕
│   ├── components/                    # 桌面端与移动端 MD3 + Apple HIG 工作台界面
│   ├── i18n/                          # 5 语言词典（简/繁/英/日/韩）
│   └── types/                         # 模型清单、参数与表情预设定义
└── wrangler.jsonc                     # Cloudflare Workers Static Assets 部署配置
```

---

## 相关链接

- **语核科技官网**：https://langcore.cn/?s=misaka
- **Noumi（海外站）**：https://noumi.ai/?s=misaka
- **在线体验**：https://langcore-live2d-studio.togetherconsider.workers.dev
- **X（Twitter）**：https://x.com/misakagogogo/status/2130546112713179347
