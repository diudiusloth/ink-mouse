# ink-mouse

一只极简手绘墨线风格的网页交互鼠鼠组件。零运行时依赖，纯内联 SVG + 程序化物理动画，天然适配浅色/深色主题。

支持 **原生 JS/TS**、**Web Component (`<ink-mouse>`)**、**Vue 3**、**React** 以及单行 `<script>` 标签引入。

## 特性

- **极简手绘 SVG**：纯矢量线条，自动跟随 `currentColor` / `--ink` / `--bg` 适配浅色与深色模式，无需引入额外 CSS。
- **程序化微动画**：6 节点物理链条尾巴（奔跑甩尾、停下卷尾轻摇）、小碎步摇摆、平滑转向、眨眼、抖耳、抽鼻。
- **自然交互状态机**：
  - **警觉 & 躲避**：光标移动靠近时先警觉停顿（`!`），再加速逃跑并沿墙切线绕开，避免卡死墙角；被逼到死角会缩着发抖。
  - **静止嗅探**：光标静止不动时不退避，停留超过 3 秒后鼠鼠会冒 `?` 慢慢凑近闻；光标一旦再次移动立刻受惊窜逃。
  - **点击投喂**：点击空白处掉落小点心，鼠鼠会跑过来啃掉（自动忽略按钮、链接、输入框等交互元素）。
- **无侵入体验**：`pointer-events: none` 不阻挡正文阅读与点击；自动尊重系统 `prefers-reduced-motion: reduce`。

## 安装

```bash
pnpm add ink-mouse
# 或
npm install ink-mouse
```

## 快速使用

### 1. 原生 JS / TypeScript

```ts
import { createInkMouse } from 'ink-mouse';

const mouse = createInkMouse({
  mode: 'flee',
  scale: 0.85,
  opacity: 0.35,
});

// 动态修改配置
mouse.update({ mode: 'follow', opacity: 0.8 });

// 清理销毁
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
<ink-mouse mode="flee" scale="0.85" opacity="0.35"></ink-mouse>
```

也可以给元素加上 `scoped` 属性，把活动范围限制在父容器内：

```html
<section style="position: relative; height: 360px;">
  <ink-mouse scoped mode="flee" opacity="0.6"></ink-mouse>
</section>
```

### 5. 单行 `<script>` 引入（静态博客 / Hexo / Hugo）

构建产物包含 `dist/ink-mouse.global.js`：

```html
<!-- 方式 A：自动启动 -->
<script src="./dist/ink-mouse.global.js" data-autostart data-opacity="0.35"></script>

<!-- 方式 B：使用自定义标签或全局 API -->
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
| `enableCrumbs` | `boolean` | `true` | 是否开启点击空白处投喂小点心 |
| `crumbIgnoreSelector` | `string` | `a, button, input, ...` | 点击时不触发投喂的元素选择器 |
| `showEmotes` | `boolean` | `true` | 是否显示头顶的 `!` / `?` 符号 |
| `respectReducedMotion` | `boolean` | `true` | 系统开启减少动态效果时自动暂停隐藏 |
| `debug` | `boolean` | `false` | 是否显示调试检测圈和状态文字 |
| `onStateChange` | `(state, index) => void` | `undefined` | 鼠鼠状态切换回调 |

## 实例方法（`InkMouseInstance`）

- `update(options)`：热更新配置（无需重建）
- `addMouse(x?, y?)` / `removeMouse()`：动态增减鼠鼠
- `reset(count?)`：清空点心并重置鼠鼠数量
- `dropCrumb(x, y)` / `clearCrumbs()`：手动投放或清空点心
- `pause()` / `resume()`：暂停或恢复动画
- `getStates()`：获取所有鼠鼠当前状态
- `destroy()`：销毁 DOM 并清理全部事件监听

## 本地开发与构建

```bash
pnpm install

# 启动交互演示页 (http://localhost:5174)
pnpm dev

# 类型检查
pnpm typecheck

# 构建组件库产物 (dist/)
pnpm build

# 构建静态演示页 (dist-demo/，可直接部署到 GitHub Pages)
pnpm build:demo
```

## License

[MIT](./LICENSE)
