import type { Ref } from 'vue';
import { useScrollLock } from '@vueuse/core';
import { effectScope, getCurrentScope, onScopeDispose } from 'vue';

/**
 * 全局滚动锁（引用计数）
 *
 * ⚠️ 根因：若 RebornOverlay 与 v-loading / showLoading 各自维护一套锁，
 * 一方释放时会把另一方仍需要的锁一并解开（互相踩踏）。
 * ✅ 修复：所有使用方共享同一个模块级计数器，计数 > 0 开锁、归零才真正解锁。
 */

// 模块级共享状态：Drawer / Overlay / v-loading / showLoading 共用
let globalLockCount = 0;
let isHtmlLocked: Ref<boolean> | null = null;
/**
 * 上锁时给根元素写的滚动条占位，记下原来的行内值以便还原；null 表示本模块没有写过。
 * 直接写行内样式而不是加 Tailwind 类：文件复制进使用方项目后，Tailwind 未必扫描得到这个文件，类名加上了也没有样式
 */
let previousScrollbarGutter: string | null = null;

/**
 * 获取一个全局滚动锁的使用凭据
 * - 每个调用方持有独立的持锁标记，acquire / release 幂等（重复调用不会重复计数）
 * - 仅锁实际页面滚动元素，不改变 body 的滚动容器语义，禁止手写间距补偿
 * - 在组件 setup / effectScope 内调用时，作用域销毁会自动 release 兜底：调用方漏写释放也不会把整站滚动锁死。
 *   需要比调用方活得更久的持锁者（如服务式加载遮罩）要在独立作用域里调用
 */
export function useGlobalScrollLock() {
  // 当前调用方是否持有锁（闭包内独立标记）
  let lockedByMe = false;

  /** 上锁：首次调用使全局计数 +1，计数 > 0 时锁定页面滚动 */
  const acquire = () => {
    // SSR 安全：服务端无 document，直接跳过
    if (typeof document === 'undefined') return;
    if (!isHtmlLocked) {
      // 根因：额外给 body 设置 overflow:hidden 会改变 sticky 的参照容器，导致侧栏上移。
      // 只锁浏览器实际的页面滚动元素；未提供 scrollingElement 时回退到根元素。
      // ⚠️ 根因：useScrollLock 会把解锁挂到当时活跃的作用域上，首次上锁若发生在某个组件的 setup
      // 或生命周期钩子里，该组件卸载时会连带解锁页面，哪怕其他持锁方的计数仍大于 0
      // ✅ 修复：在独立（detached）作用域里创建，解锁只由计数归零触发，与任何组件的生命周期无关
      isHtmlLocked = effectScope(true).run(() =>
        useScrollLock(document.scrollingElement ?? document.documentElement),
      ) ?? null;
    }

    if (!lockedByMe) {
      lockedByMe = true;
      if (globalLockCount === 0) {
        const root = document.documentElement;
        // 只保留已存在的滚动条占位，短页面或浮动滚动条不额外留白。
        // 使用浏览器原生占位而非 body 间距补偿，避免破坏 sticky 与已有布局。
        const hasScrollbar = root.clientWidth > 0 && window.innerWidth > root.clientWidth;
        const hasStableGutter = getComputedStyle(root).scrollbarGutter?.includes('stable');
        if (hasScrollbar && !hasStableGutter) {
          previousScrollbarGutter = root.style.scrollbarGutter;
          root.style.scrollbarGutter = 'stable';
        }
      }
      globalLockCount++;
      if (isHtmlLocked) isHtmlLocked.value = true;
    }
  };

  /** 解锁：仅持锁方可释放，全局计数归零时才真正恢复滚动 */
  const release = () => {
    if (lockedByMe) {
      lockedByMe = false;
      globalLockCount--;
      if (globalLockCount <= 0) {
        if (isHtmlLocked) isHtmlLocked.value = false;
        // 最后一把锁释放后只还原本模块写的占位，保留使用方原有配置。
        if (previousScrollbarGutter !== null) {
          document.documentElement.style.scrollbarGutter = previousScrollbarGutter;
          previousScrollbarGutter = null;
        }
      }
    }
  };

  /** 当前调用方是否持有锁 */
  const isHolding = () => lockedByMe;

  // 随调用方作用域兜底释放；release 幂等，调用方已手动释放时这里什么也不做
  if (getCurrentScope()) onScopeDispose(release);

  return { acquire, release, isHolding };
}

/** useGlobalScrollLock 返回的锁凭据 */
export type GlobalScrollLock = ReturnType<typeof useGlobalScrollLock>;
