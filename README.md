# ag-select-vue

Powerful popover grid selector built on [AG Grid](https://www.ag-grid.com/) + [Floating UI](https://floating-ui.com/), for Vue 3.

![ag-select-vue demo](docs/screenshot.png)

> Sibling package for React: [`ag-select-react`](https://github.com/happycloudsss/ag-select-react).

## Install

Not on npm yet — install straight from GitHub (the package builds itself on install):

```bash
npm install github:happycloudsss/ag-select-vue ag-grid-community ag-grid-vue3 vue
# or pin a release:
# npm install github:happycloudsss/ag-select-vue#v0.1.0
```

> The npm name `ag-select-vue` is reserved; a registry release may follow later.

## Usage

```vue
<script setup lang="ts">
import { AgSelect } from 'ag-select-vue'
import 'ag-select-vue/style.css'

const selected = defineModel<string[]>()
</script>

<template>
  <!-- simple value dropdown (no header, no column setup) -->
  <AgSelect :options="['React', 'Vue', 'Svelte']" />

  <!-- table dropdown with multi-select, select-all and counts -->
  <AgSelect
    :row-data="rows"
    :column-defs="columns"
    multiple
    v-model="selected"
  />

  <!-- lazy loading: rows load on open, search hits the server -->
  <AgSelect :load-options="fetchUsers" multiple />
</template>
```

## Features

- **Single or multi** selection over an AG Grid table (or a plain value list via `options`)
- **Popover width** matches the trigger by default, configurable separately
- **Search box** inside the popover (client-side filtering, or server-side via `loadOptions`)
- **Lazy loading** — data loads when the popover opens, with a loading spinner;
  `search-mode="local"` loads once per open and filters search locally
- **Select all** + selected/total **counts** in the popover footer (multi mode)
- **Chips** for selected values: grow with content up to `maxRows`, individually removable
- **Custom selected display** — the `label` scoped slot (or `renderLabel` prop) renders rich
  trigger/chips content from complex rows
- **Clear button** on the trigger
- **Fully localizable** — every visible string is a prop (`searchPlaceholder`, `selectAllText`,
  `countText`, `emptyText`, `loadingText`)
- Controlled (`modelValue`) or uncontrolled (`defaultValue`) selection

## Props

| Prop           | Type                                            | Default          | Description                                            |
| -------------- | ----------------------------------------------- | ---------------- | ------------------------------------------------------ |
| `rowData`      | `Row[]`                                         | sample rows      | Rows rendered in the popover grid                      |
| `columnDefs`   | `ColDef[]`                                      | id + label       | AG Grid column definitions                             |
| `options`      | `Array<string \| number \| {label, value}>`     | —                | Simple value-list mode (derives rows, hides header)    |
| `loadOptions`  | `(keyword: string) => Promise<Row[]>`           | —                | Lazy data source; loads on open and on search          |
| `searchMode`   | `'server' \| 'local'`                           | `'server'`       | Lazy search: re-query `loadOptions`, or load once then filter locally |
| `searchFilter` | `(row: Row, keyword: string) => boolean`        | —                | Custom row matcher for local search (search specific fields, pinyin, …) |
| `isRowDisabled`| `(row: Row) => boolean`                         | —                | Disable specific rows: not selectable, skipped by select-all |
| `rowKey`       | `string \| ((row: Row) => string)`              | `'id'`           | Row identity: field name, or key function for composite keys |
| `labelField`   | `string`                                        | label→name→id    | Field rendered in the trigger and chips                |
| `renderLabel`  | `(row: Row) => VNodeChild`                      | —                | Custom rich display for selected rows (trigger/chips)  |
| `multiple`     | `boolean`                                       | `false`          | Multi-select: checkboxes, select-all, counts, chips    |
| `valueType`    | `'key' \| 'row'`                                | `'key'`          | Value contract: row keys or full row objects           |
| `modelValue`   | `string \| string[] \| Row \| Row[] \| null`    | —                | Controlled selected value(s) (`v-model`)               |
| `defaultValue` | `string \| string[] \| Row \| Row[] \| null`    | —                | Uncontrolled initial selected value(s)                 |
| `change`       | `(value, selectedRows: Row[]) => void`          | —                | Emits with the new value(s) and full selected rows     |
| `clearable`    | `boolean`                                       | `true`           | Clear button on the trigger when something is selected |
| `width`        | `number \| string`                              | —                | Trigger width: px number or any CSS width (`'50%'` …)  |
| `block`        | `boolean`                                       | `false`          | Full-width block layout                                |
| `placeholder`  | `string`                                        | `'Select…'`      | Trigger text while nothing is selected                 |
| `disabled`     | `boolean`                                       | `false`          | Disabled state                                         |
| `maxRows`      | `number`                                        | `3`              | Max rows the chip area grows to before scrolling       |
| `panelWidth`   | `number \| 'match'`                             | `'match'`        | Popover width: equal to trigger, or fixed px           |
| `panelHeight`  | `number \| 'auto'`                              | `280`            | Popover grid area height (px)                          |
| `showHeader`   | `boolean`                                       | `true`¹          | Show the grid header (table) or hide it (simple list)  |
| `showSearch`   | `boolean`                                       | `true`           | Search box inside the popover                          |
| `showSelectAll`| `boolean`                                       | `true`           | Footer select-all checkbox (multiple mode)             |
| `showCount`    | `boolean`                                       | `true`           | Footer `N selected / M total` (multiple mode)          |
| `emptyText`    | `string`                                        | `'No results'`   | Empty state text                                       |
| `loadingText`  | `string`                                        | `'Loading…'`     | Loading overlay text                                   |
| `searchPlaceholder` | `string`                                 | `'Search…'`      | Search input placeholder                               |
| `selectAllText`| `string`                                        | `'Select all'`   | Footer select-all label                                |
| `countText`    | `string`                                        | `'{selected} selected / {total} total'` | Counts template (`{selected}`/`{total}`)  |
| `className`    | `string`                                        | —                | Extra class on the root element                        |

¹ Default `false` when `options` is used.

Helpers re-exported from the package root: `containsKeyword`, `filterRows`, `getRowKey`,
`getRowLabel`, `toggleKey`, `toggleVisibleKeys`, `sameKeySet`, `normalizeKeys`,
`valueToKeys`, `keysToValue`, `agSelectGridTheme`.

## Slots

| Slot    | Scope     | Description                                                                    |
| ------- | --------- | ------------------------------------------------------------------------------ |
| `label` | `{ row }` | Custom display of a selected row in the trigger / chips. Wins over `renderLabel`. |

```vue
<AgSelect :row-data="rows" multiple>
  <template #label="{ row }">
    <b>{{ row.label }}</b> <small>#{{ row.id }}</small>
  </template>
</AgSelect>
```

## Value contracts (`valueType`)

- **`'key'`** (default): the value is the row key (`rowKey` field, default `'id'`, stringified).
  Single select → `string | null`, multiple → `string[]`. Lightweight and serializable.
- **`'row'`**: the value is the full row object.
  Single select → `Row | null`, multiple → `Row[]`. Rows are remembered internally, so values
  stay intact even when selected rows leave the current data set (search filtering, lazy reloads).

Both contracts always resolve selected rows through the `change` event's second argument
(`selectedRows: Row[]`). `getRowKey`/`keysToValue`/`valueToKeys` are exported for conversions.

## Composite keys

When a single field does not identify a row, pass a key function to `rowKey`:

```vue
<AgSelect :row-data="orders" :row-key="(row) => `${row.tenantId}:${row.orderNo}`" />
```

Keys flow consistently through values, row caching and selection. Avoid relying on the
JSON-snapshot fallback (it is field-order sensitive and unstable across data changes).

## Theming

The stylesheet exposes CSS variables: `--ag-select-border`, `--ag-select-bg`,
`--ag-select-text`, `--ag-select-accent`, `--ag-select-chip-bg`, `--ag-select-chip-text`,
`--ag-select-selected-bg`, `--ag-select-panel-bg`, `--ag-select-placeholder`, `--ag-select-arrow`.

## Development

```bash
pnpm install   # also builds dist/ via prepare
pnpm build     # tsup -> dist/
pnpm test      # vitest
pnpm typecheck
pnpm lint

cd example && pnpm dev   # feature playground
```

## License

MIT
