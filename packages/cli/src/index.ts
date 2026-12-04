import { Command } from "commander";
import packageJson from "../package.json" assert { type: "json" };
import { addCommand } from "./commands/add.js";
import { buildCommand } from "./commands/build.js";
import { initCommand } from "./commands/init.js";
import { skillCommand } from "./commands/skill.js";

const program = new Command()
  .name("reborn-ui")
  .description("Reborn UI - 组件安装与 registry 辅助 CLI")
  .version(packageJson.version);

program.addCommand(initCommand());
program.addCommand(addCommand());
program.addCommand(buildCommand());
program.addCommand(skillCommand());

await program.parseAsync(process.argv);


