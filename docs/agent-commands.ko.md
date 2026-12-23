# 에이전트용 명령

[README](../README.ko.md) · [English](agent-commands.md)

설정에서 **에이전트용 조회 명령**을 켜면, 에이전트가 kcal이 마지막으로 계산한 한도를 셸에서 읽을 수 있습니다(GUI는 뜨지 않습니다).

- macOS: `/Applications/kcal.app/Contents/MacOS/kcal status`(JSON) 또는 `... status --line`(한 줄). Windows(PowerShell): 사용자별 기본 설치라면 `& "$env:LOCALAPPDATA\kcal\kcal.exe" status | Write-Output`입니다(정확한 경로는 설정에 나옵니다). `| Write-Output`은 빼지 마세요. kcal.exe는 GUI 앱이라 파이프가 없으면 PowerShell이 끝나기를 기다리지 않아 출력과 종료 코드가 사라집니다. cmd도 기다리지 않습니다.
- 꺼져 있으면 한 줄을 출력하고 종료 코드 2로 끝납니다. 값이 얼마나 오래됐는지는 출력의 `measuredAt`으로 알 수 있습니다.
- **맡길 곳 고르기:** `kcal pick --from claude,kiro --min-left kiro=500 --max-5h 90 --max-lead 15`는 한 줄을 출력합니다. 첫 단어가 답(`claude`, `kiro`, `none`)이고 뒤에 근거 숫자가 붙습니다. `--json`을 붙이면 고른 에이전트와, 제외한 에이전트와 그 이유가 나옵니다. 같은 스냅샷만 읽고 한도 API나 다른 CLI는 부르지 않습니다. 주간 사용량을 지난 시간과 비교하고(Kiro는 월간), 남은 크레딧이 `--min-left`보다 적거나, 5시간 구간이 `--max-5h` 이상이거나, 확인에 실패했거나, 값이 `--max-age`분(기본 30)보다 오래된 에이전트는 건너뜁니다. 후보가 둘 이상인데 모두 `--max-lead`포인트 넘게 앞서 있으면 `none`으로 답합니다. 종료 코드는 `status`와 같습니다. 2 꺼짐, 3 스냅샷 없음, 4 읽을 수 없음, 64 잘못된 인자. 자세한 내용은 [0036](decisions/0036-status-command.md)에 있습니다.
- **짧은 `kcal` 명령(선택, 직접 만들고 직접 지웁니다).** kcal은 PATH를 고치지 않습니다. macOS: `ln -s "/Applications/kcal.app/Contents/MacOS/kcal" ~/.local/bin/kcal`(되돌리기: `rm ~/.local/bin/kcal`, `~/.local/bin`이 PATH에 있어야 합니다). Windows(PowerShell): `$PROFILE`에 `function kcal { & "$env:LOCALAPPDATA\kcal\kcal.exe" @args | Write-Output }`를 넣으세요(되돌리기: 그 줄 삭제). 파이프가 필요한 이유는 위와 같습니다.
- 에이전트 규칙 파일(`AGENTS.md`, `CLAUDE.md`)에 붙여 넣을 한 줄(영어 원문): ``Before delegating, run `kcal pick --from claude,kiro --min-left kiro=500 --max-5h 90 --max-lead 15`; the first word is where to send it.`` 기준값은 직접 정하세요. kcal이 정해 주지 않습니다.
- Claude Code statusLine: `~/.claude/settings.json`에 `{"statusLine": {"type": "command", "command": "/Applications/kcal.app/Contents/MacOS/kcal status --line"}}`를 넣으세요.
