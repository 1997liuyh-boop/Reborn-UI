---
title: useLayoutAnimation
description: 后代把「正在做布局动画」的状态登记给祖先布局容器，祖先据此暂缓测量、动画结束后再统一刷新；RebornCollapse 与 RebornSticky 靠它协作。
category: 动效
navigation:
  badges:
    - label: Web
      color: info
---

`useLayoutAnimation.ts` 是一组基于 `provide` / `inject` 的登记约定，文件里没有名为 `useLayoutAnimation` 的函数，导出的是一对函数：祖先布局容器调用 `provideLayoutAnimation()` 提供登记入口，会改变自身高度的后代调用 `useLayoutAnimationRegistration()` 把「我正在动画中」这个状态登记上去。

库里目前只有一对使用者。`RebornSticky` 是祖先：它按测量到的尺寸与位置决定占位高度和吸附状态，而后代展开 / 收起的过程中每一帧尺寸都在变，它需要知道动画什么时候结束，等尺寸稳定后再测量。`RebornCollapse` 是后代：它把只读的 `isAnimating` 登记上去。`RebornSticky` 在吸顶模式下只要有任何一个后代处于动画中，就保持当前的吸附状态、暂停提交尺寸，等全部后代动画结束后重新测量一次。

祖先只读取状态，不控制后代的动画。需要用到它的场景有两种：自己写了会做高度动画的组件，又希望它放进 `RebornSticky` 时行为和 `RebornCollapse` 一致；或者自己写了按内容尺寸做布局的容器，需要知道后代什么时候动画结束。普通业务页面用不到。

## API

```ts
interface LayoutAnimationRegistry {
  /** 登记一个后代的动画中状态，返回注销函数 */
  register: (animating: Readonly<Ref<boolean>>) => () => void
}

const LAYOUT_ANIMATION_KEY: InjectionKey<LayoutAnimationRegistry>

/** 祖先调用：提供登记入口 */
function provideLayoutAnimation(registry: LayoutAnimationRegistry): void

/** 后代调用：登记并返回注销函数，作用域销毁时自动注销；没有祖先布局容器时返回 undefined */
function useLayoutAnimationRegistration(
  animating: Readonly<Ref<boolean>>,
): (() => void) | undefined
```

| 成员 | 说明 |
| :--- | :--- |
| `provideLayoutAnimation` | 在祖先的 `setup` 里调用。登记上来的引用怎么保存、怎么使用，全部由传入的 `registry.register` 决定。 |
| `useLayoutAnimationRegistration` | 在后代的 `setup` 里调用。向最近的一个提供了登记入口的祖先登记 `animating`，调用方的作用域销毁时自动注销一次；返回值是该祖先给出的注销函数，需要提前注销时自己调用。 |
| `LAYOUT_ANIMATION_KEY` | 注入键。两个函数就是对它的 `provide` / `inject` 封装，一般不需要直接使用。 |
| `LayoutAnimationRegistry` | 祖先提供的对象的类型，只有 `register` 一个成员。 |

## 使用示例

### 后代：登记自己的动画状态

和 `RebornCollapse` 一样登记一个只读引用。组件卸载时会自动注销，不需要保存返回值。

```vue
<script setup lang="ts">
import { readonly, shallowRef } from 'vue'
import { useLayoutAnimationRegistration } from '~/composables/useLayoutAnimation'

/** 高度动画是否进行中 */
const isAnimating = shallowRef(false)

// 外层没有 RebornSticky 这类容器时什么也不做，组件照常工作；卸载时自动注销
useLayoutAnimationRegistration(readonly(isAnimating))

async function toggle() {
  isAnimating.value = true
  try {
    // 换成你自己的展开 / 收起动画，等它结束
    await playHeightAnimation()
  }
  finally {
    isAnimating.value = false
  }
}
</script>
```

### 祖先：提供登记入口

下面是 `RebornSticky` 里的做法：把登记上来的引用收进一个数组，任意一个为 `true` 就算有后代在动画，全部结束时补一次测量。

```ts
import type { Ref } from 'vue'
import { computed, shallowRef, watch } from 'vue'
import { provideLayoutAnimation } from '~/composables/useLayoutAnimation'

const animations = shallowRef<Readonly<Ref<boolean>>[]>([])

provideLayoutAnimation({
  register(animating) {
    animations.value = [...animations.value, animating]
    // 注销函数可能被调用两次（后代手动一次、作用域销毁再一次），filter 保证重复调用无副作用
    return () => {
      animations.value = animations.value.filter(item => item !== animating)
    }
  },
})

/** 是否有后代正在做布局动画 */
const childAnimating = computed(() => animations.value.some(item => item.value))

watch(childAnimating, (value) => {
  // 动画期间不测量，全部结束后统一量一次（measure 是你自己的测量函数）
  if (!value) measure()
})
```

## 使用说明

- **两个函数都必须在 `setup` 里同步调用**：它们就是 `provide` 与 `inject`，离开组件 `setup`（事件回调、`await` 之后）调用时 Vue 找不到当前组件，祖先提供不出去，后代拿到的是 `undefined`。
- **注销随调用方的作用域自动完成**：登记成功、且调用时存在当前作用域（组件 `setup` 内）时，作用域销毁会自动注销一次。这是为了兜住「组件在动画途中卸载」：此时 `animating` 停在 `true`，引用若还留在祖先那里，`RebornSticky` 会一直认为有后代在动画，吸顶状态与尺寸都不再更新。返回的注销函数仍然可用，想在卸载之前就退出登记时自己调用；`RebornCollapse` 就在 `onBeforeUnmount` 里又调了一次。
- **祖先给出的注销函数要能重复调用**：手动调用过的注销函数，在作用域销毁时还会再被调用一次。`RebornSticky` 的实现是按引用 `filter`，重复调用没有副作用；自己实现祖先一侧时也要保证这一点。
- **没有祖先时是可选依赖**：外层没有提供登记入口时返回 `undefined`，不报错、不告警，也不会登记任何清理。要手动调用返回值时写成 `unregister?.()`。后代组件不必关心自己是否被放进了 `RebornSticky`。
- **登记的是引用，不是当时的值**：祖先保存的是 `Ref` 本身，之后每次读取它的 `.value`。动画开始时置为 `true`、结束时置回 `false` 即可，不需要再通知祖先。传只读引用（`readonly(ref)` 或 `computed`）可以避免祖先一侧误改。动画被打断、被新的动画接替时，也要保证最后一定回到 `false`。
- **只登记到最近的一个祖先**：`inject` 取到的是最近一层提供者，嵌套两层布局容器时，外层那个收不到登记。
- **`RebornSticky` 怎么用这个状态**：吸顶模式（`position="top"`）下，有后代在动画时保持当前吸附状态，占位高度与 `resize` 事件暂停更新；全部后代结束后强制重新测量一次。吸底模式下只做最后这一次重新测量，动画期间照常提交尺寸。
- **为什么不放在某个组件的配置文件里**：CLI 按「`../<组件名>/`」解析组件之间的依赖，注入键若写在 `RebornCollapse` 的配置里，单独安装 `RebornSticky` 时会连带装上 `RebornCollapse`。放在 `composables` 里，两个组件都只依赖这一个文件。
