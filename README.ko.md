<p align="right"><a href="README.md">English</a></p>

<p align="center"><img src="docs/assets/icon-512.png" alt="" width="112"></p>

<h1 align="center">kcal</h1>

<p align="center"><b>입력하기 전에 에이전트가 무엇을 불러오는지, 한도가 얼마나 남았는지 메뉴바에서 봅니다.</b><br/>Claude Code · Codex · Kiro · Antigravity / macOS · Windows<br/>모두 로컬에서 동작하고, 설정은 확인한 뒤에만 바꿉니다.</p>

<a id="install"></a>

```sh
curl -fsSL https://raw.githubusercontent.com/HaeDalWang/kcal/main/install.sh | sh
```

<a id="windows-x64"></a>Windows x64는 [kcal-windows-x64-setup.exe](https://github.com/HaeDalWang/kcal/releases/latest/download/kcal-windows-x64-setup.exe)를 받아 실행하세요. 위 명령은 macOS용입니다.

**설치하면 보이는 것.** kcal은 Dock 아이콘도 창도 없습니다. 처음 실행하면 메뉴 막대 아이콘 아래에 팝오버가 한 번 열리고, 그다음부터는 아이콘을 누르면 됩니다.

## 기능

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/limits-dark.webp">
        <img src="docs/assets/features/limits-light.webp" width="100%" alt="메뉴 막대 팝오버에 5시간·주간 한도의 남은 비율과 초기화까지 남은 시간이 보이는 화면">
      </picture>
      <br><b>남은 한도</b>: Claude·Codex·Kiro의 5시간·주간·월간 한도와 초기화 시각을 메뉴바에서 바로 봅니다.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/context-dark.webp">
        <img src="docs/assets/features/context-light.webp" width="100%" alt="시스템 프롬프트와 도구, 지침 파일, 스킬, MCP 서버가 각각 몇 토큰인지 나열한 시작 컨텍스트 목록">
      </picture>
      <br><b>시작 컨텍스트</b>: Claude Code·Codex·Kiro에서 첫 메시지를 보내기 전에 무엇이 몇 토큰을 차지하는지 항목별로 보여 줍니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/diagnose-dark.webp">
        <img src="docs/assets/features/diagnose-light.webp" width="100%" alt="진단에서 플러그인 끄기를 눌러 바뀔 줄을 확인하고 적용한 뒤 되돌리기로 원래대로 돌리는 화면">
      </picture>
      <br><b>진단: 끄고 되돌리기</b>: 안 쓰는 플러그인을 끕니다. 바뀔 줄을 먼저 보여 주고, 백업한 뒤 바꾸고, 되돌릴 수 있습니다.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/optimize-dark.webp">
        <img src="docs/assets/features/optimize-light.webp" width="100%" alt="최적화 카드에서 고치기를 눌러 바뀔 줄을 확인하고 적용을 마치는 화면">
      </picture>
      <br><b>최적화</b>: Claude Code·Codex·Kiro에서 바꿀 만한 설정을 카드로 알려 줍니다. Claude Code는 바뀔 줄을 확인하면 kcal이 대신 고쳐 주기도 합니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/burn-dark.webp">
        <img src="docs/assets/features/burn-light.webp" width="100%" alt="지난 7일과 그 전 7일의 요청당 입력, 자동 실행 비중, 모델별 비중을 비교한 주간 요약">
      </picture>
      <br><b>한도가 왜 줄었나</b>: 지난 7일과 그 전 7일을 비교해 자동 실행 비중과 모델별 비중을 보여 줍니다.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/usage-dark.webp">
        <img src="docs/assets/features/usage-light.webp" width="100%" alt="대시보드 사용량 탭에서 최근 한 주 중 하루를 골라 사용량 링과 시간대별 요청 그래프를 보는 화면">
      </picture>
      <br><b>일별 사용량</b>: 날짜와 에이전트를 골라 하루 사용량과 바쁜 시간대를 봅니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/sessions-dark.webp">
        <img src="docs/assets/features/sessions-light.webp" width="100%" alt="Claude 탭의 실행 중인 세션 목록에서 오래 쉰 세션 끄기를 누르고 확인하는 화면">
      </picture>
      <br><b>멈춘 세션 정리</b>: 24시간(기본값) 넘게 쉬는 Claude 세션을 확인 후 한 번에 끝냅니다(macOS).
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/menubar-dark.webp">
        <img src="docs/assets/features/menubar-light.webp" width="100%" alt="설정의 메뉴바 페이지에서 아이콘 모양을 막대, 남은 %, 아이콘만으로 바꾸면 미리보기가 따라 바뀌는 화면">
      </picture>
      <br><b>메뉴바 아이콘</b>: 에이전트별 막대, 가장 적게 남은 %, 불꽃 아이콘만 중에서 미리보기를 보며 고릅니다.
    </td>
  </tr>
</table>

<p align="center"><sub>데모 데이터입니다. 실제 앱은 내 세션에서 나온 숫자를 보여 줍니다. Antigravity는 지원 범위가 더 좁습니다. 남은 한도(<code>agy</code> CLI로 조회), 일별 요청 수, 시간대 그래프, 시작할 때 싣는 규칙·스킬·MCP 서버까지이고, 토큰 수와 점검은 아직 없습니다.</sub></p>

[CodexBar](https://github.com/steipete/CodexBar)는 여러 AI 코딩 도구의 사용 한도를, [ccusage](https://github.com/ccusage/ccusage)는 로컬 로그의 토큰 사용량을 보여 줍니다. kcal은 남은 한도와 시작 컨텍스트를 팝오버 하나에 모으고 무엇을 끄면 좋을지 알려 줍니다.

## 서명 없는 빌드

macOS 앱은 **Apple 서명과 공증이 없고**, Windows 설치 파일도 **서명되지 않았습니다**. 무슨 뜻인지, macOS나 SmartScreen이 막으면 어떻게 하는지는 [설치 안내](docs/install.ko.md#서명이-없는-이유)에 있습니다.

## 개인정보와 읽는 것

텔레메트리, 분석, kcal 서버가 없습니다.

- Claude Code 로그인 토큰은 한도를 조회할 때 `api.anthropic.com`으로만 보냅니다(Codex는 켠 경우에만 `chatgpt.com`). 저장하거나 갱신하지 않습니다. 앱이 실행 중이면 기본 5분마다 조회합니다. Kiro와 Antigravity 한도는 설치된 `kiro-cli`와 `agy`를 실행해 얻습니다.
- 업데이트 확인은 시작할 때와 기본 24시간마다 `github.com`에 최신 릴리스를 묻습니다. 업데이트 방식을 수동으로 바꾸지 않으면 새 버전을 저절로 받습니다.
- claude.ai 커넥터를 찾으려고 `claude mcp list`를 시작 컨텍스트 재측정 간격(기본 10분)마다 많아야 한 번 실행합니다. 이때 Claude Code가 커넥터 서비스에 접속하고 설정된 MCP 서버를 띄울 수 있습니다.
- 그 밖에 올리는 것은 Claude 넘기기 버튼뿐이고, 누를 때만 지침 파일 하나가 내 Claude Code를 거쳐 Anthropic으로 갑니다.
- 세션 로그, 에이전트 설정, 프로젝트 파일은 내 컴퓨터에서 읽습니다. 크기·이름·횟수만 남기고 메시지 본문은 남기지 않습니다.
- kcal이 쓰는 것은 자기 설정 폴더와, 확인을 받은 설정 수정(`.bak` 백업과 되돌리기 포함)뿐입니다.

읽고, 보내고, 쓰는 것 전부와 항목별 소스 위치는 [docs/privacy.ko.md](docs/privacy.ko.md)에 있습니다.

## 요구 사항

- macOS 또는 Windows x64.
- Claude Pro 또는 Max 계정으로 로그인한 [Claude Code](https://code.claude.com). API 키·Bedrock·Vertex를 쓰면 시작 컨텍스트만 보이고 한도는 보이지 않습니다.
- Codex CLI, Kiro CLI, Antigravity CLI(`agy`, 로그인 필요)는 선택입니다.
- 무엇을 시험했고 무엇을 못 했는지는 [아직 시험하지 못한 것](docs/install.ko.md#아직-시험하지-못한-것)에 있습니다.

## FAQ

**서명 없는 앱을 실행해도 안전한가요?**
읽을 수 있는 소스만큼 안전합니다. 릴리스는 이 저장소를 GitHub의 [`release.yml`](.github/workflows/release.yml)이 빌드한 것입니다. 다만 Apple이 검증하지 않았고 인증서로 제작자를 증명할 수 없습니다. 믿기 어렵다면 소스를 grep해 보거나 직접 빌드하세요.

**데이터를 어딘가로 보내나요?**
세션, 프롬프트, 설정 내용은 올리지 않습니다. 예외는 Claude 넘기기 버튼으로, 누르면 지침 파일 하나를 보냅니다. [개인정보 표](docs/privacy.ko.md)를 보세요.

**왜 토큰이 필요한가요?**
남은 한도는 Claude Code가 쓰는 사용량 endpoint에서만 알 수 있고, 그 endpoint는 로그인이 필요합니다. kcal은 토큰을 읽어 그 요청에만 쓰고, 갱신하거나 저장하지 않습니다.

**Codex나 Kiro 없이도 되나요?**
됩니다. Claude Code만 있으면 충분합니다. 다른 탭은 켠 에이전트에만 나타납니다.

**업데이트나 삭제는 어떻게 하나요?**
[업데이트](docs/install.ko.md#업데이트)와 [삭제](docs/install.ko.md#삭제)를 보세요.

## 문서

- [설치, 업데이트, Windows, Linux, 삭제](docs/install.ko.md)
- [무엇을 어떻게 측정하나](docs/measurement.ko.md)
- <a id="for-agents"></a>[에이전트용 명령(`kcal status`, `kcal pick`)](docs/agent-commands.ko.md)
- [개인정보: kcal이 읽고, 보내고, 쓰는 것](docs/privacy.ko.md)

## 기여

개발 환경, 명령, 프로젝트 구조, 설계 결정은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다. 결정 기록은 [`docs/decisions/`](docs/decisions/)(한국어)에 있습니다.

## 라이선스

[MIT](LICENSE)

Claude, OpenAI Codex, Kiro의 이름과 마크는 각각 Anthropic, OpenAI, Amazon의 것입니다. kcal은 누구의 사용량인지 표시할 때만 쓰며 이들과 관련이 없습니다. 마크 외곽선은 [CodexBar](https://github.com/steipete/CodexBar)(MIT)에서 가져왔습니다. kcal은 Anthropic, OpenAI, AWS, Google과 관련이 없습니다.
