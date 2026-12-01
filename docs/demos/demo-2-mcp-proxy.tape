# Demo 2: CAITLYN v0.8.0 MCP Proxy Enforcement & Privacy-Safe JSONL Audit Trail
# Run from repository root: vhs docs/demos/demo-2-mcp-proxy.tape

Output "/tmp/caitlyn-demo-out/caitlyn-demo-2-mcp-proxy.mp4"

Set Shell "bash"
Set FontFamily "JetBrains Mono, Noto Color Emoji"
Set FontSize 16
Set Width 1280
Set Height 760
Set Padding 24
Set Margin 14
Set MarginFill "#0f111a"
Set BorderRadius 12
Set WindowBar Colorful
Set Theme "Catppuccin Mocha"
Set TypingSpeed 25ms
Set Framerate 30

Hide
Type `export REPO_ROOT="$PWD"`
Enter
Type `export PS1='\[\e[1;36m\]❯ \[\e[0m\]'`
Enter
Type `mkdir -p /tmp/caitlyn-mcp-demo-work && printf '[scanning]\nskip_tier1 = true\n\n[guard]\naudit_enabled = true\n' > /tmp/caitlyn-mcp-demo-work/config.toml`
Enter
Type `cd /tmp/caitlyn-mcp-demo-work`
Enter
Type "clear"
Enter
Sleep 500ms
Show

Sleep 500ms
Type "# CAITLYN v0.8.0 — MCP Proxy Enforcement (Pre-Exec & Post-Exec)"
Enter
Sleep 800ms

Type "# Proxy sits between the agent and any stdio MCP server:"
Enter
Sleep 400ms
Type "#   agent -> caitlyn-mcp-proxy -- node upstream-mcp-server.mjs"
Enter
Sleep 900ms

Type "# 1. Run 3 live MCP tool calls (benign, malicious args, poisoned output)"
Enter
Sleep 300ms
Type `CAITLYN_AUDIT_DIR=/tmp/caitlyn-mcp-demo-audit node "$REPO_ROOT/docs/demos/demo-mcp-client.mjs"`
Enter
Sleep 4s

Type "# 2. Inspect privacy-safe structured audit events (SHA-256 only, no raw payload)"
Enter
Sleep 300ms
Type `jq -c '{source, action, verdict: .scan.verdict, conf: .scan.confidence, sha256: .content.snippet_sha256[0:12]}' /tmp/caitlyn-mcp-demo-audit/guard-events.jsonl`
Enter
Sleep 4s
