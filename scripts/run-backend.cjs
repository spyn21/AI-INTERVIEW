const { spawn } = require("child_process");
const { resolve } = require("path");

const cwd = resolve(__dirname, "..", "apps", "backend");
const proc = spawn("bun", ["index.ts"], {
  cwd,
  stdio: "inherit",
  env: process.env,
});

proc.on("error", (error) => {
  console.error("Backend spawn error:", error);
  process.exit(1);
});

const shutdown = () => {
  if (!proc.killed) {
    proc.kill("SIGINT");
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("exit", shutdown);

proc.on("exit", (code) => {
  process.exit(code ?? 0);
});
