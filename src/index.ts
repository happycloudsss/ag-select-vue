import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
  Teleport,
  type PropType,
  type VNodeChild,
} from 'vue'
import { AgGridVue } from 'ag-grid-vue3'
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community'
import type {
  ColDef,
  GetRowIdParams,
  GridApi,
  GridReadyEvent,
  RowClassParams,
  RowClickedEvent,
  RowSelectionOptions,
  SelectionChangedEvent,
} from 'ag-grid-community'

// AG Grid v33+ is modular: register the community modules so the features this
// component relies on (row selection, row styling, client-side row model, …)
// are always available.
ModuleRegistry.registerModules([AllCommunityModule])
import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useFloating,
  type FloatingElement,
} from '@floating-ui/vue'
import { agSelectGridTheme } from './theme'
import { applySearch } from './keyword'
import {
  allowedSelectionKeys,
  getRowKey,
  getRowLabel,
  keysToValue,
  sameKeySet,
  toggleKey,
  toggleVisibleKeys,
  valueToKeys,
  type Row,
  type RowKeySelector,
  type SelectValue,
} from './selection'

export { containsKeyword, filterRows, applySearch } from './keyword'
export { agSelectGridTheme }
export {
  allowedSelectionKeys,
  getRowKey,
  getRowLabel,
  keysToValue,
  normalizeKeys,
  sameKeySet,
  toggleKey,
  toggleVisibleKeys,
  valueToKeys,
} from './selection'
export type { Row, RowKeySelector, SelectValue }

/** Value prop type: row keys ('key' contract) or full rows ('row' contract). */
export type AgSelectValue = SelectValue

const defaultColumnDefs: ColDef[] = [
  { field: 'id', headerName: 'ID', width: 90 },
  { field: 'label', headerName: 'Label', flex: 1 },
]

const defaultRowData: Row[] = [
  { id: '1', label: 'Alpha' },
  { id: '2', label: 'Beta' },
  { id: '3', label: 'Gamma' },
]

const CHIP_LINE = 26 // chip height (22) + gap (4)

// Selection event sources that represent real user interaction with the grid's
// checkboxes. Model churn (filtering, data reload) must never overwrite state.
const USER_SELECTION_SOURCES = new Set([
  'checkboxSelected',
  'uiSelectAll',
  'uiSelectAllFiltered',
  'uiSelectAllCurrentPage',
  'keyboardSelectAll',
  'spaceKey',
])

/**
 * Popover grid selector: trigger + Floating UI popover hosting AG Grid.
 * Supports single/multi selection, search, lazy loading, chips and a
 * select-all footer with selected/total counts.
 */
export const AgSelect = defineComponent({
  name: 'AgSelect',
  props: {
    // ---- data ----
    rowData: { type: Array as PropType<Row[]>, default: undefined },
    columnDefs: { type: Array as PropType<ColDef[]>, default: undefined },
    /** Simple value-list mode: plain values (or { label, value }) without column setup. */
    options: {
      type: Array as PropType<Array<string | number | { label: string; value: string | number }>>,
      default: undefined,
    },
    /** Lazy data source: rows load on open and re-load on search (server-side filtering). */
    loadOptions: {
      type: Function as PropType<(keyword: string) => Promise<Row[]>>,
      default: undefined,
    },
    /** Lazy search strategy: 'server' (default) re-queries `loadOptions` on search;
     *  'local' loads once per open and filters the loaded rows locally. */
    searchMode: { type: String as PropType<'server' | 'local'>, default: 'server' },
    /** Custom row matcher for local search (any data mode, and lazy 'local' mode).
     *  Receives the raw keyword; empty keywords skip matching entirely. */
    searchFilter: {
      type: Function as PropType<(row: Row, keyword: string) => boolean>,
      default: undefined,
    },
    /** Disable specific rows: not selectable, skipped by select-all. A row that is
     *  already selected stays selected (and can be deselected) even if disabled. */
    isRowDisabled: {
      type: Function as PropType<(row: Row) => boolean>,
      default: undefined,
    },
    /** Row identity: a field name (default `'id'`) or a key function for composite keys. */
    rowKey: {
      type: [String, Function] as PropType<RowKeySelector>,
      default: 'id',
    },
    /** Field rendered in the trigger / chips. Default: label → name → id. */
    labelField: { type: String, default: undefined },
    /** Custom display for a selected row in the trigger / chips (overrides `labelField`).
     *  The `label` scoped slot (`#label="{ row }"`) takes precedence when provided. */
    renderLabel: {
      type: Function as PropType<(row: Row) => VNodeChild>,
      default: undefined,
    },

    // ---- selection ----
    /** Multi-select mode: checkboxes, select-all, counts, chips. */
    multiple: { type: Boolean, default: false },
    /** Value contract: 'key' (default) binds row keys, 'row' binds full row objects. */
    valueType: { type: String as PropType<'key' | 'row'>, default: 'key' },
    /** Controlled selected value(s): keys or rows depending on `valueType`. */
    modelValue: {
      type: [String, Array, Object] as PropType<AgSelectValue>,
      default: undefined,
    },
    /** Uncontrolled initial selected value(s): keys or rows depending on `valueType`. */
    defaultValue: {
      type: [String, Array, Object] as PropType<AgSelectValue>,
      default: undefined,
    },
    /** Show a clear button when something is selected. */
    clearable: { type: Boolean, default: true },

    // ---- trigger / layout ----
    /** Component width: number (px) or any CSS width ('50%', '100%', 'auto', …). */
    width: { type: [Number, String] as PropType<number | string>, default: undefined },
    /** Full-width block layout. */
    block: { type: Boolean, default: false },
    placeholder: { type: String, default: 'Select…' },
    disabled: { type: Boolean, default: false },
    /** Max rows the chip area may grow to before scrolling. */
    maxRows: { type: Number, default: 3 },

    // ---- popover ----
    /** Popover width: 'match' (default, equal to the trigger) or a number (px). */
    panelWidth: { type: [Number, String] as PropType<number | 'match'>, default: 'match' },
    /** Popover grid area height in px, or 'auto'. */
    panelHeight: { type: [Number, String] as PropType<number | 'auto'>, default: 280 },
    /** Show the grid header. Default: true (false in options mode). */
    showHeader: { type: Boolean, default: undefined },
    /** Show the search box inside the popover. */
    showSearch: { type: Boolean, default: true },
    /** Show the footer select-all checkbox (multiple mode). */
    showSelectAll: { type: Boolean, default: true },
    /** Show selected/total counts in the popover footer (multiple mode). */
    showCount: { type: Boolean, default: true },
    emptyText: { type: String, default: 'No results' },
    loadingText: { type: String, default: 'Loading…' },
    /** Search input placeholder inside the popover. */
    searchPlaceholder: { type: String, default: 'Search…' },
    /** Footer select-all checkbox label (multiple mode). */
    selectAllText: { type: String, default: 'Select all' },
    /** Footer counts template with {selected} and {total} placeholders (multiple mode). */
    countText: { type: String, default: '{selected} selected / {total} total' },
    className: { type: String, default: '' },
  },
  emits: {
    'update:modelValue': (value: AgSelectValue) =>
      value === null || typeof value === 'string' || typeof value === 'object',
    change: (value: AgSelectValue, rows: Row[]) =>
      (value === null || typeof value === 'string' || typeof value === 'object') &&
      Array.isArray(rows),
  },
  setup(props, { emit, slots }) {
    // ---- rows ----
    const isOptionsMode = computed(() => props.options != null)
    const showHeaderResolved = computed(() => props.showHeader ?? !isOptionsMode.value)

    const optionRows = computed<Row[]>(() =>
      (props.options ?? []).map((o) =>
        typeof o === 'object' && o !== null
          ? { id: String(o.value), label: String(o.label) }
          : { id: String(o), label: String(o) },
      ),
    )
    const columns = computed<ColDef[]>(() =>
      props.columnDefs ??
      (isOptionsMode.value ? [{ field: 'label', headerName: 'Label', flex: 1 }] : defaultColumnDefs),
    )

    const loadedRows = ref<Row[] | null>(null)
    const loading = ref(false)
    let requestId = 0
    const rows = computed<Row[]>(() =>
      props.loadOptions
        ? (loadedRows.value ?? [])
        : isOptionsMode.value
          ? optionRows.value
          : (props.rowData ?? defaultRowData),
    )

    const load = async (kw: string) => {
      if (!props.loadOptions) return
      const id = ++requestId
      loading.value = true
      try {
        const result = await props.loadOptions(kw)
        if (id === requestId) loadedRows.value = result
      } finally {
        if (id === requestId) loading.value = false
      }
    }

    // ---- search ----
    const search = ref('')
    const debouncedSearch = ref('')
    let debounceTimer: ReturnType<typeof setTimeout> | undefined
    watch(search, (v) => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => (debouncedSearch.value = v), 250)
    })

    // ---- open state ----
    const open = ref(false)
    const searchInputRef = ref<HTMLInputElement | null>(null)

    const handleOpenChange = (next: boolean) => {
      if (props.disabled && next) return
      open.value = next
      if (next) {
        // preventScroll: the popover may not be positioned yet on first open;
        // focusing must never yank the page scroll.
        nextTick(() => searchInputRef.value?.focus({ preventScroll: true }))
      } else {
        search.value = ''
        debouncedSearch.value = ''
      }
    }

    // lazy + local: load the full set once per open; search filters locally afterwards
    watch([open, () => props.searchMode], ([o, mode]) => {
      if (o && props.loadOptions && mode === 'local') void load('')
    })

    // lazy + server (default): re-query on every open and on (debounced) search changes
    watch([open, debouncedSearch], ([o, kw]) => {
      if (o && props.loadOptions && props.searchMode === 'server') void load(kw)
    })

    const visibleRows = computed<Row[]>(() =>
      props.loadOptions && props.searchMode === 'server'
        ? rows.value
        : applySearch(rows.value, debouncedSearch.value, props.searchFilter),
    )

    // ---- selection ----
    const isControlled = computed(() => props.modelValue !== undefined)
    const uncontrolledKeys = ref<string[]>(
      valueToKeys(props.defaultValue, props.valueType, props.rowKey),
    )
    const selectedKeys = computed<string[]>(() =>
      isControlled.value
        ? valueToKeys(props.modelValue, props.valueType, props.rowKey)
        : uncontrolledKeys.value,
    )

    // Remember every row object we have seen so 'row' contract values survive
    // client filtering and lazy reloads where rows leave the current data set.
    const rowCache = new Map<string, Row>()
    watchEffect(() => {
      for (const r of rows.value) rowCache.set(getRowKey(r, props.rowKey), r)
      if (props.valueType === 'row') {
        for (const src of [props.modelValue, props.defaultValue]) {
          for (const r of src == null ? [] : Array.isArray(src) ? src : [src]) {
            rowCache.set(getRowKey(r as Row, props.rowKey), r as Row)
          }
        }
      }
    })

    const resolveRow = (k: string) =>
      rowCache.get(k) ?? rows.value.find((r) => getRowKey(r, props.rowKey) === k)

    const isDisabledRow = (row: Row | undefined) =>
      row != null && (props.isRowDisabled?.(row) ?? false)

    const emitChange = (keys: string[]) => {
      if (!isControlled.value) uncontrolledKeys.value = keys
      const selectedRows = keys.map(resolveRow).filter((r): r is Row => r != null)
      const value = keysToValue(keys, resolveRow, props.valueType, props.multiple)
      emit('update:modelValue', value)
      emit('change', value, selectedRows)
    }

    // ---- floating ----
    const referenceEl = ref<HTMLElement | null>(null)
    const floatingEl = ref<FloatingElement | null>(null)
    const { floatingStyles } = useFloating(referenceEl, floatingEl, {
      open: () => open.value,
      placement: 'bottom-start',
      middleware: [
        offset(6),
        flip(),
        shift({ padding: 8 }),
        size({
          apply({ rects, elements }) {
            if (props.panelWidth === 'match') {
              Object.assign(elements.floating.style, {
                width: `${Math.max(rects.reference.width, 220)}px`,
              })
            }
          },
        }),
      ],
      whileElementsMounted: autoUpdate,
    })

    // dismiss on outside pointer press or Escape (@floating-ui/vue ships positioning only)
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (referenceEl.value?.contains(target) || floatingEl.value?.contains(target)) return
      handleOpenChange(false)
    }
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open.value) handleOpenChange(false)
    }
    onMounted(() => {
      document.addEventListener('pointerdown', onPointerDown, true)
      document.addEventListener('keydown', onDocumentKeyDown)
    })
    onBeforeUnmount(() => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onDocumentKeyDown)
      clearTimeout(debounceTimer)
    })

    // ---- grid sync (state is the source of truth) ----
    const apiRef = ref<GridApi | null>(null)

    const syncSelection = () => {
      if (!open.value) return // the grid unmounts with the popover; state is the source of truth
      const api = apiRef.value
      if (!api || api.isDestroyed()) return
      const gridKeys = api.getSelectedNodes().map((n) => getRowKey(n.data as Row, props.rowKey))
      if (sameKeySet(gridKeys, selectedKeys.value)) return
      const want = new Set(selectedKeys.value)
      api.forEachNode((n) =>
        n.setSelected(want.has(getRowKey(n.data as Row, props.rowKey)), false, 'api'),
      )
    }
    watch([selectedKeys, rows, open], syncSelection, { flush: 'post' })

    const handleSelectionChanged = (e: SelectionChangedEvent) => {
      if (!USER_SELECTION_SOURCES.has(e.source)) return
      const api = apiRef.value
      if (!api || api.isDestroyed()) return
      const keys = api.getSelectedNodes().map((n) => getRowKey(n.data as Row, props.rowKey))
      const allowed = allowedSelectionKeys(keys, selectedKeys.value, (k) =>
        isDisabledRow(resolveRow(k)),
      )
      if (sameKeySet(allowed, selectedKeys.value)) {
        if (!sameKeySet(allowed, keys)) syncSelection() // grid drift (e.g. a disabled row was checked) — snap back
        return
      }
      emitChange(allowed)
    }

    const handleRowClicked = (e: RowClickedEvent) => {
      const row = e.data as Row
      const key = getRowKey(row, props.rowKey)
      // disabled rows can only be deselected, never re-selected
      if (isDisabledRow(row) && !selectedKeys.value.includes(key)) return
      if (props.multiple) {
        emitChange(toggleKey(selectedKeys.value, key, true))
      } else {
        emitChange([key])
        handleOpenChange(false)
      }
    }

    // ---- derived selection UI ----
    const selectableVisibleKeys = computed(() =>
      visibleRows.value.filter((r) => !isDisabledRow(r)).map((r) => getRowKey(r, props.rowKey)),
    )
    const allVisibleSelected = computed(
      () =>
        selectableVisibleKeys.value.length > 0 &&
        selectableVisibleKeys.value.every((k) => selectedKeys.value.includes(k)),
    )
    // trigger / chips display: label slot first, then renderLabel, then labelField text
    const displayLabel = (row: Row): VNodeChild =>
      slots.label?.({ row }) ?? props.renderLabel?.(row) ?? getRowLabel(row, props.labelField)

    const singleLabel = computed(() => {
      const row = selectedKeys.value[0] != null ? resolveRow(selectedKeys.value[0]) : undefined
      return row ? displayLabel(row) : (selectedKeys.value[0] ?? '')
    })
    const rowSelection = computed<RowSelectionOptions>(() => ({
      isRowSelectable: (params) => {
        const row = params.data as Row
        return !isDisabledRow(row) || selectedKeys.value.includes(getRowKey(row, props.rowKey))
      },
      ...(props.multiple
        ? {
            mode: 'multiRow',
            checkboxes: true,
            headerCheckbox: showHeaderResolved.value,
            enableClickSelection: false,
            selectAll: 'filtered',
          }
        : { mode: 'singleRow', checkboxes: false, enableClickSelection: false }),
    }))

    const onTriggerKeyDown = (e: KeyboardEvent) => {
      if (props.disabled) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleOpenChange(!open.value)
      } else if (e.key === 'Escape' && open.value) {
        e.stopPropagation()
        handleOpenChange(false)
      }
    }

    const rootStyle = computed(() => ({
      width: typeof props.width === 'number' ? `${props.width}px` : props.width,
    }))
    const floatingStyle = computed(() => ({
      ...floatingStyles.value,
      ...(typeof props.panelWidth === 'number' ? { width: `${props.panelWidth}px` } : null),
    }))
    const bodyStyle = computed(() =>
      props.panelHeight === 'auto' ? undefined : { height: `${props.panelHeight}px` },
    )

    return () =>
      h(
        'div',
        {
          class: [
            'ag-select-root',
            props.block ? 'ag-select-root--block' : null,
            props.disabled ? 'ag-select-root--disabled' : null,
            props.className,
          ].filter(Boolean),
          style: rootStyle.value,
        },
        [
          // trigger (combobox)
          h(
            'div',
            {
              ref: referenceEl,
              class: 'ag-select-trigger',
              role: 'combobox',
              tabindex: props.disabled ? -1 : 0,
              'aria-haspopup': 'dialog',
              'aria-expanded': open.value,
              'aria-disabled': props.disabled || undefined,
              onClick: () => handleOpenChange(!open.value),
              onKeydown: onTriggerKeyDown,
            },
            [
              h('div', { class: 'ag-select-trigger-text' }, [
                props.multiple
                  ? selectedKeys.value.length > 0
                    ? h(
                        'div',
                        {
                          class: 'ag-select-chips',
                          style: { maxHeight: `${props.maxRows * CHIP_LINE + 4}px` },
                        },
                        selectedKeys.value.map((k) => {
                          const row = resolveRow(k)
                          const plain = row ? getRowLabel(row, props.labelField) : k
                          return h(
                            'span',
                            {
                              class:
                                row && isDisabledRow(row)
                                  ? 'ag-select-chip ag-select-chip--disabled'
                                  : 'ag-select-chip',
                              key: k,
                            },
                            [
                            h('span', { class: 'ag-select-chip-label' }, [row ? displayLabel(row) : k]),
                            h(
                              'button',
                              {
                                type: 'button',
                                class: 'ag-select-chip-remove',
                                'aria-label': `Remove ${plain}`,
                                onClick: (e: MouseEvent) => {
                                  e.stopPropagation()
                                  emitChange(toggleKey(selectedKeys.value, k, true))
                                },
                              },
                              '×',
                            ),
                          ])
                        }),
                      )
                    : h('span', { class: 'ag-select-placeholder' }, props.placeholder)
                  : selectedKeys.value.length > 0
                    ? h('span', { class: 'ag-select-value' }, [singleLabel.value])
                    : h('span', { class: 'ag-select-placeholder' }, props.placeholder),
              ]),
              props.clearable && selectedKeys.value.length > 0
                ? h(
                    'span',
                    {
                      class: 'ag-select-clear',
                      role: 'button',
                      'aria-label': 'Clear selection',
                      onClick: (e: MouseEvent) => {
                        e.stopPropagation()
                        emitChange([])
                      },
                    },
                    '×',
                  )
                : null,
              h('span', { class: 'ag-select-arrow' }, '▾'),
            ],
          ),

          // popover
          open.value
            ? h(Teleport, { to: 'body' }, [
                h(
                  'div',
                  {
                    ref: floatingEl,
                    class: 'ag-select-popover',
                    style: floatingStyle.value,
                  },
                  [
                    props.showSearch
                      ? h('div', { class: 'ag-select-panel-search' }, [
                          h('input', {
                            ref: searchInputRef,
                            type: 'text',
                            value: search.value,
                            placeholder: props.searchPlaceholder,
                            onInput: (e: Event) =>
                              (search.value = (e.target as HTMLInputElement).value),
                          }),
                        ])
                      : null,
                    h(
                      'div',
                      {
                        class: showHeaderResolved.value
                          ? 'ag-select-panel-body'
                          : 'ag-select-panel-body ag-select-panel-body--no-header',
                        style: bodyStyle.value,
                      },
                      [
                      loading.value
                        ? h('div', { class: 'ag-select-loading' }, [
                            h('span', { class: 'ag-select-spinner' }),
                            props.loadingText,
                          ])
                        : null,
                      !loading.value && visibleRows.value.length === 0
                        ? h('div', { class: 'ag-select-empty' }, props.emptyText)
                        : null,
                      h('div', { class: 'ag-select-grid' }, [
                        h(AgGridVue, {
                          rowData: visibleRows.value,
                          columnDefs: columns.value,
                          theme: agSelectGridTheme,
                          domLayout: 'normal',
                          headerHeight: showHeaderResolved.value ? undefined : 0,
                          getRowId: (params: GetRowIdParams) =>
                            getRowKey(params.data as Row, props.rowKey),
                          rowSelection: rowSelection.value,
                          onSelectionChanged: handleSelectionChanged,
                          onModelUpdated: syncSelection,
                          onRowClicked: handleRowClicked,
                          getRowClass: (params: RowClassParams) => {
                            const row = params.data as Row
                            const classes: string[] = []
                            if (selectedKeys.value.includes(getRowKey(row, props.rowKey)))
                              classes.push('ag-select-row-selected')
                            if (isDisabledRow(row)) classes.push('ag-select-row-disabled')
                            return classes.length ? classes : undefined
                          },
                          onGridReady: (params: GridReadyEvent) => {
                            apiRef.value = params.api
                            syncSelection()
                          },
                        }),
                      ]),
                    ]),
                    props.multiple && (props.showSelectAll || props.showCount)
                      ? h('div', { class: 'ag-select-panel-footer' }, [
                          props.showSelectAll
                            ? h('label', { class: 'ag-select-select-all' }, [
                                h('input', {
                                  type: 'checkbox',
                                  checked: allVisibleSelected.value,
                                  onChange: () =>
                                    emitChange(
                                      toggleVisibleKeys(selectedKeys.value, selectableVisibleKeys.value),
                                    ),
                                }),
                                ` ${props.selectAllText}`,
                              ])
                            : null,
                          props.showCount
                            ? h(
                                'span',
                                { class: 'ag-select-counts' },
                                props.countText
                                  .replace('{selected}', String(selectedKeys.value.length))
                                  .replace('{total}', String(rows.value.length)),
                              )
                            : null,
                        ])
                      : null,
                  ],
                ),
              ])
            : null,
        ],
      )
  },
})

export default AgSelect
