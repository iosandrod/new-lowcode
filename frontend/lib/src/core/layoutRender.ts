import { cloneDeep, omit } from 'lodash'
import { computed, onBeforeMount, onBeforeUnmount, watch } from 'vue'
import type { FormRenderEmits, FormRenderProps, FormSchema } from '@/types'
import { deepParse } from '@/utils'
import { layoutBase } from './layoutBase'

export class layoutRender extends layoutBase {
  readonly props: FormRenderProps
  readonly emits: FormRenderEmits

  readonly schema: any
  readonly formAttrs: any
  readonly context: any

  private _styleElement: HTMLStyleElement | null = null
  private _autoFormId: string = `fm-form-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  private _initSchema: FormSchema = {}
  private _modelValue: any

  constructor(props: FormRenderProps, emits: FormRenderEmits, modelValue?: any) {
    super()
    this.props = props
    this.emits = emits
    this._modelValue = modelValue
    this._initSchema = cloneDeep(props.schema || {})

    this.schema = computed(() => {
      if (this.props.design) {
        return this._schema
      }
      return deepParse(this._schema, this.getContext())
    })

    this.formAttrs = computed(() => {
      const attrs = omit(this.schema.value, [
        'model',
        'items',
        'initialValues',
        'colon',
        'onFieldChange',
        'onChange',
        'submitBtn',
        'resetBtn'
      ])
      return attrs
    })

    this.context = computed(() => {
      return {
        ...this.props.schemaContext,
        $values: this._values,
        $selectData: this._selectData,
        $instance: this.getInstance()
      }
    })

    this.init()
  }

  protected init(): void {
    this._schema = cloneDeep(this.props.schema || {})

    watch(
      () => this.props.schema,
      (newSchema) => {
        this._schema = cloneDeep(newSchema || {})
      }
    )

    if (this._modelValue) {
      watch(
        () => this._modelValue.modelValue,
        (val) => {
          if (val) {
            this._values = Object.assign({}, this._values, val)
          }
        },
        { immediate: true, deep: true }
      )

      watch(
        () => this._values,
        (val) => {
          if (this._modelValue && this._modelValue.modelValue !== val) {
            this._modelValue.modelValue = cloneDeep(val)
          }
        },
        { deep: true }
      )
    }

    onBeforeMount(() => {
      if (!this.props.design && this._schema.initialValues) {
        const values = cloneDeep(this._schema.initialValues)
        this.setValues({ ...values, ...this._values })
      }
    })

    onBeforeUnmount(() => {
      if (this._styleElement && this._styleElement.parentNode) {
        this._styleElement.parentNode.removeChild(this._styleElement)
      }
    })

    watch(
      () => this.schema.value?.styleBlock,
      (styleBlock) => {
        this.injectStyle(styleBlock)
      },
      { immediate: true }
    )
  }

  protected trigger(event: string, ...args: any[]): void {
    ; (this.emits as any)(event, ...args)
    const schemaEventName = `on${event[0].toUpperCase()}${event.slice(1)}`
    const handler = (this._schema as any)[schemaEventName]
    handler?.(...args)
  }

  protected getInstance(): any {
    return this.getInstanceAPI()
  }

  getInstanceAPI(): any {
    return {
      getSchema: () => this.getSchema(),
      getSchemaContext: () => this.props.schemaContext,
      getDesign: () => this.props.design,
      getRead: () => this.props.read,
      getSelectData: () => this.getSelectData(),
      getContext: () => this.getContext(),
      getValues: () => this.getValues(),
      setValues: (values: Record<string, any>) => this.setValues(values),
      getFieldValue: (path: string) => this.getFieldValue(path),
      setFieldValue: (path: string, value: any) => this.setFieldValue(path, value),
      updateSelectData: (key: string, value: any) => this.updateSelectData(key, value),
      setFieldAttr: (name: string, path: string, value: any) =>
        this.setFieldAttr(name, path, value),
      validate: () => this.validate(),
      resetFields: (names?: string[]) => this.resetFields(names),
      submit: () => this.submit()
    }
  }

  get formId(): string {
    return this._schema.formId || this.props.schema?.formId || this._autoFormId
  }

  parseSchema(schema: any): any {
    return deepParse(cloneDeep(schema), this.getContext())
  }

  resetSchema(): void {
    this.setSchema(cloneDeep(this._initSchema))
  }

  private injectStyle(styleBlock: string | undefined): void {
    if (this._styleElement && this._styleElement.parentNode) {
      this._styleElement.parentNode.removeChild(this._styleElement)
      this._styleElement = null
    }

    if (styleBlock) {
      this._styleElement = document.createElement('style')
      this._styleElement.setAttribute('data-form-style', this.formId)
      const cssText = `[data-form-id="${this.formId}"] {\n${styleBlock}\n}`
      this._styleElement.textContent = cssText
      document.head.appendChild(this._styleElement)
    }
  }
}
