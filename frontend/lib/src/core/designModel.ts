import { cloneDeep, debounce, isEqual } from 'lodash'
import { onBeforeMount, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import type { FormDesignProps, FormElement, FormItemType, FormSchema, HistoryRecord } from '@/types'
import { repirJsonSchema } from '@/utils'

export class designModel {
  readonly props: FormDesignProps

  schema: FormSchema = {}
  history: Ref<HistoryRecord[]> = ref([])
  historyIndex: Ref<number> = ref(-1)
  currentKey: Ref<string> = ref('root')
  hoverKey: Ref<string> = ref('')
  fullScreen: Ref<boolean> = ref(false)

  private _initJsonSchema: FormSchema = {}
  private _emits: any = null
  private _modelValue: () => any
  private _setModelValue: ((schema: FormSchema) => void) | null = null

  constructor(
    props: FormDesignProps,
    emits?: any,
    modelValueGetter?: () => any,
    setModelValue?: (schema: FormSchema) => void
  ) {
    this.props = props
    this._emits = emits
    this._modelValue = modelValueGetter || (() => (props as any).modelValue)
    this._setModelValue = setModelValue || null
    this._initJsonSchema = cloneDeep(this._modelValue() || {})
    this.init()
  }

  private init(): void {
    const initialSchema = repirJsonSchema(this._modelValue() || this._initJsonSchema || {})
    this.setSchema(initialSchema)

    if (!isEqual(this.schema, this._initJsonSchema)) {
      this._initJsonSchema = cloneDeep(this.schema)
    }

    watch(
      () => this.fullScreen.value,
      (val) => {
        if (val) {
          document.documentElement?.requestFullscreen?.()
        } else {
          document.exitFullscreen?.()
        }
      }
    )

    onBeforeMount(() => {
      document.addEventListener('fullscreenchange', this._handleFullscreenChange)
    })

    onBeforeUnmount(() => {
      document.removeEventListener('fullscreenchange', this._handleFullscreenChange)
    })
  }

  private _handleFullscreenChange = () => {
    this.fullScreen.value = !!document.fullscreenElement
  }

  getSchema(): FormSchema {
    return this.schema
  }

  setSchema(schema?: FormSchema): void {
    const resolved = repirJsonSchema(schema || this.getSchema())
    this.schema = resolved
    if (this._setModelValue) {
      this._setModelValue(resolved)
    }
    if (this.currentKey.value !== 'root') {
      this.currentKey.value = 'root'
    }
  }

  getCurrentKey(): string {
    return this.currentKey.value
  }

  setCurrentKey(key: string): void {
    this.currentKey.value = key
  }

  getHoverKey(): string {
    return this.hoverKey.value
  }

  setHoverKey(key: string): void {
    this.hoverKey.value = key
  }

  getFullScreen(): boolean {
    return this.fullScreen.value
  }

  handleToggleFullScreen(): void {
    this.fullScreen.value = !this.fullScreen.value
  }

  getHistory(): HistoryRecord[] {
    return this.history.value
  }

  getHistoryIndex(): number {
    return this.historyIndex.value
  }

  setHistoryIndex(index: number): void {
    if (index < -1 || index >= this.getHistory().length) {
      return
    }
    this.historyIndex.value = index
  }

  recordHistory(description = '修改'): void {
    this._debounceRecord(description)
  }

  private _debounceRecord = debounce((description: string) => {
    const currentHistoryIndex = this.getHistoryIndex()
    const currentHistory = this.getHistory()

    if (currentHistoryIndex < currentHistory.length - 1) {
      this.history.value = currentHistory.slice(0, currentHistoryIndex + 1)
    }
    this.history.value.push({
      schema: cloneDeep(this.getSchema()),
      description,
      timestamp: Date.now()
    })
    this.historyIndex.value = this.history.value.length - 1
  }, 700)

  handleHistoryBack(): void {
    if (this.historyIndex.value > -1) {
      this.historyIndex.value--
      const record = this.getHistory()[this.historyIndex.value]
      const newSchema = record ? record.schema : this._initJsonSchema
      this.setSchema(cloneDeep(newSchema))
    }
  }

  handleHistoryForward(): void {
    if (this.historyIndex.value < this.history.value.length - 1) {
      this.historyIndex.value++
      this.setSchema(cloneDeep(this.history.value[this.historyIndex.value].schema))
    }
  }

  getNodeByKey(designKey: string): FormItemType | null {
    const find = (items: FormItemType[]): FormItemType | null => {
      return items.reduce<FormItemType | null>((acc, cur) => {
        if (cur.designKey === designKey) return cur
        if (cur.items) {
          const res = find(cur.items)
          if (res) return res
        }
        return acc
      }, null)
    }
    return find(this.schema.items || [])
  }

  setNodeByKey(designKey: string, node: Partial<FormItemType>): void {
    const target = this.getNodeByKey(designKey)
    if (target) {
      Object.assign(target, node)
    }
  }

  addItem(item: FormItemType): void {
    const schema = this.getSchema()
    const items = [...(schema.items || []), item]
    const newSchema = repirJsonSchema({ ...schema, items })
    this.schema = newSchema
    this.recordHistory(`添加节点-${item.label || item.name}`)
  }

  handleClear(): void {
    this.setSchema({ items: [] })
    this.setCurrentKey('root')
    this.recordHistory('清空表单')
  }

  handleEmit(event: string, ...args: any[]): void {
    this._emits?.(event, ...args)
  }

  getTemplates() {
    return this.props.templates
  }

  getOmitMenus(): string[] {
    return this.props.omitMenus || []
  }

  getInstanceAPI(): any {
    return {
      getSchemaContext: () => this.props.schemaContext || {},
      getTemplates: () => this.getTemplates(),
      getOmitMenus: () => this.getOmitMenus(),
      getCurrentKey: () => this.getCurrentKey(),
      getHoverKey: () => this.getHoverKey(),
      getFullScreen: () => this.getFullScreen(),
      getHistory: () => this.getHistory(),
      getHistoryIndex: () => this.getHistoryIndex(),
      getSchema: () => this.getSchema(),
      setSchema: (schema?: FormSchema) => this.setSchema(schema),
      setCurrentKey: (key: string) => this.setCurrentKey(key),
      setHoverKey: (key: string) => this.setHoverKey(key),
      setHistoryIndex: (index: number) => this.setHistoryIndex(index),
      handleClear: () => this.handleClear(),
      handleEmit: (event: string, ...args: any[]) => this.handleEmit(event, ...args),
      handleHistoryBack: () => this.handleHistoryBack(),
      handleHistoryForward: () => this.handleHistoryForward(),
      handleToggleFullScreen: () => this.handleToggleFullScreen(),
      getNodeByKey: (key: string) => this.getNodeByKey(key),
      setNodeByKey: (key: string, node: Partial<FormItemType>) => this.setNodeByKey(key, node),
      addItem: (item: FormItemType) => this.addItem(item),
      recordHistory: (description?: string) => this.recordHistory(description)
    }
  }
}
