<template>
  <Form
    :model="render.values"
    ref="formRef"
    v-bind="render.formAttrs.value"
    :data-form-id="render.formId"
  >
    <slot />

    <FormItemGroup :list="render.schema.value.items" designKey="root" />

    <FormItem
      v-if="
        !render.props.design &&
        !render.props.read &&
        (render.schema.value.submitBtn || render.schema.value.resetBtn)
      "
      label=" "
    >
      <div style="display: flex; gap: 15px">
        <Button
          v-if="render.schema.value.submitBtn"
          type="primary"
          @click="render.submit"
          name="submit-btn"
        >
          提交
        </Button>
        <Button
          v-if="render.schema.value.resetBtn"
          @click="() => render.resetFields()"
          name="reset-btn"
        >
          重置
        </Button>
      </div>
    </FormItem>
  </Form>
</template>

<script setup lang="ts">
import { provide, ref, useTemplateRef, watch } from 'vue'
import { layoutRender } from '@/core'
import { useUI } from '@/hooks'
import { $formInstance } from '@/symbol'
import type { FormRenderEmits, FormRenderProps } from '@/types'
import type { FormProtocol } from '@/types/uiAdapter'
import FormItemGroup from './FormItemGroup/index.vue'

const { Form, FormItem, Button } = useUI()

const props = withDefaults(defineProps<FormRenderProps>(), {
  schema: () => ({})
})

const emits = defineEmits<FormRenderEmits>()

const modelValue = defineModel()

const render = new layoutRender(props, emits as any, modelValue)

const formRef = useTemplateRef<FormProtocol['expose']>('formRef')

watch(
  formRef,
  (el) => {
    if (el) {
      render.setFormRef(el)
    }
  },
  { immediate: true }
)

provide($formInstance, render.getInstanceAPI())

defineExpose({
  layoutRender: render,
  modelValue,
  getSchema: () => render.getSchema(),
  getSchemaContext: () => render.props.schemaContext,
  getDesign: () => render.props.design,
  getRead: () => render.props.read,
  getSelectData: () => render.getSelectData(),
  getContext: () => render.getContext(),
  getValues: () => render.getValues(),
  setValues: (values: Record<string, any>) => render.setValues(values),
  getFieldValue: (path: string) => render.getFieldValue(path),
  setFieldValue: (path: string, value: any) => render.setFieldValue(path, value),
  updateSelectData: (key: string, value: any) => render.updateSelectData(key, value),
  setFieldAttr: (name: string, path: string, value: any) => render.setFieldAttr(name, path, value),
  validate: () => render.validate(),
  resetFields: (names?: string[]) => render.resetFields(names),
  submit: () => render.submit()
})
</script>
