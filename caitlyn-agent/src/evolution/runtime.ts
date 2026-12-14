/**
 * CAITLYN Evolution — Scan-Time Runtime
 *
 * Lightweight integration used by the scanning pipeline: active DAG
 * signatures enforce as Tier 0 detector votes, while shadow defense skills
 * remain record-only and are evaluated for promotion after each scan.
 */

import { loadEvolutionConfig } from "../config.js";
import type { ScriptResult } from "../schema.js";
import { DefenseSkillDagStore } from "./dag-store.js";
import type { DefenseSkillNode } from "./dag-types.js";
import { dagPolicyFrom } from "./engine.js";
import { ShadowManager } from "./shadow.js";
import { isDangerousRegex } from "./verifier.js";

export interface EvolutionDagInspection {
  activeResults: ScriptResult[];
}

/** Match one active evolved node using the canonical signature semantics. */
export function matchEvolutionNodeSignatures(
  node: DefenseSkillNode,
  content: string,
): ScriptResult | null {
  const matched: string[] = [];
  const lowerContent = content.toLowerCase();

  for (const sig of node.signatures) {
    if (!sig.pattern) continue;
    let hit = false;
    if (sig.type === "regex") {
      if (isDangerousRegex(sig.pattern)) continue;
      try {
        hit = new RegExp(sig.pattern, "i").test(content);
      } catch {
        // Invalid signatures must not crash scanning; library integrity
        // checks and synthesis verification surface them separately.
      }
    } else {
      hit = lowerContent.includes(sig.pattern.toLowerCase());
    }
    if (hit) matched.push(sig.label || sig.pattern);
  }

  if (matched.length === 0) return null;
  return {
    defense_skill_id: `evolved:${node.id}`,
    verdict: "malicious",
    confidence: Math.min(1, 0.6 + 0.05 * (matched.length - 1)),
    reason: `matched evolved signatures: ${matched.join(", ")}`,
    latency_us: 0,
    error: null,
  };
}

/**
 * Inspect the evolution DAG for one scanned content item.
 *
 * Active nodes return Tier 0 malicious votes without mutating DAG evidence.
 * Shadow nodes are always record-only. Never throws: evolution state problems
 * must not break scanning.
 */
export function inspectEvolutionDag(content: string): EvolutionDagInspection {
  return inspectDag(content, true);
}

function inspectDag(content: string, includeActive: boolean): EvolutionDagInspection {
  const empty = { activeResults: [] };
  try {
    const config = loadEvolutionConfig();
    // autonomy controls synthesis/shadow progression, not enforcement of
    // already-active defenses; enforce_active_dag is the runtime kill switch.
    const shadowDisabled = config.autonomy === "record";

    const dag = new DefenseSkillDagStore(config.evolutionDir, dagPolicyFrom(config));
    dag.load();
    let dirty = false;

    const activeResults: ScriptResult[] = [];
    if (includeActive && config.enforceActiveDag) {
      for (const node of dag.listNodes("active")) {
        const result = matchEvolutionNodeSignatures(node, content);
        if (result !== null) activeResults.push(result);
      }
    }

    const shadowNodes = shadowDisabled ? [] : dag.listNodes("shadow");
    if (shadowNodes.length > 0) {
      const manager = new ShadowManager(dag, {
        shadowWindowDays: config.shadowWindowDays,
        shadowMinScans: config.shadowMinScans,
      });
      for (const node of shadowNodes) {
        manager.recordScan(node.id, content);
      }
      manager.runPromotions();
      dirty = true;
    }

    if (dirty) {
      try {
        dag.save();
      } catch {
        // Shadow evidence persistence is best-effort; enforcement results
        // already read from the DAG must still be returned.
      }
    }
    return { activeResults };
  } catch {
    return empty;
  }
}

/**
 * Record one scan against every shadow defense skill and run promotions.
 * Kept as a compatibility wrapper for callers that only need shadow behavior.
 */
export function recordShadowScans(content: string): void {
  inspectDag(content, false);
}
