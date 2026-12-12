import { defineConfig } from 'tsup'

export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  target: 'es2020',
  // Framework runtimes, AG Grid and the floating-ui runtime are provided by the
  // consumer (peer/regular deps). The floating-ui Vue binding is intentionally
  // NOT listed in package.json dependencies, so tsup bundles it into the entry.
  external: [
    'vue',
    'ag-grid-community',
    'ag-grid-vue3',
    '@floating-ui/core',
    '@floating-ui/dom',
  ],
  outExtension({ format }) {
    return { js: format === 'cjs' ? '.cjs' : '.js' }
  },
})
