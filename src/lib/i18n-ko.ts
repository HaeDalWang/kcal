// 한국어 화면 문구(원본 사전, docs/decisions/0021). 영어판 `i18n-en.ts`는 이 모양(`Messages`)을 그대로 따라야
// 타입 검사를 통과한다. 용어는 docs/decisions/0009 "용어" 표. 숫자는 부르는 쪽이 `numberFormat`으로 만들어 넘긴다.
import type { Effort, TuningKey } from "@/lib/ipc";

/** 지역 시간대의 "11월 5일". */
const monthDay = (ms: number) => {
  const day = new Date(ms);
  return `${day.getMonth() + 1}월 ${day.getDate()}일`;
};
const pad = (value: number) => String(value).padStart(2, "0");
const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
const period = (hour: number) => (hour < 12 ? "오전" : "오후");
const clock = (hour: number) => `${hour % 12 === 0 ? 12 : hour % 12}:00`;
const UNCHANGED = " 파일은 그대로예요.";
const UNUSABLE = "Claude 제안을 쓸 수 없어요";
const WHO_BACKUP = "백업을 남기고, 여기서 되돌릴 수 있어요.";

export const ko = {
  lang: { auto: "자동", ko: "한국어", en: "English", title: "언어" },
  app: {
    menu: "메뉴",
    dashboard: "대시보드",
    checks: "점검",
    refresh: "새로고침",
    settings: "설정…",
    settingsButton: "설정",
    quit: "종료",
  },
  update: {
    title: "업데이트",
    mode: "업데이트 방식",
    modeOptions: { manual: "수동", auto: "자동" },
    modeHint: {
      manual: "새 버전이 있으면 알려 드려요. 눌러야 설치해요.",
      auto: "새 버전을 받아 설치해요. 다시 시작하면 적용돼요.",
    },
    version: "현재 버전",
    check: "지금 확인",
    checking: "확인 중…",
    neverChecked: "아직 확인하지 못했어요.",
    upToDate: (at: string) => `최신 버전이에요 · 마지막 확인 ${at}`,
    available: (version: string) => `v${version} 있음`,
    install: "설치",
    installing: "설치 중…",
    downloading: (version: string) => `v${version} 받는 중…`,
    ready: (version: string) => `v${version} 설치함`,
    restart: "지금 재시작",
    lastChecked: (at: string) => `마지막 확인 ${at}`,
    /** `Date.getTime()` 값을 "11월 5일 14:03"으로. */
    time: (ms: number) => {
      const date = new Date(ms);
      return `${monthDay(ms)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    },
  },
  state: { loading: "불러오는 중…", noValue: "값 없음" },
  info: {
    estimated: "예상: 기록으로 계산한 값",
    measured: "정확: 측정한 값",
    measuredDetail: (detail: string) => `정확: ${detail}`,
  },
  common: {
    startupContext: "시작 컨텍스트",
    tokens: (value: string) => `${value} 토큰`,
    credits: (value: string) => `${value} 크레딧`,
    times: (value: string) => `${value}회`,
    none: "(없음)",
    removed: "(지움)",
    cancel: "취소",
    noRecord: "기록 없음",
  },
  age: {
    justNow: "방금",
    minutes: (n: number) => `${n}분 전 기준`,
    hours: (n: number) => `${n}시간 전 기준`,
  },
  popover: {
    overview: "개요",
    source: { api: "API", log: "기록 파일", cli: "CLI" },
    window: { "5h": "5시간", "7d": "주간", month: "월" },
    windowShort: { "5h": "5시간", "7d": "주간", month: "월" },
    left: (label: string, percent: number) => `${label} ${percent}% 남음`,
    remainingBar: (label: string) => `${label} 남은 비율`,
    creditsLeft: (left: string, limit: string) => `${left} / ${limit} 크레딧 남음`,
    /** 모델 전용 한도 줄 이름: "Fable 주간", "Spark 5시간". */
    modelLimit: (model: string, id: "5h" | "7d" | "month") =>
      `${model} ${id === "5h" ? "5시간" : id === "7d" ? "주간" : "월"}`,
    extraUsage: (used: string, limit: string) => `추가 사용량 ${used} / ${limit}`,
    loginExpires: (days: number) =>
      days === 0
        ? "Claude 로그인 오늘 만료 · claude에서 /login"
        : `Claude 로그인 ${days}일 후 만료 · claude에서 /login`,
    resetPasses: (count: number) => `한도 초기화권 ${count}개`,
    reset: "초기화됨",
    resetsIn: (duration: string) => `${duration} 후 초기화`,
    /** 개요 줄의 짧은 초기화 시간: "2일 3시간 후". 창 이름과 다른 기간임을 보인다. */
    resetsAfter: (duration: string) => `${duration} 후`,
    ago: (duration: string) => `${duration} 전`,
    updated: (ago: string) => `${ago} 업데이트`,
    openDashboard: "대시보드 열기",
    low: "낮음",
    dial: (percent: number) => `${percent}% 남음`,
    dialUnit: "남음",
    limit: (label: string) => `${label} 한도`,
    trim: (count: number, tokens: string | null) =>
      `줄일 수 있는 것 ${count}개${tokens ? ` · 시작 때 ${tokens} 토큰` : ""}`,
    trimReview: "보기",
    firstRun: (app: string) => `아직 한도 값이 없어요. ${app}를 한 번 쓰고 새로고침하세요.`,
  },
  pace: {
    onPace: "예상 속도",
    ahead: (percent: number) => `고르게 쓸 때보다 ${percent}% 적게 씀`,
    behind: (percent: number) => `고르게 쓸 때보다 ${percent}% 많이 씀`,
    marker: "고르게 쓸 때의 위치",
    lasts: "초기화까지 버팀",
    runsOut: (duration: string) => `${duration} 후 소진`,
  },
  metrics: {
    startupValue: (mark: string, percent: string, tokens: string, window: string) =>
      `${mark}${percent}% (${mark}${tokens} / ${window} 토큰)`,
    /** 개요 카드 한 줄(폭 310 안). 한국어는 값 줄과 같다. */
    startupShort: (mark: string, percent: string, tokens: string, window: string) =>
      `${mark}${percent}% (${mark}${tokens} / ${window} 토큰)`,
    estimateOnly: "(예상만, 측정할 Claude 세션 없음)",
    model: "모델",
    windowTitle: (model: string, window: string) => `${model} 컨텍스트 창 ${window} 토큰`,
    bytesNote: "토큰 = 바이트 ÷ 4",
    limitShare: (share: string) => `요청마다 다시 실려서 5시간 한도의 ~${share}%`,
    recentQuestions: "최근 5시간 질문",
    recentRequests: "최근 5시간 요청",
    cacheHit: "캐시 적중률",
    cacheHitDetail: "캐시에서 읽은 입력 ÷ 전체 입력, 현재 5시간 구간",
    list: "지표",
    barStart: (date: Date) =>
      `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())} 시작`,
    max: (value: string) => `최고 ${value}`,
    recentWindows: "최근 5시간 구간",
    recentWindowsHint: "구간마다 5시간 한도에서 쓴 비율",
    dailyCredits: "최근 하루별 크레딧",
    recentWindowsUsage: "최근 5시간 구간 사용량",
  },
  rate: {
    windows: (count: number) => `5시간 구간\u00a0${count}개`,
    detail: (cached: string, input: string, output: string) =>
      `1%당 캐시 입력 ${cached} · 입력 ${input} · 출력 ${output} 토큰`,
    noUse: (days: number) => `최근 ${days}일 사용 없음`,
    noUseHint: "이 기간에 쓴 기록이 없어요. 다시 쓰면 보여 줘요.",
    tokensHint: "5시간 한도 1%로 보낼 수 있는 입력 토큰이에요.",
    collecting: "기록 모으는 중",
    collectingHint: "쓰다 보면 기록이 쌓여요.",
    insufficient: "기록이 부족해요",
    insufficientHint: "기록이 더 쌓이면 보여 줘요.",
    rangeHint: "기록과 덜 맞아 범위로 보여 줘요. 5시간 한도 1%로 보낼 수 있는 입력 토큰이에요.",
    unknown: "아직 알 수 없어요",
    unknownHint: "기록만으로는 정확히 계산하지 못했어요.",
    perPercent: "1%당 토큰",
    pattern: "사용 패턴",
    patternValue: (requests: string) => `5시간마다 보통 ${requests}번 요청`,
    uncached: (percent: string) => `캐시되지 않은 요청 ~${percent}% · `,
    lastDays: (days: number) => `최근 ${days}일`,
    busy: (requests: string, misses: string) =>
      `바쁠 때(상위 10%): 요청 ${requests}번 · 캐시되지 않은 요청 ${misses}번`,
    typical: (misses: string, windows: number) =>
      `보통: 캐시되지 않은 요청 ${misses}번 · 5시간 구간 ${windows}개 중\n비율은 중앙값끼리 나눈 근사값이에요.`,
    perQuestion: "질문당 크레딧",
    perQuestionHint: "질문 1번당 쓰는 크레딧과 월 한도 몫이에요.",
    perQuestionMixed: "모델마다 달라요",
    colModel: "모델",
    colCredits: "크레딧",
    colShare: "월 한도 몫",
    perQuestionEmpty: "질문을 몇 번 하면 보여 줘요.",
    turns: (model: string, turns: number) => `${model}: 질문 ${turns}번 기준`,
    claudeNone: "아직 기록이 없어요",
    claudeNoneHint: "Claude Code 기록이 필요해요. 한동안 쓴 뒤 새로고침하세요.",
  },
  context: {
    range: (point: string, low: string, high: string) =>
      `보통 ~${point}% · 범위 ~${low}–${high}% (바쁠 때 포함)`,
    groups: {
      tools: "시스템·도구",
      files: "지시 파일",
      skills: "스킬",
      mcp: "MCP 서버",
      other: "기타",
    },
    barLabel: "구성 비율",
    windowShare: "컨텍스트 창에서 차지하는 몫",
    onDemand: (count: number, tokens: string | null) =>
      `필요할 때만 ${count}개${tokens === null ? "" : ` · ~${tokens} 토큰`}`,
    more: (count: number) => `${count}개 더 보기`,
    less: "접기",
    description: "첫 메시지 전에 기본으로 실리는 지시문·도구 설명이에요.",
    sources: (measured: string, estimated: string) =>
      `측정한 값 ${measured} 토큰 · 예상한 값 ${estimated} 토큰`,
    estimatedOnly: (estimated: string) => `예상한 값 ${estimated} 토큰 (측정한 값 아직 없음)`,
    limitRange: (range: string) => `한도 몫: ${range}`,
    firstRequest: (tokens: string) => `첫 요청 ${tokens} 토큰(첫 메시지 포함)`,
    remainder: (tokens: string, range: string) =>
      `내장 도구·첫 메시지 ~${tokens} 토큰 · 한도 몫 ${range}`,
    assembled: (chars: string, tokens: string) => `시작 때 조립한 글 ${chars}자(~${tokens} 토큰)`,
    nothingFound: "찾은 설정 없음",
  },
  behavior: {
    parts: { startup: "설정", input: "입력", conversation: "대화 누적", output: "답변" },
    legend: (parts: string) => `${parts} (예상)`,
    sessionDetail: (input: string, misses: number, day: string) =>
      `요청당 입력 ${input} 토큰 · 캐시 미스 ${misses}번 · ${day} 시작`,
    marathon: "긴 세션",
    largeContext: "큰 컨텍스트",
    sessions: "많이 쓴 세션",
    requests: (count: string) => `${count}번`,
    composition: "5시간 한도는 보통 무엇으로 채워지나요",
    caption: (days: number | null) =>
      [days === null ? null : `최근 ${days}일`, "5시간 한도 % 합"].filter(Boolean).join(" · "),
    validation: (used: string, predicted: string) => `실제 ${used}% · 예상 ${predicted}%`,
    compositionHint:
      "보통 5시간 구간 하나를 나눠 본 예상이에요. 설정은 요청마다 다시 실리는 시작 토큰이에요.",
    compositionDetail: (validation: string, requests: number, misses: number, windows: number) =>
      `${validation} (보통 5시간 구간: 요청 ${requests}번 · 캐시 미스 ${misses}번, 구간 ${windows}개 중)`,
    sessionsHint: (caption: string) => `${caption}. 여러 5시간 구간에 걸치면 100%를 넘어요.`,
  },
  daily: {
    estimated: "추정",
    modelEstimate: "시간대별 입력 토큰 비중으로 나눈 추정 몫",
    date: (day: Date) => `${day.getMonth() + 1}월 ${day.getDate()}일 (${WEEKDAY[day.getDay()]})`,
    weekday: (day: Date) => WEEKDAY[day.getDay()],
    amount: (value: string, unit: "percent" | "credits" | "requests") =>
      `${value}${{ percent: "%", credits: " 크레딧", requests: "번" }[unit]}`,
    unit: (unit: "percent" | "credits" | "requests"): string =>
      ({ percent: "% (주간 한도)", credits: "크레딧", requests: "요청(단계)" })[unit],
    goal: (goal: string) => ` / 하루 몫 ${goal}`,
    goalLabel: (goal: string) => `하루 몫 ${goal}`,
    today: "오늘",
    yesterday: "어제",
    previous: "이전 날",
    next: "다음 날",
    week: "최근 7일",
    totalRequests: "총 요청 수",
    kiroNote: "Kiro는 질문 수",
    busiest: "가장 바빴던 시간대",
    busiestAt: (range: string, count: string, isQuestion: boolean) =>
      `가장 바빴던 시간대: ${range} · ${isQuestion ? "질문" : "요청"} ${count}회`,
    activeHours: "요청이 있던 시간",
    hours: (count: number) => `${count}시간`,
    usedToday: "오늘 쓴 양",
    over: "넘침",
    noMonthlyLimit: "월 한도 모름",
    limitUnread: "한도 못 읽음",
    usagePending: "집계 전",
    noneAgents: (names: string) => `${names} · 이날 기록 없음`,
    hourly: "시간대별 요청",
    question: "질문",
    request: "요청",
    chart: (agent: string, noun: string, summary: string) =>
      `${agent} 시간대별 ${noun} 수. ${summary}`,
    bar: (hour: string, noun: string, count: string) => `${hour} · ${noun} ${count}회`,
    hourRange: (hour: number) => {
      const end = (hour + 1) % 24;
      const tail = period(end) === period(hour) ? clock(end) : `${period(end)} ${clock(end)}`;
      return `${period(hour)} ${clock(hour)}–${tail}`;
    },
    hour: (hour: number) => `${period(hour)} ${hour % 12 === 0 ? 12 : hour % 12}시`,
    ticks: ["오전 12", "오전 6", "오후 12", "오후 6"],
    hourUnit: "(시)",
  },
  health: {
    automated: (command: string) => `자동 실행(${command})`,
    modelShares: "모델별 입력 토큰 몫",
    inputShare: "입력 토큰 기준",
    otherModels: "기타",
    unknownModel: "모델 모름",
    claudeUsage: "자세한 원인은 Claude Code /usage에서 확인하세요.",
    perQuestion: "질문당 크레딧",
    dailyCredits: "하루 크레딧",
    inputPerRequest: "요청당 입력",
    tokensUnit: "토큰",
    dailyWeekly: "하루에 쓴 주간 한도",
    compactions: "하루 압축",
    timesUnit: "회",
    same: "비슷",
    time: (d: Date) =>
      `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad(d.getHours())}:${pad(d.getMinutes())}`,
    undone: (time: string) => `되돌림 ${time}`,
    passed: (days: number) => `${days}일 지남`,
    day: (day: number) => `${day}일째`,
    partialTitle: "구간 처음 일부에는 기록이 없어요. 있는 기록만으로 계산했어요.",
    partial: "기록 일부만",
    applied: (time: string, after: string) => ` · ${time} 적용 · ${after}`,
    title: "처방 효과",
    description: (days: number) =>
      `적용 전 ${days}일과 뒤 ${days}일을 같은 기준으로 비교해요. ~가 붙은 값은 기록으로 계산한 예상이에요.`,
    descriptionLoading: "적용 전과 뒤를 같은 기준으로 비교해요.",
    weekly: (days: number) => `주간 요약 · 최근 ${days}일, 그 전 ${days}일과 비교`,
    byChange: "처방별",
    none: "아직 적용한 처방이 없어요. 점검 탭의 진단하기에서 끌 수 있는 스위치를 찾아보세요.",
  },
  coach: {
    restart: "에이전트를 다시 시작해야 반영돼요.",
    howToOff: "끄는 법",
    turnOff: "끄기",
    turnOn: "켜기",
    plugin: "플러그인",
    sizeUnknown: "크기 모름",
    limitShare: (share: string) => `5시간 한도 ~${share}%`,
    review: "바꿀 내용 확인",
    previewing: "미리 보는 중…",
    unchanged: "이미 그 값이라 바꿀 것이 없어요.",
    switchTitle: (name: string, enabled: boolean) => `${name} ${enabled ? "켜기" : "끄기"}`,
    switchNote: "아래 한 줄만 바꿔요. 바꾸기 전에 원본 옆에 백업을 만들어요.",
    confirm: (enabled: boolean) => `확인하고 ${enabled ? "켜기" : "끄기"}`,
    manual: "직접 끄는 법",
    close: "닫기",
    copyCommand: "명령 복사",
    copied: "복사됨",
    result: "적용 결과",
    undone: (name: string) => `${name} 되돌림`,
    backup: (path: string) => `백업: ${path}`,
    undo: "되돌리기",
    toList: "목록으로",
    recent: "최근 바꾼 것",
    showEffect: "효과 보기",
    noneOn: "켜 둔 플러그인·MCP가 없어서 끌 것이 없어요.",
    noSwitches:
      "지금 끄면 아낄 수 있는 스위치가 없어요. 지시문·규칙 파일은 직접 쓴 글이라 고치지 않아요.",
    appliedName: (name: string, enabled: boolean) => `${name} ${enabled ? "켬" : "끔"}`,
    appliedSkill: (name: string, enabled: boolean) =>
      `${name} ${enabled ? "설명 다시 보임" : "설명 숨김"}`,
    skill: "스킬",
    projectSkill: "프로젝트 스킬",
    hideSkill: "설명 숨기기",
    showSkill: "다시 보이기",
    skillTitle: (name: string, enabled: boolean): string =>
      enabled ? `${name} 설명 다시 보이기` : `${name} 설명 숨기기`,
    skillConfirm: (enabled: boolean): string =>
      enabled ? "확인하고 다시 보이기" : "확인하고 숨기기",
    skillNote:
      "아래 한 줄만 바꿔요. 바꾸기 전에 원본 옆에 백업을 만들고, 파일이 없으면 새로 만들어요. 되돌리기로 원래대로 돌릴 수 있어요.",
    skillStays: (project: string | null) =>
      `Claude가 보는 설명 목록에서만 빠져요. /이름으로는 계속 부를 수 있어요.${project ? ` (${project} 폴더의 .claude/settings.local.json에 써요. git에 올라가지 않는 파일이에요.)` : ""}`,
    groupHide: "설명 숨기기 제안",
    scopeAll: "범위: 전체",
    scopeProjects: (names: string) => `범위: 프로젝트 ${names}`,
    unused: (days: number, sessions: number, agent = "Claude") =>
      `최근 ${days}일 ${agent} 세션 ${sessions}개에서 안 씀`,
    fewSessions: (days: number, sessions: number, agent = "Claude") =>
      sessions === 0
        ? `최근 ${days}일에 ${agent} 세션이 없어서 쓰는지 알 수 없어요`
        : `${agent} 기록이 적어서 쓰는지 알 수 없어요 (${days}일 동안 세션 ${sessions}개)`,
    noUsageLog: (agent: string) => `${agent}는 쓴 횟수를 kcal이 볼 수 없어서 끄기를 권하지 않아요`,
    used: (
      days: number,
      sessions: number,
      total: number,
      last: { at: number; project: string } | null,
      agent = "Claude",
    ) =>
      `${days}일 · ${agent} 세션 ${sessions}개 중 ${total}번` +
      (last ? ` · 마지막 ${monthDay(last.at * 1000)} ${last.project}` : ""),
    tooFewUses: "사용 횟수가 적어 프로젝트에서만 켜기를 권하지 않아요",
    evidenceSource: " 사용 횟수는 Claude 세션 기록에서 kcal이 센 값이에요.",
    partial: "기록 일부만 봄",
    badge: {
      suggested: "제안",
      inUse: "쓰는 중",
      fewUses: "사용 적음",
      unknown: "알 수 없음",
      off: "꺼짐",
      hidden: "숨김",
      chosen: "직접 정함",
    },
    legendClaude: " 제안 = Claude 기록에서 안 썼거나 일부 프로젝트에서만 씀.",
    undoRestores: "되돌리기로 원래대로 돌릴 수 있어요.",
    summary: (count: number) => `${count}개를 바꾸면 세션마다 이만큼 덜 실려요`,
    summarySizeless: (count: number) => `${count}개를 바꿀 수 있어요 (줄어드는 양은 몰라요)`,
    basis: (days: number, sessions: number) => `최근 ${days}일 세션 ${sessions}개 기준`,
    tokensUnit: "토큰",
    howToRead: "읽는 법",
    legendTokens: "~토큰 = 세션을 시작할 때마다 싣는 양(예상).",
    groupOff: "끄기 제안",
    groupOffWhy: (days: number) => `${days}일 동안 안 씀`,
    groupMove: (project: string | null) =>
      project ? `${project} 프로젝트에서만 켜기 제안` : "쓰는 프로젝트에서만 켜기 제안",
    groupKeep: (count: number) => `그대로 둠 · ${count}개`,
    chipUses: (days: number, total: number) => `${days}일 ${total}번`,
    chipAllSessions: (sessions: number) => `세션 ${sessions}개 전부 확인`,
    chipLast: (at: number) => `마지막 ${monthDay(at * 1000)}`,
    chipUsedIn: (project: string, count: number) => `${project}에서 ${count}번`,
    chipUndo: "되돌리기 가능",
    reasonUses: (total: number) => `${total}번`,
    reasonFewSessions: (sessions: number) => `기록 적음(세션 ${sessions}개)`,
    reasonNoLog: "쓴 횟수 모름",
    reasonLater: "필요할 때만 실림",
    losesOff: "끄면 함께 꺼지는 것",
    losesMove: "다른 프로젝트에서 함께 꺼지는 것",
    contentKind: {
      skills: (count: number) => `스킬 ${count}개`,
      agents: (count: number) => `에이전트 ${count}개`,
      commands: (count: number) => `명령 ${count}개`,
      mcpServers: (count: number) => `MCP 서버 ${count}개`,
    },
    namesIn: (kind: string, names: string) => `${kind}(${names})`,
    moreNames: (count: number) => `외 ${count}개`,
    moveToProjects: "프로젝트에서만 켜기",
    kiroMcpCloseFirst: "Kiro를 모두 닫고 실행해요",
    kiroMcpGuideNote:
      "kcal은 파일을 바꾸지 않아요. JSON 속 <직접 입력>은 직접 채워요. 작업 공간 파일은 저장소에 커밋될 수 있어요. 프로젝트 설정을 먼저 확인하고 사용자 설정을 꺼요.",
    mcpCloseFirst: "Claude Code를 모두 닫고 실행하세요",
    mcpGuideNote:
      "위에서부터 한 줄씩 실행하세요. 명령을 실행한 뒤 바로 아래 JSON 한 줄을 붙여 넣고 Enter를 누르세요. macOS·Linux는 이어서 KCAL_JSON 줄도 붙여 넣고 Enter를 누르면 끝나요. <직접 입력>은 붙여 넣기 전에 채우세요. kcal은 설정을 고치지 않아요.",
    moveTitle: (name: string) => `${name} 프로젝트에서만 켜기`,
    moveNote:
      "아래 파일을 한 번에 바꿔요. 바꾸기 전에 원본 옆에 백업을 만들고, 되돌리기 한 번으로 모두 되돌려요.",
    moveNoteCodex:
      "아래 파일을 한 번에 바꿔요. 프로젝트의 .codex/config.toml은 그 저장소에 커밋될 수 있어요(Codex에는 커밋되지 않는 프로젝트 설정 파일이 없어요). Codex는 신뢰한 프로젝트의 이 파일만 읽어요. 바꾸기 전에 원본 옆에 백업을 만들고, 되돌리기 한 번으로 모두 되돌려요.",
    legendMove: (agent: string, plugins: boolean) =>
      ` 제안 = ${agent} 기록에서 안 쓴 MCP 서버, 또는 일부 프로젝트에서만 쓴 MCP 서버${plugins ? "·플러그인" : ""}이에요.`,
    skipped: (names: string) => `폴더가 없어져 건너뛰어요: ${names}`,
    newFile: "새 파일",
    confirmMove: "확인하고 옮기기",
  },
  checksView: {
    what: "무엇을 하나",
    mine: "내 것 중 바뀌는 것",
    who: "누가",
    better: "좋아지는 것",
    recommended: "추천",
    copy: "복사",
    details: "자세히",
    file: (file: string) => `파일: ${file}`,
    changesIf: (label: string) => `${label} 하면 바뀌는 것`,
    personal: (path: string) => `내 스킬: ${path}`,
    plugin: (id: string, path: string) => `플러그인 ${id}: ${path}`,
    ruleChars: (name: string, chars: string) => `${name} · ${chars}자`,
    imports: (list: string) => `가져오기(그대로 둠): ${list}`,
    model: "모델",
    requests: "요청",
    current: "지금 값",
    verdict: "판정",
    unknownModels: (list: string) => `판정하지 못한 모델: ${list}`,
    diff: "바뀌는 줄",
    note: "아래만 바꿉니다. 바꾸기 전에 원본 옆에 백업을 만들어요.",
    confirm: "확인하고 바꾸기",
    done: (name: string, isUndo: boolean) => `${name} ${isUndo ? "되돌림" : "했어요"}`,
    optimize: "최적화",
    diagnose: "진단하기",
    diagnoseHint: "플러그인·MCP 서버 끄기, 스킬 설명 숨기기, 되돌리기",
    claudeBuiltin:
      "Claude Code가 직접 점검하는 것: /status는 깨진 에이전트·스킬·명령 파일과 절대 맞지 않는 hook matcher를, claude doctor는 API 연결을, /usage는 지금 세션에서 줄일 수 있는 것(/clear·안 쓰는 스킬·서브에이전트 모델)을 보여 줍니다.",
    loses: (text: string) => `잃는 것: ${text}`,
    fixedUnit: "고침",
    progress: (fixed: string, total: string) => `${total}개 중 ${fixed}개 고침`,
    left: (count: string) => `남은 ${count}개`,
    leftSaves: (count: string, tokens: string) =>
      `남은 ${count}개를 고치면 세션마다 ${tokens} 토큰 덜 실려요`,
    leftSomeSave: (count: string, known: string, tokens: string) =>
      `남은 ${count}개 · 그중 ${known}개를 고치면 세션마다 ${tokens} 토큰 덜 실려요`,
    allFixed: "남은 것이 없어요",
    legend:
      "고친 수 / 전체 = 여기서 고치고 아직 되돌리지 않은 카드 수 / 그 카드와 남은 카드를 더한 수. ~토큰 = 세션마다 덜 싣는 양(예상). ‘한도 씀’ = Claude에게 맡겨 한도를 쓰는 카드.",
    fixed: "고침",
    rowFix: "고치기",
    rowAsk: "Claude에게",
    metaTokens: (tokens: string) => `${tokens} 토큰`,
    metaNoEffect: "효과 없음",
    metaPartly: "일부 모델에만 적용",
    metaOverlap: "기본 안내와 겹침",
    metaLimit: "한도 씀",
    metaFast: (multiplier: string | null) => (multiplier ? `한도 ${multiplier}배` : "한도 더 씀"),
    usesLimit: "한도를 써요",
    sources: "파일 위치와 출처",
    moreLines: (count: string) => `외 ${count}줄`,
    chip: {
      days: (days: number) => `최근 ${days}일 기록`,
      ignoredBy: (names: string) => `무시: ${names}`,
      affected: (names: string) => `적용: ${names}`,
      rules: (files: string) => `내 규칙: ${files}`,
      plugin: (plugin: string) => `플러그인 ${plugin}`,
      same: "내용 같음",
      different: "내용 다름",
      lines: (lines: string, limit: number) => `${lines}줄 · 권장 ${limit}줄 아래`,
      ruleCount: (count: string, chars: string) => `규칙 ${count}개 · ${chars}자`,
      fastModel: (model: string) => `모델 ${model}`,
      fastMultiplier: (multiplier: string) => `포함 사용량 ${multiplier}배(문서)`,
    },
  },
  checks: {
    passed: (count: number) => `점검 ${count}개 모두 통과.`,
    insufficient: (count: number, days: number, requests: number, gaps: string) =>
      `기록이 모자라 ${count}개는 판정 못 함(최근 ${days}일 요청 ${requests}건 · ${gaps}).`,
    modelRequests: "판정 가능한 모델 요청",
    recordRequirement: (source: string, requests: number, required: number) =>
      `${source} ${requests}건 / 기준 ${required}건`,
    whoSetting: `kcal이 설정 파일에서 그 줄만 고쳐요. ${WHO_BACKUP}`,
    whoValue: `kcal이 설정 값 하나를 바꿔요. ${WHO_BACKUP}`,
    betterSetting: "설정 파일에 적힌 값과 실제로 도는 값이 같아져요.",
    effort: {
      title: "생각 깊이 설정 한 줄이 지금 모델에서 무시돼요",
      short: "무시되는 생각 깊이 설정",
      ownEffort: (label: string, value: Effort, own: string) =>
        `${label}에서는 이 값(${value})을 무시하고, 따로 정해 둔 값(${own})으로 돌아요.`,
      defaultEffort: (label: string, value: Effort, fallback: string) =>
        `${label}에서는 이 값(${value})을 무시하고 기본값(${fallback})으로 돌아요.`,
      moved: (names: string, value: Effort) =>
        ` ${names}에는 지금처럼 돌도록 그 모델 자리에 ${value} 값을 옮겨 적어요.`,
      more: "더 깊이 생각하는 만큼 한도를 더 써요.",
      less: "덜 생각하는 만큼 한도를 덜 써요.",
      what: (moved: string) => `무시되는 옛 설정 한 줄을 지워요.${moved}`,
      mine: (days: number, models: number) =>
        `없어요. 최근 ${days}일에 쓴 모델 ${models}개는 모두 지금과 같은 깊이로 돌아요.`,
      remove: "옛 설정 지우기",
      saveCurrent: (model: string, value: Effort) => `${model}도 ${value} 값으로 저장하기`,
    },
    subagentEffort: {
      title: "서브에이전트가 xhigh 이상으로 생각한 기록이 있어요",
      short: "서브에이전트 생각 깊이 기본값",
      headline: (days: number, total: string, heavy: string) =>
        `최근 ${days}일 서브에이전트 요청 ${total}건 중 ${heavy}건이 xhigh 이상이었어요.`,
      note: "새 세션부터 적용돼요.",
      what: "서브에이전트가 따로 정하지 않았을 때만 쓰는 기본값을 high로 저장해요. agent 파일의 effort는 그대로예요.",
      mine: "기본값을 쓰는 서브에이전트는 덜 깊이 생각할 수 있어요. 직접 정한 effort나 부모·이번 턴의 effort가 우선하면 달라지지 않아요.",
      better: "메인 대화에서 깊이 생각할 때도 서브에이전트의 기본값을 따로 둘 수 있어요.",
      action: "기본값 high로 저장하기",
      agents: (names: string, rest: number) =>
        `xhigh 이상으로 요청한 에이전트: ${names}${rest > 0 ? ` 외 ${rest}개` : ""}`,
    },
    thinking: {
      noneAffected: (days: number) =>
        `없어요. 최근 ${days}일에 쓴 모델은 모두 이 설정을 무시하고 있었어요.`,
      budget: (affected: string, tokens: string) =>
        `${affected}에서는 이 설정이 생각 양을 ${tokens} 토큰으로 묶고 있어요. 지우면 그 묶음이 풀려요.`,
      off: (affected: string) =>
        `${affected}에서는 이 설정이 생각을 끄고 있어요. 지우면 다시 생각해서 한도를 더 써요.`,
      offTitle: "생각 끄기 설정이 지금 모델에서 무시돼요",
      offShort: "무시되는 생각 끄기 설정",
      budgetShort: "무시되는 생각 토큰 한도",
      budgetTitle: "생각 토큰 한도 설정이 지금 모델에서 무시돼요",
      budgetIgnored: (ignored: string) =>
        `${ignored}에서는 생각 양을 스스로 정해서 이 숫자를 무시해요.`,
      offIgnored: (ignored: string) => `${ignored}에서는 생각을 끌 수 없어서 이 설정을 무시해요.`,
      what: "무시되는 설정 한 줄을 지워요.",
      remove: "설정 지우기",
      keep: (affected: string) => `${affected}에서는 아직 이 설정이 적용돼서요.`,
    },
    git: {
      defaults: "기본 커밋·PR 안내",
      status: "세션 시작 때 붙던 git 상태 요약(브랜치·바뀐 파일·최근 커밋)",
      trailer:
        "커밋 끝 서명 줄(Co-Authored-By). 내 규칙에 서명 줄이 직접 적혀 있지 않아서, 끄면 서명이 안 붙어요.",
      preCommit: (skills: string) => `커밋 전에 ${skills} 스킬을 돌리라는 안내`,
      keepTrailer: "끄면 커밋 서명이 빠져서요.",
      keepPreCommit: "커밋 전 검사 안내가 빠져서요.",
      title: "커밋 안내가 두 벌이라 Claude가 헷갈릴 수 있어요",
      short: "커밋 안내가 두 벌",
      headline: (files: string) => `내 규칙(${files})과 Claude Code 기본 안내가 같이 실려요.`,
      note: "둘이 다르게 말하면 Claude가 아무 쪽이나 따를 수 있어요(공식 문서).",
      what: "Claude Code의 기본 커밋·PR 안내를 꺼요.",
      mine: (count: number) => `내 규칙은 그대로예요. 빠지는 건 Claude Code 쪽 ${count}가지예요.`,
      better: "커밋·PR은 내 규칙 하나만 보고 해요.",
      action: "내 규칙만 남기기",
    },
    hook: {
      user: `kcal이 설정에서 그 hook만 빼요. ${WHO_BACKUP}`,
      project:
        "이 hook은 팀과 같이 쓰는 프로젝트 설정에 있어서 kcal이 고치지 않아요. 아래 줄을 직접 지우세요.",
      local: "이 hook은 kcal이 고치지 않는 설정 파일에 있어요. 아래 줄을 직접 지우세요.",
      title: "같은 안내문이 두 번 실리고 있어요",
      short: "같은 안내문이 두 번 실림",
      headline: (tokens: string) => `AGENTS.md ${tokens} 토큰이 세션마다 두 번 실려요.`,
      note: "Claude Code가 AGENTS.md를 이미 직접 읽는데, 시작할 때 도는 hook이 같은 파일을 한 번 더 넣어요.",
      what: "그 hook을 설정에서 빼요.",
      mine: "없어요. AGENTS.md는 그대로 두고, 한 번만 실려요.",
      action: "hook 빼기",
    },
    saves: (tokens: string) => `세션마다 ${tokens} 토큰을 아껴요.`,
    skill: {
      title: "같은 스킬이 두 번 실리고 있어요",
      short: (name: string) => `${name} 스킬이 두 번 실림`,
      headline: (name: string, plugin: string) =>
        `\`${name}\` 스킬이 내 스킬 폴더와 플러그인 \`${plugin}\`에 둘 다 있어서, 설명이 매번 두 번 실려요.`,
      what: (name: string) =>
        `내 폴더 쪽을 Claude 목록에서만 숨겨요. /${name} 명령은 그대로 칠 수 있어요.`,
      same: "없어요. 두 스킬 내용이 같아요.",
      different: "두 스킬 내용이 달라요. 숨기면 Claude는 플러그인 쪽만 보고 써요.",
      who: "kcal이 설정 값 하나를 바꿔요. 스킬 파일은 그대로예요.",
      action: "내 폴더 쪽 숨기기",
      keep: "두 스킬 내용이 달라서요.",
    },
    handoffNote: "한도를 써요 (남은 한도가 있어야 실행돼요)",
    handoffLabel: "Claude에게 줄여 달라고 하기",
    long: {
      user: "전역",
      project: (folder: string) => `${folder} 프로젝트`,
      title: (where: string, name: string, lines: string) =>
        `${where} ${name} ${lines}줄이라 Claude가 다 지키기 어려워요`,
      short: (where: string, name: string, lines: string) => `${where} ${name} ${lines}줄로 김`,
      headline: (where: string, name: string, lines: string, limit: number) =>
        `${where} \`${name}\` 파일이 ${lines}줄이에요. 공식 문서는 파일당 ${limit}줄 아래를 권해요.`,
      note: "길면 세션마다 싣는 양이 늘고, Claude가 지시를 덜 따라요(공식 문서).",
      what: (limit: number) =>
        `Claude에게 규칙은 하나도 빼지 말고 겹치는 것만 합쳐 ${limit}줄 아래로 고쳐 써 달라고 해요. 고친 글을 먼저 보여 드려요.`,
      mine: (name: string) =>
        `내가 쓴 안내문 파일(${name})이 바뀌어요. 바꾸기 전에 고친 글과 Claude가 합치거나 뺀 것을 보고 고를 수 있어요.`,
      who: "Claude(Opus 5.5)가 고쳐 쓰고, 고르면 kcal이 백업을 남기고 바꿔요. 여기서 되돌릴 수 있어요.",
      better: "Claude가 안내문을 더 잘 지키고, 세션마다 싣는 양이 줄어요.",
    },
    rulesLabel: "Claude에게 규칙마다 물어보기",
    rules: {
      user: (count: string, chars: string) =>
        `\`~/.claude/rules\`의 규칙 ${count}개(${chars}자)가 모든 세션 시작 때 실려요.`,
      project: (folder: string, count: string, chars: string) =>
        `이 프로젝트(\`${folder}\`)의 규칙 ${count}개(${chars}자)가 이 프로젝트 세션마다 실려요.`,
      title: (count: string) => `늘 실리는 규칙 ${count}개`,
      note: "특정 파일이나 특정 작업에만 필요한 규칙도 늘 실리면, 세션마다 싣는 양이 늘어요(공식 문서).",
      what: "Claude에게 규칙마다 어디에 둘지 물어요. 특정 파일을 다룰 때만 싣기, 필요할 때만 부르는 스킬로 옮기기, 그대로 두기 중 하나예요. 제안을 먼저 보여 드려요.",
      mine: "내가 쓴 규칙 파일 중 고른 것만 바뀌어요. 규칙 글은 한 글자도 고치지 않고, 맨 위에 머리말을 붙이거나 스킬 폴더로 옮겨요.",
      who: "Claude(Opus 5.5)가 규칙마다 제안하고, 고르면 kcal이 백업을 남기고 바꿔요. 여기서 되돌릴 수 있어요.",
      better: "세션마다 싣는 양이 줄어 한도를 아껴요.",
    },
    savedAdvice: {
      "reasoning-effort": {
        title: "생각 깊이가 Max·Ultra로 저장돼 있어요",
        headline: "저장된 Codex 생각 깊이를 검토해요. 실행 중 세션의 설정은 확인하지 않았어요.",
        what: "Codex에서 `/model`로 작업에 맞는 낮은 생각 깊이를 직접 고르세요. Plan 모드 값도 따로 확인하세요.",
        mine: "내 config.toml의 생각 깊이 선택이 바뀌어요. kcal은 파일을 고치지 않아요.",
        who: "당신이 Codex에서 직접 선택해요.",
        loses: "가장 어려운 문제에서 깊이 생각하는 능력이 줄 수 있어요.",
      },
      "instructions-size": {
        title: "지시 파일 크기가 문서 한도를 넘어요",
        headline:
          "선택된 프로젝트 지시 파일의 UTF-8 원문 크기를 저장된 한도와 비교했어요. 합계만 초과했다면 실제 잘림 여부는 모릅니다.",
        what: "아래 개별·합계 크기를 보고 내용을 정리할지 검토하세요. 필요하면 Claude에게 프로젝트 고유 요구를 보존하는 분리 초안을 요청하세요.",
        mine: "검토 후 당신이 선택한 지시 파일 내용만 바뀌어요. 지금 kcal은 파일을 고치지 않아요.",
        who: "당신이 초안을 검토하고 직접 수정해요.",
        loses: "지시가 빠질 수 있고, 스킬로 옮기면 자동 적용 방식이 달라질 수 있어요.",
      },
      "duplicate-hooks": {
        title: "같은 hook 명령이 두 파일에 등록돼 있어요",
        headline:
          "같은 범위의 config.toml과 hooks.json에서 Event·matcher·전체 command handler가 같은 등록을 찾았어요. 두 번 실행 중인지는 모릅니다.",
        what: "두 파일의 등록 의도와 부작용을 검토하세요. 필요하면 Claude에게 한 형식으로 합치는 초안을 요청하세요. 명령을 실행하거나 자동 삭제하지 않아요.",
        mine: "검토 후 당신이 선택한 hook 등록만 바뀌어요. kcal은 파일을 고치지 않아요.",
        who: "당신이 초안을 검토하고 직접 수정해요.",
        loses: "의도적인 두 번째 실행이나 그 실행의 다른 결과를 잃을 수 있어요. 절약량은 모릅니다.",
      },
      "tool-search-v3": {
        title: "V3의 MCP 도구 검색이 꺼져 있어요",
        headline:
          "저장 기본 설정 기준이에요. local V3에서 필요한 도구 정의를 찾아 싣도록 바꿀 수 있어요. 실행 중 세션은 확인하지 않았어요.",
        what: '아래 파일에 `"toolSearch.enabled": true`를 직접 설정하세요. 저장된 minPct·minTokens 임계값은 그대로 적용돼요.',
        mine: "표시된 cli.json의 값 하나가 바뀌어요. kcal은 파일을 고치지 않아요.",
        who: "당신이 직접 JSON을 수정해요.",
        loses: "도구 정의를 전부 미리 싣는 대신 검색·로딩 단계가 생겨요. 지연·절약량은 모릅니다.",
      },
      "tool-search-v2": {
        title: "V2의 MCP 도구 검색을 아직 켜지 않았어요",
        headline:
          "저장 기본 설정 기준이에요. local V2에서 임계값을 넘으면 legacy tool_search로 도구 정의를 찾게 할 수 있어요.",
        what: '아래 파일에 `"toolSearch.enabled": true`를 직접 설정하세요. 기본 임계값은 5% 또는 50000 tokens 초과이며, 저장된 임계값이 있으면 그 값을 사용해요.',
        mine: "표시된 cli.json의 값 하나가 바뀌어요. kcal은 파일을 고치지 않아요.",
        who: "당신이 직접 JSON을 수정해요.",
        loses:
          "임계값을 넘으면 전체 정의를 미리 싣는 방식이 바뀌어요. 임계값 아래에서는 변화가 없을 수 있어요. 절약량은 모릅니다.",
      },
      "auto-compaction": {
        title: "자동 압축이 꺼져 있어요",
        headline:
          "저장 기본 설정 기준이에요. local V3에서 문서에 지정된 자동 압축을 다시 사용할 수 있어요.",
        what: '아래 파일에 `"chat.disableAutoCompaction": false`를 직접 설정하세요. 아래 임계값(미설정 시 80%)을 사용하며, 다음 시작·로드 세션부터 적용돼요. 필요하면 압축 전에 세션을 export하세요.',
        mine: "표시된 cli.json의 값 하나가 바뀌어요. kcal은 파일을 고치지 않아요.",
        who: "당신이 직접 JSON을 수정해요.",
        loses:
          "오래된 대화·도구 호출의 세부가 요약돼요. 압축은 단방향이며 같은 세션에서 이전 전체 기록을 복구할 수 없어요.",
      },
    },
    codexFast: {
      title: (multiplier: string | null) =>
        multiplier
          ? `빠른 모드라 한도가 ${multiplier}배로 닳아요`
          : "빠른 모드라 한도가 더 빨리 닳아요",
      short: "Codex 빠른 모드가 켜져 있음",
      headline: (multiplier: string | null) =>
        multiplier
          ? `Codex가 빠른 모드로 저장돼 있어서, 같은 일에 한도를 ${multiplier}배 써요.`
          : "Codex가 빠른 모드로 저장돼 있어서, 같은 일에 한도를 더 써요.",
      what: "Codex에서 /fast를 한 번 입력해요.",
      mine: "응답 속도가 Standard로 돌아가요. 설정 파일은 Codex가 저장하고, kcal은 아무것도 고치지 않아요.",
      who: "당신이 Codex에서 직접 해요. kcal은 파일을 고치지 않아요.",
      better: "같은 일에 쓰는 한도가 줄어요.",
      action: "Standard로 돌아가기",
      guide:
        "Codex에서 `/fast`를 한 번 더 입력하세요. Standard로 돌아가고, 그 선택은 Codex가 저장해요.",
      loses: "응답 생성 속도예요.",
      losesAstra: "응답 생성 속도예요. GPT-6.2 Astra는 Standard보다 약 1.5배 빨라요(문서).",
    },
    problem: {
      missing: "Claude가 이 규칙에 답하지 않았어요",
      duplicate: "같은 규칙에 답이 둘이에요",
      choice: "고른 방법을 알 수 없어요",
      skillName: "스킬 이름이 영문 소문자·숫자·- 64자 안이 아니에요",
      description: "스킬 설명이 한 줄이 아니거나 너무 길어요",
      pathsCount: "파일 목록이 비었거나 20개가 넘어요",
      pathText: "파일 목록 값의 모양이 맞지 않아요",
      pathAbsolute: "파일 목록이 ‘/’나 ‘~’로 시작해요",
    },
    rule: {
      referenced: (count: string) =>
        `다른 규칙 ${count}곳이 이 파일을 가리켜요. 그 링크는 고치지 않아요.`,
      tooLong: (limit: string) =>
        `본문이 ${limit}자를 넘어, 필요할 때만 실리면 뒷부분이 잘려요. 바꾸지 않아요.`,
      hasFrontMatter: "이미 머리말이 있어서 그 안에 넣어요.",
      frontMatterSkill: "머리말이 있는 규칙은 아직 옮기지 않아요.",
      skillExists: "같은 이름의 스킬이 이미 있어서 옮기지 않아요.",
      title: (name: string, chars: string) => `\`${name}\` · ${chars}자`,
      paths: (paths: string) => `이 파일을 다룰 때만 싣기: ${paths}`,
      pathsLoses:
        "그 파일을 열기 전에는 이 규칙이 실리지 않아요. 대화를 압축하면 빠졌다가, 그 파일을 다시 열면 돌아와요.",
      skill: (name: string, description: string) => `스킬로 옮기기(\`${name}\`): ${description}`,
      skillLoses: (name: string) =>
        `Claude가 관련 있다고 볼 때나 /${name} 명령으로 부를 때만 실려요. 늘 실리는 건 설명 한 줄이에요.`,
      keep: "그대로 두기",
      unusable: (problem: string) => `${UNUSABLE}(${problem})`,
    },
    rulesPreview: {
      title: "Claude가 규칙마다 제안한 것",
      apply: "이대로 바꾸기",
      done: "바꿨어요. 되돌리려면 최적화 맨 위 고친 줄에서 되돌리기를 눌러요.",
      note: "고른 규칙만 바꿔요. 바꾸기 전에 원본 옆에 백업을 만들어요.",
      empty: "지금 카드에 남은 규칙이 없어요.",
      close: "목록으로",
    },
    unknownKeys: (count: string) => `${UNUSABLE}(모르는 규칙 ${count}개에 답했어요)`,
    gateUnknown: "한도를 아직 몰라요.",
    gateLow: (min: number) => `남은 한도가 ${min}%보다 적어요.`,
    remainingUnknown: "지금 남은 한도: 모름",
    remaining: (percent: string) => `지금 남은 한도 ${percent}%`,
    progress: {
      sending: "안내문 보내는 중",
      sent: "안내문 보냄",
      thinking: "생각하는 중",
      thought: "생각 끝",
      writing: "고쳐 쓰는 중",
      writingRules: "규칙마다 제안 쓰는 중",
      chars: (done: string, total: string) => `${done}자 (원본 ${total}자)`,
      nth: (total: string, done: string) => `${total}개 중 ${done}번째`,
      seconds: (secs: number) => `${secs}초`,
      minutesSeconds: (minutes: number, secs: number) => `${minutes}분 ${secs}초`,
      elapsed: (elapsed: string, minutes: number) =>
        `${elapsed} 지남 · 길면 ${minutes}분까지 걸려요`,
    },
    handoffError: {
      busy: "이미 맡긴 일이 끝나기를 기다리는 중이에요.",
      limitUnknown: `한도를 아직 몰라요.${UNCHANGED}`,
      limitTooLow: (min: number, now: string) =>
        `남은 한도가 ${min}%보다 적어요(지금 ${now}%).${UNCHANGED}`,
      cliMissing: `이 컴퓨터에서 Claude Code를 찾지 못했어요.${UNCHANGED}`,
      opusUnavailable: `이 계정에서는 Opus 5.5를 쓸 수 없어 맡길 수 없어요.${UNCHANGED}`,
      timeout: (minutes: number) => `Claude가 ${minutes}분 안에 끝내지 못했어요.${UNCHANGED}`,
      failed: (reason: string) => `Claude에게 맡기지 못했어요(${reason}).${UNCHANGED}`,
      internal: "내부 작업이 실패했어요.",
    },
    handoffPreview: {
      title: "Claude가 고쳐 쓴 글",
      removedTitle: "Claude가 합치거나 뺀 것",
      missingTitle: "빠진 가져오기",
      missingNote:
        "고친 글에 이 가져오기 줄이 없어요. 바꾸면 그 파일이 더 이상 함께 실리지 않아요.",
      cannotApply: "고친 글이 비었거나 원본보다 길거나 원본과 같아서 바꾸지 않아요.",
      note: "고른 뒤에만 바꿔요. 바꾸기 전에 원본 옆에 백업을 만들어요.",
      confirm: "확인하고 바꾸기",
    },
    lines: (before: string, after: string) => `${before}줄 → ${after}줄`,
    thinkingOnForced: "생각 켬(못 끔)",
    thinkingOff: "생각 끔",
    ignored: "무시",
    applies: "적용",
    verified: "2026-11-07 Claude Code 2.1.319에서 확인",
    verifiedCodex: "2026-11-21 Codex 공식 문서에서 확인",
    keepLabel: "그대로 두기",
    keepNote: "누르면 이 카드를 숨겨요. 설정은 그대로이고, 상황이 바뀌면 다시 알려 드려요.",
    empty: "지금 고칠 것이 없어요.",
    notChecked: (name: string, cli: string) =>
      `점검하지 못했어요. 이 컴퓨터에서 ${name}를 찾지 못했어요. ${cli}를 한 번 실행해 로그인한 뒤 새로고침하세요.`,
    claudeSetup: "아직 설치 전이면: https://code.claude.com/docs/en/setup",
    showHidden: "보기",
    hideHidden: "접기",
    hiddenNote: "그대로 두기로 정한 카드예요. 설정은 그대로예요.",
    restore: "다시 알리기",
    noChecks: (label: string) =>
      `${label}는 아직 최적화 점검이 없어요. 지금은 Claude Code와 Codex만 점검해요.`,
    alert: (count: string) => `점검할 것 ${count}개`,
    hidden: (count: string) => `숨긴 카드 ${count}개`,
  },
  settings: {
    trayIcon: "메뉴바 아이콘",
    trayIconOptions: { bars: "막대", percent: "남은 % 숫자", icon: "아이콘만" },
    configDirs: {
      title: "에이전트 폴더",
      claude: "Claude Code (CLAUDE_CONFIG_DIR)",
      codex: "Codex (CODEX_HOME)",
      hint: "Finder로 연 앱은 터미널의 환경 변수를 못 받아요. 기본 위치가 아니면 여기에 폴더를 적어 주세요. 비우면 환경 변수, 없으면 기본 위치를 씁니다.",
    },
    trayIconHint: "숫자는 가장 적게 남은 에이전트 하나를 보입니다.",
    autostart: "로그인 시 시작",
    autostartPathHint: "경로가 저장돼요. 옮기면 자동 시작이 끊겨요.",
    statusCommand: "에이전트용 조회 명령",
    statusCommandHint:
      "켜면 에이전트가 셸에서 아래 명령으로 지금 한도를 읽어요. 한도를 새로 조회할 때마다 값을 파일에 남깁니다.",
    statusCommandCopy: "명령 복사",
    title: "설정",
    agents: "표시할 에이전트",
    minOne: "최소 1개는 켜 두세요.",
    window: {
      searchPlaceholder: "설정 검색",
      searchLabel: "설정 검색",
      noMatch: "일치하는 설정이 없어요",
      navLabel: "설정 분류",
      openDashboard: "대시보드 열기",
      moreInfo: "자세히",
      immediate: "바꾸면 바로 적용돼요.",
      needsSave: "아래 저장을 눌러야 적용돼요.",
      pages: {
        general: { name: "일반", summary: "언어와 시작 방식을 정해요." },
        menubar: { name: "메뉴바", summary: "메뉴바에 무엇을 보일지 정해요." },
        agents: { name: "에이전트", summary: "표시할 에이전트와 그 폴더를 정해요." },
        command: { name: "에이전트용 명령", summary: "에이전트가 한도를 읽는 명령을 켜고 꺼요." },
        update: { name: "업데이트", summary: "새 버전을 받는 방법을 정해요." },
        tuning: { name: "조절 값", summary: "조회 간격·시간 초과 같은 세부 값을 고쳐요." },
      },
      languageDesc: "자동이면 시스템 언어를 따라요",
      autostartDesc: "로그인하면 메뉴바에 바로 띄워요",
      agentsNote: "끈 에이전트는 조회하지 않고 탭·메뉴바에서 빠져요.",
      configDirDesc: "기본 위치가 아닐 때만 적어요. 비우면 기본 위치",
      statusCommandDesc: "에이전트가 셸에서 지금 한도를 읽게 해요",
      versionDesc: "새 버전이 있는지 지금 확인해요",
      menubar: {
        preview: "미리보기 (지금 값 기준)",
        light: "밝은 메뉴바",
        dark: "어두운 메뉴바",
        choose: "메뉴바 아이콘",
        chooseDesc: "카드를 고르면 바로 바뀌어요",
        modes: {
          bars: { name: "막대", desc: "에이전트마다 남은 한도" },
          percent: { name: "남은 % 숫자", desc: "가장 적게 남은 하나" },
          icon: { name: "아이콘만", desc: "값 없이 불꽃만" },
        },
        order: "막대 순서",
        orderDesc: "켠 에이전트가 위에서부터 이 순서로 그려져요",
        orderNote: "끈 에이전트는 막대에서 빠져요(에이전트 페이지).",
        left: (percent: string) => `${percent}% 남음`,
        noValue: "값 없음",
        noUsage: "아직 읽은 값이 없어 불꽃만 보여요.",
      },
    },
  },
  tuning: {
    units: {
      hours: "시간",
      minutes: "분",
      seconds: "초",
      kib: "KiB",
      mib: "MiB",
      count: "개",
      days: "일",
      percent: "%",
      bytes: "바이트",
      ratio: "",
      times: "번",
      tokens: "토큰",
      points: "%",
      credits: "크레딧",
    },
    unitGap: "",
    sections: {
      limits: "한도 조회",
      cache: "캐시",
      timeouts: "시간 초과",
      scan: "탐색 범위",
      estimate: "예상",
      pattern: "세션 패턴 기준",
      display: "화면",
    },
    fields: {
      apiIntervalSecs: {
        label: "Claude·Codex 간격",
        hint: "이 간격마다 사용량 API로 한도를 읽어요",
      },
      kiroIntervalSecs: { label: "Kiro 간격", hint: "이 간격마다 kiro-cli로 크레딧을 읽어요" },
      antigravityIntervalSecs: {
        label: "Antigravity 간격",
        hint: "이 간격마다 agy로 한도를 읽어요",
      },
      refreshMinGapSecs: { label: "새로고침 최소 간격", hint: "연달아 눌러도 이만큼은 기다려요" },
      maxBackoffSecs: {
        label: "요청 과부하 뒤 최대 간격",
        hint: "과부하 응답 뒤 늘어나는 간격의 상한",
      },
      ratesTtlSecs: {
        label: "1%당 토큰 다시 계산",
        hint: "이 시간이 지나면 1%당 토큰을 새로 계산해요",
      },
      contextTtlSecs: {
        label: "시작 컨텍스트 다시 측정",
        hint: "이 시간이 지나면 시작 컨텍스트를 새로 재요",
      },
      metricsTtlSecs: {
        label: "요청 수·캐시 적중률 다시 계산",
        hint: "이 시간이 지나면 지표를 새로 계산해요",
      },
      httpTimeoutSecs: {
        label: "사용량 API·MCP 연결 확인",
        hint: "이 시간 안에 답이 없으면 실패로 봐요",
      },
      keychainTimeoutSecs: { label: "키체인", hint: "macOS에서만 써요" },
      kiroTimeoutSecs: { label: "kiro-cli", hint: "kiro-cli가 이 시간 안에 답해야 해요" },
      antigravityTimeoutSecs: { label: "agy", hint: "agy가 이 시간 안에 답해야 해요" },
      antigravityDbTimeoutSecs: {
        label: "Antigravity 기록 읽기",
        hint: "기록을 이 시간 안에 읽어야 해요",
      },
      claudeHandoffTimeoutSecs: {
        label: "Claude에게 맡기기",
        hint: "넘으면 멈추고 파일은 그대로예요",
      },
      claudeHandoffMinRemaining: {
        label: "Claude에게 맡길 때 필요한 남은 한도",
        hint: "이보다 적거나 모르면 버튼이 꺼져요",
      },
      codexSessionsToSearch: { label: "Codex 세션", hint: "기록을 찾아볼 최근 Codex 세션 수" },
      kiroSessionsToSearch: { label: "Kiro 세션", hint: "기록을 찾아볼 최근 Kiro 세션 수" },
      shapeSessionsToSearch: {
        label: "Claude 요청 형태 세션",
        hint: "요청 형태를 살펴볼 최근 세션 수",
      },
      codexRolloutsChecked: {
        label: "Codex 한도 기록 파일",
        hint: "한도를 찾으려고 열어 보는 파일 수",
      },
      claudeLogTailBytes: {
        label: "Claude 기록 끝에서 읽기",
        hint: "기록 파일 끝에서 이만큼만 읽어요",
      },
      breakdownDays: { label: "사용 패턴 기간", hint: "사용 패턴을 모으는 최근 기간" },
      loginWarnDays: { label: "로그인 만료 미리 알림", hint: "Claude 로그인 종료 전, 0이면 끔" },
      barDays: { label: "막대 그래프 기간", hint: "Kiro는 하루 막대 수" },
      claudeLogFiles: { label: "Claude 대화 기록 파일", hint: "사용량을 세려고 읽는 최근 파일 수" },
      compareDays: { label: "처방 효과 비교 기간", hint: "적용 전·후 각각" },
      checkModelDays: {
        label: "최적화 판정에 쓰는 최근 기록(일)",
        hint: "최적화 판정에 쓰는 최근 기록 기간",
      },
      diagnoseRecentFolders: {
        label: "진단할 최근 작업 폴더 수",
        hint: "진단 때 살펴보는 최근 폴더 수",
      },
      diagnoseUsageDays: {
        label: "진단하기 사용 기록 기간",
        hint: "이 기간에 0번이면 끄기를 권해요",
      },
      diagnoseUsageFiles: {
        label: "진단하기가 여는 Claude 기록 파일",
        hint: "진단 때 여는 기록 파일 수의 상한",
      },
      diagnoseMinSessions: {
        label: "끄기를 권하는 데 필요한 세션 수",
        hint: "이보다 적으면 쓰는지 알 수 없어요",
      },
      sessionIdleHours: {
        label: "세션 대기 기준",
        hint: "이 시간보다 오래 대기한 세션만 끌 수 있어요",
      },
      sessionChildCpuPercent: {
        label: "자식 프로세스 CPU 기준",
        hint: "이 값 이상이면 세션을 끄지 않아요",
      },
      updateCheckHours: { label: "새 버전 확인 주기", hint: "시작할 때도 한 번 확인해요" },
      updateDownloadTimeoutSecs: {
        label: "새 버전 받기 제한",
        hint: "넘으면 받기를 멈추고 알려요",
      },
      scopeMinUses: {
        label: "프로젝트에서만 켜기를 권하는 데 필요한 사용 횟수",
        hint: "이보다 적으면 자주 쓰는지 알 수 없어요",
      },
      diagnoseUsageMaxMib: {
        label: "진단하기가 읽는 기록 크기",
        hint: "넘으면 오래된 기록은 읽지 않아요",
      },
      bytesPerToken: { label: "토큰당 바이트(문자)", hint: "글자 수로 토큰을 어림잡는 비율" },
      lowPercent: { label: "경고색 기준(남은 %)", hint: "이 값 이하면 경고색으로 알려요" },
      recentBars: { label: "막대 그래프 5시간 구간", hint: "막대 그래프에 그리는 5시간 구간 수" },
      topSessions: { label: "많이 쓴 세션 수", hint: "목록에 보이는 많이 쓴 세션 수" },
      checkAlertMin: {
        label: "점검 알림을 띄울 카드 수",
        hint: "이만큼 모이면 메뉴에 알림 점을 켜요",
      },
      dailyGoalPercent: { label: "하루 몫(Claude·Codex)", hint: "주간 한도 기준" },
      kiroDailyCredits: { label: "Kiro 하루 몫", hint: "0 = 월 한도 ÷ 그 달 일수" },
      antigravityDailyRequests: {
        label: "Antigravity 하루 몫",
        hint: "하루 요청 수(단계 수). 링이 이만큼에서 가득 차요",
      },
      marathonRequests: { label: "긴 세션", hint: "요청 수" },
      largeContextTokens: { label: "큰 컨텍스트", hint: "요청당 입력" },
      "advanced.goodR2": { label: "숫자 표시 R²", hint: "범위 표시 R² 이상" },
      "advanced.rangeR2": { label: "범위 표시 R²", hint: "이 값 이상이면 범위로 보여요" },
      "advanced.resetTolSecs": {
        label: "초기화 시각 허용 오차",
        hint: "이 차이 안이면 같은 창으로 봐요",
      },
      "advanced.holdoutTrain": {
        label: "holdout 학습 비율",
        hint: "학습에 쓰고 나머지는 검증에 남겨요",
      },
      "advanced.minSamplesPerVar": {
        label: "변수당 최소 5시간 구간",
        hint: "변수 하나당 필요한 최소 구간 수",
      },
      "advanced.claudeRateDays": {
        label: "환율 계산에 쓰는 최근 기간",
        hint: "Claude 환율 계산에 쓰는 최근 일수",
      },
      "advanced.cacheMissRatio": {
        label: "캐시 미스 기준",
        hint: "이 비율을 넘으면 캐시 미스로 봐요",
      },
    } satisfies Record<TuningKey, { label: string; hint?: string }> as Record<
      TuningKey,
      { label: string; hint?: string }
    >,
    defaultValue: (value: string) => `기본 ${value}`,
    number: "숫자를 입력하세요.",
    integer: "정수로 입력하세요.",
    range: (range: string) => `${range} 안이어야 해요.`,
    formInvalid: "범위를 벗어난 값이 있어 저장하지 않았어요.",
    rejected: "저장이 거부됐어요.",
    title: "조절 값 (기본값이면 충분해요)",
    advanced: "고급: 1%당 토큰 판정 기준",
    advancedNote: "바꾸면 \u2018예상\u2019 표기의 뜻이 달라져요.",
    reset: "기본값으로",
    saving: "저장 중…",
    save: "저장",
  },
  sessions: {
    title: "세션",
    waiting: "입력 대기",
    busy: "작업 중",
    idle: "대기",
    unknown: "상태 모름",
    empty: "실행 중인 세션이 없어요.",
    refresh: "세션 새로고침",
    stop: (hours: number, count: number) => `${hours}h 넘은 ${count}개 끄기`,
    confirm: "세션을 끌까요?",
    cancel: "취소",
    confirmStop: "확인하고 끄기",
    loss: "보내지 않은 입력은 사라져요. 대화는 claude --resume으로 이어갈 수 있어요. 되돌릴 수 없어요.",
    result: (count: number, skipped: number) => `${count}개 종료 · ${skipped}개 건너뜀`,
    protectedFolders: "세션 보호 폴더",
    protectedHint: "절대 경로를 한 줄에 하나씩 입력하세요. 하위 폴더도 보호해요.",
  },
  dashboard: {
    agentPicker: "에이전트 고르기",
    allAgents: "전체",
    title: "kcal 대시보드",
    usage: "사용량",
    emptyGuide: "Claude Code, Codex, Kiro 중 하나를 한 번 쓰고 새로고침하면 여기에 채워져요.",
  },
};

export type Messages = typeof ko;
