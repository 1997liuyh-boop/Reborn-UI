import { z } from "zod";
import { BEHAVIOR_INSTALL_NOTE, BEHAVIORS_MISSING, findBehavior } from "~~/packages/mcp/src/behaviors";

export default defineMcpTool({
  name: "get_behavior",
  title: "获取行为文档",
  description: "获取一个行为的完整文档：签名、参数与返回值、可运行示例、使用边界，以及它的源文件位置和库内哪些组件在用。",
  inputSchema: {
    name: z.string().min(1).describe("导出名或文档 id，如 useVirtualList、use-focus-trap，取自 list_behaviors"),
  },
  annotations: { readOnlyHint: true },
  handler: async ({ name }) => {
    const all = await loadKbBehaviors();
    if (!all.length) return errorResult(BEHAVIORS_MISSING);
    const behavior = findBehavior(all, name);
    if (!behavior) {
      return errorResult(`行为不存在：${name}。可用的行为：${all.map((entry) => entry.name).join("、")}`);
    }
    return jsonResult({
      ...behavior,
      // 远程调用方碰不到用户的浏览器，给完整链接
      docUrl: toSiteUrl(behavior.docPath),
      install: BEHAVIOR_INSTALL_NOTE,
    });
  },
});
