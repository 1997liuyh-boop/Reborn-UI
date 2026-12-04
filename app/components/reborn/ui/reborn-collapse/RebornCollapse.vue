<script setup lang="ts">
import type { ClassValue } from 'tailwind-variants'
import { computed, nextTick, onBeforeUnmount, readonly, shallowRef, useTemplateRef, watch } from 'vue'
import { motionPresets, runMotion, stopMotion } from '@/lib/motion'
import { tv } from '@/lib/tv'
import { cn } from '@/lib/utils'
import { useBooleanModel } from '~/composables/useControlledModel'
import { useLayoutAnimationRegistration } from '~/composables/useLayoutAnimation'
import theme from './reborn-collapse.config'

export interface RebornCollapseProps {
    disabled?: boolean
    position?: 'bottom' | 'top'
    absolute?: boolean
    customClass?: ClassValue
    ui?: {
        root?: ClassValue
        trigger?: ClassValue
        content?: ClassValue
    }
}

const props = withDefaults(defineProps<RebornCollapseProps>(), {
    disabled: false,
    position: 'bottom',
    absolute: false,
    customClass: '',
    ui: () => ({})
})

const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'toggle', value: boolean): void
}>()
/** 展开状态（v-model）；这里只声明属性与 update:modelValue，读写交给 useBooleanModel */
defineModel<boolean>({ default: undefined })
/** 未传时由组件自己记住开合、默认收起；显式 undefined / null 算受控，按收起渲染 */
const collapse = useBooleanModel('modelValue')

const isAnimating = shallowRef(false)
const unregisterLayoutAnimation = useLayoutAnimationRegistration(readonly(isAnimating))
const b = tv(theme)
const ui = computed(() => b({
    open: collapse.value,
    position: props.position,
    absolute: props.absolute,
    animating: isAnimating.value
}))
const overrides = computed(() => props.ui || {})

const triggerRef = useTemplateRef<HTMLElement>('triggerRef')
const contentRef = useTemplateRef<HTMLElement>('contentRef')
let generation = 0

/** 从动画中的可见高度续接；收起完成后才交回 0fr，避免提前裁掉内容。 */
watch([collapse, () => props.absolute, () => props.position], async () => {
    const trigger = triggerRef.value
    const content = contentRef.value
    if (!trigger || !content) return
    const version = ++generation
    const previousHeight = trigger.getBoundingClientRect().height
    const previousTransform = typeof getComputedStyle === 'function' ? getComputedStyle(content).transform : 'none'
    stopMotion(trigger)
    stopMotion(content)
    isAnimating.value = true
    await nextTick()
    if (version !== generation) return
    if (triggerRef.value !== trigger) {
        isAnimating.value = false
        return
    }
    const element = props.absolute ? content : trigger
    let animation
    if (props.absolute) {
        trigger.style.removeProperty('height')
        content.style.removeProperty('transform')
        const targetTransform = typeof getComputedStyle === 'function' ? getComputedStyle(content).transform : 'none'
        animation = runMotion(content, { transform: [previousTransform, targetTransform] }, motionPresets.slow)
    } else {
        // 动画中从浮层切回文档流时，清掉停止后保留的平移，避免内容永久偏移。
        content.style.removeProperty('transform')
        animation = runMotion(trigger, { height: [`${previousHeight}px`, `${collapse.value ? content.scrollHeight : 0}px`] }, motionPresets.slow)
    }
    await animation.finished
    if (version !== generation) return
    element.style.removeProperty(props.absolute ? 'transform' : 'height')
    isAnimating.value = false
})

// 受控写入每次都会派发，这里自己比较：已处于目标状态时不再派发 update:modelValue
function show() { if (!collapse.value) collapse.value = true }
function hide() { if (collapse.value) collapse.value = false }

function toggle() {
    if (props.disabled) return
    // 受控绑定下赋值后 collapse.value 要等父组件回流才更新，载荷必须用本地算出的新值
    const next = !collapse.value
    collapse.value = next
    emit('toggle', next)
}

function resize() { }

onBeforeUnmount(() => {
    unregisterLayoutAnimation?.()
    generation++
    stopMotion(triggerRef.value)
    stopMotion(contentRef.value)
})

// isAnimating 只读暴露：动画收尾与 animating 变体都依赖它，不允许外部改写
defineExpose({ show, hide, toggle, resize, isAnimating: readonly(isAnimating) })
</script>

<template>
  <div :class="ui.root({ class: cn(props.customClass, overrides?.root) })">
    <div v-if="position === 'top'" ref="triggerRef" :class="ui.trigger({ class: overrides?.trigger })">
      <div ref="contentRef" :class="cn(ui.content({ class: overrides?.content }))">
        <slot name="content" />
      </div>
    </div>

    <div :class="disabled ? 'cursor-not-allowed' : undefined" @click="toggle">
      <slot :open="collapse" />
    </div>

    <div v-if="position === 'bottom'" ref="triggerRef" :class="ui.trigger({ class: overrides?.trigger })">
      <div ref="contentRef" :class="cn(ui.content({ class: overrides?.content }))">
        <slot name="content" />
      </div>
    </div>
  </div>
</template>
