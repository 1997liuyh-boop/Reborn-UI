/**
 * 知识库一致性校验
 * 检查项：
 *   1. 磁盘上的组件 JSON 与内存中重新抽取的结果一致（contentHash 比对，防 drift）
 *   2. 每份 JSON 通过 zod schema 校验
 *   3. 组件集合与源码目录、index.json 三方一致
 *   4. overrides 不引用不存在的组件
 *   5. 文档写出的 ui 键位与源码实际消费的一致（见 check-ui-keys.ts）
 *   6. 选型检索回归与别名合法性（见 check-search.ts）
 *   7. 设计稿配方表合法、指向真实、节点→组件回归（见 check-design.ts）
 *   8. Web 组件模板里用到的本库其它组件都有显式 import（见 check-sibling-imports.ts）
 *   9. 组合式函数文档都能对上源文件；随仓库分发的 skill（skills/reborn-ui/ 与 CLI 内置副本）与知识库同步
 * 任何一项失败即退出码 1
 *
 * 关于各检查项在两种场景下的实际效力（knowledge/components 已不入库，见 .gitignore）：
 *   - 检查项 1（drift）与「磁盘自身 contentHash 完整性」在 CI 中恒真，因为流水线里的
 *     components/ 是同一次运行刚生成的。保留它们是为本地场景：开发者手上留着上次生成的
 *     components/，直接跑 pnpm kb:check 仍能抓到「改了源码/文档却没重跑 kb:build」。
 *   - 检查项 2（schema）、3（集合一致性）、4（overrides 悬空引用）两种场景下均有效。
 *   - 检查项 5（ui 键位）两种场景下均有效：它比对源码与入库的文档，不涉及生成物。
 *   - 检查项 8（兄弟组件导入）两种场景下均有效：它只读组件源码，不涉及生成物。
 *   - 检查项 9 两种场景下均有效：skill 的生成物是入库的，改了文档没重新生成就会在这里失败。
 *   - 「新增/删除组件却没同步 index.json」由 CI 的 git diff 守卫负责，
 *     见 .github/workflows/kb-check.yml。
 */
import fs from "node:fs";
import path from "node:path";
import { buildBehaviors, findBehaviorProblems } from "./behaviors.js";
import { checkDesignPatterns } from "./check-design.js";
import { checkSearch, oneWayPointers } from "./check-search.js";
import { checkSiblingImports } from "./check-sibling-imports.js";
import { checkUiKeyDrift } from "./check-ui-keys.js";
import { buildComponent, contentHashOf } from "./merge.js";
import { componentSchema } from "./schema.js";
import { checkSkill } from "./skill.js";
import { KNOWLEDGE_DIR, listComponentIds } from "./sources.js";

function fail(messages: string[]): never {
  for (const m of messages) console.error(`✗ ${m}`);
  console.error(
    `\n共 ${messages.length} 个问题。` +
      `\n· 同步/schema/集合类问题：运行 pnpm kb:bootstrap 重新生成（components/ 等生成物不入库，` +
      `只有 knowledge/overrides/ 与 knowledge/index.json 需要提交）。` +
      `\n· ui 键位类问题：按提示补改对应的 content/ 文档，源码是唯一事实来源。` +
      `\n· 兄弟组件导入类问题：按提示在组件脚本里补相对路径的默认导入，不能依赖本仓库的全局自动注册。` +
      `\n· skill 与行为文档类问题：运行 pnpm kb:build 后提交 skills/ 与 packages/cli/src/generated/skill.ts 的变化；` +
      `找不到源文件的，核对文档 title 与导出名是否一致。`,
  );
  process.exit(1);
}

function main() {
  const problems: string[] = [];
  const componentsDir = path.join(KNOWLEDGE_DIR, "components");
  const sourceIds = listComponentIds();

  if (!fs.existsSync(componentsDir)) {
    fail(["knowledge/components 目录不存在（生成物不入库），请先运行 pnpm kb:bootstrap"]);
  }

  const diskIds = fs
    .readdirSync(componentsDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .sort();

  // 3. 集合一致性
  for (const id of sourceIds) {
    if (!diskIds.includes(id)) problems.push(`源码存在但知识库缺失：${id}`);
  }
  for (const id of diskIds) {
    if (!sourceIds.includes(id)) problems.push(`知识库存在但源码已删除（孤儿）：${id}`);
  }

  // 1 + 2. 逐组件校验 schema 与 drift
  for (const id of diskIds) {
    if (!sourceIds.includes(id)) continue;
    const diskPath = path.join(componentsDir, `${id}.json`);
    let disk: any;
    try {
      disk = JSON.parse(fs.readFileSync(diskPath, "utf8"));
    } catch {
      problems.push(`${id}: JSON 解析失败`);
      continue;
    }

    const parsed = componentSchema.safeParse(disk);
    if (!parsed.success) {
      problems.push(
        `${id}: schema 校验失败（${parsed.error.issues[0]?.path.join(".")}: ${parsed.error.issues[0]?.message}）`,
      );
      continue;
    }

    // 磁盘自身哈希完整性（防手改生成文件）
    const selfHash = contentHashOf(disk);
    if (selfHash !== disk._meta?.contentHash) {
      problems.push(
        `${id}: 文件疑似被手工修改（contentHash 不匹配），生成文件禁止手改，请改 overrides/`,
      );
      continue;
    }

    // 与源码重新抽取结果比对（防源码改了没重新生成）
    const { component: fresh } = buildComponent(id);
    if (fresh._meta.contentHash !== disk._meta.contentHash) {
      problems.push(`${id}: 与源码不同步（drift），源码或文档已变更但知识库未重新生成`);
    }
  }

  // 4. overrides 引用检查
  const overridesDir = path.join(KNOWLEDGE_DIR, "overrides");
  if (fs.existsSync(overridesDir)) {
    for (const f of fs.readdirSync(overridesDir)) {
      if (!f.endsWith(".json")) continue;
      const id = f.replace(/\.json$/, "");
      if (!sourceIds.includes(id)) problems.push(`overrides/${f} 引用了不存在的组件`);
    }
  }

  // index.json 一致性
  const indexPath = path.join(KNOWLEDGE_DIR, "index.json");
  if (!fs.existsSync(indexPath)) {
    problems.push("knowledge/index.json 不存在");
  } else {
    const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));
    const indexIds = (index.components ?? []).map((c: any) => c.id).sort();
    if (
      JSON.stringify(indexIds) !== JSON.stringify(diskIds.filter((id) => sourceIds.includes(id)))
    ) {
      problems.push("index.json 与 components/ 目录不一致");
    }
  }

  // 5. 文档 ui 键位与源码一致性
  problems.push(...checkUiKeyDrift());

  // 6. 选型检索回归与别名合法性（见 check-search.ts）
  problems.push(...checkSearch());

  // 7. 设计稿配方表：规则合法、指向真实、节点→组件回归（见 check-design.ts）
  problems.push(...checkDesignPatterns());

  // 8. 兄弟组件显式导入：模板用到的本库组件必须在脚本里 import（见 check-sibling-imports.ts）
  problems.push(...checkSiblingImports());

  // 9. 行为清单能从组合式函数文档生成，随仓库分发的 skill 与知识库同步（见 behaviors.ts、skill.ts）
  problems.push(...findBehaviorProblems(buildBehaviors()));
  problems.push(...checkSkill());

  if (problems.length > 0) fail(problems);

  // 单向「改用」指向只告警：存量多，逐步补回指
  const oneWay = oneWayPointers();
  if (oneWay.length) {
    console.warn(`⚠ ${oneWay.length} 条「改用」指向是单向的（A 指向 B，B 未指回 A），新增成对关系时请补回指；`
      + `前 5 条：${oneWay.slice(0, 5).join("；")}`);
  }
  console.log(`✓ 知识库校验通过（${diskIds.length} 个组件）`);
}

main();
