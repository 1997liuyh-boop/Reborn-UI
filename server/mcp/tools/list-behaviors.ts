import { z } from "zod";
import { BEHAVIORS_MISSING, summarizeBehaviors } from "~~/packages/mcp/src/behaviors";

export default defineMcpTool({
  name: "list_behaviors",
  title: "列出可复用行为",
  description:
    "列出 Reborn UI 随组件分发的可复用行为（composables 与 lib 里的函数）：受控模型、表单接入、浮层定位与关闭、滚动锁、虚拟滚动、焦点陷阱、键入定位、代理桥等。封装自定义组件、或要实现这些逻辑之前先调用，有现成的就复用。",
  inputSchema: {
    category: z.string().optional().describe("按分类过滤：表单 / 浮层 / 列表 / 交互 / 动效 / 代理 / 组件通信 / 主题"),
    platform: z.enum(["web", "uniapp"]).optional().describe("按适用端过滤"),
  },
  annotations: { readOnlyHint: true },
  handler: async ({ category, platform }) => {
    const all = await loadKbBehaviors();
    if (!all.length) return errorResult(BEHAVIORS_MISSING);
    const behaviors = summarizeBehaviors(all, { category, platform });
    return jsonResult({
      total: behaviors.length,
      categories: [...new Set(all.map((entry) => entry.category))],
      behaviors,
      nextSteps: "对要用的行为调 get_behavior(name) 读签名、示例与使用边界，再动手写。",
    });
  },
});
