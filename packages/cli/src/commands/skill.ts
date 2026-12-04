import fssync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import chalk from "chalk";
import { Command } from "commander";
import { SKILL_FILES, SKILL_NAME } from "../generated/skill.js";
import { listFilesRecursive, pathExists, writeTextFile } from "../utils/fs.js";
import { findNearestPackageRoot } from "../utils/templates.js";

/** 不传 --dir 时的落点：skills CLI 约定的通用目录 */
const DEFAULT_SKILLS_DIR = ".agents/skills";

function findWorkspaceRoot(startDir: string) {
  let current = path.resolve(startDir);
  for (;;) {
    if (fssync.existsSync(path.join(current, "pnpm-workspace.yaml"))) return current;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

/** skill 的全部文件：在 Reborn UI 仓库内运行时读源目录（拿到未发版的最新内容），否则用随包内置的那份 */
async function loadSkillFiles(): Promise<Record<string, string>> {
  const workspaceRoot = findWorkspaceRoot(findNearestPackageRoot(import.meta.url));
  const sourceDir = workspaceRoot ? path.join(workspaceRoot, "skills", SKILL_NAME) : null;
  if (!sourceDir || !(await pathExists(path.join(sourceDir, "SKILL.md")))) return SKILL_FILES;

  const files: Record<string, string> = {};
  for (const file of await listFilesRecursive(sourceDir)) {
    const relative = path.relative(sourceDir, file).split(path.sep).join("/");
    files[relative] = (await fs.readFile(file, "utf8")).replace(/\r\n/g, "\n");
  }
  return files;
}

export function skillCommand() {
  return new Command("skill")
    .description("把 Reborn UI 的 agent skill 写入项目，让 AI 编码助手按本库的约定选型与写代码")
    .option("--cwd <path>", "目标项目目录", process.cwd())
    .option("--dir <path>", "存放 skill 的目录（相对 cwd）；Claude Code 用 .claude/skills", DEFAULT_SKILLS_DIR)
    .option("--overwrite", "覆盖已存在的文件", false)
    .action(async (opts: { cwd: string; dir: string; overwrite: boolean }) => {
      const cwd = path.resolve(opts.cwd);
      const targetDir = path.resolve(cwd, opts.dir, SKILL_NAME);
      // --dir 写成 ../ 之类会把文件写到项目之外
      if (path.relative(cwd, targetDir).startsWith("..")) {
        console.error(chalk.red(`--dir 必须在项目目录之内：${opts.dir}`));
        process.exitCode = 1;
        return;
      }

      const files = await loadSkillFiles();
      const written: string[] = [];
      const skipped: string[] = [];
      for (const [relative, content] of Object.entries(files)) {
        const target = path.join(targetDir, relative);
        if (!opts.overwrite && (await pathExists(target))) {
          // 内容相同的不算冲突，重复执行时不必提示
          if ((await fs.readFile(target, "utf8")).replace(/\r\n/g, "\n") !== content) skipped.push(relative);
          continue;
        }
        await writeTextFile(target, content);
        written.push(relative);
      }

      const shownDir = path.relative(cwd, targetDir).split(path.sep).join("/");
      if (written.length) console.log(chalk.green(`已写入 ${written.length} 个文件到 ${shownDir}/`));
      else if (!skipped.length) console.log(`${shownDir}/ 已是最新，无需写入`);
      if (skipped.length) {
        console.log(chalk.yellow(`以下文件已存在且内容不同，未覆盖：${skipped.join("、")}`));
        console.log("确认不需要保留本地修改后，加 --overwrite 重新执行。");
      }
    });
}
