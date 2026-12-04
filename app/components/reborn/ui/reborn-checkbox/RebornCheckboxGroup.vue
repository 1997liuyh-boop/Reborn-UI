<script setup lang="ts">
import type { ClassValue } from 'clsx'
import type { checkboxColors, checkboxDirections, CheckboxFieldNames, CheckboxOption, checkboxSizes, CheckboxValue, checkboxVariants } from './reborn-checkbox.config'
import { computed, provide, readonly, toRef } from 'vue'
import { useControlledModel } from '~/composables/useControlledModel'
import { useFormInject } from "~/composables/useFieldGroup";
import { tv } from '~/lib/tv'
import { cn } from '~/lib/utils'
import { CHECKBOX_GROUP_KEY, checkboxGroupTheme } from './reborn-checkbox.config'
import RebornCheckbox from './RebornCheckbox.vue'

export interface CheckboxGroupProps {
    /** 默认值，用于非受控模式 */
    defaultValue?: CheckboxValue[]
    /** 支持最多选中的数量，达到上限后未选中项自动禁用 */
    max?: number
    /** 选项数据。传入后由组自行渲染子项，默认插槽不再生效 */
    options?: (string | number | CheckboxOption | Record<string, any>)[]
    /** options 的字段别名配置：按这里给出的字段名去数据里取 label / value / disabled / indeterminate */
    fieldNames?: CheckboxFieldNames
    /** 复选框的排列方向 */
    direction?: (typeof checkboxDirections)[number]
    /** 是否整组禁用 */
    disabled?: boolean
    /** 统一下发给子项的尺寸 */
    size?: (typeof checkboxSizes)[number]
    /** 统一下发给子项的配色 */
    color?: (typeof checkboxColors)[number]
    /** 统一下发给子项的样式变体 */
    variant?: (typeof checkboxVariants)[number]
    /** 自定义 class */
    class?: any
    /** UI 组件样式覆盖 */
    ui?: Partial<{
        root: ClassValue
    }>
}

const props = withDefaults(defineProps<CheckboxGroupProps>(), {
    direction: "horizontal",
    disabled: false,
    size: "md",
    color: "primary",
    variant: "filled",
})

const emit = defineEmits<{
    /** 选中项变化时触发，第二个参数为触发本次变化的原生事件 */
    (e: 'change', value: CheckboxValue[], ev: Event): void
}>()

/** 绑定值（v-model），为选中项的值数组；这里只声明属性与 update:modelValue，读写交给下方的 useControlledModel */
defineModel<CheckboxValue[]>({ default: undefined })

/**
 * 样式生成函数
 */
const b = tv(checkboxGroupTheme)

const {
    disabled: fieldGroupDisabled,
    size: fieldGroupSize,
    isError,
    validate
} = useFormInject(props);

/**
 * 当前实际生效的选中值数组：绑定了 v-model 时只认父级传入的值（严格受控，父级不回写就保持父值，显式 undefined / null 按空数组），
 * 未绑定时取内部值，以 defaultValue 起始
 */
const currentValue = useControlledModel<CheckboxValue[]>('modelValue', {
    initial: props.defaultValue ?? [],
    resolve: value => (value as CheckboxValue[] | null | undefined) ?? [],
})

/**
 * 选中数量是否已达 max 上限
 */
const limitReached = computed(() => props.max !== undefined && currentValue.value.length >= props.max)

/** options 字段别名，未配置的键回落到默认字段名 */
const resolvedFieldNames = computed(() => ({
    label: props.fieldNames?.label ?? 'label',
    value: props.fieldNames?.value ?? 'value',
    disabled: props.fieldNames?.disabled ?? 'disabled',
    indeterminate: props.fieldNames?.indeterminate ?? 'indeterminate',
}))

/**
 * options 归一化：字符串/数字写法统一补全为对象；
 * 对象写法按 fieldNames 别名取字段，原始字段随展开保留，label 插槽仍能从 data 参数里拿到
 */
const normalizedOptions = computed<CheckboxOption[]>(() =>
    (props.options ?? []).map((item) => {
        if (typeof item !== 'object' || item === null) {
            return { label: String(item), value: item }
        }
        const f = resolvedFieldNames.value
        return {
            ...item,
            label: item[f.label],
            value: item[f.value],
            disabled: item[f.disabled],
            indeterminate: item[f.indeterminate],
        }
    }),
)

const uiOverrides = computed(() => props.ui || {})

/**
 * 组合后的 UI 样式类
 */
const ui = computed(() => {
    const styles = b({ direction: props.direction })

    return {
        root: (opts?: { class?: any }) => styles.root({ class: cn(opts?.class, uiOverrides.value.root) }),
    }
})

/**
 * 切换某个选项的选中状态。
 * @returns 更新后的数组；被 max 上限拦截时返回 undefined
 */
const updateValue = (value: CheckboxValue, ev: Event) => {
    const nextValue = [...currentValue.value]
    const index = nextValue.indexOf(value)
    if (index > -1) {
        nextValue.splice(index, 1)
    } else {
        // 达到上限时不再接受新增选中
        if (limitReached.value) {
            return undefined
        }
        nextValue.push(value)
    }

    currentValue.value = nextValue
    // 受控绑定下派发后同步回读仍是父级旧值，事件载荷一律用本地新值
    emit('change', nextValue, ev)
    validate('change')
    return nextValue
}

provide(CHECKBOX_GROUP_KEY, {
    modelValue: readonly(currentValue),
    disabled: computed(() => fieldGroupDisabled.value || props.disabled),
    size: computed(() => fieldGroupSize.value || props.size),
    color: readonly(toRef(props, 'color')),
    variant: readonly(toRef(props, 'variant')),
    max: readonly(toRef(props, 'max')),
    limitReached,
    isError,
    updateValue
})
</script>

<template>
  <div :class="ui.root({ class: props.class })" role="group">
    <!-- options 优先：传入数据时由组自行渲染，默认插槽不再渲染 -->
    <template v-if="normalizedOptions.length">
      <RebornCheckbox
        v-for="option in normalizedOptions"
        :key="String(option.value)"
        :value="option.value"
        :disabled="option.disabled"
        :indeterminate="option.indeterminate"
      >
        <template v-if="$slots.checkbox" #checkbox="scope">
          <slot name="checkbox" v-bind="scope" />
        </template>
        <template #default>
          <slot name="label" :data="option">{{ option.label }}</slot>
        </template>
      </RebornCheckbox>
    </template>
    <slot v-else />
  </div>
</template>
