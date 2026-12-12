import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  Teleport,
  type PropType,
} from 'vue'
import { AgGridVue } from 'ag-grid-vue3'
import type { ColDef } from 'ag-grid-community'
import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
  type FloatingElement,
} from '@floating-ui/vue'
import { agSelectGridTheme } from './theme'

export { containsKeyword } from './keyword'
export { agSelectGridTheme }

const defaultColumnDefs: ColDef[] = [
  { field: 'id', headerName: 'ID', width: 90 },
  { field: 'label', headerName: 'Label', flex: 1 },
]

const defaultRowData = [
  { id: '1', label: 'Alpha' },
  { id: '2', label: 'Beta' },
  { id: '3', label: 'Gamma' },
]

/**
 * Popover grid selector (skeleton): trigger + Floating UI popover hosting AG Grid.
 * The rich selection/search/data-source API lands in the next planning phase.
 */
export const AgSelect = defineComponent({
  name: 'AgSelect',
  props: {
    placeholder: { type: String, default: 'Select…' },
    rowData: { type: Array as PropType<Record<string, unknown>[]>, default: () => defaultRowData },
    columnDefs: { type: Array as PropType<ColDef[]>, default: () => defaultColumnDefs },
    panelWidth: { type: Number, default: 480 },
    panelHeight: { type: Number, default: 280 },
    className: { type: String, default: '' },
  },
  setup(props) {
    const open = ref(false)
    const referenceEl = ref<HTMLElement | null>(null)
    const floatingEl = ref<FloatingElement | null>(null)

    const { floatingStyles } = useFloating(referenceEl, floatingEl, {
      open: () => open.value,
      placement: 'bottom-start',
      middleware: [offset(6), flip(), shift({ padding: 8 })],
      whileElementsMounted: autoUpdate,
    })

    // Dismiss on outside pointer press or Escape (the @floating-ui/vue binding
    // ships positioning only, so interaction behavior lives here).
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (referenceEl.value?.contains(target) || floatingEl.value?.contains(target)) return
      open.value = false
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') open.value = false
    }
    onMounted(() => {
      document.addEventListener('pointerdown', onPointerDown, true)
      document.addEventListener('keydown', onKeyDown)
    })
    onBeforeUnmount(() => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    })

    return () =>
      h('div', { class: ['ag-select-root', props.className] }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ag-select-trigger',
            ref: referenceEl,
            'aria-haspopup': 'listbox',
            'aria-expanded': open.value,
            onClick: () => {
              open.value = !open.value
            },
          },
          [
            h('span', { class: 'ag-select-placeholder' }, props.placeholder),
            h('span', { class: 'ag-select-arrow' }, '▾'),
          ],
        ),
        open.value
          ? h(
              Teleport,
              { to: 'body' },
              () =>
                h(
                  'div',
                  {
                    ref: floatingEl,
                    class: 'ag-select-popover',
                    style: floatingStyles.value,
                  },
                  [
                    h(
                      'div',
                      {
                        class: 'ag-select-grid',
                        style: { width: `${props.panelWidth}px`, height: `${props.panelHeight}px` },
                      },
                      [
                        h(AgGridVue, {
                          rowData: props.rowData,
                          columnDefs: props.columnDefs,
                          theme: agSelectGridTheme,
                        }),
                      ],
                    ),
                  ],
                ),
            )
          : null,
      ])
  },
})

export default AgSelect
