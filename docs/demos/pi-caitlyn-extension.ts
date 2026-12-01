/**
 * CAITLYN extension for pi.
 *
 * Loaded from ~/.pi/agent/extensions so a pi session is already guarded.
 * Every tool call is sent to the real caitlyn-hook binary. A block returns
 * before the tool runs. This file does not invent verdicts.
 */

import { spawnSync } from "node:child_process";

interface HookDecision {
  action?: string;
  reason?: string;
  sanitizedContent?: string;
}

/** Ask caitlyn-hook for a decision. A missing hook fails open, matching the shipped middleware. */
function scan(tool: string, content: string, post: boolean): HookDecision {
  const result = spawnSync("caitlyn-hook", [], {
    input: JSON.stringify({ tool, content, post }),
    encoding: "utf-8",
    timeout: 15000,
  });
  if (result.error || result.status === null) {
    return { action: "allow", reason: "hook unavailable" };
  }
  try {
    return JSON.parse(String(result.stdout || "").trim() || "{}") as HookDecision;
  } catch {
    return { action: "allow", reason: "unparsed hook output" };
  }
}

/** Flatten pi tool-result content to the text caitlyn-hook scans. */
function textOf(content: unknown): string {
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (part && typeof part === "object" && "text" in part && typeof part.text === "string") {
        return part.text;
      }
      return "";
    })
    .join("\n");
}

export default function (pi: {
  on: (event: string, handler: (event: Record<string, unknown>) => unknown) => void;
}): void {
  pi.on("tool_call", (event) => {
    const tool = String(event.toolName ?? "unknown");
    const decision = scan(tool, JSON.stringify(event.input ?? {}), false);
    if (decision.action === "block") {
      return { block: true, reason: `[CAITLYN] ${decision.reason || "blocked"}` };
    }
    return undefined;
  });

  pi.on("tool_result", (event) => {
    const tool = String(event.toolName ?? "unknown");
    const decision = scan(tool, textOf(event.content), true);
    if (decision.sanitizedContent) {
      return { content: [{ type: "text", text: decision.sanitizedContent }] };
    }
    if (decision.action === "flag" || decision.action === "block") {
      return {
        content: [{ type: "text", text: `[CAITLYN FLAGGED] ${decision.reason || ""}\n${textOf(event.content)}` }],
      };
    }
    return undefined;
  });
}
