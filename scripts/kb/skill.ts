/**
 * 随仓库分发的 agent skill（skills/reborn-ui/）里由知识库生成的参考文件。
 * SKILL.md 是手写的入口，只讲工作流与约定；组件索引、行为清单、代理桥说明从知识库与文档生成，
 * 放在 references/ 下按需读取。生成物入库：`npx skills add` 直接从仓库取文件，不会替用户跑构建。
 * 同一批文件还会打进 CLI（packages/cli/src/generated/skill.ts），供 `reborn-ui skill` 写入用户项目。
 */
import type { BehaviorEntry } from "./behaviors.js";
import fs from "node:fs";
import path from "node:path";
import { buildBehaviors } from "./behaviors.js";
import { buildDocIndex, KNOWLEDGE_DIR, REPO_ROOT } from "./sources.js";

export const SKILL_DIR = path.join(REPO_ROOT, "skills/reborn-ui");
/** CLI 内置的 skill 副本：发布后的 CLI 读不到仓库里的 skills/ 目录 */
export const CLI_SKILL_MODULE = path.join(REPO_ROOT, "packages/cli/src/generated/skill.ts");

const SITE = "https://reborn-ui.com";
const GENERATED_NOTE = "<!-- 此文件由 pnpm kb:build 生成，请勿手改；内容来自 knowledge/index.json 与 content/ 下的文档 -->";

/** 分类的展示顺序与中文名；不在表里的排在最后、用原名 */
const CATEGORY_LABELS: Record<string, string> = {
  "basic": "基础",
  "form": "表单",
  "navigation": "导航",
  "data-display": "数据展示",
  "layout": "布局",
  "media": "媒体",
  "effect": "动效与特效",
  "misc": "展示型组件（社区移植）",
};

const BEHAVIOR_CATEGORY_ORDER = ["表单", "浮层", "列表", "交互", "动效", "代理", "组件通信", "主题"];

interface IndexEntry {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  platforms?: string[];
}

/** 表格单元格里的竖线与换行会破坏表格 */
const cell = (text: string | undefined) => (text ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

const platformLabel = (platforms: string[] | undefined) =>
  (platforms ?? []).map((platform) => (platform === "uniapp" ? "UniApp" : "Web")).join(" / ");

/** content 下的文档文件 → 站内完整链接 */
function docUrl(relPath: string): string {
  const route = relPath
    .replace(/^content\//, "")
    .split("/")
    .map((segment) => segment.replace(/^\d+\./, "").replace(/\.md$/, ""))
    .join("/");
  return `${SITE}/${route}`;
}

/** 文档正文里的站内链接补成完整地址：skill 在用户项目里读，相对路径打不开 */
const absolutizeLinks = (markdown: string) => markdown.replace(/\]\(\/(?!\/)/g, `](${SITE}/`);

function renderComponents(): string {
  const raw = JSON.parse(fs.readFileSync(path.join(KNOWLEDGE_DIR, "index.json"), "utf8"));
  const entries: IndexEntry[] = Array.isArray(raw) ? raw : raw.components;
  const docs = buildDocIndex();

  const groups = new Map<string, IndexEntry[]>();
  for (const entry of entries) {
    const category = entry.category ?? "misc";
    groups.set(category, [...(groups.get(category) ?? []), entry]);
  }
  const order = [...Object.keys(CATEGORY_LABELS), ...[...groups.keys()].filter((key) => !(key in CATEGORY_LABELS)).sort()];

  const lines = [
    "# 组件索引",
    "",
    GENERATED_NOTE,
    "",
    `共 ${entries.length} 个组件。「id」同时是安装名（\`npx reborn-ui@latest add <id>\`）与知识库条目名（MCP 的 \`get_component\`）。`,
    "这里只有一句话用途，用于选型；props、事件、插槽、ui 键与使用边界以组件文档或 MCP 返回为准，不要按其它组件库的印象推断。",
    "",
  ];
  for (const category of order) {
    const list = groups.get(category);
    if (!list?.length) continue;
    lines.push(`## ${CATEGORY_LABELS[category] ?? category}`, "", "| id | 名称 | 适用端 | 用途 |", "| :--- | :--- | :--- | :--- |");
    for (const entry of [...list].sort((a, b) => a.id.localeCompare(b.id))) {
      const doc = docs.get(entry.id);
      const id = doc ? `[\`${entry.id}\`](${docUrl(doc.relPath)})` : `\`${entry.id}\``;
      lines.push(`| ${id} | ${cell(entry.title)} | ${platformLabel(entry.platforms)} | ${cell(entry.description)} |`);
    }
    lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

function renderBehaviors(behaviors: BehaviorEntry[]): string {
  const categories = [
    ...BEHAVIOR_CATEGORY_ORDER.filter((category) => behaviors.some((entry) => entry.category === category)),
    ...[...new Set(behaviors.map((entry) => entry.category))].filter((category) => !BEHAVIOR_CATEGORY_ORDER.includes(category)).sort(),
  ];
  const lines = [
    "# 行为清单",
    "",
    GENERATED_NOTE,
    "",
    "「行为」是组件之间共用的逻辑：受控与非受控、浮层定位与关闭、虚拟滚动、焦点管理等。它们以源码形式随 `reborn-ui init` 进入项目",
    "（Web 端在 `composables/` 与 `lib/`，UniApp 端在 `src/composables/`），封装自己的组件时直接复用，行为就与库内组件一致。",
    "动手前先读对应的文档页：每一页都写了签名、示例和使用边界。",
    "",
  ];
  for (const category of categories) {
    lines.push(`## ${category}`, "", "| 名称 | 适用端 | 源文件 | 说明 |", "| :--- | :--- | :--- | :--- |");
    for (const entry of behaviors.filter((item) => item.category === category)) {
      const sources = entry.platforms.map((platform) => entry.sources[platform]).filter(Boolean).map((source) => `\`${source}\``).join("<br>");
      lines.push(`| [\`${entry.name}\`](${SITE}${entry.docPath}) | ${platformLabel(entry.platforms)} | ${sources} | ${cell(entry.description)} |`);
    }
    lines.push("");
  }
  lines.push(
    "源文件一栏是它在 Reborn UI 仓库里的位置。在用户项目里，Web 端的 `app/composables/x.ts`、`app/lib/x.ts` 分别对应 `components.json` 里",
    "`composablesDir`、`libDir` 指向的目录；`app/utils/` 下的不随 `init` 分发，需要时照文档自行实现。",
  );
  return `${lines.join("\n").trimEnd()}\n`;
}

function renderAgentBridge(behaviors: BehaviorEntry[]): string {
  const pick = (id: string) => behaviors.find((entry) => entry.id === id);
  const bridge = pick("create-agent");
  const target = pick("use-agent-target");
  const lines = ["# 代理桥", "", GENERATED_NOTE, ""];
  for (const entry of [target, bridge]) {
    if (!entry) continue;
    lines.push(`## ${entry.name}`, "", `源文件：\`${entry.sources.web ?? ""}\`　文档：${SITE}${entry.docPath}`, "");
    // 文档里的二级标题降一级，挂到本文件的结构下
    lines.push(absolutizeLinks(entry.doc).replace(/^(#{2,5}) /gm, "#$1 "), "");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

/** 生成的参考文件：相对 skill 目录的路径 → 内容 */
export function buildSkillReferences(): Record<string, string> {
  const behaviors = buildBehaviors();
  return {
    "references/components.md": renderComponents(),
    "references/behaviors.md": renderBehaviors(behaviors),
    "references/agent-bridge.md": renderAgentBridge(behaviors),
  };
}

const normalize = (text: string) => text.replace(/\r\n/g, "\n");

/** CLI 内置副本的源码：入口文件加全部参考文件，行尾统一成 LF */
function buildCliSkillModule(references: Record<string, string>): string {
  const entry = path.join(SKILL_DIR, "SKILL.md");
  const files = { "SKILL.md": fs.existsSync(entry) ? normalize(fs.readFileSync(entry, "utf8")) : "", ...references };
  return [
    "/* eslint-disable no-template-curly-in-string -- 生成文件：字符串是文档原文 */",
    "// 此文件由 pnpm kb:build 生成，请勿手改；内容是 skills/reborn-ui/ 的副本",
    "export const SKILL_NAME = \"reborn-ui\";",
    "",
    `export const SKILL_FILES: Record<string, string> = ${JSON.stringify(files, null, 2)};`,
    "",
  ].join("\n");
}

/** 写出参考文件与 CLI 内置副本，返回有变化的文件（相对仓库根目录） */
export function writeSkillReferences(): string[] {
  const references = buildSkillReferences();
  const outputs: Array<[string, string]> = [
    ...Object.entries(references).map(([relative, content]): [string, string] => [path.join(SKILL_DIR, relative), content]),
    [CLI_SKILL_MODULE, buildCliSkillModule(references)],
  ];
  const changed: string[] = [];
  for (const [file, content] of outputs) {
    if (fs.existsSync(file) && normalize(fs.readFileSync(file, "utf8")) === content) continue;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
    changed.push(path.relative(REPO_ROOT, file).split(path.sep).join("/"));
  }
  return changed;
}

/** 入库的参考文件与重新生成的结果不一致、或入口文件不合规时返回问题清单 */
export function checkSkill(): string[] {
  const problems: string[] = [];
  const entry = path.join(SKILL_DIR, "SKILL.md");
  if (!fs.existsSync(entry)) {
    problems.push("skills/reborn-ui/SKILL.md 不存在");
  } else {
    const text = normalize(fs.readFileSync(entry, "utf8"));
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    // skills CLI 按 frontmatter 的 name / description 识别 skill，name 必须与目录同名
    if (!/^name:\s*reborn-ui\s*$/m.test(frontmatter)) problems.push("skills/reborn-ui/SKILL.md 的 frontmatter 缺少 name: reborn-ui");
    if (!/^description:\s*\S/m.test(frontmatter)) problems.push("skills/reborn-ui/SKILL.md 的 frontmatter 缺少 description");
    for (const relative of Object.keys(buildSkillReferences())) {
      if (!text.includes(relative)) problems.push(`skills/reborn-ui/SKILL.md 没有提到 ${relative}，代理不会去读它`);
    }
  }
  const references = buildSkillReferences();
  for (const [relative, content] of Object.entries(references)) {
    const file = path.join(SKILL_DIR, relative);
    if (!fs.existsSync(file)) problems.push(`skills/reborn-ui/${relative} 不存在，运行 pnpm kb:build 生成并提交`);
    else if (normalize(fs.readFileSync(file, "utf8")) !== content) problems.push(`skills/reborn-ui/${relative} 与知识库不同步，运行 pnpm kb:build 重新生成并提交`);
  }
  // SKILL.md 是手写的：改了它而没重新生成，CLI 写进用户项目的就是旧入口
  if (!fs.existsSync(CLI_SKILL_MODULE) || normalize(fs.readFileSync(CLI_SKILL_MODULE, "utf8")) !== buildCliSkillModule(references)) {
    problems.push("packages/cli/src/generated/skill.ts 与 skills/reborn-ui/ 不同步，运行 pnpm kb:build 重新生成并提交");
  }
  return problems;
}
