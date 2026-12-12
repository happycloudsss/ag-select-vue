<script setup lang="ts">
import { ref } from 'vue'
import { AgSelect, type Row } from 'ag-select-vue'
import 'ag-select-vue/style.css'

const tableRows: Row[] = [
  { id: '1', label: 'Alpha', group: 'A', qty: 12 },
  { id: '2', label: 'Beta', group: 'B', qty: 5 },
  { id: '3', label: 'Gamma', group: 'A', qty: 23 },
  { id: '4', label: 'Delta', group: 'C', qty: 8 },
  { id: '5', label: 'Epsilon', group: 'B', qty: 17 },
  { id: '6', label: 'Zeta', group: 'C', qty: 2 },
]

const tableColumns = [
  { field: 'id', headerName: 'ID', width: 80 },
  { field: 'label', headerName: 'Name', flex: 1 },
  { field: 'group', headerName: 'Group', width: 100 },
  { field: 'qty', headerName: 'Qty', width: 90 },
]

const allUsers: Row[] = Array.from({ length: 23 }, (_, i) => ({
  id: String(i + 1),
  label: `User ${String(i + 1).padStart(2, '0')}`,
  role: i % 3 === 0 ? 'Admin' : i % 3 === 1 ? 'Editor' : 'Viewer',
}))

// no single id field: dept+code together identify a row
const compositeRows: Row[] = [
  { dept: 'A', code: 'x1', label: 'Alpha (A/x1)' },
  { dept: 'A', code: 'x2', label: 'Alpha (A/x2)' },
  { dept: 'B', code: 'x1', label: 'Beta (B/x1)' },
  { dept: 'B', code: 'x2', label: 'Beta (B/x2)' },
]

/** Mock server: 800ms latency, filters label/role by keyword. */
const loadUsers = (keyword: string): Promise<Row[]> =>
  new Promise((resolve) => {
    setTimeout(() => {
      const kw = keyword.trim().toLowerCase()
      resolve(
        kw
          ? allUsers.filter(
              (u) =>
                String(u.label).toLowerCase().includes(kw) ||
                String(u.role).toLowerCase().includes(kw),
            )
          : allUsers,
      )
    }, 800)
  })

const multiValue = ref<string[]>(['1', '3'])
const rowValue = ref<Row[]>([tableRows[1]])
const compositeValue = ref<string[]>(['A/x1'])
</script>

<template>
  <main style="padding: 40px; font-family: system-ui, sans-serif; color: #101828; background: #fff; min-height: 100vh">
    <h1>ag-select-vue · feature playground</h1>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">1 · Simple value dropdown</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        options mode: no column setup, no grid header, single select, clearable.
      </p>
      <AgSelect
        :options="['React', 'Vue', 'Svelte', 'Solid', 'Angular']"
        placeholder="Pick a framework…"
        :width="260"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">2 · Table dropdown (single)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Header shown, popover width matches the trigger by default.
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        :width="360"
        placeholder="Pick a row…"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">3 · Table dropdown (multiple)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Checkboxes, select-all, selected/total counts, removable chips (max 2 rows), clear button.
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        multiple
        v-model="multiValue"
        :width="420"
        :max-rows="2"
        placeholder="Pick rows…"
      />
      <pre style="margin: 10px 0 0; font-size: 12.5px; color: #475467">value = {{ JSON.stringify(multiValue) }}</pre>
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">4 · Lazy loading + server-side search</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Rows load on open (800ms mock latency) with a loading spinner; search re-queries the server.
      </p>
      <AgSelect
        :load-options="loadUsers"
        :column-defs="[
          { field: 'label', headerName: 'User', flex: 1 },
          { field: 'role', headerName: 'Role', width: 110 },
        ]"
        multiple
        :width="400"
        placeholder="Pick users…"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">5 · Panel &amp; layout control</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Width: percentage CSS value + block layout. Popover: fixed 640px wide, 180px high.
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        width="100%"
        :panel-width="640"
        :panel-height="180"
        placeholder="Full-width trigger, fixed-size panel…"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">6 · Value contract (valueType)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        valueType="row" binds full row objects instead of keys. Default is "key".
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        multiple
        value-type="row"
        v-model="rowValue"
        :width="420"
        placeholder="Pick rows…"
      />
      <pre style="margin: 10px 0 0; font-size: 12.5px; color: #475467">value = {{ JSON.stringify(rowValue) }}</pre>
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">7 · Custom selected display (label slot)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        The #label scoped slot (or the renderLabel prop) customizes trigger/chips text for complex rows.
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        multiple
        :default-value="['2', '4']"
        :width="420"
        placeholder="Pick rows…"
      >
        <template #label="{ row }">
          <span style="font-weight: 600">{{ row.label }}</span>
          <span style="color: #98a2b3"> #{{ row.id }} · {{ row.group }}</span>
        </template>
      </AgSelect>
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">8 · i18n labels</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        All visible texts are props: searchPlaceholder, selectAllText, countText, emptyText, loadingText.
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        multiple
        :default-value="['1', '2', '3']"
        :width="420"
        placeholder="请选择…"
        search-placeholder="搜索关键字…"
        select-all-text="全选"
        count-text="已选 {selected} / 共 {total}"
        loading-text="加载中…"
        empty-text="无匹配结果"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">9 · Lazy loading + local search (searchMode)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        search-mode="local": loads once per open, then typing filters locally — no loading flash.
      </p>
      <AgSelect
        :load-options="loadUsers"
        :column-defs="[
          { field: 'label', headerName: 'User', flex: 1 },
          { field: 'role', headerName: 'Role', width: 110 },
        ]"
        search-mode="local"
        multiple
        :width="400"
        placeholder="Pick users…"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">10 · Custom search filter (searchFilter)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Only the Name column is searched here: try "admin" (no match) vs "user 03".
      </p>
      <AgSelect
        :load-options="loadUsers"
        search-mode="local"
        :search-filter="(row, kw) => String(row.label).toLowerCase().includes(kw.trim().toLowerCase())"
        multiple
        :width="400"
        placeholder="Pick users…"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">11 · Disabled rows (isRowDisabled)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Rows with qty &lt; 10 are disabled: greyed out, not selectable, skipped by select-all.
        Beta is pre-selected while disabled — it stays selected and can still be removed.
      </p>
      <AgSelect
        :row-data="tableRows"
        :column-defs="tableColumns"
        multiple
        :is-row-disabled="(row) => Number(row.qty) < 10"
        :default-value="['2', '5']"
        :width="420"
        placeholder="Pick rows…"
      />
    </section>

    <section style="margin-bottom: 32px">
      <h2 style="margin: 0 0 4px; font-size: 17px">12 · Composite keys (rowKey as function)</h2>
      <p style="margin: 0 0 10px; font-size: 13px; color: #667085">
        Rows are identified by dept+code combined — note "x1" appears under two depts.
        Keys in the value are "A/x1" style, not JSON snapshots.
      </p>
      <AgSelect
        :row-data="compositeRows"
        :column-defs="[
          { field: 'dept', headerName: 'Dept', width: 90 },
          { field: 'code', headerName: 'Code', width: 100 },
          { field: 'label', headerName: 'Label', flex: 1 },
        ]"
        :row-key="(row) => `${row.dept}/${row.code}`"
        multiple
        v-model="compositeValue"
        :width="420"
        placeholder="Pick rows…"
      />
      <pre style="margin: 10px 0 0; font-size: 12.5px; color: #475467">value = {{ JSON.stringify(compositeValue) }}</pre>
    </section>
  </main>
</template>
