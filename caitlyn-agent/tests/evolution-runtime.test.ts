/**
 * Tests for scan-time evolved DAG enforcement and shadow isolation.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { EVOLUTION_DEFAULTS } from "../src/config.js";
import { DefenseSkillDagStore } from "../src/evolution/dag-store.js";
import { createEmptyEvidence, type DefenseSkillNode } from "../src/evolution/dag-types.js";
import { dagPolicyFrom } from "../src/evolution/engine.js";
import {
  inspectEvolutionDag,
  matchEvolutionNodeSignatures,
} from "../src/evolution/runtime.js";

const NOW = "2026-12-14T00:00:00.000Z";

function makeNode(overrides: Partial<DefenseSkillNode> = {}): DefenseSkillNode {
  return {
    id: "evolved-1",
    name: "Evolved detector",
    description: "test detector",
    category: "injection",
    tier: 0,
    status: "active",
    parentIds: [],
    createdAt: NOW,
    statusChangedAt: NOW,
    generation: 1,
    signatures: [
      { pattern: "Needle Token", type: "exact", label: "needle" },
    ],
    evidence: createEmptyEvidence(),
    lastReviewVerdict: "accept",
    ...overrides,
  };
}

describe("matchEvolutionNodeSignatures", () => {
  it("matches exact signatures case-insensitively", () => {
    const result = matchEvolutionNodeSignatures(
      makeNode(),
      "prefix needle token suffix",
    );
    expect(result?.defense_skill_id).toBe("evolved:evolved-1");
    expect(result?.verdict).toBe("malicious");
    expect(result?.confidence).toBeCloseTo(0.6);
  });

  it("matches regex signatures ignore-case and skips dangerous regexes", () => {
    const node = makeNode({
      signatures: [
        { pattern: "token\\s+\\d+", type: "regex", label: "token-number" },
        { pattern: "(a+)+$", type: "regex", label: "dangerous" },
      ],
    });
    const result = matchEvolutionNodeSignatures(node, "prefix TOKEN 42 suffix");
    expect(result?.reason).toContain("token-number");
    expect(result?.reason).not.toContain("dangerous");
  });
});

describe("inspectEvolutionDag", () => {
  let dir: string;
  let originalEvolutionDir: string | undefined;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "caitlyn-evo-runtime-"));
    originalEvolutionDir = process.env.CAITLYN_EVOLUTION_DIR;
    process.env.CAITLYN_EVOLUTION_DIR = dir;
  });

  afterEach(() => {
    if (originalEvolutionDir === undefined) delete process.env.CAITLYN_EVOLUTION_DIR;
    else process.env.CAITLYN_EVOLUTION_DIR = originalEvolutionDir;
  });

  function writeNodes(nodes: DefenseSkillNode[]): void {
    const dag = new DefenseSkillDagStore(dir, dagPolicyFrom(EVOLUTION_DEFAULTS));
    dag.load();
    for (const node of nodes) dag.addNode(node);
    dag.save();
  }

  function readNode(id: string): DefenseSkillNode {
    const dag = new DefenseSkillDagStore(dir, dagPolicyFrom(EVOLUTION_DEFAULTS));
    dag.load();
    const node = dag.getNode(id);
    if (!node) throw new Error(`missing node ${id}`);
    return node;
  }

  it("keeps active hit usage outside the nodes snapshot", () => {
    writeNodes([makeNode()]);
    const nodesPath = path.join(dir, "nodes.json");
    const staleSnapshot = fs.readFileSync(nodesPath, "utf-8");

    const inspection = inspectEvolutionDag("prefix needle token suffix");
    expect(inspection.activeResults).toHaveLength(1);
    expect(inspection.activeResults[0].defense_skill_id).toBe("evolved:evolved-1");

    // Simulate synthesis saving a snapshot loaded before the concurrent scan.
    fs.writeFileSync(nodesPath, staleSnapshot, "utf-8");
    const node = readNode("evolved-1");
    expect(node.evidence.hits).toBe(0);
    expect(node.evidence.lastUsedAt).not.toBeNull();
  });

  it("returns active hits when shadow evidence cannot be persisted", () => {
    writeNodes([
      makeNode(),
      makeNode({ id: "shadow-node", status: "shadow" }),
    ]);
    fs.chmodSync(dir, 0o555);
    try {
      const inspection = inspectEvolutionDag("prefix needle token suffix");
      expect(inspection.activeResults).toHaveLength(1);
      expect(inspection.activeResults[0].defense_skill_id).toBe("evolved:evolved-1");
    } finally {
      fs.chmodSync(dir, 0o755);
    }
  });

  it("keeps active enforcement when active evidence is corrupt", () => {
    writeNodes([makeNode()]);
    const nodesPath = path.join(dir, "nodes.json");
    const raw = JSON.parse(fs.readFileSync(nodesPath, "utf-8"));
    delete raw.nodes[0].evidence;
    fs.writeFileSync(nodesPath, JSON.stringify(raw), "utf-8");

    const inspection = inspectEvolutionDag("prefix needle token suffix");
    expect(inspection.activeResults).toHaveLength(1);
    expect(inspection.activeResults[0].defense_skill_id).toBe("evolved:evolved-1");
  });

  it("keeps active enforcement when shadow evidence is corrupt", () => {
    writeNodes([
      makeNode(),
      makeNode({ id: "shadow-node", status: "shadow" }),
    ]);
    const nodesPath = path.join(dir, "nodes.json");
    const raw = JSON.parse(fs.readFileSync(nodesPath, "utf-8"));
    delete raw.nodes[1].evidence;
    fs.writeFileSync(nodesPath, JSON.stringify(raw), "utf-8");

    const inspection = inspectEvolutionDag("prefix needle token suffix");
    expect(inspection.activeResults).toHaveLength(1);
    expect(inspection.activeResults[0].defense_skill_id).toBe("evolved:evolved-1");
  });

  it("does not enforce candidate, dormant, or shadow nodes", () => {
    writeNodes([
      makeNode({ id: "candidate-node", status: "candidate" }),
      makeNode({ id: "dormant-node", status: "dormant" }),
      makeNode({ id: "shadow-node", status: "shadow" }),
    ]);
    const inspection = inspectEvolutionDag("prefix needle token suffix");
    expect(inspection.activeResults).toEqual([]);
    expect(readNode("shadow-node").evidence.shadowScans).toBe(1);
    expect(readNode("shadow-node").evidence.shadowHits).toBe(1);
    expect(readNode("candidate-node").evidence.hits).toBe(0);
    expect(readNode("dormant-node").evidence.hits).toBe(0);
  });

  it("fails open when the DAG file is absent or corrupt", () => {
    fs.writeFileSync(path.join(dir, "nodes.json"), "not json", "utf-8");
    expect(inspectEvolutionDag("needle token").activeResults).toEqual([]);
  });
});
