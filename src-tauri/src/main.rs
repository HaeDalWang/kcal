// release에서 Windows 콘솔 창이 추가로 뜨지 않게 한다. 지우지 않는다.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // `kcal status`는 GUI 없이 출력만 하고 끝낸다. Tauri builder보다 먼저 처리해야 한다(0036).
    if let Some(code) = kcal_lib::status_cmd::run_from_args(std::env::args_os().skip(1)) {
        std::process::exit(code);
    }
    kcal_lib::run();
}
