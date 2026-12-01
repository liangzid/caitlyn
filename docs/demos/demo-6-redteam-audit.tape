# Demo 6: CAITLYN Red-Team Self-Test & Defense Library Coverage
# Run from repository root: vhs docs/demos/demo-6-redteam-audit.tape

Output "/tmp/caitlyn-demo-out/caitlyn-demo-6-redteam-audit.mp4"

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
Type "clear"
Enter
Sleep 500ms
Show

Sleep 500ms
Type "# CAITLYN — Defense Library Overview & Tier 0 Red-Team Self-Test"
Enter
Sleep 800ms

Type "# 1. Inspect bundled defense skills (39 skills across Tier 0 / 1 / 2)"
Enter
Sleep 300ms
Type "caitlyn status | head -n 12"
Enter
Sleep 2.5s

Type "# 2. Run Tier 0 red-team drill against all 244 real attack samples (0 LLM tokens)"
Enter
Sleep 300ms
Type "caitlyn synthesize --redteam"
Enter
Sleep 3.5s

Type "# 3. Run focused category drill: prompt injection"
Enter
Sleep 300ms
Type "caitlyn synthesize --redteam injection"
Enter
Sleep 3.5s
