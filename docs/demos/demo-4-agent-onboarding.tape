# Demo 4: CAITLYN One-Command Agent Onboarding (detect, dry-run, install, uninstall)
# Run from repository root: vhs docs/demos/demo-4-agent-onboarding.tape

Output "/tmp/caitlyn-demo-out/caitlyn-demo-4-agent-onboarding.mp4"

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
Type `export PATH="$PWD/caitlyn-agent:$PATH"`
Enter
Type `export PS1='\[\e[1;36m\]❯ \[\e[0m\]'`
Enter
Type `DEMO_HOME=$(mktemp -d) && mkdir -p "$DEMO_HOME/.claude" "$DEMO_HOME/.codex" && echo '{}' > "$DEMO_HOME/.claude/settings.json" && touch "$DEMO_HOME/.codex/config.toml" && export HOME="$DEMO_HOME"`
Enter
Type "clear"
Enter
Sleep 500ms
Show

Sleep 500ms
Type "# CAITLYN — One-Command Agent Onboarding (Zero-Risk Backup & Restore)"
Enter
Sleep 800ms

Type "# 1. Detect installed coding agents on this machine"
Enter
Sleep 300ms
Type "caitlyn detect"
Enter
Sleep 2.5s

Type "# 2. Preview hook changes before modifying any config"
Enter
Sleep 300ms
Type "caitlyn install --dry-run claude-code"
Enter
Sleep 2s

Type "# 3. Install PreToolUse & PostToolUse hooks (auto-backs up original config)"
Enter
Sleep 300ms
Type "caitlyn install claude-code"
Enter
Sleep 2s

Type "# 4. Inspect generated Claude Code hook config"
Enter
Sleep 300ms
Type "jq -c '.hooks | to_entries[] | {event: .key, command: .value[0].hooks[0].command}' ~/.claude/settings.json"
Enter
Sleep 2.5s

Type "# 5. Uninstall cleanly and restore the original backup"
Enter
Sleep 300ms
Type "caitlyn uninstall claude-code"
Enter
Sleep 3s
