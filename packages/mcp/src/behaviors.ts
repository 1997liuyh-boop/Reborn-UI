/**
 * 行为清单的读取与裁剪：stdio 版与站点 /mcp 端点共用，不依赖 Node 内置模块。
 * 数据来自 knowledge/behaviors.json（pnpm kb:build 由 content/4.composables 生成）。
 */

export interface KbBehavior {
  /** 文档文件名，如 use-virtual-list */
  id: string;
  /** 导出名，如 useVirtualList */
  name: string;
  description: string;
  category: string;
  platforms: Array<"web" | "uniapp">;
  /** 站内文档路由 */
  docPath: string;
  /** 各端实现文件的仓库相对路径 */
  sources: Partial<Record<"web" | "uniapp", string>>;
  /** 用到它的组件 id */
  usedBy: Partial<Record<"web" | "uniapp", string[]>>;
  /** 文档正文（Markdown） */
  doc: string;
}

/** behaviors.json 的内容 → 条目数组；文件缺失或结构不对时为空数组 */
export function parseBehaviors(raw: unknown): KbBehavior[] {
  const list = (raw as { behaviors?: unknown } | null)?.behaviors;
  return Array.isArray(list) ? (list as KbBehavior[]) : [];
}

/** 列表用的轻量条目：不带文档正文 */
export function summarizeBehaviors(behaviors: KbBehavior[], filter: { category?: string; platform?: "web" | "uniapp" } = {}) {
  return behaviors
    .filter((entry) => !filter.category || entry.category === filter.category)
    .filter((entry) => !filter.platform || entry.platforms.includes(filter.platform))
    .map(({ id, name, description, category, platforms, usedBy }) => ({
      id,
      name,
      description,
      category,
      platforms,
      usedByCount: Object.values(usedBy).reduce((total, list) => total + (list?.length ?? 0), 0),
    }));
}

/** 按文档 id 或导出名查找，不分大小写 */
export function findBehavior(behaviors: KbBehavior[], key: string): KbBehavior | undefined {
  const needle = key.trim().toLowerCase();
  return behaviors.find((entry) => entry.id.toLowerCase() === needle || entry.name.toLowerCase() === needle);
}

export const BEHAVIOR_INSTALL_NOTE
  = "行为以源码形式随 `npx reborn-ui@latest init` 复制进项目（Web 端的 composables/ 与 lib/，UniApp 端的 src/composables/）；sources 是它在 Reborn UI 仓库里的位置，app/utils/ 下的不随 init 分发。";

export const BEHAVIORS_MISSING ="行为清单尚未生成：在 Reborn UI 仓库根目录运行 pnpm kb:build（或 pnpm kb:bootstrap）后重试。";
