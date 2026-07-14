const { spawn } = require("child_process");
const { resolve } = require("path");

const root = resolve(__dirname, ".." );
const backend = spawn("node", ["scripts/run-backend.cjs"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});
const frontend = spawn("node", ["scripts/run-frontend.cjs"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

const shutdown = () => {
  [backend, frontend].forEach((proc) => {
    if (!proc.killed) proc.kill("SIGINT");
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("exit", shutdown);

backend.on("error", (error) => {
  console.error("Backend helper error:", error);
  shutdown();
  process.exit(1);
});
frontend.on("error", (error) => {
  console.error("Frontend helper error:", error);
  shutdown();
  process.exit(1);
});

backend.on("exit", (code) => {
  if (!frontend.killed) {
    console.log("Backend process exited", code);
  }
  if (frontend.killed) process.exit(code ?? 0);
});
frontend.on("exit", (code) => {
  if (!backend.killed) {
    console.log("Frontend process exited", code);
  }
  if (backend.killed) process.exit(code ?? 0);
});
