import type { MaybeRefOrGetter } from "vue";
import type { AgentAction, AgentTargetState } from "~/lib/agent";
import { getCurrentScope, onMounted, onScopeDispose, shallowRef, toValue, watch } from "vue";
import { registerAgentTarget } from "~/lib/agent";

export interface AgentTargetOptions {
  /** 标识；同页重复时登记表会加序号，实际使用的值见返回的 id */
  id: MaybeRefOrGetter<string>;
  /** 种类，如 playground、form */
  kind: string;
  /** 给代理看的名称 */
  label: MaybeRefOrGetter<string>;
  /** 读取当前状态，代理每次 snapshot 时调用 */
  snapshot: () => AgentTargetState;
  /** 可执行的操作：操作名 → 定义 */
  actions: Record<string, AgentAction>;
  /** 为 false 时不登记，代理看不到这个目标；缺省登记 */
  enabled?: MaybeRefOrGetter<boolean>;
}

/**
 * 把当前组件登记为代理可读写的目标：挂载后登记，id 或 enabled 变化时重新登记，作用域销毁时注销。
 * 服务端不登记。返回实际使用的 id（未登记时为 undefined）
 */
export function useAgentTarget(options: AgentTargetOptions) {
  const id = shallowRef<string>();
  let unregister: (() => void) | undefined;

  function release() {
    unregister?.();
    unregister = undefined;
    id.value = undefined;
  }

  function register() {
    release();
    if (toValue(options.enabled) === false) return;
    const registered = registerAgentTarget({
      id: toValue(options.id),
      kind: options.kind,
      // label 每次读取时求值，标题变了不必重新登记
      get label() { return toValue(options.label); },
      snapshot: options.snapshot,
      actions: options.actions,
    });
    id.value = registered.id;
    unregister = registered.unregister;
  }

  // 挂载后才登记：服务端渲染与未挂载的组件都不应出现在代理的视野里
  onMounted(() => {
    register();
    watch([() => toValue(options.id), () => toValue(options.enabled)], register);
  });
  if (getCurrentScope()) onScopeDispose(release);

  return { id };
}
