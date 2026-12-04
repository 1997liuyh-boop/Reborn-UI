---
title: useAgentTarget
description: 把组件登记为 AI 代理可读写的目标：声明它的当前状态和能执行的操作，代理通过代理桥读取与调用，不靠截图和点击坐标。
category: 代理
navigation:
  badges:
    - label: Web
      color: info
---

`useAgentTarget` 把一块界面交给 AI 代理操作。页面上接入了代理（浏览器内置的 WebMCP、站内助手、你自己的智能体）之后，代理要改一张表单、切一个筛选条件，常见做法是让它看截图、找按钮、模拟点击；这条路慢，界面一改就失效。更直接的做法是界面自己说清楚「我现在是什么状态、能对我做什么」，代理按名字调用。

在组件里调用它，声明两样东西：`snapshot` 返回当前状态（只读信息与可改的字段），`actions` 是一组带说明的操作。组件挂载后登记到[代理桥](/composables/create-agent)，卸载时注销；代理一侧用 `createAgent()` 读取与调用。

本站每个组件文档页的「交互演练场」都用它登记了自己：支持 WebMCP 的浏览器里，代理可以读出演练场有哪些参数、各自的可选值，并直接改参数看效果。

## API

```ts
function useAgentTarget(options: AgentTargetOptions): {
  id: ShallowRef<string | undefined>
}
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `MaybeRefOrGetter<string>` | — | 目标的标识，代理调用操作时按它指定。 |
| `kind` | `string` | — | 种类，如 `form`、`playground`，代理可以按种类筛选。 |
| `label` | `MaybeRefOrGetter<string>` | — | 给代理看的名称。 |
| `snapshot` | `() => AgentTargetState` | — | 读取当前状态，代理每次读取时调用。 |
| `actions` | `Record<string, AgentAction>` | — | 可执行的操作：操作名 → 定义。 |
| `enabled` | `MaybeRefOrGetter<boolean>` | `true` | 为 `false` 时不登记，代理看不到这个目标。 |

`snapshot` 的返回值：

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `state` | `Record<string, unknown>` | 只读信息，原样交给代理。 |
| `fields` | `AgentField[]` | 可改的字段：`key`、`label`、`type`（`boolean` / `string` / `number` / `enum` / `color`）、`value`，以及可选的 `options`、`min`、`max`、`step`、`group`。 |

`actions` 里的一项：

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `description` | `string` | 给代理看的说明：做什么、何时用。 |
| `params` | `Record<string, string>` | 参数说明：参数名 → 一句话描述。 |
| `run` | `(args: Record<string, unknown>) => unknown` | 执行操作，可以返回 Promise。 |

### 返回值

| 成员 | 说明 |
| :--- | :--- |
| `id` | 登记时实际使用的标识。同页已有同名目标时会带上序号（`#2`），未登记时为 `undefined`。 |

## 使用示例

```vue
<script setup lang="ts">
import { nextTick, reactive } from 'vue'
import { useAgentTarget } from '~/composables/useAgentTarget'

const SIZES = ['sm', 'md', 'lg']

/** 筛选条件 */
const filters = reactive({ keyword: '', size: 'md', inStock: false })

useAgentTarget({
  id: 'product-filters',
  kind: 'form',
  label: '商品筛选',
  snapshot: () => ({
    fields: [
      { key: 'keyword', label: '关键词', type: 'string', value: filters.keyword },
      { key: 'size', label: '尺码', type: 'enum', value: filters.size, options: SIZES.map(value => ({ label: value, value })) },
      { key: 'inStock', label: '仅看有货', type: 'boolean', value: filters.inStock },
    ],
  }),
  actions: {
    set_size: {
      description: '切换尺码筛选',
      params: { size: 'sm / md / lg 之一' },
      run: ({ size }) => {
        // 代理给的值不可信：不合法时返回 error，说明可选值，它会自己改正再试
        if (typeof size !== 'string' || !SIZES.includes(size)) return { error: `size 的可选值是 ${SIZES.join(' / ')}` }
        filters.size = size
        // 等界面更新完再结束，代理随后读到的就是新状态
        return nextTick()
      },
    },
  },
})
</script>
```

## 使用说明

- **可预期的失败用返回 `{ error }` 表达**：参数不合法、当前状态下不能执行，都返回 `{ error: '说明' }` 而不是抛错。代理拿到说明会自己改正再试，所以说明里要写清楚合法的取值。抛出的异常同样会被接住并转成失败结果，但那是给意料之外的情况兜底的。
- **校验代理给的每一个值**：`run` 收到的 `args` 是代理生成的，类型与范围都不可信。常见的出入是把布尔值写成字符串 `"true"`、把数字写成字符串。
- **状态变更要在 `run` 的同步部分做**：代理桥只在 `run` 同步执行期间打「来自代理」的标记，[`isAgentAction()`](/composables/create-agent) 据此区分是谁改的。先 `await` 再改状态，标记已经没了。
- **返回 Promise 等界面更新**：改完响应式状态后返回 `nextTick()`，代理桥会等它完成再读取最新状态交还给代理。
- **`snapshot` 只放代理用得上的**：它在代理每次读取时调用，返回值会被序列化后放进模型的上下文。不要放整张数据表或与操作无关的内部状态。
- **`description` 是写给模型看的**：说明这个操作做什么、什么情况下该用它、有什么副作用。操作名用小写加下划线（`set_params`），与多数模型见过的工具命名一致。
- **挂载后才登记**：服务端渲染与还没挂载的组件不会出现在代理的视野里。`id` 或 `enabled` 变化时会重新登记，`label` 每次读取时求值，不需要重新登记。
- **同名目标自动加序号**：一页放了两个同 `id` 的组件时，后登记的变成 `id#2`。需要稳定的标识就自己保证 `id` 唯一。
- **代理的每一步都可以拦截**：应用可以用 `onAgentAct` 注册守卫，在操作执行前取消它，见[代理桥](/composables/create-agent)。
