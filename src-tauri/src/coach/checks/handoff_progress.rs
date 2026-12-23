//! 맡긴 동안의 진행(0040): stream-json 줄 → `handoff-progress` 이벤트(단계·실제로 쓴 양). 판정에는 관여하지 않는다.
//! TS 짝은 `src/lib/ipc-checks.ts` `HandoffProgress`·`HandoffPhase`.

use std::time::{Duration, Instant};

use serde::Serialize;
use serde_json::Value;

/// 화면에 보내는 진행 이벤트. TS 짝은 `ipc-checks.ts` `HandoffProgress`.
pub const PROGRESS_EVENT: &str = "handoff-progress";
/// 쓴 양만 바뀐 이벤트의 최소 간격(단계가 바뀌면 바로 보낸다).
pub(super) const PROGRESS_INTERVAL: Duration = Duration::from_millis(500);

/// 순서가 곧 진행 순서다. 뒤로 가지 않는다.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Phase {
    Sending,
    Thinking,
    Writing,
}

/// 안내문 내용·경로는 넣지 않는다(`id`는 화면이 이미 아는 카드 id).
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Progress {
    pub id: String,
    pub phase: Phase,
    pub done: usize,
    pub total: usize,
}

/// `done`에 무엇을 세는가.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Count {
    /// 답의 `text` 값 글자 수(이스케이프 하나는 한 글자).
    Text,
    /// 답에 나온 규칙 수(규칙 객체의 `key` 이름).
    Rules,
}

#[derive(Clone, Copy, Debug, Default)]
enum Escape {
    #[default]
    None,
    Backslash,
    /// `\u` 뒤 남은 16진수 자리와 지금까지의 값.
    Unicode(u8, u32),
}

/// 조각으로 오는 JSON을 한 글자씩 읽는다(조각은 이스케이프 중간에서도 끊긴다).
#[derive(Debug, Default)]
struct Scanner {
    /// 열린 것마다 객체인가.
    stack: Vec<bool>,
    expects_name: bool,
    /// 따옴표 안이면 그것이 이름인가 값인가(`true` = 이름).
    string: Option<bool>,
    escape: Escape,
    name: String,
    text_chars: usize,
    rules: usize,
}

impl Scanner {
    fn push(&mut self, c: char) {
        let Some(is_name) = self.string else {
            self.punctuate(c);
            return;
        };
        match self.escape {
            Escape::Backslash if c == 'u' => self.escape = Escape::Unicode(4, 0),
            Escape::Backslash => {
                self.escape = Escape::None;
                self.letter(is_name, c);
            }
            Escape::Unicode(left, value) => {
                let value = value * 16 + c.to_digit(16).unwrap_or(0);
                if left > 1 {
                    self.escape = Escape::Unicode(left - 1, value);
                    return;
                }
                self.escape = Escape::None;
                // 서로게이트 앞쪽은 뒤쪽과 합쳐 한 글자다.
                if !(0xD800..0xDC00).contains(&value) {
                    self.letter(is_name, c);
                }
            }
            Escape::None if c == '\\' => self.escape = Escape::Backslash,
            Escape::None if c == '"' => {
                self.string = None;
                // 답 → `rules` 배열 → 규칙 객체.
                if is_name && self.stack.len() == 3 && self.name == "key" {
                    self.rules += 1;
                }
            }
            Escape::None => self.letter(is_name, c),
        }
    }

    fn letter(&mut self, is_name: bool, c: char) {
        if is_name {
            self.name.push(c);
        } else if self.stack.len() == 1 && self.name == "text" {
            self.text_chars += 1;
        }
    }

    fn punctuate(&mut self, c: char) {
        match c {
            '"' => {
                if self.expects_name {
                    self.name.clear();
                }
                self.string = Some(self.expects_name);
            }
            '{' | '[' => {
                self.stack.push(c == '{');
                self.expects_name = c == '{';
            }
            '}' | ']' => {
                self.stack.pop();
                self.expects_name = false;
            }
            ',' => self.expects_name = self.stack.last() == Some(&true),
            ':' => self.expects_name = false,
            _ => {}
        }
    }
}

/// stream-json 줄을 진행 이벤트로 바꾼다. 모르는 줄·깨진 줄은 무시한다.
pub(super) struct Tracker {
    count: Count,
    now: Progress,
    sent: (Phase, usize),
    sent_at: Instant,
    /// 지금 받고 있는 `StructuredOutput` 블록의 번호와 읽기 상태.
    block: Option<(u64, Scanner)>,
}

impl Tracker {
    /// 첫 이벤트(`sending`)를 함께 돌려준다.
    pub fn new(id: &str, count: Count, total: usize, at: Instant) -> (Self, Progress) {
        let now = Progress {
            id: id.to_owned(),
            phase: Phase::Sending,
            done: 0,
            total,
        };
        let tracker = Self {
            count,
            now: now.clone(),
            sent: (now.phase, now.done),
            sent_at: at,
            block: None,
        };
        (tracker, now)
    }

    /// 보낼 이벤트가 있으면 돌려준다.
    pub fn line(&mut self, line: &[u8], at: Instant) -> Option<Progress> {
        let json: Value = serde_json::from_slice(line).ok()?;
        if json.get("type")?.as_str()? != "stream_event" {
            return None;
        }
        self.event(json.get("event")?);
        let next = (self.now.phase, self.now.done);
        let is_due = next.0 != self.sent.0
            || (next.1 != self.sent.1 && at.duration_since(self.sent_at) >= PROGRESS_INTERVAL);
        if !is_due {
            return None;
        }
        self.sent = next;
        self.sent_at = at;
        Some(self.now.clone())
    }

    fn event(&mut self, event: &Value) -> Option<()> {
        let index = event.get("index").and_then(Value::as_u64);
        match event.get("type")?.as_str()? {
            "message_start" => {
                self.block = None;
                self.now.phase = self.now.phase.max(Phase::Thinking);
            }
            "content_block_start" => {
                let block = event.get("content_block")?;
                if block.get("type")?.as_str()? == "tool_use"
                    && block.get("name")?.as_str()? == "StructuredOutput"
                {
                    self.block = Some((index?, Scanner::default()));
                    self.now.phase = Phase::Writing;
                }
            }
            "content_block_delta" => {
                let part = event.get("delta")?.get("partial_json")?.as_str()?;
                let (_, scanner) = self.block.as_mut().filter(|(i, _)| Some(*i) == index)?;
                part.chars().for_each(|c| scanner.push(c));
                let count = match self.count {
                    Count::Text => scanner.text_chars,
                    Count::Rules => scanner.rules.min(self.now.total),
                };
                // 모델이 다시 써도 줄지 않는다.
                self.now.done = self.now.done.max(count);
            }
            "content_block_stop" if self.block.as_ref().is_some_and(|(i, _)| Some(*i) == index) => {
                self.block = None;
            }
            _ => {}
        }
        Some(())
    }
}

/// 진행 이벤트를 받는 곳(command에서는 `AppHandle::emit`, 테스트에서는 목록).
pub type OnProgress<'a> = &'a mut (dyn FnMut(Progress) + Send);

/// 실행 하나의 진행 표시. `id`·`count`·`total`은 맡기는 쪽이 정한다.
pub struct Watch<'a> {
    pub id: &'a str,
    pub count: Count,
    pub total: usize,
    pub on_progress: OnProgress<'a>,
}
