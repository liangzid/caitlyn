# Demo 3: CAITLYN Live Fullscreen Host Watch Dashboard (v0.7.0) & Interactive TUI
# Run from repository root: vhs docs/demos/demo-3-dashboard-tui.tape

Output "/tmp/caitlyn-demo-out/caitlyn-demo-3-dashboard-tui.mp4"

Set Shell "bash"
Set FontFamily "JetBrains Mono, Noto Color Emoji"
Set FontSize 16
Set Width 1280
Set Height 760
Set Padding 20
Set Margin 14
Set MarginFill "#0f111a"
Set BorderRadius 12
Set WindowBar Colorful
Set Theme "Catppuccin Mocha"
Set TypingSpeed 30ms
Set Framerate 30

Hide
Type `export PATH="$PWD/caitlyn-agent:$PATH"`
Enter
Type `export PS1='\[\e[1;36m\]❯ \[\e[0m\]'`
Enter
Type "caitlyn daemon start >/dev/null 2>&1 || true"
Enter
Type "clear"
Enter
Sleep 500ms
Show

Sleep 500ms
Type "# CAITLYN — Live Fullscreen Host Watch & Interactive Terminal UI"
Enter
Sleep 800ms

Type "# 1. Launch live fullscreen host watch (occupancy, sockstat, ACE, /proc, SAFE AGENTS)"
Enter
Sleep 400ms
Type "caitlyn dashboard"
Enter
Sleep 6s

# Exit fullscreen host watch cleanly
Type "q"
Sleep 1s

Type "# 2. Open the interactive CAITLYN TUI"
Enter
Sleep 400ms
Type "caitlyn"
Enter
Sleep 2.5s

Type "/status"
Enter
Sleep 2s
Type "j"
Sleep 400ms
Type "j"
Sleep 1.5s
Type "q"
Sleep 700ms

Type "/releases"
Enter
Sleep 2.5s
Type "q"
Sleep 500ms

Ctrl+C
Sleep 600ms
