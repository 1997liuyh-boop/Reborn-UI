<script setup lang="ts">
import type { ClassValue } from 'clsx'
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useBooleanModel } from '~/composables/useControlledModel'
import { tv } from '~/lib/tv'
import { cn } from '~/lib/utils'
import theme from './reborn-chip.config'

const props = withDefaults(defineProps<ChipProps>(), {
  color: 'primary',
  size: 'md',
  position: 'top-right',
  inset: false,
  standalone: false
})

const root = shallowRef<HTMLElement>()
const hostWidth = shallowRef(0)
let resizeObserver: ResizeObserver | undefined
// 只测量宿主宽度，绝对定位的角标不会参与尺寸计算。
onMounted(() => {
  const element = root.value
  if (!element) return
  hostWidth.value = element.offsetWidth
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(([entry]) => {
      if (entry) hostWidth.value = entry.borderBoxSize?.[0]?.inlineSize ?? element.offsetWidth
    })
    resizeObserver.observe(element)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())

const b = tv(theme)

type Theme = typeof theme

export type ChipColor = keyof Theme['variants']['color']
export type ChipSize = keyof Theme['variants']['size']
export type ChipPosition = keyof Theme['variants']['position']
export type ChipVariant = keyof Theme['variants']['variant']

export interface ChipUI {
  root?: ClassValue
  base?: ClassValue
  label?: ClassValue
}

export interface ChipProps {
  /** 语义色：solid / textDot 取 6 阶作底色，outline / textOutline 取 6 阶作描边与文字色 */
  color?: ChipColor
  /** 尺寸档位，各变体的具体像素不同：圆点 4~6px、圆环外径 8~16px、文字角标高 16~24px */
  size?: ChipSize
  /**
   * 视觉变体：solid 实心圆点、outline 空心圆环、textDot 实心文字角标、textOutline 描边文字角标。
   * 不传时按 text 自动选择：有文本取 textDot，否则取 solid。
   */
  variant?: ChipVariant
  /** 角标文本，仅 textDot / textOutline 渲染；按真值判断，0 与空字符串都不显示 */
  text?: string | number
  /** 角标吸附在宿主的哪个角 */
  position?: ChipPosition
  /** 为 true 时取消向外平移，角标整个落在宿主内部 */
  inset?: boolean
  /** 只给角标节点追加 absolute，而角标节点本身已是 absolute，目前没有可见效果 */
  standalone?: boolean
  /** 追加到根元素的自定义类名 */
  class?: ClassValue
  /** 按内部结构键（root/base/label）覆盖对应节点的样式类 */
  ui?: ChipUI
}

/** 是否渲染角标节点，配合 `v-model:show` 同步；组件内部不会改写它 */
defineModel<boolean>('show', { default: undefined })
/** 未传时保持可见；显式 false、undefined、null 都按隐藏处理。这里只读不写，update:show 不会派发 */
const show = useBooleanModel('show', true)

/** 实际生效的变体：未指定时按有无文本自动选择，「传 text 显示计数、不传显示圆点」的用法保持不变 */
const variant = computed<ChipVariant>(() => props.variant ?? (props.text ? 'textDot' : 'solid'))

/** 只有文字类变体渲染文本节点：solid / outline 的圆点只有 4~16px，放不下文字 */
const showLabel = computed(() => !!props.text && (variant.value === 'textDot' || variant.value === 'textOutline'))

const ui = computed(() => {
  const styles = b({
    variant: variant.value,
    color: props.color,
    size: props.size,
    position: props.position,
    inset: props.inset,
    standalone: props.standalone
  })
  return {
    root: (opts?: { class?: ClassValue }) => styles.root({ class: cn(opts?.class, props.class, props.ui?.root) }),
    base: (opts?: { class?: ClassValue }) => styles.base({ class: cn(opts?.class, props.ui?.base) }),
    label: (opts?: { class?: ClassValue }) => styles.label({ class: cn(opts?.class, props.ui?.label) }),
  }
})
</script>

<template>
  <span ref="root" :class="ui.root()" :style="{ '--rb-chip-host-width': `${hostWidth}px` }">
    <slot />
    <div v-if="show" :class="ui.base()">
      <div v-if="showLabel" :class="ui.label()">
        {{ props.text }}
      </div>
    </div>
  </span>
</template>
