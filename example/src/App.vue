<script setup lang="ts">
import { AgSelect } from 'ag-select-vue'
import 'ag-select-vue/style.css'

const rowData = [
  { id: '1', label: 'Alpha', group: 'A' },
  { id: '2', label: 'Beta', group: 'B' },
  { id: '3', label: 'Gamma', group: 'A' },
  { id: '4', label: 'Delta', group: 'C' },
]

const columnDefs = [
  { field: 'id', headerName: 'ID', width: 90 },
  { field: 'label', headerName: 'Label', flex: 1 },
  { field: 'group', headerName: 'Group', width: 110 },
]
</script>

<template>
  <main style="padding: 40px; font-family: system-ui, sans-serif">
    <h1>ag-select · Vue playground</h1>
    <AgSelect placeholder="Pick a row…" :row-data="rowData" :column-defs="columnDefs" />
  </main>
</template>
