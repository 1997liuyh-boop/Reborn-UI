/* eslint-disable regexp/no-super-linear-backtracking */
/* eslint-disable regexp/no-useless-quantifier */
import type { MaybeRefOrGetter } from 'vue'
import { useActiveElement, useDebounceFn, useEventListener } from '@vueuse/core'
import { computed, effectScope, toValue } from 'vue'

/** 快捷键回调函数类型 */
export type Handler = (event?: KeyboardEvent) => void

/**
 * 单个快捷键的配置项
 */
export interface ShortcutConfig {
  /** 按下快捷键时执行的回调 */
  handler: Handler
  /**
   * 当焦点在输入框内时是否仍然生效。
   * - `false`（默认）：输入框聚焦时禁用
   * - `true`：任何输入框聚焦时仍生效
   * - `string`：仅当聚焦的 input 的 `name` 属性匹配时才生效
   */
  usingInput?: string | boolean
}

/**
 * 快捷键配置映射表。
 *
 * 键名格式说明：
 * - **组合键**：使用 `_` 连接修饰符和按键，如 `'meta_k'`、`'ctrl_shift_f'`
 * - **链式键**：使用 `-` 连接两个按键，表示依次按下，如 `'g-h'`（先按 g 再按 h）
 * - 值为 `false | null | undefined` 时表示禁用该快捷键
 */
export interface ShortcutsConfig {
  [key: string]: ShortcutConfig | Handler | false | null | undefined
}

/**
 * `defineShortcuts` 的选项参数
 */
export interface ShortcutsOptions {
  /** 链式快捷键两次按键之间的最大间隔（毫秒），超时后重置。默认 800ms */
  chainDelay?: number
  /**
   * 是否启用布局无关模式。
   * 启用后使用 `event.code`（物理键位）而非 `event.key`（字符输出），
   * 避免非 QWERTY 键盘布局（如 AZERTY、Dvorak）导致快捷键失效。
   */
  layoutIndependent?: boolean
}

/** 经过解析后的内部快捷键结构（只取决于配置，与焦点无关） */
interface Shortcut {
  handler: Handler
  /** 输入框聚焦时是否生效，原样保留配置值；是否启用在按键时按当时的焦点现算 */
  usingInput?: string | boolean
  /** 是否为链式快捷键（如 `g-h`） */
  chained: boolean
  /** 匹配用的按键标识（`event.key` 或 `event.code`） */
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/** 用于 `extractShortcuts` 的菜单项结构（兼容 ContextMenu / CommandPalette 等组件） */
export interface ShortcutItem {
  kbds?: string[]
  onSelect?: Handler
  onClick?: Handler
  children?: ShortcutItem[] | ShortcutItem[][]
  items?: ShortcutItem[] | ShortcutItem[][]
}

// ─── 正则与常量 ───

/** 匹配链式快捷键格式：至少两段由 `-` 连接，如 `g-h` */
const chainedShortcutRegex = /^[^-]+.*-.*[^-]+$/
/** 匹配组合快捷键格式：至少两段由 `_` 连接，如 `meta_k` */
const combinedShortcutRegex = /^[^_]+.*_.*[^_]+$/
/** 需要单独匹配 Shift 状态的特殊键（这些键在按住 Shift 时仍应正确识别） */
const shiftableKeys = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab', 'escape', 'enter', 'backspace']

// ─── 工具函数 ───

/**
 * 将人类可读的按键名转换为 `KeyboardEvent.code` 格式。
 * 用于 `layoutIndependent` 模式下的物理键位匹配。
 *
 * @example
 * convertKeyToCode('a')      // → 'KeyA'
 * convertKeyToCode('3')      // → 'Digit3'
 * convertKeyToCode('f5')     // → 'F5'
 * convertKeyToCode('enter')  // → 'Enter'
 */
function convertKeyToCode(key: string) {
  // 单个字母 → KeyX
  if (/^[a-z]$/i.test(key)) {
    return `Key${key.toUpperCase()}`
  }

  // 单个数字 → DigitX
  if (/^\d$/.test(key)) {
    return `Digit${key}`
  }

  // 功能键 → FX
  if (/^f\d+$/i.test(key)) {
    return key.toUpperCase()
  }

  // 特殊键查表
  const specialKeys: Record<string, string> = {
    space: 'Space',
    enter: 'Enter',
    escape: 'Escape',
    tab: 'Tab',
    backspace: 'Backspace',
    delete: 'Delete',
    arrowup: 'ArrowUp',
    arrowdown: 'ArrowDown',
    arrowleft: 'ArrowLeft',
    arrowright: 'ArrowRight',
    home: 'Home',
    end: 'End',
    pageup: 'PageUp',
    pagedown: 'PageDown',
    insert: 'Insert',
    '/': 'Slash',
    '\\': 'Backslash',
    '.': 'Period',
    ',': 'Comma',
    ';': 'Semicolon',
    '\'': 'Quote',
    '[': 'BracketLeft',
    ']': 'BracketRight',
    '-': 'Minus',
    '=': 'Equal',
    '`': 'Backquote',
  }

  return specialKeys[key.toLowerCase()] || key
}

/** 默认模式按 event.key 匹配，空格键的 key 是一个空格字符；配置里写 space 更易读，这里换成实际的键值 */
function normalizeKeyName(key: string) {
  return key === 'space' ? ' ' : key
}

/**
 * 检测当前平台是否为 macOS / iOS。
 * 用于自动将 `meta` 修饰符映射为 `ctrl`（非 Mac 平台）。
 */
function isMacPlatform() {
  if (typeof navigator === 'undefined') {
    return false
  }

  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
}

/**
 * 从菜单项列表中自动提取快捷键映射。
 *
 * 遍历具有 `kbds` 属性的菜单项，将其快捷键描述与对应的
 * `onSelect` / `onClick` 回调组合为 `defineShortcuts` 可用的配置。
 *
 * @param items - 菜单项数组（支持嵌套和分组）
 * @param separator - 快捷键各段之间的连接符，默认 `_`（组合键）
 * @returns 可直接传入 `defineShortcuts` 的配置对象
 *
 * @example
 * ```ts
 * const shortcuts = extractShortcuts(contextMenuItems)
 * defineShortcuts(shortcuts)
 * ```
 */
export function extractShortcuts(items: ShortcutItem[] | ShortcutItem[][], separator: '_' | '-' = '_') {
  const shortcuts: Record<string, Handler> = {}

  function traverse(currentItems: ShortcutItem[]) {
    currentItems.forEach((item) => {
      // 如果菜单项同时拥有快捷键描述和点击回调，注册为快捷键
      if (item.kbds?.length && (item.onSelect || item.onClick)) {
        shortcuts[item.kbds.join(separator)] = item.onSelect || item.onClick as Handler
      }

      // 递归遍历嵌套子项
      if (item.children) {
        traverse(item.children.flat())
      }

      if (item.items) {
        traverse(item.items.flat())
      }
    })
  }

  traverse(items.flat())

  return shortcuts
}

/**
 * 定义全局键盘快捷键。
 *
 * 支持两种快捷键模式：
 * 1. **组合键**（`_` 分隔）：同时按下多个键，如 `'meta_k'`、`'ctrl_shift_f'`
 * 2. **链式键**（`-` 分隔）：依次按下两个键，如 `'g-h'`（类似 Vim 的前缀键）
 *
 * 特性：
 * - 自动处理 macOS/Windows 平台差异（`meta` ↔ `ctrl`）
 * - 输入框聚焦时默认禁用快捷键，可通过 `usingInput` 覆盖
 * - 支持 `layoutIndependent` 模式兼容非 QWERTY 键盘
 * - 链式键超时自动重置（默认 800ms）
 *
 * @param config - 快捷键配置（支持响应式，配置变化时自动更新）
 * @param options - 可选参数
 * @returns `useEventListener` 的清理函数
 *
 * @example
 * ```ts
 * defineShortcuts({
 *   // 组合键：Cmd/Ctrl + K 打开搜索
 *   meta_k: () => openSearch(),
 *   // 链式键：依次按 g → h 跳转首页
 *   'g-h': () => navigateTo('/'),
 *   // 带配置的快捷键：在输入框中也生效
 *   escape: { handler: () => closeDialog(), usingInput: true },
 * })
 * ```
 */
export function defineShortcuts(config: MaybeRefOrGetter<ShortcutsConfig>, options: ShortcutsOptions = {}) {
  /** 记录最近按下的键序列，用于匹配链式快捷键；只在按键逻辑里读写、从不渲染，用普通数组 */
  const chainedInputs: string[] = []
  // 焦点追踪与按键监听收进同一个作用域，返回的清理函数一次停掉全部；
  // 在组件 setup 里调用时它是组件作用域的子作用域，照常随组件销毁
  const scope = effectScope()
  /** 当前获得焦点的 DOM 元素 */
  const activeElement = scope.run(() => useActiveElement())!
  const layoutIndependent = options.layoutIndependent ?? false
  /** 是否为 macOS / iOS：平台不会变，首次解析时求值一次（解析只在客户端按键时发生） */
  let macPlatform: boolean | undefined
  const isMac = () => (macPlatform ??= isMacPlatform())
  /** shiftableKeys 转换为 code 格式，用于 layoutIndependent 模式 */
  const shiftableCodes = shiftableKeys.map(key => convertKeyToCode(key))

  /** 清空链式键输入缓冲区 */
  const clearChainedInput = () => {
    chainedInputs.length = 0
  }

  /** 防抖版清空：超过 chainDelay 未输入下一个键时自动重置 */
  const debouncedClearChainedInput = useDebounceFn(clearChainedInput, options.chainDelay ?? 800)

  /**
   * 检测当前焦点是否在输入类元素上。
   * - 返回 `false`：焦点不在输入元素上
   * - 返回 `true`：焦点在匿名输入元素上（无 name 属性）
   * - 返回 `string`：焦点所在输入元素的 name 属性值
   */
  const usingInput = computed(() => {
    const tagName = activeElement.value?.tagName
    const contentEditable = activeElement.value?.contentEditable
    const isInputElement = tagName === 'INPUT' || tagName === 'TEXTAREA' || contentEditable === 'true' || contentEditable === 'plaintext-only'

    if (!isInputElement) {
      return false
    }

    // 有 name 属性则返回名称，否则返回 true
    return ((activeElement.value as HTMLInputElement | HTMLTextAreaElement | null)?.name as string) || true
  })

  /** 按当时的焦点判断快捷键是否启用：默认输入框聚焦时禁用，配置为字符串时只在对应 name 的输入框里生效 */
  const isEnabled = (shortcut: Shortcut) => {
    if (!shortcut.usingInput) return !usingInput.value
    if (typeof shortcut.usingInput === 'string') return usingInput.value === shortcut.usingInput
    return true
  }

  /**
   * 将用户传入的配置解析为标准化的 Shortcut 数组。
   * 只依赖 config：焦点变化不会触发整表重新解析，是否启用在按键时现算。
   */
  const shortcuts = computed<Shortcut[]>(() => {
    const parsed = Object.entries(toValue(config)).map(([key, shortcutConfig]) => {
      // 值为 falsy 时跳过
      if (!shortcutConfig) {
        return null
      }

      let shortcut: Partial<Shortcut>

      // ─── 格式校验 ───
      // 含 `-` 但不匹配链式格式的键名（如以 `-` 开头/结尾）
      if (key.includes('-') && key !== '-' && !key.includes('_') && !chainedShortcutRegex.test(key)) {
        console.warn(`[Shortcut] 无效的快捷键：${key}`)
      }

      // 含 `_` 但不匹配组合格式的键名
      if (key.includes('_') && key !== '_' && !combinedShortcutRegex.test(key)) {
        console.warn(`[Shortcut] 无效的快捷键：${key}`)
      }

      // ─── 判断类型：链式 or 组合 ───
      const chained = key.includes('-') && key !== '-' && !key.includes('_')

      if (chained) {
        // 链式快捷键：不需要修饰符，仅匹配按键序列
        shortcut = {
          key: layoutIndependent
            ? key.split('-').map(part => convertKeyToCode(part)).join('-')
            : key.toLowerCase().split('-').map(normalizeKeyName).join('-'),
          metaKey: false,
          ctrlKey: false,
          shiftKey: false,
          altKey: false,
        }
      }
      else {
        // 组合快捷键：解析修饰符和基础按键
        const keySplit = key.toLowerCase().split('_')
        // 过滤掉所有修饰符标识，剩余部分为实际按键
        let baseKey = keySplit.filter(part => !['meta', 'command', 'ctrl', 'shift', 'alt', 'option'].includes(part)).join('_')

        baseKey = layoutIndependent ? convertKeyToCode(baseKey) : normalizeKeyName(baseKey)

        shortcut = {
          key: baseKey,
          metaKey: keySplit.includes('meta') || keySplit.includes('command'),
          ctrlKey: keySplit.includes('ctrl'),
          shiftKey: keySplit.includes('shift'),
          altKey: keySplit.includes('alt') || keySplit.includes('option'),
        }
      }

      shortcut.chained = chained

      // ─── 跨平台修饰符适配 ───
      // 非 macOS 平台：将 meta（⌘）自动映射为 ctrl
      if (!isMac() && shortcut.metaKey && !shortcut.ctrlKey) {
        shortcut.metaKey = false
        shortcut.ctrlKey = true
      }

      // ─── 绑定 handler ───
      if (typeof shortcutConfig === 'function') {
        shortcut.handler = shortcutConfig
      }
      else {
        shortcut = {
          ...shortcut,
          handler: shortcutConfig.handler,
        }
      }

      if (!shortcut.handler) {
        console.warn('[Shortcut] 无效的处理函数')
        return null
      }

      // 只记下配置，是否启用在按键时按当时的焦点判断
      shortcut.usingInput = typeof shortcutConfig === 'function' ? undefined : shortcutConfig.usingInput

      return shortcut as Shortcut
    }).filter(Boolean) as Shortcut[]

    // 单键与链式的首键相同（g 与 g-h）时，按下 g 就命中单键并清空序列，链式永远等不到第二个键
    const singles = new Set(parsed.filter(item => !item.chained && !item.metaKey && !item.ctrlKey && !item.altKey && !item.shiftKey).map(item => item.key))
    for (const item of parsed) {
      const first = item.chained ? item.key.split('-')[0]! : ''
      if (first && singles.has(first)) console.warn(`[Shortcut] 链式快捷键 ${item.key} 不会触发：首键 ${first} 已注册为单键快捷键`)
    }
    return parsed
  })

  /**
   * 全局 keydown 事件处理器。
   *
   * 执行流程：
   * 1. 将按键追加到链式输入缓冲区
   * 2. 优先尝试匹配链式快捷键（检查最后两次按键）
   * 3. 若无链式匹配，再尝试匹配组合快捷键（检查修饰符 + 按键）
   * 4. 均无匹配时启动防抖清空计时器
   */
  const onKeyDown = (event: KeyboardEvent) => {
    if (!event.key) {
      return
    }

    // 判断当前按键类型，用于后续 Shift 状态的精确匹配
    const alphabetKey = layoutIndependent ? /^Key[A-Z]$/i.test(event.code) : /^[a-z]{1}$/i.test(event.key)
    const shiftableKey = layoutIndependent ? shiftableCodes.includes(event.code) : shiftableKeys.includes(event.key.toLowerCase())

    // 链式快捷键不带修饰键：按着 Ctrl / Meta / Alt 的按键不进序列，也打断已经按了一半的序列，
    // 否则按住 Ctrl 依次按 g、h 会命中 g-h，把浏览器的 Ctrl+H 吞掉。Shift 放行（大写锁定、按住 Shift 输入）
    const modified = event.metaKey || event.ctrlKey || event.altKey
    if (modified) chainedInputs.splice(0, chainedInputs.length)
    // 追加到链式输入缓冲区；配置的链式键名已转成小写，按键也统一小写，大写锁定或按住 Shift 时同样能匹配
    else chainedInputs.push(layoutIndependent ? event.code : event.key.toLowerCase())

    // ─── 1. 链式快捷键匹配 ───
    if (!modified && chainedInputs.length >= 2) {
      // 取最后两次按键拼接为链式键名
      const chainedKey = chainedInputs.slice(-2).join('-')

      for (const shortcut of shortcuts.value.filter(item => item.chained)) {
        if (shortcut.key !== chainedKey) {
          continue
        }

        if (isEnabled(shortcut)) {
          event.preventDefault()
          shortcut.handler(event)
        }

        clearChainedInput()
        return
      }
    }

    // ─── 2. 组合快捷键匹配 ───
    for (const shortcut of shortcuts.value.filter(item => !item.chained)) {
      // 匹配按键标识
      if (layoutIndependent) {
        // 对照表之外的键名原样保留（如 numpadenter），与 event.code 不区分大小写比较
        if (event.code.toLowerCase() !== shortcut.key.toLowerCase()) {
          continue
        }
      }
      else if (event.key.toLowerCase() !== shortcut.key) {
        continue
      }

      // 匹配修饰符状态
      if (event.metaKey !== shortcut.metaKey) {
        continue
      }

      if (event.ctrlKey !== shortcut.ctrlKey) {
        continue
      }

      if (event.altKey !== shortcut.altKey) {
        continue
      }

      // Shift 键的精确匹配逻辑：
      // 对于字母键、可 shift 键、或配置中明确要求 shift、或在 meta/ctrl 组合下按了 shift，
      // 必须严格匹配 shift 状态；其他情况下忽略 shift 差异
      if ((alphabetKey || shiftableKey || shortcut.shiftKey || (event.shiftKey && (event.metaKey || event.ctrlKey))) && event.shiftKey !== shortcut.shiftKey) {
        continue
      }

      if (isEnabled(shortcut)) {
        event.preventDefault()
        shortcut.handler(event)
      }

      clearChainedInput()
      return
    }

    // 无匹配时启动防抖清空，避免残留的链式输入干扰后续匹配
    debouncedClearChainedInput()
  }

  // 注册全局 keydown 监听，返回清理函数（连同焦点追踪一起停掉）
  scope.run(() => useEventListener('keydown', onKeyDown))
  return () => scope.stop()
}
