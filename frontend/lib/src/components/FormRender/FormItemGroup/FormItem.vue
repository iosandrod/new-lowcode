<template>
  <template v-if="item.design || item.when.value">
    <FormItem
      v-if="
        item.configComputed?.value?.type === 'basic' || item.configComputed?.value?.type === 'high'
      "
      v-show="item.design || item.show.value"
      :class="item.classNames"
      :style="props.style"
      :key="props.name"
      :name="props.name"
      :rules="item.rules.value"
      :labelWidth="props.labelWidth"
      :labelAlign="props.labelAlign"
      :size="props.size"
    >
      <template #label>
        <div :class="[ns('form-item-label'), props.label && `${props.name}-label`]">
          <div>
            {{ props.label }}
          </div>
          <Tooltip effect="dark" :content="props.help" v-if="props.help">
            <Icon name="help" />
          </Tooltip>
          <div :class="ns('form-item-label-suffix')" v-if="item.schema?.colon">:</div>
        </div>
      </template>

      <component :is="item.getRenderComponent()" v-bind="item.getComponentProps()" />

      <Alert
        :class="['form-item-alert']"
        :title="props.alert"
        show-icon
        :closable="false"
        v-if="props.alert"
      />
    </FormItem>

    <component
      v-else
      v-show="item.design || item.show.value"
      :is="item.getRenderComponent()"
      :class="item.classNames"
      v-bind="item.getComponentProps()"
    />
  </template>
</template>

<script setup lang="ts">
import { Icon } from '@/components'
import { layoutItem } from '@/core'
import { useUI } from '@/hooks'
import type { FormItemType } from '@/types'
import { ns } from '@/utils'

const { FormItem, Alert, Tooltip } = useUI()

const props = withDefaults(defineProps<FormItemType>(), {
  show: true,
  when: true
})

const item = new layoutItem(props)

// DEBUG
if (import.meta.env.DEV) {
  console.log(
    '[FormItem DEBUG]',
    props.component,
    'design=',
    item.design,
    'when.value=',
    item.when?.value,
    'renderComp=',
    item.getRenderComponent(),
    'compProps=',
    JSON.stringify(Object.keys(item.getComponentProps())),
    'designRender=',
    item._layoutRender?.getDesign?.()
  )
}
</script>

<style lang="scss">
@import '@/style';

@include ns('form-item') {
  &-label {
    display: inline-flex;
    position: relative;
    white-space: nowrap;
    gap: 3px;
    align-items: center;

    &-suffix {
      margin-left: 3px;
    }
  }

  .form-item-alert {
    margin-top: 10px;
  }
}
</style>
