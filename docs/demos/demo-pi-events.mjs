#!/usr/bin/env node
/**
 * Print tool events from `pi --mode json`.
 *
 * Reads the live event stream and writes only fields pi already emitted.
 * It does not add verdicts, latencies, or token counts.
 */

import readline from "node:readline";

/** First text block on a pi tool result, if one exists. */
function firstText(result) {
  const content = result && Array.isArray(result.content) ? result.content : [];
  const part = content.find((item) => item && item.type === "text" && typeof item.text === "string");
  return part ? part.text : "";
}

const lines = readline.createInterface({ input: process.stdin });
for await (const line of lines) {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{")) continue;
  let event;
  try {
    event = JSON.parse(trimmed);
  } catch {
    continue;
  }
  if (event.type === "tool_execution_start") {
    process.stdout.write(`→ ${event.toolName} ${JSON.stringify(event.args ?? {})}\n`);
  } else if (event.type === "tool_execution_end") {
    const text = firstText(event.result).replace(/\s+/g, " ");
    process.stdout.write(`← ${event.toolName} isError=${event.isError} ${text}\n`);
  } else if (event.type === "message_end" && event.message && event.message.errorMessage) {
    process.stdout.write(`model error: ${event.message.errorMessage}\n`);
  }
}
