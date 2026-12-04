# 代理桥

<!-- 此文件由 pnpm kb:build 生成，请勿手改；内容来自 knowledge/index.json 与 content/ 下的文档 -->

## useAgentTarget

源文件：`app/composables/useAgentTarget.ts`　文档：https://reborn-ui.com/composables/use-agent-target

`useAgentTarget` 把一块界面交给 AI 代理操作。页面上接入了代理（浏览器内置的 WebMCP、站内助手、你自己的智能体）之后，代理要改一张表单、切一个筛选条件，常见做法是让它看截图、找按钮、模拟点击；这条路慢，界面一改就失效。更直接的做法是界面自己说清楚「我现在是什么状态、能对我做什么」，代理按名字调用。

在组件里调用它，声明两样东西：`snapshot` 返回当前状态（只读信息与可改的字段），`actions` 是一组带说明的操作。组件挂载后登记到[代理桥](https://reborn-ui.com/composables/create-agent)，卸载时注销；代理一侧用 `createAgent()` 读取与调用。

本站每个组件文档页的「交互演练场」都用它登记了自己：支持 WebMCP 的浏览器里，代理可以读出演练场有哪些参数、各自的可选值，并直接改参数看效果。

### API

```ts
function useAgentTarget(options: AgentTargetOptions): {
  id: ShallowRef<string | undefined>
}
```

#### 参数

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

#### 返回值

| 成员 | 说明 |
| :--- | :--- |
| `id` | 登记时实际使用的标识。同页已有同名目标时会带上序号（`#2`），未登记时为 `undefined`。 |

### 使用示例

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

### 使用说明

- **可预期的失败用返回 `{ error }` 表达**：参数不合法、当前状态下不能执行，都返回 `{ error: '说明' }` 而不是抛错。代理拿到说明会自己改正再试，所以说明里要写清楚合法的取值。抛出的异常同样会被接住并转成失败结果，但那是给意料之外的情况兜底的。
- **校验代理给的每一个值**：`run` 收到的 `args` 是代理生成的，类型与范围都不可信。常见的出入是把布尔值写成字符串 `"true"`、把数字写成字符串。
- **状态变更要在 `run` 的同步部分做**：代理桥只在 `run` 同步执行期间打「来自代理」的标记，[`isAgentAction()`](https://reborn-ui.com/composables/create-agent) 据此区分是谁改的。先 `await` 再改状态，标记已经没了。
- **返回 Promise 等界面更新**：改完响应式状态后返回 `nextTick()`，代理桥会等它完成再读取最新状态交还给代理。
- **`snapshot` 只放代理用得上的**：它在代理每次读取时调用，返回值会被序列化后放进模型的上下文。不要放整张数据表或与操作无关的内部状态。
- **`description` 是写给模型看的**：说明这个操作做什么、什么情况下该用它、有什么副作用。操作名用小写加下划线（`set_params`），与多数模型见过的工具命名一致。
- **挂载后才登记**：服务端渲染与还没挂载的组件不会出现在代理的视野里。`id` 或 `enabled` 变化时会重新登记，`label` 每次读取时求值，不需要重新登记。
- **同名目标自动加序号**：一页放了两个同 `id` 的组件时，后登记的变成 `id#2`。需要稳定的标识就自己保证 `id` 唯一。
- **代理的每一步都可以拦截**：应用可以用 `onAgentAct` 注册守卫，在操作执行前取消它，见[代理桥](https://reborn-ui.com/composables/create-agent)。

## createAgent

源文件：`app/lib/agent.ts`　文档：https://reborn-ui.com/composables/create-agent

代理桥是界面与 AI 代理之间的一张登记表。界面一侧用 [`useAgentTarget`](https://reborn-ui.com/composables/use-agent-target) 把自己的状态和可执行的操作登记上来；代理一侧用 `createAgent()` 拿到一个句柄，`snapshot()` 读出当前页面上有哪些目标、各自的状态与操作，`act()` 按名字执行某个操作。代理不需要看截图、找元素、模拟点击。

它不绑定任何一种代理。把 `snapshot` 与 `act` 包成工具交给谁，谁就能操作界面：本站把它们注册成了 WebMCP 工具 `ui_snapshot` 与 `ui_act`，你也可以接到自己的对话助手的工具调用里。

代理发起的每一步操作在执行前都会经过守卫，带着 `source: 'agent'` 的标记。应用可以据此把代理的操作与用户亲手的操作区分开：记录日志、要求用户确认，或者直接取消。

### API

```ts
function createAgent(options?: { onBeforeAct?: AgentActGuard }): {
  snapshot: () => AgentTargetSnapshot[]
  query: (filter?: { id?: string, kind?: string }) => AgentTargetSnapshot[]
  act: (targetId: string, actionName: string, args?: Record<string, unknown>) => Promise<AgentActResult>
}

function onAgentAct(guard: AgentActGuard): () => void
function isAgentAction(): boolean
function registerAgentTarget(target: AgentTarget): { id: string, unregister: () => void }
```

四个函数都从 `~/lib/agent` 导入。

#### createAgent

| 成员 | 说明 |
| :--- | :--- |
| `snapshot` | 读出全部目标。每一项含 `id`、`kind`、`label`、目标自己给出的 `state` 与 `fields`，以及 `actions`（操作名、说明、参数说明）。 |
| `query` | 按 `id` 或 `kind` 筛选后读出。 |
| `act` | 执行一个操作，返回执行结果。从不抛错，失败都体现在返回值里。 |

`act` 的返回值：

| 情况 | 返回值 |
| :--- | :--- |
| 成功 | `{ ok: true, result, target }`。`result` 是操作的返回值，`target` 是执行后该目标的最新状态。 |
| 失败 | `{ ok: false, error }`。目标或操作不存在、操作返回了 `{ error }`、操作抛了异常。目标不存在时 `error` 里会列出可用的目标。 |
| 被取消 | `{ ok: false, cancelled: true, error }`。`error` 是守卫给出的理由。 |

`options.onBeforeAct` 是这个句柄自己的守卫，先于 `onAgentAct` 注册的守卫执行。

#### onAgentAct

注册应用级守卫，对所有句柄发起的操作生效，返回注销函数。守卫收到的参数：

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `source` | `'agent'` | 恒为 `agent`。 |
| `target` | `{ id, kind, label }` | 要操作的目标。 |
| `action` | `string` | 操作名。 |
| `args` | `Record<string, unknown>` | 代理给的参数。 |
| `cancel` | `(reason?: string) => void` | 取消这一步，操作不会执行。 |

调用 `cancel()` 或返回 `false` 都会取消。

#### isAgentAction

此刻是否处在代理发起的操作里。在组件的 `update:xxx` 等事件处理函数里读它，可以区分这次变更是代理改的还是用户改的。

#### registerAgentTarget

不经组件直接登记一个目标，返回实际使用的 `id` 与注销函数。组件里优先用 [`useAgentTarget`](https://reborn-ui.com/composables/use-agent-target)，它会随组件的挂载与卸载自动登记、注销。

### 使用示例

把代理桥包成两个工具，交给对话助手：

```ts
import { createAgent } from '~/lib/agent'

const agent = createAgent()

/** 交给模型的工具：名字、说明与执行函数。按你用的 SDK 的格式再包一层即可 */
export const uiTools = {
  ui_snapshot: {
    description: '读取当前页面上可操作的界面单元：各自的状态、可改的字段与可执行的操作。操作界面前先调用它。',
    execute: () => agent.snapshot(),
  },
  ui_act: {
    description: '对某个界面单元执行一个操作。target 与 action 取自 ui_snapshot 的返回。',
    execute: (input: { target: string, action: string, args?: Record<string, unknown> }) =>
      agent.act(input.target, input.action, input.args),
  },
}
```

应用级守卫：只读模式下拒绝代理的一切改动，其余情况记一条日志。

```vue
<script setup lang="ts">
import { onScopeDispose } from 'vue'
import { onAgentAct } from '~/lib/agent'

interface Props {
  /** 只读模式：代理只能看，不能改 */
  readonly?: boolean
}

const props = defineProps<Props>()

const off = onAgentAct((detail) => {
  if (props.readonly) {
    // 理由会原样返回给代理，它据此向用户解释为什么没做成
    detail.cancel('当前是只读模式，不能修改页面')
    return
  }
  console.info(`[代理] ${detail.target.label} → ${detail.action}`, detail.args)
})

onScopeDispose(off)
</script>
```

区分一次变更的来源：

```vue
<script setup lang="ts">
import { isAgentAction } from '~/lib/agent'

/** 筛选条件变化时上报埋点，带上是谁改的 */
function onFilterChange(value: string) {
  track('filter_change', { value, by: isAgentAction() ? 'agent' : 'user' })
}
</script>
```

### 使用说明

- **`act` 不抛错**：目标不存在、参数不合法、被守卫取消、操作内部抛异常，都以 `{ ok: false, error }` 返回。把返回值原样交给模型即可，`error` 里的说明就是它改正的依据。
- **守卫是同步的**：守卫在操作执行前依次同步调用，不等待 Promise。需要用户确认的场景，在守卫里先取消这一步并给出理由（如「需要用户确认」），由应用弹出确认框，用户同意后再用应用自己的代码执行。
- **`isAgentAction()` 只覆盖操作的同步部分**：操作的 `run` 同步执行期间它返回 `true`，`run` 返回之后（包括它返回的 Promise 等待期间）就是 `false`。这样设计是因为异步等待期间用户可能亲手操作了界面，不能把那些也算成代理的。相应地，操作要在 `run` 的同步部分完成状态变更，`watch` 的回调默认是异步的，读不到这个标记；在同步触发的事件处理函数里读。
- **登记表是页面级的**：所有 `createAgent()` 句柄读写的是同一张表，放在模块级。服务端渲染时不登记，`snapshot()` 返回空数组。
- **`snapshot` 每次都重新读取**：返回的是调用那一刻的状态，不是响应式对象。操作成功后的最新状态已经在 `act` 返回值的 `target` 里，不必再读一次。
- **把目标的数量控制在代理看得过来的范围**：`snapshot()` 的返回值会进入模型的上下文。页面上目标很多时，让工具接收 `kind` 参数并调用 `query({ kind })`。
- **代理桥不做权限控制**：能调用 `createAgent()` 的代码就能执行登记的全部操作。哪些操作可以开放给代理，由登记方（不登记危险操作）与守卫（按条件取消）共同把关。
