import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";

export interface ClaudeReply {
  text: string;
  model: string;
  sessionId: string;
}

// Calls Claude through Claude Code's headless mode with my own login (no key).
// Runs from a temp folder so the repo instructions are not loaded,
// with a fixed system prompt and no tools (it cannot read files or run commands).
// The prompt goes after "--" because --tools takes a list and would swallow it otherwise.
export function askClaude(systemPrompt: string, prompt: string): ClaudeReply {
  const args = ["-p", "--output-format", "json", "--system-prompt", systemPrompt, "--tools", "", "--", prompt];
  const r = spawnSync("claude", args, { cwd: tmpdir(), encoding: "utf8", timeout: 180_000 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`claude -p exited ${r.status}: ${r.stderr.trim().slice(0, 300)}`);
  const out = JSON.parse(r.stdout) as {
    is_error?: boolean;
    result?: string;
    session_id?: string;
    modelUsage?: Record<string, unknown>;
  };
  if (out.is_error || typeof out.result !== "string") {
    throw new Error(`claude -p returned an error: ${r.stdout.slice(0, 300)}`);
  }
  return { text: out.result, model: Object.keys(out.modelUsage ?? {})[0] ?? "unknown", sessionId: out.session_id ?? "" };
}
