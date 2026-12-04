import type { MaybeRefOrGetter } from "vue";
import { toValue } from "vue";

export interface TriggerKeydownOptions {
  /** 浮层此刻是否展开 */
  isOpen: () => boolean;
  /** 展开浮层 */
  open: () => void;
  /** 收起浮层 */
  close: () => void;
  /** 收起状态下按哪些键展开，取 KeyboardEvent.key 的值；缺省 ↓、Enter、空格 */
  openKeys?: MaybeRefOrGetter<readonly string[]>;
  /** 展开状态下按哪些键收起；缺省 Esc */
  closeKeys?: MaybeRefOrGetter<readonly string[]>;
  /** 为 true 时不响应任何按键 */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** 展开键只认触发器自身发出的按键；触发器内嵌输入框、空格和回车要留给输入框时设为 true */
  selfOnly?: boolean;
}

const DEFAULT_OPEN_KEYS = ["ArrowDown", "Enter", " "] as const;
const DEFAULT_CLOSE_KEYS = ["Escape"] as const;

/**
 * 浮层触发器的按键约定：收起时按展开键打开，展开时按 Esc 收起。
 * 返回的处理函数在接管了按键时返回 true（已调用 preventDefault），调用方据此决定要不要继续处理自己的按键。
 */
export function useTriggerKeydown(options: TriggerKeydownOptions) {
  return function onTriggerKeydown(event: KeyboardEvent): boolean {
    if (toValue(options.disabled)) return false;

    if (options.isOpen()) {
      if (!(toValue(options.closeKeys) ?? DEFAULT_CLOSE_KEYS).includes(event.key)) return false;
      // Tab 收起时要让焦点照常移走，不能拦默认行为
      if (event.key !== "Tab") event.preventDefault();
      options.close();
      return true;
    }

    if (options.selfOnly && event.target !== event.currentTarget) return false;
    if (!(toValue(options.openKeys) ?? DEFAULT_OPEN_KEYS).includes(event.key)) return false;
    event.preventDefault();
    options.open();
    return true;
  };
}
