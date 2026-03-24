import { cloneDeep } from 'lodash'
import { reactive } from 'vue'
import type { FormSchema } from '@/types'
import { getDataByPath, setDataByPath } from '@/utils'

export abstract class layoutBase {
  protected _values: Record<string, any> = reactive({})
  protected _selectData: Record<string, any> = reactive({})
  protected _schema: FormSchema = {}
  protected _formRef: any = null

  constructor() {}

  get values(): Record<string, any> {
    return this._values
  }

  get selectData(): Record<string, any> {
    return this._selectData
  }

  get formRef(): any {
    return this._formRef
  }

  getValues(): Record<string, any> {
    return this._values
  }

  setValues(values: Record<string, any>): void {
    this._values = values
    this.trigger('change', values)
  }

  getFieldValue(path: string): any {
    return getDataByPath(this._values, path)
  }

  setFieldValue(path: string, value: any): void {
    setDataByPath(this._values, path, value)
    this.setValues(cloneDeep(this.getValues()))
    this.trigger('fieldChange', path, value)
  }

  updateSelectData(key: string, value: any): void {
    this._selectData[key] = value
  }

  getSelectData(): Record<string, any> {
    return this._selectData
  }

  setFieldAttr(name: string, path: string, value: any): void {
    const findAndUpdate = (items: any[]): boolean => {
      for (const item of items) {
        if (item.name === name) {
          const updated = setDataByPath(item, path, value)
          Object.assign(item, updated)
          return true
        }
        if (item.items && findAndUpdate(item.items)) {
          return true
        }
      }
      return false
    }

    if (this._schema.items) {
      findAndUpdate(this._schema.items)
    }
  }

  setFormRef(ref: any): void {
    this._formRef = ref
  }

  validate(): any {
    return this._formRef?.validate()
  }

  resetFields(names?: string[]): void {
    this.trigger('reset')
    this._formRef?.resetFields(names)
  }

  submit(): void {
    this.validate()
      ?.then(() => {
        this.trigger('finish', this.getValues())
      })
      .catch((e: any) => {
        this.trigger('failed', e)
      })
  }

  getSchema(): FormSchema {
    return this._schema
  }

  setSchema(schema: FormSchema): void {
    this._schema = schema
  }

  getContext(): Record<string, any> {
    return {
      $values: this._values,
      $selectData: this._selectData,
      $instance: this.getInstance()
    }
  }

  protected abstract init(): void

  protected abstract trigger(event: string, ...args: any[]): void

  protected abstract getInstance(): any
}
