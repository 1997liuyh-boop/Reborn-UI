/**
 * 行为清单：把 content/4.composables 下的文档页整理成机器可读的一张表，
 * 供 MCP 的 list_behaviors / get_behavior 与随包分发的 skill 使用。
 * 文档是唯一来源：分类、适用端、一句话说明取自 frontmatter，源码位置与使用它的组件从仓库里扫出来。
 */
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { KNOWLEDGE_DIR, REPO_ROOT, UNIAPP_COMPONENTS_DIR, WEB_COMPONENTS_DIR } from "./sources.js";

export const BEHAVIOR_DOCS_DIR = path.join(REPO_ROOT, "content/4.composables");
export const BEHAVIORS_JSON = path.join(KNOWLEDGE_DIR, "behaviors.json");

/** 只给文档站自己用的分类，不随组件分发，不进清单 */
const SITE_ONLY_CATEGORY = "站点内部";

/** 各端可能放实现的目录，按顺序查找 */
const SOURCE_DIRS = {
  web: ["app/composables", "app/lib", "app/utils"],
  uniapp: ["packages/uniapp-project/src/composables", "packages/uniapp-project/src/lib"],
} as const;

export type BehaviorPlatform = keyof typeof SOURCE_DIRS;

export interface BehaviorEntry {
  /** 文档文件名，如 use-virtual-list */
  id: string;
  /** 导出名，如 useVirtualList */
  name: string;
  description: string;
  category: string;
  platforms: BehaviorPlatform[];
  /** 站内文档路由 */
  docPath: string;
  /** 各端实现文件的仓库相对路径 */
  sources: Partial<Record<BehaviorPlatform, string>>;
  /** 用到它的组件 id */
  usedBy: Partial<Record<BehaviorPlatform, string[]>>;
  /** 文档正文（Markdown） */
  doc: string;
}

function listFiles(dir: string, filter: (name: string) => boolean): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(full, filter);
    return filter(entry.name) ? [full] : [];
  });
}

const toPosix = (file: string) => path.relative(REPO_ROOT, file).split(path.sep).join("/");

/** 在一端的源码目录里找实现文件：与名字同名的文件优先，其次是导出了该名字的文件 */
function findSource(name: string, platform: BehaviorPlatform): string | undefined {
  const pattern = new RegExp(`export\\s+(?:async\\s+)?(?:function|const)\\s+${name}\\b`);
  let fallback: string | undefined;
  for (const dir of SOURCE_DIRS[platform]) {
    // 只看目录第一层：子目录是落地页等业务代码
    const files = listFiles(path.join(REPO_ROOT, dir), (file) => file.endsWith(".ts")).filter(
      (file) => path.dirname(file) === path.join(REPO_ROOT, dir),
    );
    // 同名文件直接算数：它可能只导出相关的几个函数而没有与文件同名的导出（如 useLayoutAnimation）
    const sameName = files.find((file) => path.basename(file, ".ts") === name);
    if (sameName) return toPosix(sameName);
    for (const file of files) {
      if (!fallback && pattern.test(fs.readFileSync(file, "utf8"))) fallback = toPosix(file);
    }
  }
  return fallback;
}

/** 哪些组件导入了这个源文件：按组件目录归并，返回目录名 */
function findUsers(source: string, componentsDir: string): string[] {
  const base = path.basename(source, ".ts");
  // 匹配 from "~/composables/useX"、"@/lib/useX"、"../../composables/useX" 等写法
  const pattern = new RegExp(`from\\s+["'][^"']*/${base}(?:\\.ts)?["']`);
  const users = new Set<string>();
  for (const file of listFiles(componentsDir, (name) => /\.(?:vue|ts)$/.test(name))) {
    if (!pattern.test(fs.readFileSync(file, "utf8"))) continue;
    users.add(path.relative(componentsDir, file).split(path.sep)[0]!);
  }
  return [...users].sort();
}

/** 读文档页，产出行为清单；按分类、名称排序，结果稳定 */
export function buildBehaviors(): BehaviorEntry[] {
  const entries: BehaviorEntry[] = [];
  for (const file of fs.readdirSync(BEHAVIOR_DOCS_DIR).sort()) {
    if (!file.endsWith(".md") || file === "index.md") continue;
    // 统一成 LF 再拆 frontmatter：Windows 检出的 CRLF 会让按行的正则对不上
    const text = fs.readFileSync(path.join(BEHAVIOR_DOCS_DIR, file), "utf8").replace(/\r\n/g, "\n");
    const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!match) continue;
    const meta = (YAML.parse(match[1]!) ?? {}) as Record<string, any>;
    const name = String(meta.title ?? "");
    const category = String(meta.category ?? "");
    if (!name || !category || category === SITE_ONLY_CATEGORY) continue;

    const badges: Array<{ label?: string }> = meta.navigation?.badges ?? [];
    const platforms = (["web", "uniapp"] as const).filter((platform) =>
      badges.some((badge) => String(badge.label ?? "").toLowerCase() === platform),
    );

    const sources: BehaviorEntry["sources"] = {};
    const usedBy: BehaviorEntry["usedBy"] = {};
    for (const platform of platforms) {
      const source = findSource(name, platform);
      if (!source) continue;
      sources[platform] = source;
      const users = findUsers(source, platform === "web" ? WEB_COMPONENTS_DIR : UNIAPP_COMPONENTS_DIR);
      if (users.length) usedBy[platform] = users;
    }

    entries.push({
      id: file.replace(/\.md$/, ""),
      name,
      description: String(meta.description ?? ""),
      category,
      platforms: [...platforms],
      docPath: `/composables/${file.replace(/\.md$/, "")}`,
      sources,
      usedBy,
      doc: match[2]!.trim(),
    });
  }
  return entries.sort((a, b) => a.category.localeCompare(b.category, "zh-Hans-CN") || a.name.localeCompare(b.name));
}

/** 清单里声明了适用端却找不到实现文件的条目；文档与源码对不上时用来报错 */
export function findBehaviorProblems(entries: BehaviorEntry[]): string[] {
  const problems: string[] = [];
  for (const entry of entries) {
    if (!entry.platforms.length) problems.push(`行为文档 ${entry.id}：frontmatter 的 navigation.badges 没有标出适用端（Web / UniApp）`);
    for (const platform of entry.platforms) {
      if (!entry.sources[platform]) problems.push(`行为文档 ${entry.id}：标了 ${platform} 端，但在 ${SOURCE_DIRS[platform].join("、")} 里找不到导出 ${entry.name} 的文件`);
    }
  }
  return problems;
}

export function serializeBehaviors(entries: BehaviorEntry[]): string {
  return `${JSON.stringify({ schemaVersion: 1, behaviors: entries }, null, 2)}\n`;
}
