import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      element: 'src/element.ts',
      vue: 'src/vue.ts',
      react: 'src/react.ts',
    },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: false,
    external: ['vue', 'react'],
    treeshake: true,
  },
  {
    entry: {
      'ink-mouse': 'src/global.ts',
    },
    format: ['iife'],
    globalName: 'InkMouse',
    minify: true,
    sourcemap: false,
    clean: false,
    outExtension() {
      return { js: '.global.js' };
    },
  },
]);
