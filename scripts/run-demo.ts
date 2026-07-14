import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = dirname(fileURLToPath(import.meta.url));
const backendCwd = join(root, "apps", "backend");
const frontendCwd = join(root, "apps", "frontend");

const backend = Bun.spawn({
  cmd: ["bun", "index.ts"],
  cwd: backendCwd,
  stdin: "inherit",
  stdout: "inherit",
  stderr: "inherit",
});

const frontend = Bun.spawn({
  cmd: ["bun", "--hot", "src/index.ts"],
  cwd: frontendCwd,
  stdin: "inherit",
  stdout: "inherit",
  stderr: "inherit",
});

const killAll = () => {
  for (const process of [backend, frontend]) {
    if (!process.exited) {
      try {
        process.kill("SIGINT");
      } catch (_error) {
        // ignore
      }
    }
  }
};

Bun.onSignal("SIGINT", () => {
  killAll();
  Bun.exit(0);
});

Bun.onSignal("SIGTERM", () => {
  killAll();
  Bun.exit(0);
});

const [backendResult, frontendResult] = await Promise.all([backend.exited, frontend.exited]);
const status = backendResult || frontendResult || 0;
Bun.exit(status);
