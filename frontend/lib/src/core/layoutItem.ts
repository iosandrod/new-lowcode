import { cloneDeep, isEqual } from 'lodash'
import { computed, inject, watch } from 'vue'
import { $formInstance, $globals } from '@/symbol'
import type { FormItemType, FormSchema } from '@/types'
import { filterExpressions, getDataByPath, parseRules } from '@/utils'
import { layoutBase } from './layoutBase'

export class layoutItem extends layoutBase {
  readonly config: FormItemType
  private _layoutRender: any = null
  private _elements: Record<string, any> = {}

  readonly value: any
  readonly rules: any
  readonly show: any
  readonly when: any
  readonly configComputed: any

  readonly design: boolean = false
  readonly classNames: any[] = []
  readonly schema: FormSchema = {}

  constructor(config: FormItemType) {
    super()
    this.config = config
    this._layoutRender = inject($formInstance, null)

    this.value = computed(() => {
      return this._layoutRender?.getFieldValue?.(this.config.name) ?? this.config.defaultValue
    })

    this.configComputed = computed(() => {
      const data = this._elements[this.config.component]
      if (!data) {
        return {
          modelName: 'modelValue',
          type: undefined,
          render: undefined
        }
      }
      if (!data.modelName) {
        return { ...data, modelName: 'modelValue' }
      }
      return data
    })

    this.rules = computed(() => {
      const { rules = [], required } = this.config
      const hasRequired = rules.some((r: any) => r.type === 'required')
      if (hasRequired) {
        return parseRules(rules, this.config.name)
      }
      if (required) {
        const defaultRule: any = {
          type: 'required',
          message: '该字段是必填字段',
          trigger: 'blur'
        }
        return parseRules([defaultRule, ...rules], this.config.name)
      }
      return parseRules(rules, this.config.name)
    })

    this.show = computed(() => {
      const show = this.config.show
      if (show === undefined || show === null) return true
      if (typeof show === 'boolean') return show
      if (typeof show === 'string') {
        const ctx = this._layoutRender?.getContext?.() || {}
        return !!this._parseExpr(show, ctx)
      }
      return true
    })

    this.when = computed(() => {
      const when = this.config.when
      if (when === undefined || when === null) return true
      if (typeof when === 'boolean') return when
      if (typeof when === 'string') {
        const ctx = this._layoutRender?.getContext?.() || {}
        return !!this._parseExpr(when, ctx)
      }
      return true
    })

    this.init()
  }

  protected init(): void {
    const globals = inject($globals, null)
    this._elements = globals?.elements || {}

    Object.defineProperty(this, 'design', {
      get() {
        return this._layoutRender?.getDesign?.() ?? false
      },
      enumerable: true
    })

    Object.defineProperty(this, 'schema', {
      get() {
        return this._layoutRender?.getSchema?.() || {}
      },
      enumerable: true
    })

    Object.defineProperty(this, 'classNames', {
      get() {
        const config = this.configComputed?.value
        return [
          'form-render-form-item',
          this.config.class,
          `${config?.component}-${this.config.name}`,
          { 'hide-label': this.config.labelWidth === 0 || !this.config.label },
          this.config.labelAlign && `label-align-${this.config.labelAlign}`
        ]
      },
      enumerable: true
    })

    watch(
      () => this.value.value,
      (newVal, oldVal) => {
        if (isEqual(newVal, oldVal)) return
        this.handleLinkage(newVal)
      }
    )
  }

  protected trigger(): void {}

  protected getInstance(): any {
    return null
  }

  setValue(val: any): void {
    this._layoutRender?.setFieldValue?.(this.config.name, val)
  }

  getRenderComponent(): any {
    const element = this._elements[this.config.component]
    return element?.render || 'div'
  }

  getComponentProps(): Record<string, any> {
    const propsData = cloneDeep(filterExpressions(this.config.componentProps || {}))
    return {
      name: this.config.name,
      formItemProps: this.config,
      modelValue: this.value.value,
      'onUpdate:modelValue': (val: any) => {
        this.setValue(val)
      },
      ...propsData
    }
  }

  private handleLinkage(newVal: any): void {
    const linkages = this.config.linkages
    if (!linkages || linkages.length === 0) return
    if (this._layoutRender?.getDesign?.()) return

    const formValues = this._layoutRender?.getValues?.() || {}

    linkages.forEach(({ target, value, path, customPath, condition, type }: any) => {
      if (condition === false) return

      if (type === 'attr') {
        const actualPath = path === 'custom' ? customPath : path
        if (actualPath !== undefined) {
          if (target.includes('.*.')) {
            const targetArr = target.split('.*.')
            const fieldName = targetArr.pop()!
            this._layoutRender?.setFieldAttr?.(fieldName, actualPath, value)
          } else if (!target.includes('.[]')) {
            this._layoutRender?.setFieldAttr?.(target, actualPath, value)
          }
        }
      } else if (type === 'data') {
        if (target.includes('.*.')) {
          const targetArr = target.split('.*.')
          const listTarget = targetArr.pop()!
          const targetParse = targetArr.join('.')
          const list = getDataByPath(formValues, targetParse)
          if (Array.isArray(list)) {
            this._layoutRender?.setFieldValue?.(
              targetParse,
              list.map((item: any) => ({
                ...item,
                [listTarget]: value
              }))
            )
          }
        } else if (target.includes('.[]')) {
          const nameMatch = this.config.name.match(/^(.+?)\.(\d+)\.(.+)$/)
          if (nameMatch) {
            const [, listPath, rowIndex] = nameMatch
            const actualTarget = target.replace('.[]', `.${rowIndex}`)
            const targetFieldName = actualTarget.split('.').pop()!
            const currentRowPath = `${listPath}.${rowIndex}`
            const currentRow = getDataByPath(formValues, currentRowPath)
            if (currentRow && currentRow[targetFieldName] !== value) {
              this._layoutRender?.setFieldValue?.(actualTarget, value)
            }
          }
        } else {
          this._layoutRender?.setFieldValue?.(target, value)
        }
      }
    })
  }

  private _parseExpr(expr: string, ctx: Record<string, any>): any {
    try {
      const keys = Object.keys(ctx).join(',')
      const fn = new Function(keys, `return ${expr}`)
      return fn(...Object.values(ctx))
    } catch {
      return undefined
    }
  }
}
