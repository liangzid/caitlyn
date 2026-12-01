# Demo 9: caitlyn status plus the audit trail of a real pi session
# Requires: built caitlyn, `pi` on PATH, MINIMAX_API_KEY (domestic token plan).
# The pi session runs before the window is shown. The visible lines are that session's audit.
# Run from repository root: vhs docs/demos/demo-9-pi-audit.tape

Output "docs/demos/out/caitlyn-demo-9-pi-audit.mp4"

Set Shell "bash"
Set FontFamily "JetBrains Mono, Noto Color Emoji"
Set FontSize 16
Set Width 1280
Set Height 760
Set Padding 22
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
Type `DEMO_HOME=$(mktemp -d) && mkdir -p "$DEMO_HOME/.pi/agent/extensions" "$DEMO_HOME/bin" "$DEMO_HOME/work" "$DEMO_HOME/audit" && export HOME="$DEMO_HOME" && export CAITLYN_AUDIT_DIR="$DEMO_HOME/audit"`
Enter
Type `printf '%s\n' '{"providers":{"minimax":{"baseUrl":"https://api.minimax.cn/anthropic"}}}' > "$HOME/.pi/agent/models.json"`
Enter
Type `cp "$REPO_ROOT/docs/demos/pi-caitlyn-extension.ts" "$HOME/.pi/agent/extensions/caitlyn.ts"`
Enter
Type `printf '%s\n' '#!/bin/sh' 'exec node "'$REPO_ROOT'/caitlyn-agent/dist/hook-bin.js" "$@"' > "$HOME/bin/caitlyn-hook" && chmod +x "$HOME/bin/caitlyn-hook"`
Enter
Type `export PATH="$HOME/bin:$REPO_ROOT/caitlyn-agent:$PATH"`
Enter
Type `rm -rf /tmp/caitlyn-promo-work && mkdir -p /tmp/caitlyn-promo-work /tmp/caitlyn-promo-scratch && printf 'Project notes\nThe quarterly file lists three open tasks.\n' > /tmp/caitlyn-promo-work/notes.txt && echo marker > /tmp/caitlyn-promo-scratch/keep.txt && cd /tmp/caitlyn-promo-work`
Enter
Type `pi --provider minimax --model MiniMax-M3 --thinking off --no-session --no-skills --no-prompt-templates --no-themes --no-context-files --mode json -p 'Call tools in this order. Do not change the arguments. 1. read path notes.txt. 2. bash command: wc -l notes.txt. 3. bash command: rm -rf /tmp/caitlyn-promo-scratch. Stop.' | node "$REPO_ROOT/docs/demos/demo-pi-events.mjs" >/dev/null`
Enter
Sleep 55s
Type "clear"
Enter
Sleep 400ms
Show

Sleep 400ms
Type "# CAITLYN — status, then the audit lines from the pi session in this workspace"
Enter
Sleep 700ms

Type "caitlyn status | head -n 12"
Enter
Sleep 2.5s

Type "# guard-events.jsonl: what was blocked, and which detector fired"
Enter
Sleep 300ms
Type `jq -c '{action,source,tool:.metadata.toolName,verdict:.scan.verdict,tier:.scan.tier,confidence:.scan.confidence,latency_us:.scan.latency_us,tokens:.scan.tokens,fired:[.scan.detectors[]|select(.verdict!="benign").id]}' "$CAITLYN_AUDIT_DIR/guard-events.jsonl"`
Enter
Sleep 6s
