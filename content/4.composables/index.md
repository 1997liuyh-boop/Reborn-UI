---
title: 组合式函数
description: Reborn UI 随组件一起分发的组合式函数与工具函数，按表单、浮层、列表、交互、动效、代理分组，标明适用端与调用位置。
navigation: false
---

组件之间有不少要共用的逻辑：表单控件从 `RebornForm` 继承尺寸与禁用状态，抽屉、遮罩和加载层共用同一把页面滚动锁，下拉与气泡在宿主关闭时一起收起。这些逻辑放在 `composables/` 里，随组件源码一起进入你的项目。

这一节逐个说明它们的签名、行为和使用边界。封装自己的表单控件或浮层时直接复用它们，行为就和库内组件一致，不必另写一套再去对齐。

## 获取方式

`init` 按配置里的 `platform` 把对应一端的 `composables/` 与 `lib/` 复制到项目中，目标目录由 `composablesDir`（默认 `composables`）与 `libDir` 决定，之后就是你项目里的普通源码，可以直接修改。

```bash
npx reborn-ui@latest init
```

Web 端的源文件在仓库的 `app/composables`，UniApp 端在 `packages/uniapp-project/src/composables`。两端都有实现的（如 `useFieldGroup`）是两份独立的文件，差异写在各自文档的「两端差异」一节。

## 调用位置

| 命名 | 含义 | 在哪里调用 |
| :--- | :--- | :--- |
| `use` / `define` 开头 | 组合式函数：状态与清理跟随调用它的组件 | 组件 `setup` 顶层，或 `effectScope` 内 |
| 其余（如 `showLoading`） | 工具函数：调用一次就执行一次动作 | 事件回调等任意位置；不要放在 `setup` 顶层，否则组件一创建就会执行 |

卡片右上角的徽标是适用端，左下角标的是上表里的哪一类。

## 表单

让自定义控件接入 `RebornForm` 的尺寸、禁用与校验，以及封装组件时处理「受控 / 非受控」与「未传参数」的两个辅助函数。

::composables-list{category="表单"}
::

## 浮层

以编程方式打开对话框与抽屉、创建加载遮罩，多个浮层叠加时共用的滚动锁与关闭联动，以及自己封装浮层时要用到的定位、延时开合、触发器按键与焦点陷阱。

::composables-list{category="浮层"}
::

## 列表

长列表与可选列表的共用行为：定高虚拟滚动、打字定位、把选中项滚进可视区。

::composables-list{category="列表"}
::

## 交互

键盘快捷键与剪贴板。

::composables-list{category="交互"}
::

## 动效

选中滑块、列表进出场与布局动画的协调，主要给自己封装组件的人用。

::composables-list{category="动效"}
::

## 代理

让 AI 代理直接读写界面：组件登记自己的状态与可执行的操作，代理按名字调用；代理发起的每一步都可以被应用识别并取消。

::composables-list{category="代理"}
::

## 组件通信

父子组件之间登记与取用彼此实例。

::composables-list{category="组件通信"}
::

## 主题

::composables-list{category="主题"}
::

## 站点内部

只服务于本文档站、不随组件分发的函数，留作阅读站点源码时的参考。

::composables-list{category="站点内部"}
::
