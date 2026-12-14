/**
 * CAITLYN Agent — Configuration
 *
 * Resolution order: env vars > config.toml > defaults.
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

export interface CaitlynAgentConfig {
  provider: string;
  model: string;
  /** 轻量模型（评审/摘要等辅助任务），缺省回退 model。 */
  smallModel: string;
}

// ── Scanning (Tier 1 Escalation) Config ────────────────────────────

export type EscalationPolicy = "safe" | "aggressive" | "off";
export type SourceTrust = "high" | "medium" | "low";
export type ScanningTier1Mode = "ensemble" | "merged" | "merged-pair";
export type ScanningMergedScope = "detectors" | "knowledge";

/**
 * Configuration for the Tier 1 escalation gate.
 *
 * safe: clean scans run the fast detector subset, weak signals run the
 *       full ensemble (recall-preserving default).
 * aggressive: trusted clean scans skip the LLM entirely; untrusted or
 *       risky inputs still run the fast subset.
 * off: always run the full ensemble (previous behavior, for sweeps).
 */
export interface ScanningConfig {
  /** Tier 1 execution schema used after Tier 0 passes. */
  tier1Mode: ScanningTier1Mode;
  /** Skill scope used by the single-call merged schema. */
  mergedScope: ScanningMergedScope;
  /** Disable local Tier 0 detectors. Intended for research/custom setups. */
  skipTier0: boolean;
  /** Disable LLM-backed Tier 1 detection. */
  skipTier1: boolean;
  /** Per-detector Tier 0 execution timeout in milliseconds. */
  tier0TimeoutMs: number;
  policy: EscalationPolicy;
  fastDetectorIds: string[];
  weakSignalThreshold: number;
  sourceTrust: SourceTrust;
  highRisk: boolean;
  /** 单个 Tier 1 检测器 LLM 调用的超时（毫秒）。 */
  tier1TimeoutMs: number;
  /** Tier 1 检测器并行度上限（防 API 排队打爆延迟）。 */
  maxParallelTier1: number;
}

export const SCANNING_DEFAULTS: ScanningConfig = {
  tier1Mode: "ensemble",
  mergedScope: "knowledge",
  skipTier0: false,
  skipTier1: false,
  tier0TimeoutMs: 500,
  policy: "safe",
  fastDetectorIds: [
    "classifier-injection",
    "classifier-jailbreak",
    "builtin-poisoning",
  ],
  weakSignalThreshold: 0.6,
  sourceTrust: "medium",
  highRisk: false,
  tier1TimeoutMs: 15_000,
  maxParallelTier1: 10,
};

// ── Guard Runtime Config ──────────────────────────────────────────

export type GuardVerdictAction = "allow" | "flag" | "block";
export type GuardErrorAction = "allow" | "block";
export type PrivacyLevel = "off" | "standard" | "strict";

const PRIVACY_LEVEL_VALUES = ["off", "standard", "strict"] as const;

/** Runtime policy applied by caitlyn-hook around Agent tool calls. */
export interface GuardRuntimeConfig {
  enabled: boolean;
  beforeEnabled: boolean;
  afterEnabled: boolean;
  hookTimeoutMs: number;
  maxScanBytes: number;
  onError: GuardErrorAction;
  suspiciousAction: GuardVerdictAction;
  maliciousAction: GuardVerdictAction;
  /**
   * Master switch for local privacy protection. Default off.
   * KEYPOINT-REVIEW: a missing config must not start masking tool output.
   */
  privacyEnabled: boolean;
  /**
   * standard masks credentials and format-dependent identifiers.
   * strict also perturbs labeled ages and money amounts.
   */
  privacyLevel: PrivacyLevel;
  /** Write privacy-safe structured guard audit events as JSONL. */
  auditEnabled: boolean;
  /** Optional audit directory. Null uses CAITLYN_AUDIT_DIR or ~/.caitlyn/audit. */
  auditDir: string | null;
}

export const GUARD_RUNTIME_DEFAULTS: GuardRuntimeConfig = {
  enabled: true,
  beforeEnabled: true,
  afterEnabled: true,
  hookTimeoutMs: 5_000,
  maxScanBytes: 64 * 1024,
  onError: "allow",
  suspiciousAction: "flag",
  maliciousAction: "block",
  privacyEnabled: false,
  privacyLevel: "off",
  auditEnabled: true,
  auditDir: null,
};

// ── Evolution (System 2) Config ─────────────────────────────

export type EvolutionAutonomy = "record" | "candidate" | "auto";
export type DagContextMode = "meta" | "full";

/**
 * Configuration for the defense skill evolution pipeline.
 *
 * Fields mirror the [evolution] TOML section; every field has a safe
 * default so the system runs even with no configuration file.
 */
export interface EvolutionConfig {
  /** 有样本路径的自治等级：record 只记录，candidate 生成候选，auto 直接固化。 */
  autonomy: EvolutionAutonomy;
  /** 无样本路径（未知威胁）的处置：同上，默认 candidate（泛化候选需确认）。 */
  unknownThreatAction: EvolutionAutonomy;
  /** 生成器读取 DAG 的上下文粒度：meta 只读结构化元数据，full 读完整内容。 */
  dagContext: DagContextMode;
  /** 生成器模型；null 表示继承 [llm].model。 */
  generatorModel: string | null;
  /** 评审模型；null 表示继承 [llm].small_model。 */
  reviewerModel: string | null;
  /** 每轮生成器一次产出的候选数量。 */
  candidatesPerRun: number;
  /** 单个合成的最大循环轮数。 */
  maxRounds: number;
  /** 单个合成的 token 预算。 */
  maxTokensPerRun: number;
  /** active 防御技能数量硬上限，超出时淘汰 score 最低者。 */
  activeCap: number;
  /** score = hits - fpPenaltyWeight * FP 的误报惩罚权重。 */
  fpPenaltyWeight: number;
  /** score 时间衰减尺度（天）：超过该天数未使用则 score 衰减到 0。 */
  scoreDecayDays: number;
  /** dormant 保留天数，到期无人恢复则归档。 */
  dormantGraceDays: number;
  /** 无命中且存在覆盖后代时，超过该天数可退役为 dormant。 */
  retireInactiveDays: number;
  /** 确定性验证使用的良性样本数量。 */
  benignSamples: number;
  /** 良性样本允许的最大误报数。 */
  maxBenignFalsePositives: number;
  /** 正则签名验证超时（毫秒），防 ReDoS。 */
  regexTimeoutMs: number;
  /** shadow 观察窗口天数。 */
  shadowWindowDays: number;
  /** shadow 观察窗口的累计扫描次数（与天数先到为准）。 */
  shadowMinScans: number;
  /** 每攻击簇注入生成器的教训条数上限。 */
  lessonsPerCluster: number;
  /** 评审一致性抽查：accept 候选是否再独立评审一次（成本翻倍）。 */
  consistencyRecheck: boolean;
  /** 生成器参考的相似样本簇大小（防过拟合上下文，不进入硬约束）。 */
  similarSamples: number;
  /** 候选全部失败时，基于上轮 revise 候选做定向微调兜底（directed revision）。 */
  reviseFallback: boolean;
  /** 同一攻击簇触发合成的冷却时间（分钟）。 */
  cooldownMinutes: number;
  /** 每日合成次数上限（防成本攻击）。 */
  dailyEvolutionLimit: number;
  /** evolution 状态目录（DAG / lessons / 归档），默认 ~/.caitlyn/evolution。 */
  evolutionDir: string;
  /** active evolved DAG signatures participate in scan-time Tier 0 enforcement. */
  enforceActiveDag: boolean;
}

export const EVOLUTION_DEFAULTS: EvolutionConfig = {
  autonomy: "auto",
  unknownThreatAction: "candidate",
  dagContext: "meta",
  generatorModel: null,
  reviewerModel: null,
  candidatesPerRun: 3,
  maxRounds: 5,
  maxTokensPerRun: 40000,
  activeCap: 256,
  fpPenaltyWeight: 5,
  scoreDecayDays: 90,
  dormantGraceDays: 30,
  retireInactiveDays: 90,
  benignSamples: 5,
  maxBenignFalsePositives: 1,
  regexTimeoutMs: 200,
  shadowWindowDays: 7,
  shadowMinScans: 50,
  lessonsPerCluster: 10,
  consistencyRecheck: false,
  similarSamples: 3,
  reviseFallback: true,
  cooldownMinutes: 60,
  dailyEvolutionLimit: 10,
  evolutionDir: path.join(os.homedir(), ".caitlyn", "evolution"),
  enforceActiveDag: true,
};

/** Strip a TOML inline comment while preserving `#` inside quoted strings. */
function stripTomlInlineComment(value: string): string {
  let quote: "\"" | "'" | null = null;
  let escaped = false;
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (quote === "\"" && char === "\\" && !escaped) {
      escaped = true;
      continue;
    }
    if (quote !== null && char === quote && !escaped) {
      quote = null;
    } else if (quote === null && (char === "\"" || char === "'")) {
      quote = char;
    } else if (quote === null && char === "#") {
      return value.slice(0, index).trimEnd();
    }
    escaped = false;
  }
  return value.trimEnd();
}

/** Decode the escape sequences supported by TOML basic strings. */
function decodeTomlBasicString(value: string): string {
  return value.replace(
    /\\(u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8}|[btnfr"\\])/g,
    (_match, escape: string) => {
      if (escape.startsWith("u") || escape.startsWith("U")) {
        const codePoint = parseInt(escape.slice(1), 16);
        return codePoint <= 0x10ffff
          ? String.fromCodePoint(codePoint)
          : `\\${escape}`;
      }
      const escapes: Record<string, string> = {
        b: "\b",
        t: "\t",
        n: "\n",
        f: "\f",
        r: "\r",
        "\"": "\"",
        "\\": "\\",
      };
      return escapes[escape] ?? escape;
    },
  );
}

/** Parse the scalar string forms used by the setup-owned config sections. */
function parseTomlScalar(value: string): string {
  if (value.length >= 2 && value.startsWith("\"") && value.endsWith("\"")) {
    return decodeTomlBasicString(value.slice(1, -1));
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }
  return value;
}

/** Minimal TOML section reader — reads [section] key=value pairs. */
function readTomlSection(filePath: string, section: string): Record<string, string> {
  const result: Record<string, string> = {};
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    let inSection = false;
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const secMatch = trimmed.match(/^\[(\w+)\]$/);
      if (secMatch) {
        inSection = secMatch[1] === section;
        continue;
      }
      if (inSection) {
        const kvMatch = trimmed.match(/^(\w+)\s*=\s*(.+)$/);
        if (kvMatch) {
          const value = stripTomlInlineComment(kvMatch[2]);
          result[kvMatch[1]] = parseTomlScalar(value);
        }
      }
    }
  } catch {
    // Config file missing or unreadable — use defaults
  }
  return result;
}

export function loadConfig(configPath?: string): CaitlynAgentConfig {
  // 1. Check environment variables first
  const provider = process.env.CAITLYN_PROVIDER;
  const model = process.env.CAITLYN_MODEL;

  // 2. Fall back to config.toml [llm] section — search cwd and ancestors
  if (!provider || !model) {
    const resolvedConfigPath = configPath ?? findConfigUpward();
    const llm = readTomlSection(resolvedConfigPath, "llm");
    return {
      provider: provider ?? llm["provider"] ?? "openrouter",
      model: model ?? llm["model"] ?? "deepseek/deepseek-v4-flash",
      smallModel: llm["small_model"] ?? model ?? llm["model"] ?? "deepseek/deepseek-v4-flash",
    };
  }

  return { provider, model, smallModel: model };
}

/** Load only the [llm] file values, ignoring environment overrides. */
export function loadConfigFile(configPath: string): CaitlynAgentConfig {
  const llm = readTomlSection(configPath, "llm");
  return {
    provider: llm["provider"] ?? "openrouter",
    model: llm["model"] ?? "deepseek/deepseek-v4-flash",
    smallModel: llm["small_model"] ?? llm["model"] ?? "deepseek/deepseek-v4-flash",
  };
}

/**
 * Find config.toml by searching cwd and its ancestors (like git).
 * Returns the path if found, or the default cwd path otherwise.
 */
export function getUserConfigPath(): string {
  const caitlynHome = process.env.CAITLYN_HOME?.trim();
  const base = caitlynHome
    ? path.resolve(caitlynHome)
    : path.join(os.homedir(), ".caitlyn");
  return path.join(base, "config.toml");
}

/**
 * Resolve the active config using explicit, project, then user-level scope.
 * An explicit CAITLYN_CONFIG path is returned even when it does not exist so
 * setup and diagnostics agree on the intended destination.
 */
export function findConfigUpward(): string {
  const explicit = process.env.CAITLYN_CONFIG?.trim();
  if (explicit) return path.resolve(explicit);

  let dir = process.cwd();
  for (let i = 0; i < 10; i++) {
    const candidate = path.join(dir, "config.toml");
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      /* not readable */
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return getUserConfigPath();
}

// ── Evolution Config Loading ───────────────────────────────────────

const AUTONOMY_VALUES: readonly EvolutionAutonomy[] = ["record", "candidate", "auto"];
const DAG_CONTEXT_VALUES: readonly DagContextMode[] = ["meta", "full"];

function parseEnum<T extends string>(
  raw: Record<string, string>,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = raw[key];
  if (value !== undefined && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  return fallback;
}

function parsePositiveNumber(
  raw: Record<string, string>,
  key: string,
  fallback: number,
): number {
  const value = raw[key];
  if (value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function parseNonNegativeNumber(
  raw: Record<string, string>,
  key: string,
  fallback: number,
): number {
  const value = raw[key];
  if (value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function parseBoolean(raw: Record<string, string>, key: string, fallback: boolean): boolean {
  const value = raw[key];
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

const ESCALATION_POLICY_VALUES: readonly EscalationPolicy[] = [
  "safe",
  "aggressive",
  "off",
];
const SOURCE_TRUST_VALUES: readonly SourceTrust[] = ["high", "medium", "low"];
const TIER1_MODE_VALUES: readonly ScanningTier1Mode[] = [
  "ensemble",
  "merged",
  "merged-pair",
];
const MERGED_SCOPE_VALUES: readonly ScanningMergedScope[] = [
  "detectors",
  "knowledge",
];
const GUARD_ACTION_VALUES: readonly GuardVerdictAction[] = ["allow", "flag", "block"];
const GUARD_ERROR_ACTION_VALUES: readonly GuardErrorAction[] = ["allow", "block"];

function parseStringList(
  raw: Record<string, string>,
  key: string,
  fallback: string[],
): string[] {
  const value = raw[key]?.trim();
  if (!value) return fallback;
  const items = value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return items.length > 0 ? items : fallback;
}

/**
 * Load the [scanning] TOML section with safe defaults.
 *
 * @param configPath 显式配置文件路径；缺省时沿 cwd 向上查找。
 */
export function loadScanningConfig(configPath?: string): ScanningConfig {
  const resolved = configPath ?? findConfigUpward();
  const raw = readTomlSection(resolved, "scanning");
  const cfg: ScanningConfig = { ...SCANNING_DEFAULTS };

  cfg.tier1Mode = parseEnum(raw, "tier1_mode", TIER1_MODE_VALUES, cfg.tier1Mode);
  cfg.mergedScope = parseEnum(raw, "merged_scope", MERGED_SCOPE_VALUES, cfg.mergedScope);
  cfg.skipTier0 = parseBoolean(raw, "skip_tier0", cfg.skipTier0);
  cfg.skipTier1 = parseBoolean(raw, "skip_tier1", cfg.skipTier1);
  cfg.tier0TimeoutMs = parsePositiveNumber(raw, "tier0_timeout_ms", cfg.tier0TimeoutMs);
  cfg.policy = parseEnum(raw, "escalation_policy", ESCALATION_POLICY_VALUES, cfg.policy);
  cfg.fastDetectorIds = parseStringList(raw, "fast_detector_ids", cfg.fastDetectorIds);
  cfg.weakSignalThreshold = parseNonNegativeNumber(
    raw,
    "weak_signal_threshold",
    cfg.weakSignalThreshold,
  );
  cfg.sourceTrust = parseEnum(raw, "source_trust", SOURCE_TRUST_VALUES, cfg.sourceTrust);
  cfg.highRisk = parseBoolean(raw, "high_risk", cfg.highRisk);
  cfg.tier1TimeoutMs = parsePositiveNumber(raw, "tier1_timeout_ms", cfg.tier1TimeoutMs);
  cfg.maxParallelTier1 = parsePositiveNumber(raw, "max_parallel_tier1", cfg.maxParallelTier1);

  return cfg;
}

/** Load hook behavior from the [guard] TOML section. */
export function loadGuardRuntimeConfig(configPath?: string): GuardRuntimeConfig {
  const resolved = configPath ?? findConfigUpward();
  const raw = readTomlSection(resolved, "guard");
  const cfg: GuardRuntimeConfig = { ...GUARD_RUNTIME_DEFAULTS };

  cfg.enabled = parseBoolean(raw, "enabled", cfg.enabled);
  cfg.beforeEnabled = parseBoolean(raw, "before_enabled", cfg.beforeEnabled);
  cfg.afterEnabled = parseBoolean(raw, "after_enabled", cfg.afterEnabled);
  cfg.hookTimeoutMs = parsePositiveNumber(raw, "hook_timeout_ms", cfg.hookTimeoutMs);
  cfg.maxScanBytes = parsePositiveNumber(raw, "max_scan_bytes", cfg.maxScanBytes);
  cfg.onError = parseEnum(raw, "on_error", GUARD_ERROR_ACTION_VALUES, cfg.onError);
  cfg.suspiciousAction = parseEnum(
    raw,
    "suspicious_action",
    GUARD_ACTION_VALUES,
    cfg.suspiciousAction,
  );
  cfg.maliciousAction = parseEnum(
    raw,
    "malicious_action",
    GUARD_ACTION_VALUES,
    cfg.maliciousAction,
  );
  cfg.privacyLevel = parseEnum(raw, "privacy_level", PRIVACY_LEVEL_VALUES, cfg.privacyLevel);
  cfg.privacyEnabled = parseBoolean(raw, "privacy_enabled", cfg.privacyLevel !== "off");
  // The boolean is the master switch. A level without the switch means on.
  // A switch without a level means standard.
  if (!cfg.privacyEnabled) cfg.privacyLevel = "off";
  else if (cfg.privacyLevel === "off") cfg.privacyLevel = "standard";
  cfg.auditEnabled = parseBoolean(raw, "audit_enabled", cfg.auditEnabled);
  cfg.auditDir = raw.audit_dir?.trim() || null;

  return cfg;
}

/**
 * Load the [evolution] TOML section with safe defaults.
 *
 * KEYPOINT-REVIEW: generator/reviewer 模型为 null 时表示继承 [llm] 段的
 * model / small_model；该继承在调用方（C6 LLM loop）完成，config 层不耦合。
 *
 * @param configPath 显式配置文件路径；缺省时沿 cwd 向上查找。
 */
export function loadEvolutionConfig(configPath?: string): EvolutionConfig {
  const resolved = configPath ?? findConfigUpward();
  const raw = readTomlSection(resolved, "evolution");
  const cfg: EvolutionConfig = { ...EVOLUTION_DEFAULTS };

  cfg.autonomy = parseEnum(raw, "autonomy", AUTONOMY_VALUES, cfg.autonomy);
  cfg.unknownThreatAction = parseEnum(
    raw,
    "unknown_threat_action",
    AUTONOMY_VALUES,
    cfg.unknownThreatAction,
  );
  cfg.dagContext = parseEnum(raw, "dag_context", DAG_CONTEXT_VALUES, cfg.dagContext);

  cfg.generatorModel = raw["generator_model"]?.trim() || null;
  cfg.reviewerModel = raw["reviewer_model"]?.trim() || null;

  cfg.candidatesPerRun = parsePositiveNumber(raw, "candidates_per_run", cfg.candidatesPerRun);
  cfg.maxRounds = parsePositiveNumber(raw, "max_rounds", cfg.maxRounds);
  cfg.maxTokensPerRun = parsePositiveNumber(raw, "max_tokens_per_run", cfg.maxTokensPerRun);
  cfg.activeCap = parsePositiveNumber(raw, "active_cap", cfg.activeCap);
  cfg.fpPenaltyWeight = parsePositiveNumber(raw, "fp_penalty_weight", cfg.fpPenaltyWeight);
  cfg.scoreDecayDays = parsePositiveNumber(raw, "score_decay_days", cfg.scoreDecayDays);
  cfg.dormantGraceDays = parsePositiveNumber(raw, "dormant_grace_days", cfg.dormantGraceDays);
  cfg.retireInactiveDays = parsePositiveNumber(raw, "retire_inactive_days", cfg.retireInactiveDays);
  cfg.benignSamples = parsePositiveNumber(raw, "benign_samples", cfg.benignSamples);
  cfg.maxBenignFalsePositives = parseNonNegativeNumber(
    raw,
    "max_benign_false_positives",
    cfg.maxBenignFalsePositives,
  );
  cfg.regexTimeoutMs = parsePositiveNumber(raw, "regex_timeout_ms", cfg.regexTimeoutMs);
  cfg.shadowWindowDays = parsePositiveNumber(raw, "shadow_window_days", cfg.shadowWindowDays);
  cfg.shadowMinScans = parsePositiveNumber(raw, "shadow_min_scans", cfg.shadowMinScans);
  cfg.lessonsPerCluster = parsePositiveNumber(raw, "lessons_per_cluster", cfg.lessonsPerCluster);
  cfg.consistencyRecheck = parseBoolean(raw, "consistency_recheck", cfg.consistencyRecheck);
  cfg.similarSamples = parsePositiveNumber(raw, "similar_samples", cfg.similarSamples);
  cfg.reviseFallback = parseBoolean(raw, "revise_fallback", cfg.reviseFallback);
  cfg.cooldownMinutes = parsePositiveNumber(raw, "cooldown_minutes", cfg.cooldownMinutes);
  cfg.dailyEvolutionLimit = parsePositiveNumber(raw, "daily_evolution_limit", cfg.dailyEvolutionLimit);
  cfg.enforceActiveDag = parseBoolean(raw, "enforce_active_dag", cfg.enforceActiveDag);

  const dir = raw["evolution_dir"]?.trim();
  if (dir) {
    cfg.evolutionDir = path.isAbsolute(dir)
      ? dir
      : path.resolve(path.dirname(resolved), dir);
  }
  const envDir = process.env.CAITLYN_EVOLUTION_DIR?.trim();
  if (envDir) {
    cfg.evolutionDir = path.resolve(envDir);
  }

  return cfg;
}
