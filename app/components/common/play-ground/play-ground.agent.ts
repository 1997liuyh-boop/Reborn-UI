/**
 * 演练场接入代理桥：把 controls 配置转成代理能读的字段清单，并提供改参数、重置两个操作。
 * 与组件拆开放，校验逻辑可以脱离界面单独测试。
 */
import type { PlaygroundControlGroup, PlaygroundControlItem } from "./Playground.vue";
import type { AgentAction, AgentField, AgentTargetState } from "~/lib/agent";

export interface PlaygroundAgentContext {
  /** 组件名，如 RebornButton */
  componentName: () => string;
  /** 全部控件分组（含当前被隐藏的） */
  controls: () => PlaygroundControlGroup[];
  /** 控件此刻是否被 hide 隐藏 */
  isHidden: (key: string) => boolean;
  /** 当前参数 */
  model: () => Record<string, unknown>;
  /** 合并写入一批参数；赋值必须同步发生，返回的 Promise 在界面更新后完成 */
  apply: (patch: Record<string, unknown>) => Promise<void>;
  /** 恢复到初始参数 */
  reset: () => Promise<void>;
  /** 当前的传参明细代码 */
  code: () => string;
}

/** select 的选项可能是裸值，也可能是 { label, value } */
function normalizeOptions(raw: unknown): Array<{ label: string; value: unknown }> {
  if (!Array.isArray(raw)) return [];
  return raw.map((option) => {
    if (option && typeof option === "object" && "value" in option) {
      const { label, value } = option as { label?: unknown; value: unknown };
      return { label: String(label ?? value), value };
    }
    return { label: String(option), value: option };
  });
}

function optionsOf(item: PlaygroundControlItem) {
  return normalizeOptions(item.props?.options ?? item.props?.items);
}

const FIELD_TYPES: Record<PlaygroundControlItem["component"], AgentField["type"]> = {
  "checkbox": "boolean",
  "select": "enum",
  "input": "string",
  "input-number": "number",
  "slider": "number",
  "color-picker": "color",
};

/** 控件配置 → 代理字段 */
export function controlToField(item: PlaygroundControlItem, value: unknown, group: string): AgentField {
  const type = FIELD_TYPES[item.component] ?? "string";
  const field: AgentField = { key: item.key, label: item.label, type, value, group };
  if (type === "enum") field.options = optionsOf(item);
  if (type === "number") {
    for (const bound of ["min", "max", "step"] as const) {
      if (typeof item.props?.[bound] === "number") field[bound] = item.props[bound];
    }
  }
  return field;
}

/** 校验并规整代理给的值；不合法时返回能让代理自行纠正的说明 */
export function validateParam(item: PlaygroundControlItem, value: unknown): { value: unknown } | { error: string } {
  const type = FIELD_TYPES[item.component] ?? "string";

  if (type === "boolean") {
    if (typeof value === "boolean") return { value };
    // 代理常把布尔值写成字符串
    if (value === "true" || value === "false") return { value: value === "true" };
    return { error: `${item.key} 是开关，只接受 true / false` };
  }

  if (type === "enum") {
    const options = optionsOf(item);
    const hit = options.find(option => option.value === value) ?? options.find(option => String(option.value) === String(value));
    if (hit) return { value: hit.value };
    return { error: `${item.key} 的可选值是 ${options.map(option => JSON.stringify(option.value)).join(" / ")}，收到 ${JSON.stringify(value)}` };
  }

  if (type === "number") {
    const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
    if (typeof number !== "number" || !Number.isFinite(number)) return { error: `${item.key} 需要一个数字，收到 ${JSON.stringify(value)}` };
    const { min, max } = item.props ?? {};
    if (typeof min === "number" && number < min) return { error: `${item.key} 不能小于 ${min}` };
    if (typeof max === "number" && number > max) return { error: `${item.key} 不能大于 ${max}` };
    return { value: number };
  }

  if (typeof value === "string") return { value };
  if (typeof value === "number") return { value: String(value) };
  return { error: `${item.key} 需要一个字符串，收到 ${JSON.stringify(value)}` };
}

/** 生成演练场在代理桥里的状态读取函数与操作 */
export function createPlaygroundAgent(context: PlaygroundAgentContext): { snapshot: () => AgentTargetState; actions: Record<string, AgentAction> } {
  const allItems = () => context.controls().flatMap(group => group.children.map(item => ({ item, group: group.title })));

  function snapshot(): AgentTargetState {
    const model = context.model();
    return {
      state: { component: context.componentName(), code: context.code() },
      // 被 hide 隐藏的参数此刻不起作用，不列给代理
      fields: allItems()
        .filter(({ item }) => !context.isHidden(item.key))
        .map(({ item, group }) => controlToField(item, model[item.key], group)),
    };
  }

  function setParams(args: Record<string, unknown>) {
    const params = args.params;
    if (!params || typeof params !== "object" || Array.isArray(params)) {
      return { error: "需要 params 对象，如 { \"params\": { \"size\": \"lg\" } }" };
    }
    const items = allItems();
    const patch: Record<string, unknown> = {};
    const errors: string[] = [];
    for (const [key, value] of Object.entries(params)) {
      const found = items.find(({ item }) => item.key === key);
      if (!found) {
        errors.push(`没有参数 ${key}，可用的参数：${items.map(({ item }) => item.key).join("、")}`);
        continue;
      }
      if (context.isHidden(key)) {
        errors.push(`参数 ${key} 当前被隐藏（它只在其它参数取特定值时生效），先调整那些参数`);
        continue;
      }
      const checked = validateParam(found.item, value);
      if ("error" in checked) errors.push(checked.error);
      else patch[key] = checked.value;
    }
    // 有一项不合法就整批不写：只写一半会让界面停在代理没预期的状态
    if (errors.length) return { error: errors.join("；") };
    if (!Object.keys(patch).length) return { error: "params 是空的，没有要改的参数" };
    return context.apply(patch).then(() => ({ applied: patch }));
  }

  return {
    snapshot,
    actions: {
      set_params: {
        description: "修改演练场的组件参数，预览区立即按新参数渲染。一次可改多个；任何一项不合法时整批不生效。",
        params: { params: "对象：参数名 → 新值。参数名与可选值见 snapshot 的 fields" },
        run: setParams,
      },
      reset: {
        description: "把演练场的全部参数恢复到初始值。",
        run: () => context.reset().then(() => ({ reset: true })),
      },
    },
  };
}
