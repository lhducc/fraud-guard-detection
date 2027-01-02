import { appendFileSync, readdirSync, readFileSync } from "node:fs";

const pending = new Map();
const problems = [];
const files = readdirSync("src", { recursive: true }).sort();
for (const file of files) {
  if (!/\.[jt]sx?$/.test(file)) continue;
  const path = "src/" + file.replaceAll("\\", "/");
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!/TODO\s*\(\s*API\b/i.test(line)) return;
    const location = path + ":" + (index + 1);
    const match =
      /^\s*\/\/ TODO\(API\): ([a-z][\w-]*\.[a-z][\w-]*) - (\S.*)$/.exec(line);
    if (!match) {
      problems.push(location + " Invalid TODO(API) marker");
      return;
    }
    const [, key, description] = match;
    if (pending.has(key)) problems.push(location + " Duplicate key " + key);
    else pending.set(key, key + " — " + description + " (" + location + ")");
  });
}

const report = [
  "Pending API integrations: " + pending.size,
  ...pending.values(),
  ...problems,
].join("\n");
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    report.replace(/^/gm, "    ") + "\n",
  );
}
if (problems.length || (process.argv.includes("--strict") && pending.size)) {
  process.exitCode = 1;
}
