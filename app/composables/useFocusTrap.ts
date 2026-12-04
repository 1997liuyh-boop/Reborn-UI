import type { MaybeRefOrGetter } from "vue";
import { toValue } from "vue";

const FOCUSABLE_SELECTOR = "a[href],button,input,textarea,select,[tabindex],[contenteditable='true']";

/** 元素是否真的显示着：祖先 display:none（v-show 收起的区块、未激活的标签页）里的控件也要排除 */
function isVisible(element: HTMLElement, container: HTMLElement): boolean {
  if (typeof element.checkVisibility === "function") return element.checkVisibility({ visibilityProperty: true });
  // 不支持 checkVisibility 的环境：visibility 会继承，看自身即可；display 要逐级向上查到容器
  if (getComputedStyle(element).visibility === "hidden") return false;
  for (let node: HTMLElement | null = element; node; node = node === container ? null : node.parentElement) {
    if (getComputedStyle(node).display === "none") return false;
  }
  return true;
}

/** 容器内按 Tab 能到达的元素，顺序同文档顺序；禁用、隐藏、inert 内的不算 */
export function getFocusableElements(container: HTMLElement | null | undefined): HTMLElement[] {
  if (!container) return [];
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter((element) => {
    if (element.tabIndex < 0) return false;
    if (element.matches(":disabled,[hidden],input[type='hidden']")) return false;
    if (element.closest("[inert],[hidden]")) return false;
    return isVisible(element, container);
  });
}

export interface FocusTrapOptions {
  /** 圈住焦点的容器；自身应可聚焦（tabindex="-1"），内部没有可聚焦元素时焦点落在它上面 */
  container: MaybeRefOrGetter<HTMLElement | null | undefined>;
  /** 为 false 时 handleTab / handleFocusin 不处理；缺省 true */
  enabled?: MaybeRefOrGetter<boolean>;
}

/**
 * 焦点陷阱：模态浮层打开期间把 Tab 圈在容器内，关闭后把焦点还给打开前的元素。
 * 只提供处理函数，不自行监听：多层浮层叠加时由调用方判断自己是不是最上层，再决定要不要交给它处理。
 */
export function useFocusTrap(options: FocusTrapOptions) {
  let previousFocus: HTMLElement | null = null;

  const container = () => toValue(options.container) ?? null;
  const enabled = () => toValue(options.enabled) !== false;

  /** 把焦点移进容器：优先 [autofocus]，其次第一个可聚焦元素，都没有就落在容器自身 */
  function focusFirst() {
    const root = container();
    if (!root) return;
    const target = root.querySelector<HTMLElement>("[autofocus]") ?? getFocusableElements(root)[0] ?? root;
    target.focus({ preventScroll: true });
  }

  /**
   * 只记下当前焦点、不移动焦点。浮层在打开之初调用，等面板渲染或入场动画结束后再 focusFirst：
   * 中间若有子组件挂载时自行聚焦，仍能还给打开前的元素
   */
  function capture() {
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && !container()?.contains(active)) previousFocus = active;
  }

  /** 进入陷阱：记下当前焦点（已在容器内的不记），再把焦点移进容器 */
  function activate() {
    capture();
    focusFirst();
  }

  /** 离开陷阱：把焦点还给进入前的元素；它已不在文档里就不动 */
  function deactivate() {
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }

  /** keydown 里调用：是 Tab 且到了首尾边界（或焦点在容器外）时接管并返回 true */
  function handleTab(event: KeyboardEvent): boolean {
    if (event.key !== "Tab" || !enabled()) return false;
    const root = container();
    if (!root) return false;
    const elements = getFocusableElements(root);
    const first = elements[0];
    const last = elements.at(-1);
    if (!first || !last) {
      event.preventDefault();
      root.focus({ preventScroll: true });
      return true;
    }
    const active = document.activeElement;
    const atEdge = event.shiftKey ? active === first || active === root : active === last;
    if (!root.contains(active) || atEdge) {
      event.preventDefault();
      // 回绕的目标可能已滚出可视区，这里要让浏览器把它滚回来
      (event.shiftKey ? last : first).focus();
      return true;
    }
    return false;
  }

  /** focusin 里调用：焦点跑到容器外（鼠标点了页面别处）时拉回来，拉回了返回 true */
  function handleFocusin(event: FocusEvent): boolean {
    const root = container();
    if (!enabled() || !root || root.contains(event.target as Node | null)) return false;
    focusFirst();
    return true;
  }

  return { capture, activate, deactivate, focusFirst, handleTab, handleFocusin };
}
