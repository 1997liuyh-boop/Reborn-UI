/**
 * 代理桥：界面把自己的状态与可执行的操作登记上来，AI 代理通过 snapshot / act 读写，不靠截图与点击坐标。
 * 登记表在模块级、只在客户端写入；代理发起的每一步都经过守卫，应用可以识别并取消。
 */

/** 一个可读写的字段：代理据此知道能改什么、可选值有哪些 */
export interface AgentField {
  /** 字段名，act 时按它指定 */
  key: string;
  /** 界面上的标签 */
  label: string;
  type: "boolean" | "string" | "number" | "enum" | "color";
  /** 当前值 */
  value: unknown;
  /** enum 的可选值 */
  options?: Array<{ label: string; value: unknown }>;
  min?: number;
  max?: number;
  step?: number;
  /** 所属分组 */
  group?: string;
}

/** 目标当前的状态：state 放只读信息，fields 放可改的字段 */
export interface AgentTargetState {
  state?: Record<string, unknown>;
  fields?: AgentField[];
}

/** 目标支持的一个操作 */
export interface AgentAction {
  /** 给代理看的说明：做什么、何时用 */
  description: string;
  /** 参数说明：参数名 → 一句话描述 */
  params?: Record<string, string>;
  /** 执行操作；可预期的失败用返回 { error } 表达，不要抛错 */
  run: (args: Record<string, unknown>) => unknown;
}

/** 登记到代理桥的一个界面单元（一个演练场、一张表单、一个面板） */
export interface AgentTarget {
  /** 标识；重复时登记表会自动加序号 */
  id: string;
  /** 种类，如 playground、form */
  kind: string;
  /** 给代理看的名称 */
  label: string;
  /** 读取当前状态，每次 snapshot 时调用 */
  snapshot: () => AgentTargetState;
  /** 可执行的操作：操作名 → 定义 */
  actions: Record<string, AgentAction>;
}

/** snapshot 返回的一项 */
export interface AgentTargetSnapshot extends AgentTargetState {
  id: string;
  kind: string;
  label: string;
  actions: Array<{ name: string; description: string; params?: Record<string, string> }>;
}

/** 代理发起的一步操作，交给守卫过目 */
export interface AgentActDetail {
  /** 恒为 agent：与用户亲手操作区分 */
  source: "agent";
  target: { id: string; kind: string; label: string };
  action: string;
  args: Record<string, unknown>;
  /** 取消这一步，操作不会执行 */
  cancel: (reason?: string) => void;
}

/** 守卫：调用 detail.cancel() 或返回 false 都会取消这一步 */
export type AgentActGuard = (detail: AgentActDetail) => void | boolean;

export type AgentActResult
  = | { ok: true; result: unknown; target: AgentTargetSnapshot }
    | { ok: false; cancelled?: boolean; error: string };

const targets = new Map<string, AgentTarget>();
const guards = new Set<AgentActGuard>();
/** 正在同步执行的代理操作层数，大于 0 即「此刻的变更来自代理」 */
let acting = 0;

/** 登记一个目标，返回实际使用的 id 与注销函数；服务端不登记 */
export function registerAgentTarget(target: AgentTarget): { id: string; unregister: () => void } {
  if (typeof document === "undefined") return { id: target.id, unregister: () => {} };
  let id = target.id;
  // 同名目标（一页放了两个同组件的演练场）加序号区分
  for (let index = 2; targets.has(id); index++) id = `${target.id}#${index}`;
  // 包一层而不是展开：label 等可能是 getter，要在每次读取时求值
  const entry: AgentTarget = {
    id,
    kind: target.kind,
    get label() { return target.label; },
    snapshot: () => target.snapshot(),
    actions: target.actions,
  };
  targets.set(id, entry);
  return {
    id,
    unregister: () => {
      if (targets.get(id) === entry) targets.delete(id);
    },
  };
}

/** 注册应用级守卫，每一步代理操作执行前都会调用；返回注销函数 */
export function onAgentAct(guard: AgentActGuard): () => void {
  guards.add(guard);
  return () => guards.delete(guard);
}

/**
 * 此刻是否正处在代理发起的操作里。
 * 操作同步触发的 update 事件处理函数里读它，就能区分「代理改的」与「用户改的」；异步回调里读不到
 */
export function isAgentAction(): boolean {
  return acting > 0;
}

function describe(target: AgentTarget): AgentTargetSnapshot {
  return {
    id: target.id,
    kind: target.kind,
    label: target.label,
    ...target.snapshot(),
    actions: Object.entries(target.actions).map(([name, action]) => ({
      name,
      description: action.description,
      ...(action.params ? { params: action.params } : {}),
    })),
  };
}

export interface AgentOptions {
  /** 这个代理实例自己的守卫，先于应用级守卫执行 */
  onBeforeAct?: AgentActGuard;
}

/** 创建一个代理句柄：snapshot 读全部目标，query 按条件筛选，act 执行操作 */
export function createAgent(options: AgentOptions = {}) {
  function query(filter: { id?: string; kind?: string } = {}): AgentTargetSnapshot[] {
    return [...targets.values()]
      .filter(target => (!filter.id || target.id === filter.id) && (!filter.kind || target.kind === filter.kind))
      .map(describe);
  }

  async function act(targetId: string, actionName: string, args: Record<string, unknown> = {}): Promise<AgentActResult> {
    const target = targets.get(targetId);
    if (!target) {
      const known = [...targets.keys()].join("、") || "（当前页面没有可操作的目标）";
      return { ok: false, error: `目标不存在：${targetId}。可用的目标：${known}` };
    }
    const action = target.actions[actionName];
    if (!action) {
      return { ok: false, error: `目标 ${targetId} 没有操作 ${actionName}。可用的操作：${Object.keys(target.actions).join("、")}` };
    }

    let cancelled: string | undefined;
    const detail: AgentActDetail = {
      source: "agent",
      target: { id: target.id, kind: target.kind, label: target.label },
      action: actionName,
      args,
      cancel: (reason) => { cancelled ??= reason || "应用取消了这一步操作"; },
    };
    for (const guard of [options.onBeforeAct, ...guards]) {
      if (!guard) continue;
      if (guard(detail) === false) detail.cancel();
      if (cancelled !== undefined) return { ok: false, cancelled: true, error: cancelled };
    }

    let pending: unknown;
    // 只在操作的同步部分打标记：它之后的异步等待期间，用户自己的操作不能被算成代理的
    acting++;
    try {
      pending = action.run(args);
    }
    catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
    finally {
      acting--;
    }

    try {
      const result = await pending;
      const failure = (result as { error?: unknown } | null)?.error;
      if (typeof failure === "string") return { ok: false, error: failure };
      return { ok: true, result, target: describe(target) };
    }
    catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  return { snapshot: () => query(), query, act };
}

export type Agent = ReturnType<typeof createAgent>;
