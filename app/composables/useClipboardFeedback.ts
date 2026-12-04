import { onScopeDispose, shallowRef } from 'vue';
import { writeClipboardText } from '~/lib/writeClipboardText';

/** 将复制结果显示在操作按钮旁，抽屉内也能看到反馈。 */
export function useClipboardFeedback() {
  const copied = shallowRef(false);
  const copyError = shallowRef(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** 复制并显示 2 秒反馈，返回是否写入成功 */
  async function copy(text: string) {
    const success = await writeClipboardText(text);
    copied.value = success;
    copyError.value = !success;
    // 写入是异步的：等它结束再清上一次的定时器，连续复制时反馈才不会被前一次提前收掉
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
      copyError.value = false;
    }, 2000);
    return success;
  }

  onScopeDispose(() => clearTimeout(timer));
  return { copy, copied, copyError };
}
