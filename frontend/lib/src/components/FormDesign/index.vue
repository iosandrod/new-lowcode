<template>
  <div :class="ns('form-design')" v-bind="$attrs" ref="formDesignWrapper">
    <SideBar />
    <Main />
  </div>
</template>

<script setup lang="ts">
import { provide, ref, useTemplateRef, watch } from 'vue'
import { designModel } from '@/core'
import { $designInstance } from '@/symbol'
import type { FormDesignProps, FormElement } from '@/types'
import { ns } from '@/utils'
import Main from './Main/index.vue'
import SideBar from './SideBar/index.vue'

const props = withDefaults(defineProps<FormDesignProps>(), {
  omitMenus: () => [],
  schemaContext: () => ({})
})

const emits = defineEmits<{
  save: []
  add: [element: FormElement]
}>()

const formDesignWrapper = useTemplateRef<HTMLDivElement>('formDesignWrapper')

const modelValue = defineModel({
  default: () => ({})
})

const designer = new designModel(
  props,
  (event: string, ...args: any[]) => {
    emits.apply(null, [event as any, ...args] as any)
  },
  () => modelValue.value,
  (schema: any) => {
    modelValue.value = schema
  }
)

watch(
  () => designer.fullScreen.value,
  (val) => {
    if (val) {
      formDesignWrapper.value?.requestFullscreen()
    } else {
      document.exitFullscreen()
    }
  }
)

const api = designer.getInstanceAPI()
const schemaRef = ref<FormSchema>({})
const reactiveAPI = {
  ...api,
  schemaRef,
  setSchema(schema?: FormSchema) {
    const resolved = schema || designer.getSchema()
    schemaRef.value = resolved
    designer.setSchema(resolved)
  }
}

watch(
  () => modelValue.value,
  (schema) => {
    schemaRef.value = schema
  },
  { immediate: true }
)

provide($designInstance, reactiveAPI)

if (import.meta.env.DEV) {
  ;(window as any).__vfc_designInstance__ = reactiveAPI
}

defineExpose({
  designModel: designer,
  getSchema: () => designer.getSchema(),
  setSchema: (schema?: any) => designer.setSchema(schema),
  recordHistory: (description?: string) => designer.recordHistory(description),
  handleHistoryBack: () => designer.handleHistoryBack(),
  handleHistoryForward: () => designer.handleHistoryForward(),
  getNodeByKey: (key: string) => designer.getNodeByKey(key),
  setNodeByKey: (key: string, node: any) => designer.setNodeByKey(key, node),
  addItem: (item: any) => designer.addItem(item),
  getCurrentKey: () => designer.getCurrentKey(),
  setCurrentKey: (key: string) => designer.setCurrentKey(key),
  getHoverKey: () => designer.getHoverKey(),
  setHoverKey: (key: string) => designer.setHoverKey(key),
  getFullScreen: () => designer.getFullScreen(),
  handleToggleFullScreen: () => designer.handleToggleFullScreen(),
  handleClear: () => designer.handleClear(),
  handleEmit: (event: string, ...args: any[]) => designer.handleEmit(event, ...(args as any[])),
  getHistory: () => designer.getHistory(),
  getHistoryIndex: () => designer.getHistoryIndex(),
  setHistoryIndex: (index: number) => designer.setHistoryIndex(index)
})
</script>

<style lang="scss">
@import '@/style';

@include ns('form-design') {
  display: flex;
  height: 100%;
  box-sizing: border-box;
  overflow: hidden;
  background-color: $bgColor;
  position: relative;
  flex-direction: row;
  border-top: 1px solid $borderColor;

  ::-webkit-scrollbar {
    width: 5px;
    background-color: transparent;
  }

  ::-webkit-scrollbar-track {
    box-shadow: none;
    background: transparent;
    border-radius: 10px;
  }

  ::-webkit-scrollbar-thumb {
    border-radius: 10px;
    background-color: #ccc;
  }
}
</style>
