---
name: reborn-ui
description: 使用 Reborn UI（Vue 3 / Nuxt 与 UniApp 双端组件库，组件以源码形式经 CLI 复制进项目）编写或修改界面时使用。涵盖组件选型与安装、props 与 ui 样式接口的查证方式、封装自定义组件时可复用的行为（受控模型、浮层定位与关闭、虚拟滚动、焦点陷阱等），以及让 AI 代理读写界面的代理桥。项目里出现 reborn-* 组件或 Reborn UI 的 components.json，或用户提到 Reborn UI 时触发。
---

# Reborn UI

Reborn UI 是一套双端组件库：Web 端面向 Vue 3 / Nuxt（Tailwind CSS v4 + tailwind-variants），UniApp 端面向小程序与 App。两端的组件尽量同名、同 props。
组件不是 npm 依赖，而是用 CLI 把**源码复制进项目**，之后就是项目里的普通文件，可以直接改。

文档站：https://reborn-ui.com

## 先查再写

这套库的 props、事件、插槽与样式键都以源码为准，其中一部分命名与 Element Plus、Ant Design 相反。**不要按其它组件库的印象写**，按下面的顺序查证：

1. **项目里已经安装的组件，直接读源码**。位置是 `components.json` 的 `componentsDir` 下以组件 id 命名的目录（默认 `components/<组件 id>/`）。
   每个组件目录下有 `<组件 id>.config.ts`，里面是样式变体与全部 `ui` 键。
2. **接了 MCP 就用 MCP**（见下文「MCP」）：`search_components` 找候选，`get_component` 读 props、事件、插槽与使用边界，`get_component_example` 取示例。
3. **两者都没有时**，读 `references/components.md` 选型，再打开表格里链接的组件文档页。

## 安装

```bash
# 一次性：写入 components.json，并把共用的 lib/ 与 composables/ 复制进项目
npx reborn-ui@latest init

# 按需添加组件（可一次多个），依赖的其它组件会一并装上
npx reborn-ui@latest add reborn-button reborn-dialog

# UniApp 项目
npx reborn-ui@latest init --platform uniapp
npx reborn-ui@latest add reborn-button --platform uniapp
```

组件 id 即安装名，全部 id 见 `references/components.md`。`--yes` 跳过交互，`--overwrite` 覆盖已存在的文件（会丢掉对组件源码的本地修改，先确认）。

## 选型时最容易错的几处

- 不可点击的小标签（状态、分类；Element / Ant 的 Tag）→ `reborn-badge`，不是 `reborn-button`。
- 图标或头像右上角的红点、数字（Element / Ant 的 Badge）→ `reborn-chip`，不是 `reborn-badge`。
- 一排互斥切换、选中块滑动（Ant 的 Segmented）→ `reborn-segmented`，不是 `reborn-tabs` 或一排按钮。
- 点选后执行动作的下拉菜单 → `reborn-dropdown`；从选项里取一个值 → `reborn-select`。
- 单句操作反馈 → `reborn-toast`；角落里带标题的通知 → `reborn-notification`；页内常驻提示条 → `reborn-alert`。
- 居中确认弹窗 → `reborn-dialog`；侧边滑入面板 → `reborn-drawer`；UniApp 底部弹层 → `reborn-popup`。
- 没有 `reborn-` 前缀的组件（`timeline`、`animated-list` 等）是社区移植的展示型组件，只有 Web 端，不要与同名的 `reborn-*` 混用。

## 写代码时的约定

- **显式导入组件**：`import RebornButton from '@/components/reborn-button/RebornButton.vue'`（前缀按 `components.json` 的 `aliasSymbol` 与 `componentsDir` 调整）。
  不要依赖自动导入：Nuxt 的 `pathPrefix` 设置不同，自动注册出来的名字就不同。`RebornTabPane` 这类与目录不同名的子组件尤其如此。
- **改样式走组件的接口，按这个顺序**：
  1. 已有 prop 能表达的直接用 prop（胶囊形用 `round`，不要写 `rounded-full`）。
  2. 其余用 `ui` 对象：`:ui="{ root: 'w-full', label: 'font-medium' }"`。键必须是该组件 `.config.ts` 里真实存在的，写错的键不报错也不生效。最外层元素也用 `ui.root` / `ui.base`，不是裸 `class`。
  3. `ui` 里没有对应键时才退回插槽加工具类。
  不要用套一层 `div`、`:deep()`、改组件内部类名的方式改样式。
- **颜色与尺寸用设计令牌**：Web 端用 Tailwind 类（`bg-gray-1`、`bg-primary-6`），其中 `gray-1` 到 `gray-10` 是随明暗主题反转的色阶，面板底色用 `bg-gray-1`，不要写 `dark:bg-gray-9`。UniApp 端尺寸用 `rpx`。
- **Vue 写法**：`<script setup lang="ts">`，`v-model` 用 `defineModel`，props 用接口式 `defineProps<Props>()`。
- **两端不通用的部分**：`ui` 键、部分 props 与事件在 Web 与 UniApp 上不同，组件文档的「两端差异对照」一节逐条列出。给 UniApp 写代码时不要照搬 Web 的示例。

## 封装自己的组件：复用行为

受控与非受控的 `v-model`、接入 `RebornForm` 的尺寸与校验、浮层定位与点击外部关闭、页面滚动锁、定高虚拟滚动、焦点陷阱、键入定位——这些库内组件共用的逻辑都以源码形式在项目的 `composables/` 与 `lib/` 里。
封装表单控件、下拉、浮层时先看 `references/behaviors.md`，有现成的就直接用，行为才与库内组件一致（例如自己另写一套滚动锁，会和对话框的锁互相解开）。

清单里每一项都链接到文档页，写了签名、示例与使用边界。以 `use` / `define` 开头的要在组件 `setup` 顶层调用，其余是随处可调用的函数。

## 让 AI 代理操作界面：代理桥

需要让对话助手、浏览器内置代理（WebMCP）直接读写页面上的表单或面板时，不要让它看截图、模拟点击。用代理桥：组件通过 `useAgentTarget` 登记自己的状态与可执行的操作，代理一侧通过 `createAgent()` 的 `snapshot()` / `act()` 按名字读取与调用；代理发起的每一步都带 `source: 'agent'` 标记，应用可以用 `onAgentAct` 拦截或取消。

接口、示例与注意事项见 `references/agent-bridge.md`。

## MCP

项目接了 Reborn UI 的 MCP 时优先用它，数据比本 skill 里的索引完整（含 props、示例源码、设计稿节点到组件的映射）。

```bash
# 文档站的远程端点（Streamable HTTP）
claude mcp add --transport http reborn-ui https://reborn-ui.com/mcp
```

常用工具：`search_components`（按描述或其它库的叫法找组件）、`get_component`（props / 事件 / 插槽 / 使用边界，传 `platform` 取对应一端）、`get_component_example`、`get_install_command`、`list_behaviors` / `get_behavior`（行为清单与文档）。本地 stdio 版还提供 `match_design_nodes`（设计稿节点 → 组件）与 `check_usage`（检查模板里的 `ui` 键与枚举取值）。

## 参考文件

- `references/components.md`：全部组件的 id、适用端与一句话用途，按分类排列，带文档链接。选型时读。
- `references/behaviors.md`：可复用的行为清单，带源文件位置与文档链接。封装组件时读。
- `references/agent-bridge.md`：代理桥的完整接口与示例。接入 AI 代理时读。
