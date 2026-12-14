"""
======================================================================
TEST-LIFELONG-DAG

Canonical signature matching semantics for evolved DAG evaluation.

    Author: Zi Liang <zi1415926.liang@connect.polyu.hk>
    Copyright (C) 2026, Zi Liang, all rights reserved.
    Created: 14 December 2026
======================================================================
"""

from __future__ import annotations

import json

from agent_eval.security.defenses import CaitlynEvolvedDefense
from agent_eval.security.lifelong_dag import signature_matches


def test_exact_signatures_are_case_insensitive() -> None:
    """Exact matching follows production matcher semantics."""
    assert signature_matches("Needle Token", "exact", "prefix needle token suffix")
    assert not signature_matches("Needle Token", "exact", "unrelated content")


def test_regex_signatures_remain_ignore_case() -> None:
    """Regex matching keeps the existing ignore-case behavior."""
    assert signature_matches(r"token\s+\d+", "regex", "prefix TOKEN 42 suffix")


def test_evolved_defense_uses_canonical_exact_matching(tmp_path, monkeypatch) -> None:
    """The evolved-defense wrapper shares production exact semantics."""
    node = {
        "id": "evolved-test",
        "status": "active",
        "signatures": [
            {"pattern": "Needle Token", "type": "exact", "label": "needle"},
        ],
    }
    (tmp_path / "nodes.json").write_text(json.dumps({"nodes": [node]}), encoding="utf-8")
    monkeypatch.setenv("CAITLYN_EVOLUTION_DIR", str(tmp_path))

    defense = CaitlynEvolvedDefense()
    match = defense._match_active_dag_signature("prefix needle token suffix")
    assert match is not None
    assert match["node_id"] == "evolved-test"
