//! 트레이 아이콘 이미지: 에이전트마다 가로 막대 1개(남은 %). 순수 함수만 둔다(docs/decisions/0012).

use crate::usage::Agent;

/// 이미지 모양. 사용자가 조절하는 값이 아니라 플랫폼 크기에 맞춘 상수다(0012).
pub struct Spec {
    pub width: u32,
    pub height: u32,
    pub bar_height: u32,
    pub gap: u32,
    pub margin_x: u32,
    /// true: 검정 + alpha만 그린다(macOS template). false: 에이전트 색 + 회색 트랙.
    pub template: bool,
}

/// macOS: 높이 36px = 18pt(tray-icon이 높이를 18pt로 맞춘다), 가로는 비율대로 24pt.
#[cfg(target_os = "macos")]
pub const SPEC: Spec = Spec {
    width: 48,
    height: 36,
    bar_height: 8,
    gap: 4,
    margin_x: 2,
    template: true,
};

/// Windows/기타: 정사각 32px. 셸이 16px(100%) 또는 32px(200%)로 줄여 쓴다.
#[cfg(not(target_os = "macos"))]
pub const SPEC: Spec = Spec {
    width: 32,
    height: 32,
    bar_height: 7,
    gap: 3,
    margin_x: 2,
    template: false,
};

/// template 트랙의 alpha(채움은 255).
const TEMPLATE_TRACK_ALPHA: u8 = 90;
/// 색 모드의 트랙. 밝은·어두운 작업표시줄 모두에서 보이는 중간 회색.
const TRACK_RGB: [u8; 3] = [128, 128, 128];

/// 에이전트 브랜드색(sRGB). `src/index.css`의 다크 모드 `--agent-*` oklch(0011)를 옮겼다.
/// 다크 값을 쓰는 이유: 작업표시줄은 대체로 어둡고, 밝은 바탕에서도 보이는 밝기다.
/// claude oklch(0.72 0.13 40), codex oklch(0.76 0.15 160), kiro oklch(0.72 0.16 295), antigravity oklch(0.72 0.14 255).
pub fn agent_rgb(agent: Agent) -> [u8; 3] {
    match agent {
        Agent::Claude => [233, 134, 100],
        Agent::Codex => [65, 206, 144],
        Agent::Kiro => [173, 141, 253],
        Agent::Antigravity => [101, 167, 250],
    }
}

/// 남은 %(0~100으로 자른다)를 막대 폭 픽셀로. 반올림한다. 같은 값이면 같은 이미지다.
fn fill_px(percent: f64, track_width: u32) -> u32 {
    (percent.clamp(0.0, 100.0) * track_width as f64 / 100.0).round() as u32
}

fn track_width(spec: &Spec) -> u32 {
    spec.width.saturating_sub(2 * spec.margin_x)
}

/// 막대마다 채움 픽셀 수(값 모름은 `None`). 이미지가 같은지 비교하는 열쇠다.
pub fn quantize(fills: &[Option<f64>], spec: &Spec) -> Vec<Option<u32>> {
    let track = track_width(spec);
    fills.iter().map(|f| f.map(|p| fill_px(p, track))).collect()
}

/// RGBA 이미지 `(픽셀, 가로, 세로)`. 막대는 위에서 아래로 쌓고 세로 가운데에 놓는다.
/// `colors`는 막대별 채움 색이고, template이면 쓰지 않는다. `fills`와 길이가 같아야 한다.
pub fn render(fills: &[Option<f64>], colors: &[[u8; 3]], spec: &Spec) -> (Vec<u8>, u32, u32) {
    let (w, h) = (spec.width, spec.height);
    let mut rgba = vec![0u8; (w * h * 4) as usize];
    let n = fills.len() as u32;
    let gaps = n.saturating_sub(1) * spec.gap;
    // 막대가 많아 높이를 넘으면 두께만 줄여 다 넣는다(간격은 그대로, 최소 1px).
    let bar_height = spec
        .bar_height
        .min(h.saturating_sub(gaps) / n.max(1))
        .max(1);
    let stack = (n * bar_height + gaps).min(h);
    let top = (h - stack) / 2;
    let track = track_width(spec);
    for (i, px) in quantize(fills, spec).into_iter().enumerate() {
        let y0 = top + i as u32 * (bar_height + spec.gap);
        let (fill, track_px) = if spec.template {
            ([0, 0, 0, 255], [0, 0, 0, TEMPLATE_TRACK_ALPHA])
        } else {
            let c = colors.get(i).copied().unwrap_or(TRACK_RGB);
            (
                [c[0], c[1], c[2], 255],
                [TRACK_RGB[0], TRACK_RGB[1], TRACK_RGB[2], 255],
            )
        };
        for y in y0..(y0 + bar_height).min(h) {
            for x in 0..track {
                let color = if x < px.unwrap_or(0) { fill } else { track_px };
                let at = ((y * w + spec.margin_x + x) * 4) as usize;
                rgba[at..at + 4].copy_from_slice(&color);
            }
        }
    }
    (rgba, w, h)
}

/// 3×5 픽셀 글꼴. 32px 안에서 100도 세 자리 그대로 그린다.
#[cfg(any(not(target_os = "macos"), test))]
const DIGITS: [[u8; 5]; 10] = [
    [0b111, 0b101, 0b101, 0b101, 0b111],
    [0b010, 0b110, 0b010, 0b010, 0b111],
    [0b111, 0b001, 0b111, 0b100, 0b111],
    [0b111, 0b001, 0b111, 0b001, 0b111],
    [0b101, 0b101, 0b111, 0b001, 0b001],
    [0b111, 0b100, 0b111, 0b001, 0b111],
    [0b111, 0b100, 0b111, 0b101, 0b111],
    [0b111, 0b001, 0b001, 0b001, 0b001],
    [0b111, 0b101, 0b111, 0b101, 0b111],
    [0b111, 0b101, 0b111, 0b001, 0b111],
];

/// 밝은 숫자 RGBA. 글꼴 한 칸 2×4px, 자간 2px. 세 자리 폭은 22px.
#[cfg(any(not(target_os = "macos"), test))]
pub fn render_number(number: u8) -> (Vec<u8>, u32, u32) {
    const SIZE: usize = 32;
    const GLYPH_WIDTH: usize = 3;
    const SCALE_X: usize = 2;
    const SCALE_Y: usize = 4;
    const ADVANCE: usize = (GLYPH_WIDTH + 1) * SCALE_X;
    let text = number.min(100).to_string();
    let width = text.len() * ADVANCE - SCALE_X;
    let left = (SIZE - width) / 2;
    let top = (SIZE - DIGITS[0].len() * SCALE_Y) / 2;
    let mut rgba = vec![0; SIZE * SIZE * 4];
    for (i, digit) in text.bytes().enumerate() {
        for (row, bits) in DIGITS[(digit - b'0') as usize].iter().enumerate() {
            for col in 0..GLYPH_WIDTH {
                if bits & (1 << (GLYPH_WIDTH - 1 - col)) == 0 {
                    continue;
                }
                for y in top + row * SCALE_Y..top + (row + 1) * SCALE_Y {
                    for x in
                        left + i * ADVANCE + col * SCALE_X..left + i * ADVANCE + (col + 1) * SCALE_X
                    {
                        let at = (y * SIZE + x) * 4;
                        rgba[at..at + 4].copy_from_slice(&[255; 4]);
                    }
                }
            }
        }
    }
    (rgba, SIZE as u32, SIZE as u32)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn number_renderer_draws_0_7_42_and_100_as_distinct_bright_digits() {
        let images: Vec<_> = [0, 7, 42, 100].into_iter().map(render_number).collect();
        for (rgba, width, height) in &images {
            assert_eq!((*width, *height), (32, 32));
            assert_eq!(rgba.len(), 32 * 32 * 4);
            assert!(rgba.as_chunks::<4>().0.contains(&[255; 4]));
            assert!(
                rgba.as_chunks::<4>()
                    .0
                    .iter()
                    .all(|p| *p == [255; 4] || *p == [0; 4])
            );
        }
        for (i, image) in images.iter().enumerate() {
            for other in &images[i + 1..] {
                assert_ne!(image, other);
            }
        }
        // 100은 99로 줄이지 않고 1과 0 두 개를 모두 그린다.
        assert_ne!(render_number(100), render_number(99));
        let rgba = &images[3].0;
        for (left, right) in [(5, 11), (13, 19), (21, 27)] {
            assert!((6..26).any(|y| (left..right).any(|x| rgba[(y * 32 + x) * 4 + 3] == 255)));
        }
    }

    /// 10x7 이미지, 막대 높이 1, 간격 1, 좌우 여백 1(트랙 8px).
    const SMALL: Spec = Spec {
        width: 10,
        height: 7,
        bar_height: 1,
        gap: 1,
        margin_x: 1,
        template: true,
    };

    /// 채움 '#', 트랙 '.', 투명 ' '.
    fn ascii(image: &(Vec<u8>, u32, u32)) -> String {
        let (rgba, w, _) = image;
        rgba.chunks(4 * *w as usize)
            .map(|row| {
                row.chunks(4)
                    .map(|p| match p[3] {
                        0 => ' ',
                        TEMPLATE_TRACK_ALPHA => '.',
                        _ => '#',
                    })
                    .collect::<String>()
            })
            .collect::<Vec<_>>()
            .join("\n")
    }

    fn draw(fills: &[Option<f64>]) -> String {
        ascii(&render(fills, &[[0; 3]; 3], &SMALL))
    }

    #[test]
    fn draws_three_bars_at_100_50_and_0_percent() {
        let expected = [
            "          ",
            " ######## ",
            "          ",
            " ####.... ",
            "          ",
            " ........ ",
            "          ",
        ]
        .join("\n");
        assert_eq!(draw(&[Some(100.0), Some(50.0), Some(0.0)]), expected);
    }

    #[test]
    fn draws_only_the_track_for_unknown_values() {
        let expected = [
            "          ",
            " ######## ",
            "          ",
            " ........ ",
            "          ",
            " ##...... ",
            "          ",
        ]
        .join("\n");
        assert_eq!(draw(&[Some(100.0), None, Some(25.0)]), expected);
    }

    /// 켠 에이전트 4개(Antigravity 포함)도 막대 4개가 같은 두께로 다 보여야 한다(2026-12-12: macOS는 4번째가 0줄이었다).
    #[test]
    fn draws_all_four_bars_with_equal_thickness_on_this_platform() {
        let (rgba, w, h) = render(&[Some(100.0); 4], &[[255, 0, 0]; 4], &SPEC);
        let mut runs: Vec<u32> = Vec::new();
        let mut was_filled = false;
        for y in 0..h {
            let row = &rgba[(y * w * 4) as usize..((y + 1) * w * 4) as usize];
            let is_filled = row.chunks(4).any(|p| p[3] == 255);
            match (is_filled, was_filled) {
                (true, false) => runs.push(1),
                (true, true) => *runs.last_mut().unwrap() += 1,
                _ => {}
            }
            was_filled = is_filled;
        }
        assert_eq!(runs.len(), 4, "막대 줄 묶음: {runs:?}");
        assert!(
            runs.iter().all(|&r| r == runs[0] && r >= 2),
            "두께: {runs:?}"
        );
    }

    #[test]
    fn centers_a_single_bar_vertically() {
        let expected = [
            "          ",
            "          ",
            "          ",
            " ###..... ",
            "          ",
            "          ",
            "          ",
        ]
        .join("\n");
        assert_eq!(draw(&[Some(37.5)]), expected);
    }

    #[test]
    fn clamps_values_outside_0_to_100() {
        assert_eq!(
            quantize(&[Some(-5.0), Some(130.0)], &SMALL),
            [Some(0), Some(8)]
        );
    }

    #[test]
    fn rounds_fill_to_the_nearest_pixel() {
        // 8px 트랙에서 1px = 12.5%. 6.25%가 경계(0.5px)로 올림된다.
        let px = |p| quantize(&[Some(p)], &SMALL)[0];
        assert_eq!(px(6.2), Some(0));
        assert_eq!(px(6.25), Some(1));
        assert_eq!(px(18.7), Some(1));
        assert_eq!(px(18.75), Some(2));
    }

    #[test]
    fn paints_agent_color_and_gray_track_when_not_template() {
        let spec = Spec {
            template: false,
            ..SMALL
        };
        let colors = [agent_rgb(Agent::Claude)];
        let (rgba, w, _) = render(&[Some(50.0)], &colors, &spec);
        let at = |x: u32| {
            let i = ((3 * w + x) * 4) as usize; // 막대는 3번째 줄
            rgba[i..i + 4].to_vec()
        };
        assert_eq!(at(1), [233, 134, 100, 255]);
        assert_eq!(at(8), [128, 128, 128, 255]);
        assert_eq!(at(0), [0, 0, 0, 0]);
    }

    /// 실제 크기 확인용. `cargo test -- --ignored print_real_size --nocapture`
    #[test]
    #[ignore]
    fn print_real_size() {
        let fills = [Some(100.0), Some(62.0), None];
        let image = render(&fills, &[[0; 3]; 3], &super::SPEC);
        let (rgba, w, h) = &image;
        println!("spec {w}x{h}, template={}", super::SPEC.template);
        let line = |row: &[u8]| {
            row.chunks(4)
                .map(|p| match p[3] {
                    0 => ' ',
                    255 => '#',
                    _ => '.',
                })
                .collect::<String>()
        };
        for row in rgba.chunks(4 * *w as usize) {
            println!("|{}|", line(row));
        }
    }
}
