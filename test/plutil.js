// Checks that `plutil -lint` accepts every corpus input, since the grammar aims to parse those.
import * as child_process from "node:child_process";
import * as fs from "node:fs";

const cases = /^=+\n([^\n]+)\n=+\n\n(.*?)\n\n-+\n/gms;

for (const file of fs.globSync("test/corpus/*.txt")) {
  for (const [, name, input] of fs.readFileSync(file, "utf8").matchAll(cases)) {
    if (child_process.spawnSync("plutil", ["-lint", "-"], { input }).status === 0) continue;
    console.error(`${file}: ${name}`);
    process.exitCode = 1;
  }
}
