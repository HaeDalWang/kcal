// A macOS-style arrow for recordings (demo.html tour, settings.html?demo=1). Preview-only DOM; page
// pointer events ignore it. The recording script calls `window.demoCursor.to(x, y)` (CSS transition),
// waits, then clicks. Not part of the app bundle.
export function installCursor() {
  const style = document.createElement("style");
  style.textContent =
    "#demo-cursor{position:fixed;left:0;top:0;z-index:10000;pointer-events:none;transition:transform .45s cubic-bezier(.45,.05,.25,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))}" +
    "#demo-cursor svg{display:block;transform-origin:2px 2px;transition:transform .08s}" +
    "#demo-cursor.is-down svg{transform:scale(.85)}";
  document.head.append(style);
  const arrow = document.createElement("div");
  arrow.id = "demo-cursor";
  arrow.innerHTML =
    '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 1.5v22.2l5.6-5.2 3.6 8.2 3.6-1.6-3.6-8h8z" fill="#000" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  document.body.append(arrow);
  const move = (x: number, y: number) => {
    arrow.style.transform = `translate(${x}px, ${y}px)`;
  };
  move(560, 430);
  Object.assign(window, { demoCursor: { to: move } });
  document.addEventListener("pointerdown", () => arrow.classList.add("is-down"), true);
  document.addEventListener("pointerup", () => arrow.classList.remove("is-down"), true);
}
