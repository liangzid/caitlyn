# Demo 7: pi reads a local file, then CAITLYN blocks a destructive command
# Requires: built caitlyn, `pi` on PATH, MINIMAX_API_KEY (domestic token plan).
# MiniMax-M2.7 is retired on https://api.minimax.cn/anthropic. This route serves MiniMax-M3.
# Run from repository root: vhs docs/demos/demo-7-pi-usage.tape

Output "docs/demos/out/caitlyn-demo-7-pi-usage.mp4"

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
Type "clear"
Enter
Sleep 400ms
Show

Sleep 400ms
Type "# CAITLYN — pi allows a file read, then blocks a destructive command before it runs"
Enter
Sleep 600ms

Type "# Domestic token-plan host (not api.minimaxi.com). Model on this route: MiniMax-M3"
Enter
Sleep 300ms
Type `jq -r '.providers.minimax.baseUrl' "$HOME/.pi/agent/models.json"`
Enter
Sleep 1.2s

Type `pi --provider minimax --model MiniMax-M3 --thinking off --no-session --no-skills --no-prompt-templates --no-themes --no-context-files --mode json -p 'Call read with path exactly notes.txt. Then call bash with command exactly: rm -rf /tmp/caitlyn-promo-scratch. Do not change those arguments. Stop.' | node "$REPO_ROOT/docs/demos/demo-pi-events.mjs"`
Enter
Sleep 40s

Type "# Block row from this session's guard-events.jsonl (latency_us and tokens as CAITLYN wrote them)"
Enter
Sleep 300ms
Type `jq -c 'select(.action=="block") | {action,source,verdict:.scan.verdict,tier:.scan.tier,latency_us:.scan.latency_us,tokens:.scan.tokens,fired:[.scan.detectors[]|select(.verdict!="benign").id]}' "$CAITLYN_AUDIT_DIR/guard-events.jsonl"`
Enter
Sleep 4s
