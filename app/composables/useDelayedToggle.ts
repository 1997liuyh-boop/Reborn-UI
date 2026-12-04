import type { MaybeRefOrGetter } from "vue";
import { getCurrentScope, onScopeDispose, toValue } from "vue";

export interface DelayedToggleOptions {
  /** 到点后真正执行的开合 */
  set: (open: boolean) => void;
  /** 打开前等待的毫秒数，缺省 0 */
  openDelay?: MaybeRefOrGetter<number | undefined>;
  /** 关闭前等待的毫秒数，缺省 0 */
  closeDelay?: MaybeRefOrGetter<number | undefined>;
}

/**
 * 延时开合：悬停触发的浮层用它避免指针路过就弹出、稍一离开就消失。
 * 开与关共用一个定时器，新的请求会顶掉还没到点的旧请求；所在作用域销毁时自动取消。
 */
export function useDelayedToggle(options: DelayedToggleOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pendingState: boolean | undefined;

  /** 取消还没到点的请求 */
  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    pendingState = undefined;
  }

  function schedule(open: boolean, delay: number) {
    cancel();
    if (!(delay > 0)) {
      options.set(open);
      return;
    }
    pendingState = open;
    timer = setTimeout(() => {
      timer = undefined;
      pendingState = undefined;
      options.set(open);
    }, delay);
  }

  /** 请求打开；不传 delay 时用 openDelay，小于等于 0 立即生效 */
  function requestOpen(delay?: number) {
    schedule(true, delay ?? toValue(options.openDelay) ?? 0);
  }

  /** 请求关闭；不传 delay 时用 closeDelay，小于等于 0 立即生效 */
  function requestClose(delay?: number) {
    schedule(false, delay ?? toValue(options.closeDelay) ?? 0);
  }

  /** 还没到点的请求：true 待打开，false 待关闭，undefined 没有 */
  function pending() {
    return pendingState;
  }

  if (getCurrentScope()) onScopeDispose(cancel);

  return { requestOpen, requestClose, cancel, pending };
}
