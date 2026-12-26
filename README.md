<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/logo-light.svg" />
  <img src="./assets/logo-light.svg" alt="ink-mouse logo" width="112" />
</picture>

<h1>ink-mouse</h1>

<p>
  一只极简手绘墨线风格的网页交互鼠鼠组件 · 零运行时依赖 · 内联 SVG + 物理程序化动画
</p>

<p>
  <a href="https://diudiusloth.github.io/ink-mouse/">
    <img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-111111?style=flat-square&logo=github" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/dependencies-0-111111?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/gzip-~6.8%20KB-111111?style=flat-square" alt="Bundle Size" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Frameworks-Vanilla%20%7C%20Web%20Component%20%7C%20Vue%203%20%7C%20React-444444?style=flat-square" alt="Supported Frameworks" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/github/license/diudiusloth/ink-mouse?style=flat-square&color=111111" alt="MIT License" />
  </a>
</p>

<p>
  <a href="https://diudiusloth.github.io/ink-mouse/">在线演示</a>
  ·
  <a href="#特性">特性</a>
  ·
  <a href="#快速使用">快速使用</a>
  ·
  <a href="#配置项inkmouseoptions">API 文档</a>
  ·
  <a href="#演示页部署">演示页部署</a>
</p>

<br />

<img src="./assets/demo.gif" alt="ink-mouse 交互动画演示" width="720" />

</div>

---

## 主题与状态预览

天然通过 CSS 变量（`currentColor` / `--ink` / `--bg`）适配浅色与深色模式，无需引入额外样式表：

<div align="center">
  <img src="./assets/preview-themes.png" alt="浅色与深色模式状态预览" width="860" />
</div>

## 特性

- **零依赖轻量体积**：核心纯原生 TypeScript + 内联 SVG，gzip 后仅 ~6.8 KB，不依赖 Canvas/Lottie/Rive 运行时。
- **物理程序化动画**：6 节点链条物理尾巴（奔跑惯性甩尾、停下自动卷尾轻摇）、平滑转向、小碎步摇摆、受惊微拉伸、待机眨眼/抖耳/抽鼻。
- **灵动的交互状态机**：
  - **警觉与躲避**：光标移动靠近时先警觉停顿（`!`），进入内圈后加速逃跑并沿边缘切线绕开防卡墙；被逼入死角会缩着发抖。
  - **静止好奇嗅探**：光标静止不动时不退避，停留超过 3 秒后鼠鼠冒 `?` 慢慢凑近嗅探；光标一动立刻吓跑。
  - **点击投喂点心**：点击空白区域掉落小点心，鼠鼠会主动奔过去啃掉（自动忽略按钮、链接、输入框等交互元素）。
- **无侵入阅读体验**：SVG 舞台默认 `pointer-events: none`，不阻挡文字选中与页面交互；自动响应系统 `prefers-reduced-motion: reduce`。
- **全生态开箱即用**：同时提供原生 API、Web Component (`<ink-mouse>`)、Vue 3、React 及单文件 `<script>` CDN 产物。

## 安装

```bash
pnpm add ink-mouse
# 或
npm install ink-mouse
# 或
yarn add ink-mouse
```

## 快速使用

### 1. 原生 JS / TypeScript

```ts
import { createInkMouse } from 'ink-mouse';

const mouse = createInkMouse({
  mode: 'flee',
  scale: 0.85,
  opacity: 0.35, // 作为博客背景推荐 0.25 ~ 0.4
});

// 运行时热更新配置（无需重建）
mouse.update({ mode: 'follow', opacity: 0.85 });

// 页面卸载时清理 DOM 与事件监听
mouse.destroy();
```

### 2. Vue 3

```vue
<script setup lang="ts">
import { InkMouse } from 'ink-mouse/vue';
</script>

<template>
  <InkMouse mode="flee" :scale="0.85" :opacity="0.35" />
</template>
```

### 3. React

```tsx
import { InkMouse } from 'ink-mouse/react';

export function App() {
  return <InkMouse mode="flee" scale={0.85} opacity={0.35} />;
}
```

### 4. Web Component

```ts
import { registerInkMouseElement } from 'ink-mouse/element';

registerInkMouseElement();
```

```html
<!-- 全屏背景模式 -->
<ink-mouse mode="flee" scale="0.85" opacity="0.35"></ink-mouse>

<!-- 加上 scoped 可将活动范围限制在父容器内 -->
<section style="position: relative; height: 360px;">
  <ink-mouse scoped mode="flee" opacity="0.6"></ink-mouse>
</section>
```

### 5. 单行 `<script>` 引入（适合 Hexo / Hugo / 静态页）

构建产物自带 `dist/ink-mouse.global.js`（约 18.8 KB）：

```html
<!-- 方式 A：零配置自动启动 -->
<script src="./dist/ink-mouse.global.js" data-autostart data-opacity="0.35"></script>

<!-- 方式 B：使用自定义标签或全局 window.InkMouse -->
<script src="./dist/ink-mouse.global.js"></script>
<ink-mouse mode="flee" opacity="0.35"></ink-mouse>
```

## 配置项（`InkMouseOptions`）

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `container` | `HTMLElement \| null` | `document.body` | 挂载容器；默认全屏 `fixed`，传入元素时限制在该容器内 |
| `count` | `number` | `1` | 初始鼠鼠数量（`1`–`12`） |
| `mode` | `'flee' \| 'follow' \| 'wander'` | `'flee'` | 交互模式：躲避 / 跟随 / 自由闲逛 |
| `scale` | `number` | `0.9` | 缩放比例 |
| `opacity` | `number` | `0.85` | 整体透明度（做博客背景推荐 `0.25`–`0.4`） |
| `inkColor` | `string` | `var(--ink-mouse-ink, var(--ink, currentColor))` | 线条颜色 |
| `fillColor` | `string` | `var(--ink-mouse-bg, var(--bg, #ffffff))` | 身体与耳朵遮罩填充色（应与页面背景色一致） |
| `zIndex` | `number` | `1` | SVG 图层 `z-index` |
| `alertRadius` | `number` | `180` | 警觉外圈半径（px） |
| `fleeRadius` | `number` | `115` | 逃跑内圈半径（px） |
| `curiousDelay` | `number` | `3.0` | 光标静止多少秒后鼠鼠会好奇凑近 |
| `maxCrumbs` | `number` | `6` | 舞台上最多同时存在的点心数 |
| `enableCrumbs` | `boolean` | `true` | 是否开启点击空白处投喂小点心 |
| `crumbIgnoreSelector` | `string` | `a, button, input, ...` | 点击时不触发投喂的元素选择器 |
| `showEmotes` | `boolean` | `true` | 是否显示头顶的 `!` / `?` 符号 |
| `respectReducedMotion` | `boolean` | `true` | 系统开启减少动态效果时自动暂停隐藏 |
| `debug` | `boolean` | `false` | 是否显示调试检测圈和状态文字 |
| `onStateChange` | `(state, index) => void` | `undefined` | 鼠鼠状态切换回调 |

## 实例方法（`InkMouseInstance`）

| 方法 | 说明 |
| --- | --- |
| `update(options)` | 动态热更新配置（模式、大小、透明度、颜色、调试开关等） |
| `addMouse(x?, y?)` | 新增一只鼠鼠（最多 12 只，多只之间自动保持间距） |
| `removeMouse()` | 移除最近添加的一只鼠鼠 |
| `reset(count?)` | 清空点心并重置鼠鼠数量（默认 `1`） |
| `dropCrumb(x, y)` | 在指定坐标手动投放一颗小点心 |
| `clearCrumbs()` | 清空当前所有点心 |
| `pause()` / `resume()` | 暂停或恢复动画循环与显示 |
| `getStates()` | 返回所有鼠鼠当前的状态数组 |
| `destroy()` | 卸载 SVG DOM 并清理全部事件监听与动画帧 |

## 演示页部署

仓库已内置 GitHub Actions 自动部署配置 [`.github/workflows/pages.yml`](./.github/workflows/pages.yml)：

1. 将代码推送到 `main` 分支；
2. 打开 GitHub 仓库的 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**；
3. 等待 Workflow 运行完成后即可通过 `https://diudiusloth.github.io/ink-mouse/` 访问在线演示页。

你也可以零配置一键导入到 **Vercel**、**Cloudflare Pages** 或 **Netlify**（构建命令填 `pnpm build:demo`，输出目录填 `dist-demo`）。

## 本地开发与构建

```bash
pnpm install

# 启动本地交互演示页 (http://localhost:5174)
pnpm dev

# TypeScript 类型检查
pnpm typecheck

# 构建组件库产物 (dist/)
pnpm build

# 构建静态演示页 (dist-demo/)
pnpm build:demo
```

## Contributing

欢迎提交 Issue 或 Pull Request 一起完善更多可爱动作和交互彩蛋（例如打盹 `Zzz`、自定义造型皮肤等）。

## License

[MIT](./LICENSE) © 2026 [diudiusloth](https://github.com/diudiusloth)
