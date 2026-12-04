import { getCurrentScope, onScopeDispose } from "vue";

export interface TypeaheadOptions {
  /** 各候选项的文本，顺序即下标；每次按键时调用 */
  labels: () => string[];
  /** 当前所在的下标，没有时返回 -1；缺省 -1 */
  current?: () => number;
  /** 找到匹配项时回调 */
  onMatch: (index: number) => void;
  /** 该下标的项是否不可选，不可选的会被跳过 */
  isDisabled?: (index: number) => boolean;
  /** 两次按键间隔超过它就重新开始输入，单位毫秒，缺省 500 */
  timeout?: number;
}

/**
 * 键入定位：在列表上直接打字，跳到以所打内容开头的那一项（同原生 select 的行为）。
 * 连续按同一个字符在以它开头的项之间轮换；打出多个字符时按前缀匹配，从当前项开始找。
 */
export function useTypeahead(options: TypeaheadOptions) {
  let buffer = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** 清空已输入的内容 */
  function reset() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    buffer = "";
  }

  function find(text: string, from: number) {
    const labels = options.labels();
    for (let step = 0; step < labels.length; step++) {
      const index = (from + step) % labels.length;
      if (options.isDisabled?.(index)) continue;
      if (labels[index]!.trim().toLowerCase().startsWith(text)) return index;
    }
    return -1;
  }

  /** 把一个字符并入输入并尝试匹配，返回命中的下标（没有命中为 -1） */
  function type(char: string): number {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(reset, options.timeout ?? 500);
    buffer += char.toLowerCase();

    const current = options.current?.() ?? -1;
    // 同一个字符连按：在以它开头的项之间轮换，从当前项的下一项找起
    const repeated = buffer.length > 1 && [...buffer].every(item => item === buffer[0]);
    let index = repeated ? find(buffer[0]!, current + 1) : find(buffer, Math.max(0, buffer.length > 1 ? current : current + 1));
    // 多字符没有命中时退回只看最新一个字符，否则打错一个字就得等超时
    if (index < 0 && buffer.length > 1 && !repeated) {
      buffer = char.toLowerCase();
      index = find(buffer, current + 1);
    }
    if (index >= 0) options.onMatch(index);
    return index;
  }

  /** keydown 里调用：是可打印字符就并入输入并返回 true；带 Ctrl / Meta / Alt 的组合键、输入法合成中的按键不处理 */
  function onKeydown(event: KeyboardEvent): boolean {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return false;
    if (event.key.length !== 1) return false;
    // 空格只在输入途中算字符，单独按下留给「确认选中」
    if (event.key === " " && !buffer) return false;
    type(event.key);
    return true;
  }

  if (getCurrentScope()) onScopeDispose(reset);

  return { onKeydown, type, reset };
}
