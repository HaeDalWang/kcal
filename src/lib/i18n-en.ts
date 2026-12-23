// English UI copy (docs/decisions/0021). Same shape as `i18n-ko.ts` (`Messages`); a missing key fails typecheck.
// Plain, short, developer-facing. Terms: docs/decisions/0009 "English terms".
import type { Messages } from "@/lib/i18n-ko";

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const dayText = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const dateText = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});
const dateTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const half = (hour: number) => (hour < 12 ? "AM" : "PM");
const clock = (hour: number) => `${hour % 12 === 0 ? 12 : hour % 12}:00`;
/** "1 skill", "2 skills". */
const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
/** Same for an already formatted count ("1,204 rules"). */
const ns = (count: string, one: string, many = `${one}s`) =>
  `${count} ${count === "1" ? one : many}`;
const UNCHANGED = " The file is unchanged.";
const UNUSABLE = "Claude’s suggestion can’t be used";
const WHO_BACKUP = "It keeps a backup, and you can undo it here.";

export const en: Messages = {
  lang: { auto: "Auto", ko: "한국어", en: "English", title: "Language" },
  app: {
    menu: "Menu",
    dashboard: "Dashboard",
    checks: "Checks",
    refresh: "Refresh",
    settings: "Settings…",
    settingsButton: "Settings",
    quit: "Quit",
  },
  update: {
    title: "Updates",
    mode: "Update mode",
    modeOptions: { manual: "Manual", auto: "Automatic" },
    modeHint: {
      manual: "Tells you when a new version is out. You choose when to install.",
      auto: "Downloads and installs new versions. Applies after a restart.",
    },
    version: "Current version",
    check: "Check now",
    checking: "Checking…",
    neverChecked: "Not checked yet.",
    upToDate: (at: string) => `Up to date · last checked ${at}`,
    available: (version: string) => `v${version} available`,
    install: "Install",
    installing: "Installing…",
    downloading: (version: string) => `Downloading v${version}…`,
    ready: (version: string) => `v${version} installed`,
    restart: "Restart now",
    lastChecked: (at: string) => `Last checked ${at}`,
    time: (ms: number) => dateTime.format(ms),
  },
  state: { loading: "Loading…", noValue: "No value" },
  info: {
    estimated: "Estimated: calculated from your logs",
    measured: "Measured: read directly",
    measuredDetail: (detail) => `Measured: ${detail}`,
  },
  common: {
    startupContext: "Startup context",
    tokens: (value) => `${value} tokens`,
    credits: (value) => `${value} credits`,
    times: (value) => value,
    none: "(none)",
    removed: "(removed)",
    cancel: "Cancel",
    noRecord: "No data",
  },
  age: {
    justNow: "just now",
    minutes: (count) => `${count}m ago`,
    hours: (count) => `${count}h ago`,
  },
  popover: {
    overview: "Overview",
    source: { api: "API", log: "log file", cli: "CLI" },
    window: { "5h": "5-hour window", "7d": "Weekly window", month: "Monthly window" },
    windowShort: { "5h": "5-hour", "7d": "Weekly", month: "Monthly" },
    left: (label, percent) => `${label} ${percent}% left`,
    remainingBar: (label) => `${label} remaining`,
    creditsLeft: (left, limit) => `${left} / ${limit} credits left`,
    modelLimit: (model, id) =>
      `${model} ${id === "5h" ? "5-hour" : id === "7d" ? "weekly" : "monthly"}`,
    extraUsage: (used, limit) => `Extra usage ${used} of ${limit}`,
    loginExpires: (days) =>
      days === 0
        ? "Claude login ends today · /login in claude"
        : `Claude login ends in ${n(days, "day", "days")} · /login in claude`,
    resetPasses: (count) => `${n(count, "limit reset pass", "limit reset passes")}`,
    reset: "Just reset",
    resetsIn: (duration) => `resets in ${duration}`,
    resetsAfter: (duration) => `in ${duration}`,
    ago: (duration) => `${duration} ago`,
    updated: (ago) => `Updated ${ago}`,
    openDashboard: "Open dashboard",
    low: "Low",
    dial: (percent) => `${percent}% left`,
    dialUnit: "left",
    limit: (label) => `${label} limit`,
    trim: (count, tokens) =>
      `${n(count, "thing")} you could trim${tokens ? ` · ${tokens} tokens at startup` : ""}`,
    trimReview: "Review",
    firstRun: (app) => `No limits yet. Use ${app} once, then press Refresh.`,
  },
  pace: {
    onPace: "On pace",
    ahead: (percent) => `${percent}% under even pace`,
    behind: (percent) => `${percent}% over even pace`,
    marker: "Even-use marker",
    lasts: "lasts until reset",
    runsOut: (duration) => `runs out in ${duration}`,
  },
  metrics: {
    startupValue: (mark, percent, tokens, window) =>
      `${mark}${percent}% of context window (${mark}${tokens} / ${window} tokens)`,
    // Overview line: with the token counts it wraps to two lines at 310px (2026-11-11 screen). Tokens stay in the tooltip.
    startupShort: (mark, percent) => `${mark}${percent}% of context window`,
    estimateOnly: "(estimate only, no Claude session to measure)",
    model: "model",
    windowTitle: (model, window) => `${model} context window ${window} tokens`,
    bytesNote: "tokens = bytes ÷ 4",
    limitShare: (share) => `Resent with every request: ~${share}% of the 5-hour limit`,
    recentQuestions: "Questions, last 5h",
    recentRequests: "Requests, last 5h",
    cacheHit: "Cache hit rate",
    cacheHitDetail: "input read from cache ÷ all input, current 5-hour window",
    list: "Metrics",
    barStart: (date) => `Starts ${dateTime.format(date)}`,
    max: (value) => `peak ${value}`,
    recentWindows: "Recent 5-hour windows",
    recentWindowsHint: "Share of each 5-hour limit used",
    dailyCredits: "Credits per day",
    recentWindowsUsage: "Usage in recent 5-hour windows",
  },
  rate: {
    windows: (count) => `${count}\u00a0five-hour ${count === 1 ? "window" : "windows"}`,
    detail: (cached, input, output) =>
      `Per 1%: cached input ${cached} · input ${input} · output ${output} tokens`,
    noUse: (days) => `No use in the last ${n(days, "day")}`,
    noUseHint: "Nothing logged in this period. It shows up once you use it again.",
    tokensHint: "Input tokens you can send for 1% of the 5-hour limit.",
    collecting: "Collecting data",
    collectingHint: "Data builds up as you use it.",
    insufficient: "Not enough data yet",
    insufficientHint: "It shows up once there’s more data.",
    rangeHint:
      "The fit is loose, so this is a range. Input tokens you can send for 1% of the 5-hour limit.",
    unknown: "Can’t tell yet",
    unknownHint: "The logs alone weren’t enough to calculate it.",
    perPercent: "Tokens per 1% of the limit",
    pattern: "Usage pattern",
    patternValue: (requests) => `Usually ${requests} requests per 5-hour window`,
    uncached: (percent) => `Uncached requests ~${percent}% · `,
    lastDays: (days) => `last ${n(days, "day")}`,
    busy: (requests, misses) => `Busy (top 10%): ${requests} requests · ${misses} uncached`,
    typical: (misses, windows) =>
      `Typical: ${misses} uncached requests per window · ${n(windows, "five-hour window")}\nThe ratio is an approximation from medians.`,
    perQuestion: "Credits per question",
    perQuestionHint: "Credits used per question, and its share of the monthly limit.",
    perQuestionMixed: "Differs by model",
    colModel: "Model",
    colCredits: "Credits",
    colShare: "Monthly share",
    perQuestionEmpty: "Shows up after a few questions.",
    turns: (model, turns) => `${model}: based on ${n(turns, "question")}`,
    claudeNone: "No history yet",
    claudeNoneHint:
      "Needs some Claude Code history. Use Claude Code for a while, then press Refresh.",
  },
  context: {
    range: (point, low, high) => `typically ~${point}% · range ~${low}–${high}% (incl. busy)`,
    groups: {
      tools: "System & tools",
      files: "Instruction files",
      skills: "Skills",
      mcp: "MCP servers",
      other: "Other",
    },
    barLabel: "Composition",
    windowShare: "Share of the context window",
    onDemand: (count, tokens) =>
      `When needed: ${n(count, "item")}${tokens === null ? "" : ` · ~${tokens} tokens`}`,
    more: (count) => `Show ${count} more`,
    less: "Show less",
    description: "Instructions and tool descriptions loaded before your first message.",
    sources: (measured, estimated) => `Measured ${measured} tokens · estimated ${estimated} tokens`,
    estimatedOnly: (estimated) => `Estimated ${estimated} tokens (nothing measured yet)`,
    limitRange: (range) => `Share of the limit: ${range}`,
    firstRequest: (tokens) => `First request ${tokens} tokens (incl. your first message)`,
    remainder: (tokens, range) =>
      `Built-in tools and first message ~${tokens} tokens · share of the limit ${range}`,
    assembled: (chars, tokens) => `Assembled at start: ${chars} characters (~${tokens} tokens)`,
    nothingFound: "No settings found",
  },
  behavior: {
    parts: { startup: "Setup", input: "Input", conversation: "Conversation", output: "Answers" },
    legend: (parts) => `${parts} (estimated)`,
    sessionDetail: (input, misses, day) =>
      `${input} input tokens per request · ${n(misses, "cache miss", "cache misses")} · started ${day}`,
    marathon: "Long session",
    largeContext: "Large context",
    sessions: "Heaviest sessions",
    requests: (count) => `${count} req`,
    composition: "What usually fills the 5-hour limit",
    caption: (days) =>
      days === null ? "Sum of 5-hour limit %" : `Last ${n(days, "day")} · sum of 5-hour limit %`,
    validation: (used, predicted) => `kcal’s estimate ${predicted}% · actual ${used}%`,
    compositionHint:
      "An estimate that splits one typical 5-hour window. Setup is the startup context resent with every request.",
    compositionDetail: (validation, requests, misses, windows) =>
      `${validation} (typical 5-hour window: ${n(requests, "request")} · ${n(misses, "cache miss", "cache misses")}, out of ${n(windows, "window")})`,
    sessionsHint: (caption) =>
      `${caption}. Sessions that span several 5-hour windows can pass 100%.`,
  },
  daily: {
    estimated: "Estimated",
    modelEstimate: "Estimated usage allocated by hourly input token share",
    date: (day) => dateText.format(day),
    weekday: (day) => weekday.format(day),
    amount: (value, unit) =>
      ({ percent: `${value}%`, credits: `${value} credits`, requests: `${value} requests` })[unit],
    unit: (unit) =>
      ({ percent: "% of weekly limit", credits: "credits", requests: "requests (steps)" })[unit],
    goal: (goal) => ` / daily share ${goal}`,
    goalLabel: (goal) => `Daily share ${goal}`,
    today: "Today",
    yesterday: "Yesterday",
    previous: "Previous day",
    next: "Next day",
    week: "Last 7 days",
    totalRequests: "Total requests",
    kiroNote: "Kiro counts questions",
    busiest: "Busiest hour",
    busiestAt: (range, count, isQuestion) =>
      `Busiest hour: ${range} · ${ns(count, isQuestion ? "question" : "request")}`,
    activeHours: "Hours with requests",
    hours: (count) => `${count}h`,
    usedToday: "Used today",
    over: "Over",
    noMonthlyLimit: "Monthly limit unknown",
    limitUnread: "Limit not read",
    usagePending: "Not counted yet",
    noneAgents: (names) => `${names} · No activity this day`,
    hourly: "Requests by hour",
    question: "questions",
    request: "requests",
    chart: (agent, noun, summary) => `${agent} ${noun} by hour. ${summary}`,
    bar: (hour, noun, count) => `${hour} · ${count} ${noun}`,
    hourRange: (hour) => {
      const end = (hour + 1) % 24;
      const head = half(end) === half(hour) ? clock(hour) : `${clock(hour)} ${half(hour)}`;
      return `${head}–${clock(end)} ${half(end)}`;
    },
    hour: (hour) => `${hour % 12 === 0 ? 12 : hour % 12} ${half(hour)}`,
    ticks: ["12 AM", "6 AM", "12 PM", "6 PM"],
    hourUnit: "",
  },
  health: {
    automated: (command: string) => `Automated runs (${command})`,
    modelShares: "Input-token share by model",
    inputShare: "Share of input tokens",
    otherModels: "Other",
    unknownModel: "Unknown model",
    claudeUsage: "For more detail, see Claude Code /usage.",
    perQuestion: "Credits per question",
    dailyCredits: "Credits per day",
    inputPerRequest: "Input per request",
    tokensUnit: "tokens",
    dailyWeekly: "Share of weekly limit used per day",
    compactions: "Compactions per day",
    timesUnit: "",
    same: "Similar",
    time: (d) => dateTime.format(d),
    undone: (time) => `Undone ${time}`,
    passed: (days) => `${n(days, "day")} passed`,
    day: (day) => `Day ${day}`,
    partialTitle: "The start of the period has no data. Calculated from what’s there.",
    partial: "Partial data",
    applied: (time, after) => ` · applied ${time} · ${after}`,
    title: "Change effects",
    description: (days) =>
      `Compares ${n(days, "day")} before and after each change the same way. Values marked ~ are estimated from your logs.`,
    descriptionLoading: "Compares before and after each change the same way.",
    weekly: (days) => `Weekly summary · last ${n(days, "day")} vs the ${n(days, "day")} before`,
    byChange: "By change",
    none: "No changes applied yet. Look for switches to turn off under Diagnose in the Checks tab.",
  },
  coach: {
    restart: "Restart the agent for this to take effect.",
    howToOff: "How to turn off",
    turnOff: "Turn off",
    turnOn: "Turn on",
    plugin: "Plugin",
    sizeUnknown: "Size unknown",
    limitShare: (share) => `~${share}% of the 5-hour limit`,
    review: "Review the change",
    previewing: "Previewing…",
    unchanged: "It already has that value, so there’s nothing to change.",
    switchTitle: (name, enabled) => `${enabled ? "Turn on" : "Turn off"} ${name}`,
    switchNote: "Only the line below changes. A backup is made next to the original first.",
    confirm: (enabled) => `Confirm and turn ${enabled ? "on" : "off"}`,
    manual: "How to turn it off yourself",
    close: "Close",
    copyCommand: "Copy command",
    copied: "Copied",
    result: "Result",
    undone: (name) => `Undid: ${name}`,
    backup: (path) => `Backup: ${path}`,
    undo: "Undo",
    toList: "Back to list",
    recent: "Recent changes",
    showEffect: "See effect",
    noneOn: "No plugins or MCP servers are turned on, so there is nothing to turn off.",
    noSwitches:
      "Nothing to turn off right now. Instruction and rule files are your own writing, so kcal doesn’t edit them.",
    appliedName: (name, enabled) => `${name}: ${enabled ? "on" : "off"}`,
    appliedSkill: (name, enabled) => `${name}: description ${enabled ? "shown again" : "hidden"}`,
    skill: "Skill",
    projectSkill: "Project skill",
    hideSkill: "Hide description",
    showSkill: "Show again",
    skillTitle: (name, enabled) =>
      enabled ? `Show the description of ${name} again` : `Hide the description of ${name}`,
    skillConfirm: (enabled) => (enabled ? "Confirm and show again" : "Confirm and hide"),
    skillNote:
      "Only the line below changes. A backup is made next to the original first, and the file is created if it’s missing. Undo restores it.",
    skillStays: (project) =>
      `It only leaves the list of descriptions Claude sees. You can still call it with /name.${project ? ` (Written to .claude/settings.local.json in ${project}, a file git doesn’t track.)` : ""}`,
    groupHide: "Suggested to hide the description",
    scopeAll: "Scope: all projects",
    scopeProjects: (names) => `Scope: ${names} only`,
    unused: (days, sessions, agent = "Claude") =>
      `Not used in ${n(sessions, `${agent} session`)} in the last ${n(days, "day")}`,
    fewSessions: (days, sessions, agent = "Claude") =>
      sessions === 0
        ? `No ${agent} sessions found in the last ${n(days, "day")}, so kcal can’t tell if you use this`
        : `Not enough ${agent} history to tell if you use this (${n(sessions, "session")} in ${n(days, "day")})`,
    noUsageLog: (agent) =>
      `kcal can’t see how often you use this in ${agent}, so it doesn’t suggest turning it off`,
    used: (days, sessions, total, last, agent = "Claude") =>
      `${n(total, "use")} in ${n(sessions, `${agent} session`)} over ${n(days, "day")}` +
      (last ? ` · last used ${dayText.format(last.at * 1000)} in ${last.project}` : ""),
    tooFewUses: "Too few uses to suggest a project-only scope",
    evidenceSource: " Use counts come from your Claude session logs, counted by kcal.",
    partial: "partial logs",
    badge: {
      suggested: "Suggested",
      inUse: "In use",
      fewUses: "Too few uses",
      unknown: "Can’t tell",
      off: "Off",
      hidden: "Hidden",
      chosen: "Your setting",
    },
    legendClaude: " Suggested = no use in your Claude logs, or used in only some projects.",
    undoRestores: "Undo restores it.",
    summarySizeless: (count) =>
      `You can change ${n(count, "switch", "switches")} (how much this saves is unknown)`,
    summary: (count) =>
      `Change ${n(count, "switch", "switches")} and every session loads this much less`,
    basis: (days, sessions) => `Based on ${n(sessions, "session")} in the last ${n(days, "day")}`,
    tokensUnit: "tokens",
    howToRead: "How to read",
    legendTokens: "~tokens = what it loads at every session start (estimated).",
    groupOff: "Suggested to turn off",
    groupOffWhy: (days) => `not used in ${n(days, "day")}`,
    groupMove: (project) =>
      project ? `Suggested to turn on only in ${project}` : "Suggested to turn on only where used",
    groupKeep: (count) => `Leave as is · ${count}`,
    chipUses: (days, total) => `${n(total, "use")} in ${n(days, "day")}`,
    chipAllSessions: (sessions) => `All ${n(sessions, "session")} checked`,
    chipLast: (at) => `Last used ${dayText.format(at * 1000)}`,
    chipUsedIn: (project, count) => `${n(count, "use")} in ${project}`,
    chipUndo: "Can undo",
    reasonUses: (total) => n(total, "use"),
    reasonFewSessions: (sessions) => `Little history (${n(sessions, "session")})`,
    reasonNoLog: "Use count unknown",
    reasonLater: "Loaded only when needed",
    losesOff: "Turns off with it",
    losesMove: "Turns off with it in other projects",
    contentKind: {
      skills: (count) => n(count, "skill"),
      agents: (count) => n(count, "agent"),
      commands: (count) => n(count, "command"),
      mcpServers: (count) => n(count, "MCP server"),
    },
    namesIn: (kind, names) => `${kind} (${names})`,
    moreNames: (count) => `+${count} more`,
    moveToProjects: "Turn on only where used",
    kiroMcpCloseFirst: "Close all Kiro sessions before following these steps",
    kiroMcpGuideNote:
      "kcal does not edit files. Fill in <enter manually> in the JSON yourself. Workspace files may be committed to the repository. Check project settings before disabling the user setting.",
    mcpCloseFirst: "Close all Claude Code sessions before running these commands",
    mcpGuideNote:
      "Run each command in order. After running a command, paste the one-line JSON below it and press Enter. On macOS and Linux, also paste the KCAL_JSON line after it and press Enter to finish. Fill in <enter manually> before pasting. kcal does not edit the settings.",
    moveTitle: (name) => `${name}: on only where used`,
    moveNote:
      "These files change together. Backups are made next to the originals first, and one Undo restores them all.",
    moveNoteCodex:
      "These files change together. The project’s .codex/config.toml may be committed to that repository (Codex has no project config file that stays out of version control). Codex only reads this file for projects you trust. Backups are made next to the originals first, and one Undo restores them all.",
    legendMove: (agent, plugins) =>
      ` Suggested = an MCP server with no use in your ${agent} logs, or an MCP server${plugins ? " or plugin" : ""} used in only some projects.`,
    skipped: (names) => `Skipped (folder is gone): ${names}`,
    newFile: "new file",
    confirmMove: "Confirm and move",
  },
  checksView: {
    what: "What it does",
    mine: "What changes on your side",
    who: "Who does it",
    better: "What gets better",
    recommended: "Recommended",
    copy: "Copy",
    details: "Details",
    file: (file) => `File: ${file}`,
    changesIf: (label) => `What “${label}” changes`,
    personal: (path) => `My skill: ${path}`,
    plugin: (id, path) => `Plugin ${id}: ${path}`,
    ruleChars: (name, chars) => `${name} · ${chars} chars`,
    imports: (list) => `Imports (kept): ${list}`,
    model: "Model",
    requests: "Requests",
    current: "Current",
    verdict: "Verdict",
    unknownModels: (list) => `Models kcal couldn’t judge: ${list}`,
    diff: "Changed lines",
    note: "Only what’s below changes. A backup is made next to the original first.",
    confirm: "Confirm and change",
    done: (name, isUndo) => (isUndo ? `Undid: ${name}` : `Done: ${name}`),
    optimize: "Optimize",
    diagnose: "Diagnose",
    diagnoseHint: "Turn plugins and MCP servers off, hide skill descriptions, or undo",
    claudeBuiltin:
      "Claude Code checks these itself: /status lists broken agent, skill and command files and hook matchers that never match; claude doctor tests the API connection; /usage suggests what to cut in the current session (/clear, unused skills, subagent model).",
    loses: (text) => `You lose: ${text}`,
    fixedUnit: "fixed",
    progress: (fixed, total) => `${fixed} of ${total} fixed`,
    left: (count) => `${count} left`,
    leftSaves: (count, tokens) => `${count} left · fixing them saves ${tokens} tokens per session`,
    leftSomeSave: (count, known, tokens) =>
      `${count} left · fixing ${known} of them saves ${tokens} tokens per session`,
    allFixed: "Nothing left to fix",
    legend:
      "Fixed / total = what you fixed here and haven’t undone / that plus the cards left. ~tokens = what loads less every session (estimated). “Uses limit” = a card that asks Claude and uses your limit.",
    fixed: "Fixed",
    rowFix: "Fix",
    rowAsk: "Ask Claude",
    metaTokens: (tokens) => `${tokens} tokens`,
    metaNoEffect: "No effect",
    metaPartly: "Works on some models",
    metaOverlap: "Overlaps built-in",
    metaLimit: "Uses limit",
    metaFast: (multiplier) => (multiplier ? `${multiplier}x limit` : "Uses more limit"),
    usesLimit: "Uses your limit",
    sources: "File locations and sources",
    moreLines: (count) => `${ns(count, "more line")}`,
    chip: {
      days: (days) => `Last ${n(days, "day")} of logs`,
      ignoredBy: (names) => `Ignored by ${names}`,
      affected: (names) => `Works on ${names}`,
      rules: (files) => `Your rules: ${files}`,
      plugin: (plugin) => `Plugin ${plugin}`,
      same: "Same content",
      different: "Different content",
      lines: (lines, limit) => `${lines} lines · suggested under ${limit}`,
      ruleCount: (count, chars) => `${ns(count, "rule")} · ${chars} chars`,
      fastModel: (model) => `Model ${model}`,
      fastMultiplier: (multiplier) => `${multiplier}x included usage (docs)`,
    },
  },
  checks: {
    passed: (count) => `All ${n(count, "check")} passed.`,
    insufficient: (count, days, requests, gaps) =>
      `Not enough records to assess ${n(count, "check")} (${n(requests, "request")} in the last ${n(days, "day")} · ${gaps}).`,
    modelRequests: "Recognized-model requests",
    recordRequirement: (source, requests, required) =>
      `${source}: ${requests} / required ${required}`,
    whoSetting: `kcal edits only that line in the settings file. ${WHO_BACKUP}`,
    whoValue: `kcal changes one setting value. ${WHO_BACKUP}`,
    betterSetting: "The value in your settings file matches what actually runs.",
    effort: {
      title: "A thinking-depth setting has no effect on the current model",
      short: "Thinking-depth line has no effect",
      ownEffort: (label, value, own) =>
        `${label} ignores this value (${value}) and runs at its own ${own}.`,
      defaultEffort: (label, value, fallback) =>
        `${label} ignores this value (${value}) and runs at its default ${fallback}.`,
      moved: (names, value) =>
        ` For ${names}, it’s copied to that model’s own setting so it keeps running at ${value}.`,
      more: "Thinking deeper uses more of your limit.",
      less: "Thinking less uses less of your limit.",
      what: (moved) => `Deletes the old line that has no effect.${moved}`,
      mine: (days, models) =>
        `Nothing. The ${n(models, "model")} you used in the last ${n(days, "day")} all keep the same depth.`,
      remove: "Delete the old setting",
      saveCurrent: (model, value) => `Also save ${value} for ${model}`,
    },
    subagentEffort: {
      title: "Subagents have requests at xhigh or above",
      short: "Default thinking depth for subagents",
      headline: (days, total, heavy) =>
        `In the last ${days} days, ${heavy} of ${total} subagent requests ran at xhigh or above.`,
      note: "Applies from new sessions.",
      what: "Saves high as the default only when a subagent has not chosen its own effort. The effort in agent files stays unchanged.",
      mine: "Subagents using this default may think less deeply. An explicit effort, spawning agent’s effort or turn-only effort can still take precedence.",
      better: "Give subagents a separate default while thinking deeply in the main conversation.",
      action: "Save high as the default",
      agents: (names, rest) =>
        `Agents with requests at xhigh or above: ${names}${rest > 0 ? ` and ${rest} more` : ""}`,
    },
    thinking: {
      noneAffected: (days) =>
        `Nothing. Every model you used in the last ${n(days, "day")} was already ignoring this setting.`,
      budget: (affected, tokens) =>
        `On ${affected}, this setting caps thinking at ${tokens} tokens. Deleting it removes the cap.`,
      off: (affected) =>
        `On ${affected}, this setting turns thinking off. Deleting it lets ${affected} think again and use more of your limit.`,
      offTitle: "The thinking-off setting has no effect on the current model",
      offShort: "Thinking-off line has no effect",
      budgetShort: "Thinking-token limit has no effect",
      budgetTitle: "The thinking-token limit has no effect on the current model",
      budgetIgnored: (ignored) => `${ignored} decides how much to think and ignores this number.`,
      offIgnored: (ignored) => `${ignored} can’t turn thinking off, so it ignores this setting.`,
      what: "Deletes the line that has no effect.",
      remove: "Delete the setting",
      keep: (affected) => `It still has an effect on ${affected}.`,
    },
    git: {
      defaults: "Built-in commit and PR instructions",
      status:
        "The git status summary added at session start (branch, changed files, recent commits)",
      trailer:
        "The commit sign-off line (Co-Authored-By). Your rules don’t spell it out, so turning this off drops it.",
      preCommit: (skills) => `The note to run the ${skills} skill before committing`,
      keepTrailer: "Turning it off drops the commit sign-off.",
      keepPreCommit: "Turning it off drops the pre-commit check note.",
      title: "Two sets of commit instructions can confuse Claude",
      short: "Two sets of commit instructions",
      headline: (files) =>
        `Your rules (${files}) and Claude Code’s built-in instructions both load.`,
      note: "When they disagree, Claude may follow either one (official docs).",
      what: "Turns off Claude Code’s built-in commit and PR instructions.",
      mine: (count) =>
        `Your rules stay as they are. Only ${n(count, "thing")} from Claude Code ${count === 1 ? "goes" : "go"} away.`,
      better: "Commits and PRs follow your rules only.",
      action: "Keep only my rules",
    },
    hook: {
      user: `kcal removes just that hook from the settings. ${WHO_BACKUP}`,
      project:
        "This hook is in the project settings your team shares, so kcal won’t edit it. Delete the line below yourself.",
      local: "This hook is in a settings file kcal doesn’t edit. Delete the line below yourself.",
      title: "The same instructions load twice",
      short: "Same instructions load twice",
      headline: (tokens) => `AGENTS.md (${tokens} tokens) loads twice every session.`,
      note: "Claude Code already reads AGENTS.md, and a startup hook adds the same file again.",
      what: "Removes that hook from the settings.",
      mine: "Nothing. AGENTS.md stays as it is and loads once.",
      action: "Remove the hook",
    },
    saves: (tokens) => `Saves ${tokens} tokens every session.`,
    skill: {
      title: "The same skill loads twice",
      short: (name) => `${name} skill loads twice`,
      headline: (name, plugin) =>
        `The \`${name}\` skill is in your skills folder and in the \`${plugin}\` plugin, so its description loads twice every time.`,
      what: (name) =>
        `Hides your folder’s copy from Claude’s list only. You can still type /${name}.`,
      same: "Nothing. Both skills have the same content.",
      different: "The two skills differ. Once hidden, Claude only sees the plugin’s copy.",
      who: "kcal changes one setting value. The skill files stay as they are.",
      action: "Hide my folder’s copy",
      keep: "The two skills have different content.",
    },
    handoffNote: "Uses your limit (runs only if there’s limit left)",
    handoffLabel: "Ask Claude to shorten it",
    long: {
      user: "Global",
      project: (folder) => `${folder} project`,
      title: (where, name, lines) =>
        `${where} ${name} is ${lines} lines, too long for Claude to follow fully`,
      short: (where, name, lines) => `${where} ${name} is ${lines} lines`,
      headline: (where, name, lines, limit) =>
        `${where} \`${name}\` is ${lines} lines. The official docs suggest under ${limit} lines per file.`,
      note: "Long files load more every session, and Claude follows them less well (official docs).",
      what: (limit) =>
        `Asks Claude to rewrite it under ${limit} lines by merging overlaps without dropping any rule. You see the rewrite first.`,
      mine: (name) =>
        `Your instruction file (${name}) changes. Before applying, you see the rewrite and what Claude merged or removed.`,
      who: "Claude (Opus 5.5) rewrites it; if you pick it, kcal keeps a backup and applies it. You can undo it here.",
      better: "Claude follows the instructions better, and less loads every session.",
    },
    rulesLabel: "Ask Claude about each rule",
    rules: {
      user: (count, chars) =>
        `${ns(count, "rule")} in \`~/.claude/rules\` (${chars} chars) load at the start of every session.`,
      project: (folder, count, chars) =>
        `${ns(count, "rule")} in this project (\`${folder}\`, ${chars} chars) load in every session here.`,
      title: (count) => `${ns(count, "rule")} that always load`,
      note: "Rules only needed for certain files or tasks still add to every session when they always load (official docs).",
      what: "Asks Claude where each rule belongs: load only for certain files, move to a skill loaded on demand, or keep. You see the suggestions first.",
      mine: "Only the rule files you pick change. Rule text isn’t touched; kcal adds front matter at the top or moves the file into a skill folder.",
      who: "Claude (Opus 5.5) suggests a change per rule; if you pick one, kcal keeps a backup and applies it. You can undo it here.",
      better: "Less loads every session, which saves your limit.",
    },
    savedAdvice: {
      "reasoning-effort": {
        title: "Thinking depth is saved as Max or Ultra",
        headline:
          "Review saved Codex thinking depth. The running session setting has not been checked.",
        what: "Use `/model` in Codex to choose a lower effort suitable for the task. Check the separate Plan mode setting too.",
        mine: "Your thinking-depth choice in config.toml changes. kcal does not edit the file.",
        who: "You make the choice directly in Codex.",
        loses: "Depth on the hardest problems may decrease.",
      },
      "instructions-size": {
        title: "Instruction files exceed the documented budget",
        headline:
          "Selected project instruction files are measured in raw UTF-8 bytes against the saved budget. A combined-only excess does not establish truncation.",
        what: "Review the individual and combined sizes below. If needed, ask Claude for a split that preserves project-specific requirements.",
        mine: "Only instruction files you choose after review change. kcal does not edit files.",
        who: "You review the draft and edit the files yourself.",
        loses: "Instructions may be lost, and moving them into skills can change when they apply.",
      },
      "duplicate-hooks": {
        title: "The same hook command is registered in two files",
        headline:
          "The same layer has matching Event, matcher and complete command handler values in config.toml and hooks.json. This does not establish two executions.",
        what: "Review intent and side effects in both files. If needed, ask Claude for a draft using one format. No commands are run or entries deleted automatically.",
        mine: "Only hook registrations you choose after review change. kcal does not edit files.",
        who: "You review the draft and edit the files yourself.",
        loses:
          "An intentional second execution or its different result may be lost. Savings are unknown.",
      },
      "tool-search-v3": {
        title: "MCP tool search is off for V3",
        headline:
          "Based on saved local defaults. Local V3 can find and load tool definitions when needed. The running session has not been checked.",
        what: 'Set `"toolSearch.enabled": true` in the file below yourself. Saved minPct and minTokens thresholds still apply.',
        mine: "One value in the displayed cli.json changes. kcal does not edit the file.",
        who: "You edit the JSON yourself.",
        loses:
          "Search and loading replace preloading every definition. Delay and savings are unknown.",
      },
      "tool-search-v2": {
        title: "MCP tool search has not been enabled for V2",
        headline:
          "Based on saved local defaults. Local V2 can use legacy tool_search above its thresholds.",
        what: 'Set `"toolSearch.enabled": true` in the file below yourself. Defaults are above 5% or 50000 tokens; saved thresholds take precedence.',
        mine: "One value in the displayed cli.json changes. kcal does not edit the file.",
        who: "You edit the JSON yourself.",
        loses:
          "Above the thresholds, definitions are no longer all preloaded. Below them there may be no change. Savings are unknown.",
      },
      "auto-compaction": {
        title: "Automatic compaction is off",
        headline:
          "Based on saved local defaults. Local V3 can use documented automatic compaction again.",
        what: 'Set `"chat.disableAutoCompaction": false` in the file below yourself. The threshold below (80% if unset) applies to sessions started or loaded next. Export the session before compaction if needed.',
        mine: "One value in the displayed cli.json changes. kcal does not edit the file.",
        who: "You edit the JSON yourself.",
        loses:
          "Older conversation and tool-call details are summarized. Compaction is one-way; the full previous history cannot be restored in the same session.",
      },
    },
    codexFast: {
      title: (multiplier) =>
        multiplier
          ? `Fast mode uses your limit ${multiplier}x as fast`
          : "Fast mode uses your limit faster",
      short: "Codex Fast mode is on",
      headline: (multiplier) =>
        multiplier
          ? `Codex is saved in Fast mode, so the same work uses ${multiplier}x your limit.`
          : "Codex is saved in Fast mode, so the same work uses more of your limit.",
      what: "Enter /fast once in Codex.",
      mine: "Responses go back to Standard speed. Codex saves the choice in its settings file, and kcal changes nothing.",
      who: "You do it in Codex. kcal doesn’t edit any file.",
      better: "The same work uses less of your limit.",
      action: "Go back to Standard",
      guide:
        "Enter `/fast` once more in Codex. It returns to Standard, and Codex saves that choice.",
      loses: "Generation speed.",
      losesAstra: "Generation speed. GPT-6.2 Astra is about 1.5x faster than Standard (docs).",
    },
    problem: {
      missing: "Claude didn’t answer for this rule",
      duplicate: "There are two answers for the same rule",
      choice: "The chosen option isn’t recognized",
      skillName: "The skill name isn’t lowercase letters, digits, or - within 64 characters",
      description: "The skill description isn’t one line or is too long",
      pathsCount: "The file list is empty or has more than 20 entries",
      pathText: "A file list value has the wrong shape",
      pathAbsolute: "The file list starts with / or ~",
    },
    rule: {
      referenced: (count) =>
        `${count === "1" ? "1 other rule links" : `${count} other rules link`} to this file. Those links aren’t updated.`,
      tooLong: (limit) =>
        `The body is over ${limit} characters, so loading it only when needed would cut the end. kcal won’t change it.`,
      hasFrontMatter: "It already has front matter, so the line goes inside it.",
      frontMatterSkill: "Rules with front matter aren’t moved yet.",
      skillExists: "A skill with the same name already exists, so it isn’t moved.",
      title: (name, chars) => `\`${name}\` · ${chars} chars`,
      paths: (paths) => `Load only for these files: ${paths}`,
      pathsLoses:
        "The rule doesn’t load until one of those files is opened. It drops out when the conversation is compacted and comes back when the file is opened again.",
      skill: (name, description) => `Move to the \`${name}\` skill: ${description}`,
      skillLoses: (name) =>
        `It loads only when Claude finds it relevant or you call /${name}. Only a one-line description always loads.`,
      keep: "Keep as is",
      unusable: (problem) => `${UNUSABLE} (${problem})`,
    },
    rulesPreview: {
      title: "Claude’s suggestion for each rule",
      apply: "Apply this",
      done: "Done. To undo, press Undo on the fixed line at the top of Optimize.",
      note: "Only the rules you pick change. A backup is made next to the original first.",
      empty: "No rules left on this card.",
      close: "Back to list",
    },
    unknownKeys: (count) => `${UNUSABLE} (it answered for ${ns(count, "unknown rule")})`,
    gateUnknown: "Your limit isn’t known yet.",
    gateLow: (min) => `Less than ${min}% of your limit is left.`,
    remainingUnknown: "Limit left now: unknown",
    remaining: (percent) => `Limit left now: ${percent}%`,
    progress: {
      sending: "Sending the instructions",
      sent: "Instructions sent",
      thinking: "Thinking",
      thought: "Done thinking",
      writing: "Rewriting",
      writingRules: "Writing a suggestion for each rule",
      chars: (done, total) => `${done} characters (original ${total})`,
      nth: (total, done) => `${done} of ${total}`,
      seconds: (secs) => `${secs} s`,
      minutesSeconds: (minutes, secs) => `${minutes} min ${secs} s`,
      elapsed: (elapsed, minutes) => `${elapsed} elapsed · can take up to ${n(minutes, "minute")}`,
    },
    handoffError: {
      busy: "Waiting for the earlier request to Claude to finish.",
      limitUnknown: `Your limit isn’t known yet.${UNCHANGED}`,
      limitTooLow: (min, now) =>
        `Less than ${min}% of your limit is left (now ${now}%).${UNCHANGED}`,
      cliMissing: `Claude Code wasn’t found on this computer.${UNCHANGED}`,
      opusUnavailable: `This account can’t use Opus 5.5, so Claude can’t be asked.${UNCHANGED}`,
      timeout: (minutes) => `Claude didn’t finish within ${n(minutes, "minute")}.${UNCHANGED}`,
      failed: (reason) => `Couldn’t ask Claude (${reason}).${UNCHANGED}`,
      internal: "Something went wrong inside kcal.",
    },
    handoffPreview: {
      title: "Claude’s rewrite",
      removedTitle: "What Claude merged or removed",
      missingTitle: "Missing imports",
      missingNote:
        "The rewrite drops these import lines. If you apply it, those files no longer load with it.",
      cannotApply:
        "The rewrite is empty, longer than the original, or the same, so kcal won’t apply it.",
      note: "Nothing changes until you confirm. A backup is made next to the original first.",
      confirm: "Confirm and change",
    },
    lines: (before, after) => `${before} lines → ${after} lines`,
    thinkingOnForced: "Thinking on (can’t turn off)",
    thinkingOff: "Thinking off",
    ignored: "Ignored",
    applies: "Applies",
    verified: "Last verified against Claude Code 2.1.319",
    verifiedCodex: "Verified against the Codex docs on 2026-11-21",
    keepLabel: "Keep as is",
    keepNote:
      "Hides this card. Your settings stay the same, and kcal tells you again if things change.",
    empty: "Nothing to fix right now.",
    notChecked: (name, cli) =>
      `Nothing was checked: kcal didn’t find ${name} on this computer. Run ${cli} once and sign in, then press Refresh.`,
    claudeSetup: "Not installed yet? https://code.claude.com/docs/en/setup",
    showHidden: "Show",
    hideHidden: "Hide",
    hiddenNote: "You chose to keep these as they are. Your settings are unchanged.",
    restore: "Bring back",
    noChecks: (label) =>
      `No optimization checks for ${label} yet. Only Claude Code and Codex are checked so far.`,
    alert: (count) => `${count} to check`,
    hidden: (count) => ns(count, "hidden card"),
  },
  settings: {
    trayIcon: "Menu bar icon",
    trayIconOptions: { bars: "Bars", percent: "Remaining %", icon: "Icon only" },
    configDirs: {
      title: "Agent folders",
      claude: "Claude Code (CLAUDE_CONFIG_DIR)",
      codex: "Codex (CODEX_HOME)",
      hint: "Apps opened from Finder don't get your terminal's environment variables. If you moved these folders, enter them here. Empty means the environment variable, then the default location.",
    },
    trayIconHint: "Shows the agent with the least left.",
    autostart: "Start at login",
    autostartPathHint: "Path saved; moving the app breaks autostart.",
    statusCommand: "Status command for agents",
    statusCommandHint:
      "When on, agents can read the current limits from a shell with the command below. The values are saved to a file each time the limits are checked.",
    statusCommandCopy: "Copy command",
    title: "Settings",
    agents: "Agents to show",
    minOne: "Keep at least one on.",
    window: {
      searchPlaceholder: "Search settings",
      searchLabel: "Search settings",
      noMatch: "No matching settings",
      navLabel: "Settings categories",
      openDashboard: "Open dashboard",
      moreInfo: "Details",
      immediate: "Changes apply right away.",
      needsSave: "Press Save below to apply.",
      pages: {
        general: { name: "General", summary: "Language and how kcal starts." },
        menubar: { name: "Menu bar", summary: "What the menu bar shows." },
        agents: { name: "Agents", summary: "Which agents to show, and their folders." },
        command: {
          name: "Agent command",
          summary: "Turn the command agents use to read limits on or off.",
        },
        update: { name: "Updates", summary: "How new versions are fetched." },
        tuning: { name: "Tuning", summary: "Fine settings such as intervals and timeouts." },
      },
      languageDesc: "Auto follows the system language",
      autostartDesc: "Shows kcal in the menu bar when you log in",
      agentsNote: "Agents that are off aren’t checked and leave the tabs and menu bar.",
      configDirDesc: "Only if not in the default place. Empty uses the default",
      statusCommandDesc: "Lets agents read the current limits from a shell",
      versionDesc: "Check for a new version now",
      menubar: {
        preview: "Preview (current values)",
        light: "Light menu bar",
        dark: "Dark menu bar",
        choose: "Menu bar icon",
        chooseDesc: "Pick a card; it changes right away",
        modes: {
          bars: { name: "Bars", desc: "Limit left per agent" },
          percent: { name: "Remaining %", desc: "The one with the least left" },
          icon: { name: "Icon only", desc: "The flame, no values" },
        },
        order: "Bar order",
        orderDesc: "Agents that are on are drawn top to bottom in this order",
        orderNote: "Agents that are off leave the bars (Agents page).",
        left: (percent: string) => `${percent}% left`,
        noValue: "No value",
        noUsage: "No values read yet, so only the flame shows.",
      },
    },
  },
  tuning: {
    units: {
      hours: "h",
      minutes: "min",
      seconds: "s",
      kib: "KiB",
      mib: "MiB",
      count: "",
      days: "days",
      percent: "%",
      bytes: "bytes",
      ratio: "",
      times: "",
      tokens: "tokens",
      points: "%",
      credits: "credits",
    },
    unitGap: " ",
    sections: {
      limits: "Limit checks",
      cache: "Cache",
      timeouts: "Timeouts",
      scan: "Search range",
      estimate: "Estimates",
      pattern: "Session patterns",
      display: "Display",
    },
    fields: {
      apiIntervalSecs: {
        label: "Claude/Codex check interval",
        hint: "how often the usage API is read",
      },
      kiroIntervalSecs: {
        label: "Kiro check interval",
        hint: "how often kiro-cli is read for credits",
      },
      antigravityIntervalSecs: {
        label: "Antigravity check interval",
        hint: "how often agy is read for limits",
      },
      refreshMinGapSecs: {
        label: "Minimum refresh gap",
        hint: "waits this long even if pressed again",
      },
      maxBackoffSecs: {
        label: "Max gap after rate limiting",
        hint: "upper bound after rate-limit replies",
      },
      ratesTtlSecs: {
        label: "Recalculate tokens per 1%",
        hint: "after this, tokens per 1% are recalculated",
      },
      contextTtlSecs: {
        label: "Remeasure startup context",
        hint: "after this, startup context is measured again",
      },
      metricsTtlSecs: {
        label: "Recalculate requests and cache hits",
        hint: "after this, the metrics are recalculated",
      },
      httpTimeoutSecs: {
        label: "Usage API and MCP health",
        hint: "no reply within this counts as a failure",
      },
      keychainTimeoutSecs: { label: "Keychain", hint: "macOS only" },
      kiroTimeoutSecs: { label: "kiro-cli", hint: "kiro-cli must answer within this" },
      antigravityTimeoutSecs: { label: "agy", hint: "agy must answer within this" },
      antigravityDbTimeoutSecs: {
        label: "Antigravity history read",
        hint: "the history must be read within this",
      },
      claudeHandoffTimeoutSecs: {
        label: "Asking Claude",
        hint: "stops after this; files unchanged",
      },
      claudeHandoffMinRemaining: {
        label: "Limit left needed to ask Claude",
        hint: "below this or unknown, the button is off",
      },
      codexSessionsToSearch: { label: "Codex sessions", hint: "recent Codex sessions to search" },
      kiroSessionsToSearch: { label: "Kiro sessions", hint: "recent Kiro sessions to search" },
      shapeSessionsToSearch: {
        label: "Claude request-shape sessions",
        hint: "recent sessions checked for request shape",
      },
      codexRolloutsChecked: {
        label: "Codex limit log files",
        hint: "files opened to find the limits",
      },
      claudeLogTailBytes: {
        label: "Read from the end of Claude logs",
        hint: "only this much is read from the log end",
      },
      breakdownDays: {
        label: "Usage pattern period",
        hint: "recent days gathered for usage patterns",
      },
      loginWarnDays: {
        label: "Warn before login ends",
        hint: "before Claude login ends; 0 turns it off",
      },
      barDays: { label: "Bar chart period", hint: "for Kiro, the number of daily bars" },
      claudeLogFiles: {
        label: "Claude conversation log files",
        hint: "recent files read to count usage",
      },
      compareDays: { label: "Change effect period", hint: "before and after each" },
      checkModelDays: {
        label: "Recent logs used by checks (days)",
        hint: "recent days of logs used by checks",
      },
      diagnoseRecentFolders: {
        label: "Recent work folders to diagnose",
        hint: "recent folders Diagnose looks at",
      },
      diagnoseUsageDays: {
        label: "Usage period for Diagnose",
        hint: "unused in this period = suggested to turn off",
      },
      diagnoseUsageFiles: {
        label: "Claude log files Diagnose opens",
        hint: "most log files Diagnose opens",
      },
      diagnoseMinSessions: {
        label: "Sessions needed to suggest turning off",
        hint: "fewer than this, kcal can’t tell if you use it",
      },
      sessionIdleHours: {
        label: "Session idle threshold",
        hint: "Only sessions idle longer than this can be stopped",
      },
      sessionChildCpuPercent: {
        label: "Child process CPU threshold",
        hint: "Sessions at or above this are protected",
      },
      updateCheckHours: { label: "Check for updates every", hint: "Also checks once at launch" },
      updateDownloadTimeoutSecs: {
        label: "Update download limit",
        hint: "past this, the download stops and reports",
      },
      scopeMinUses: {
        label: "Uses needed to suggest a project-only scope",
        hint: "fewer than this, kcal can’t tell if you use it often",
      },
      diagnoseUsageMaxMib: {
        label: "Log size Diagnose reads",
        hint: "older logs past this are skipped",
      },
      bytesPerToken: {
        label: "Bytes (characters) per token",
        hint: "ratio for estimating tokens from text",
      },
      lowPercent: {
        label: "Warn when % left is below",
        hint: "at or below this, the warning color shows",
      },
      recentBars: {
        label: "5-hour windows in the bar chart",
        hint: "5-hour windows drawn in the bar chart",
      },
      topSessions: { label: "Heaviest sessions shown", hint: "heaviest sessions listed" },
      checkAlertMin: {
        label: "Cards needed for a check alert",
        hint: "this many cards turns on the menu dot",
      },
      dailyGoalPercent: { label: "Daily share (Claude/Codex)", hint: "of the weekly limit" },
      kiroDailyCredits: { label: "Kiro daily share", hint: "0 = monthly limit ÷ days in month" },
      antigravityDailyRequests: {
        label: "Antigravity daily share",
        hint: "Requests (steps) per day. The ring fills at this count",
      },
      marathonRequests: { label: "Long session", hint: "requests" },
      largeContextTokens: { label: "Large context", hint: "input per request" },
      "advanced.goodR2": {
        label: "Fit needed to show one number",
        hint: "R²; at least the range setting",
      },
      "advanced.rangeR2": {
        label: "Fit needed to show a range",
        hint: "at or above this, a range is shown",
      },
      "advanced.resetTolSecs": {
        label: "Allowed reset-time difference",
        hint: "within this, resets count as one window",
      },
      "advanced.holdoutTrain": {
        label: "Share of data used to fit",
        hint: "used to fit; the rest is kept to check",
      },
      "advanced.minSamplesPerVar": {
        label: "Min 5-hour windows of data per factor",
        hint: "fewest windows needed per factor",
      },
      "advanced.claudeRateDays": {
        label: "Recent days used for the rate",
        hint: "recent days used for the Claude rate",
      },
      "advanced.cacheMissRatio": {
        label: "Cache miss threshold",
        hint: "above this share counts as a cache miss",
      },
    },
    defaultValue: (value) => `default ${value}`,
    number: "Enter a number.",
    integer: "Enter a whole number.",
    range: (range) => `Must be within ${range}.`,
    formInvalid: "Some values are out of range, so nothing was saved.",
    rejected: "Save was rejected.",
    title: "Tuning (defaults are fine)",
    advanced: "Advanced: rules for tokens per 1% of the limit",
    advancedNote: "Changing these changes what \u201cestimated\u201d means.",
    reset: "Reset to defaults",
    saving: "Saving…",
    save: "Save",
  },
  sessions: {
    title: "Sessions",
    waiting: "Waiting for input",
    busy: "Busy",
    idle: "Idle",
    unknown: "Unknown status",
    empty: "No running sessions.",
    refresh: "Refresh sessions",
    stop: (hours: number, count: number) => `Stop ${count} idle over ${hours}h`,
    confirm: "Stop these sessions?",
    cancel: "Cancel",
    confirmStop: "Confirm and stop",
    loss: "Unsent input will be lost. Continue the conversation with claude --resume. This cannot be undone.",
    result: (count: number, skipped: number) => `${count} stopped · ${skipped} skipped`,
    protectedFolders: "Protected session folders",
    protectedHint: "One absolute path per line. Subfolders are protected too.",
  },
  dashboard: {
    agentPicker: "Choose agent",
    allAgents: "All",
    title: "kcal Dashboard",
    usage: "Usage",
    emptyGuide: "Use Claude Code, Codex, or Kiro once, then press Refresh and this fills in.",
  },
};
