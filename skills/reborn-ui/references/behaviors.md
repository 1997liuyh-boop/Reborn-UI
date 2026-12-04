# 行为清单

<!-- 此文件由 pnpm kb:build 生成，请勿手改；内容来自 knowledge/index.json 与 content/ 下的文档 -->

「行为」是组件之间共用的逻辑：受控与非受控、浮层定位与关闭、虚拟滚动、焦点管理等。它们以源码形式随 `reborn-ui init` 进入项目
（Web 端在 `composables/` 与 `lib/`，UniApp 端在 `src/composables/`），封装自己的组件时直接复用，行为就与库内组件一致。
动手前先读对应的文档页：每一页都写了签名、示例和使用边界。

## 表单

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`useControlledModel`](https://reborn-ui.com/composables/use-controlled-model) | Web / UniApp | `app/composables/useControlledModel.ts`<br>`packages/uniapp-project/src/composables/useControlledModel.ts` | 给自定义组件的 v-model 同时提供受控与非受控两种用法，按调用方是否传值决定读父级值还是内部值，含布尔简写 useBooleanModel。 |
| [`useFieldGroup`](https://reborn-ui.com/composables/use-field-group) | Web / UniApp | `app/composables/useFieldGroup.ts`<br>`packages/uniapp-project/src/composables/useFieldGroup.ts` | 表单三层状态共享：useFieldGroup 管字段与错误，useFieldGroupItem 管表单项，useFormInject 让控件继承表单的尺寸、禁用与校验。 |
| [`useRawProp`](https://reborn-ui.com/composables/use-raw-prop) | Web / UniApp | `app/composables/useRawProp.ts`<br>`packages/uniapp-project/src/composables/useRawProp.ts` | 读取使用方在组件标签上实际写的属性：有没有写（包括显式写成 undefined）以及写的原始值，不受组件默认值与布尔转换的影响。 |

## 浮层

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`resolveFloatingPosition`](https://reborn-ui.com/composables/resolve-floating-position) | Web | `app/lib/floating.ts` | 浮层定位的纯计算：按方位把面板摆到触发器旁边，放不下时翻到对侧，再沿交叉轴挪回视口内，Popover、Tooltip、ContextMenu 等共用同一套规则。 |
| [`showLoading`](https://reborn-ui.com/composables/show-loading) | Web | `app/composables/useLoading.ts` | 服务式加载遮罩：在逻辑代码中创建全屏或局部遮罩，返回可关闭、可更新的实例，对应 Element Plus 的 ElLoading.service。 |
| [`useDelayedToggle`](https://reborn-ui.com/composables/use-delayed-toggle) | Web | `app/composables/useDelayedToggle.ts` | 延时开合：悬停触发的浮层用它避免指针路过就弹出、稍一离开就消失，开与关共用一个定时器，新请求顶掉还没到点的旧请求。 |
| [`useFloatingDismiss`](https://reborn-ui.com/composables/use-floating-dismiss) | Web | `app/composables/useFloatingDismiss.ts` | 浮层的外部关闭判定：在浮层外按下、带动触发器位移的滚动、焦点移进 iframe 时回调，嵌套的子浮层不算外部。 |
| [`useFloatingHost`](https://reborn-ui.com/composables/use-floating-host) | Web | `app/composables/useFloatingHost.ts` | 弹窗、抽屉把自身的显隐提供给内部的下拉、气泡与文字提示，容器关闭时这些传送到 body 的浮层一并收起。 |
| [`useFocusTrap`](https://reborn-ui.com/composables/use-focus-trap) | Web | `app/composables/useFocusTrap.ts` | 焦点陷阱：模态浮层打开期间把 Tab 圈在容器内，关闭后把焦点还给打开前的元素，另导出 getFocusableElements。 |
| [`useGlobalScrollLock`](https://reborn-ui.com/composables/use-global-scroll-lock) | Web | `app/composables/useGlobalScrollLock.ts` | 全局共享计数的页面滚动锁，自建全屏层与 RebornDialog、RebornDrawer、RebornOverlay、showLoading 叠加时不会互相解锁。 |
| [`useLockScroll`](https://reborn-ui.com/composables/use-lock-scroll) | UniApp | `packages/uniapp-project/src/composables/useLockScroll.ts` | UniApp H5 端的页面滚动锁：传入「是否需要锁定」的函数，展开时锁住页面滚动，多个遮罩叠加时共享计数，最后一个关闭才解锁。 |
| [`useOverlay`](https://reborn-ui.com/composables/use-overlay) | Web | `app/composables/useOverlay.ts` | 以编程方式管理 Dialog、Drawer 及其二次封装组件的打开、关闭、更新和销毁，支持异步确认，实例随创建者的作用域自动注销。 |
| [`useTriggerKeydown`](https://reborn-ui.com/composables/use-trigger-keydown) | Web | `app/composables/useTriggerKeydown.ts` | 浮层触发器的按键约定：收起时按 ↓、Enter、空格展开，展开时按 Esc 收起，返回是否接管了这次按键。 |

## 列表

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`useScrollIntoContainer`](https://reborn-ui.com/composables/use-scroll-into-container) | Web | `app/composables/useScrollIntoContainer.ts` | 把元素滚进它最近的滚动容器，不连带滚动页面与其它祖先容器，平滑滚动用自带的补间，RebornMenu 定位到选中项时用它。 |
| [`useTypeahead`](https://reborn-ui.com/composables/use-typeahead) | Web | `app/composables/useTypeahead.ts` | 键入定位：在列表上直接打字，跳到以所打内容开头的那一项，连按同一个字符在匹配项之间轮换，行为同原生 select。 |
| [`useVirtualList`](https://reborn-ui.com/composables/use-virtual-list) | Web | `app/composables/useVirtualList.ts` | 定高列表的虚拟窗口：按滚动距离算出该渲染哪一段，只做计算不碰 DOM，RebornSelect、RebornTree、RebornTransfer 的虚拟滚动共用它。 |

## 交互

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`copyToClipboard`](https://reborn-ui.com/composables/copy-to-clipboard) | Web | `app/utils/copyToClipboard.ts` | 文档站自用的命令式工具：把文本写入系统剪贴板，按结果弹出 Nuxt UI 的成功或失败 Toast，并返回是否写入成功。不随 CLI 分发。 |
| [`defineShortcuts`](https://reborn-ui.com/composables/define-shortcuts) | Web | `app/composables/defineShortcuts.ts` | 注册全局键盘快捷键，支持组合键、链式快捷键、输入框焦点控制和布局无关模式。 |
| [`useClipboardFeedback`](https://reborn-ui.com/composables/use-clipboard-feedback) | Web | `app/composables/useClipboardFeedback.ts` | 复制文本并给出两个会在 2 秒后自动复位的状态（已复制 / 复制失败），用来在按钮旁就地显示结果；HTTP 访问时退回选区复制。 |

## 动效

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`useLayoutAnimation`](https://reborn-ui.com/composables/use-layout-animation) | Web | `app/composables/useLayoutAnimation.ts` | 后代把「正在做布局动画」的状态登记给祖先布局容器，祖先据此暂缓测量、动画结束后再统一刷新；RebornCollapse 与 RebornSticky 靠它协作。 |
| [`useLiquidSlider`](https://reborn-ui.com/composables/use-liquid-slider) | Web | `app/composables/useLiquidSlider.ts` | 选中滑块的落位与液体形变：把量到的选中项矩形写成滑块的行内样式，切换时先朝目标拉长再收拢，Tabs、Radio、Segmented 共用。 |
| [`useMotionList`](https://reborn-ui.com/composables/use-motion-list) | Web | `app/composables/useMotionList.ts` | 给 TransitionGroup 列表加上入场、离场与其余项补位的动画，节点的增删仍由 Vue 管理，动画随调用方的作用域结束。 |

## 代理

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`createAgent`](https://reborn-ui.com/composables/create-agent) | Web | `app/lib/agent.ts` | 代理桥的读写入口：snapshot 读出页面上登记的全部目标，act 按名字执行操作；每一步都带 source 为 agent 的标记，应用可以用 onAgentAct 识别并取消。 |
| [`useAgentTarget`](https://reborn-ui.com/composables/use-agent-target) | Web | `app/composables/useAgentTarget.ts` | 把组件登记为 AI 代理可读写的目标：声明它的当前状态和能执行的操作，代理通过代理桥读取与调用，不靠截图和点击坐标。 |

## 组件通信

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`useChildren`](https://reborn-ui.com/composables/use-children) | UniApp | `packages/uniapp-project/src/composables/useChildren.ts` | 父组件收集插槽里的子组件实例并维护它们的顺序，子组件用配套的 useParent 取到父组件提供的数据和自己的序号。 |

## 主题

| 名称 | 适用端 | 源文件 | 说明 |
| :--- | :--- | :--- | :--- |
| [`useDarkMode`](https://reborn-ui.com/composables/use-dark-mode) | UniApp | `packages/uniapp-project/src/composables/useDarkMode.ts` | UniApp 端全应用共享的暗色模式开关：记住用户的选择，H5 上同步 html 的 dark 类，页面栈里的每一页读到的都是同一份状态。 |

源文件一栏是它在 Reborn UI 仓库里的位置。在用户项目里，Web 端的 `app/composables/x.ts`、`app/lib/x.ts` 分别对应 `components.json` 里
`composablesDir`、`libDir` 指向的目录；`app/utils/` 下的不随 `init` 分发，需要时照文档自行实现。
