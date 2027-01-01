// Apply the saved choice before the first paint, including inside Android WebView.
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const native = window.DeviceTheme;
  const valid = value => ["System", "Light", "Dark"].includes(value);
  let choice = "System";
  try {
    const saved = native?.choice?.() ?? localStorage.getItem("goals.appearance");
    if (valid(saved)) choice = saved;
  } catch { /* Storage can be unavailable in a restricted browser. */ }
  function sync() {
    const dark = choice === "System" ? (native?.isDark() ?? system.matches) : choice === "Dark";
    document.documentElement.dataset.appearance = choice;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
  window.addEventListener("appearance-choice", ({detail}) => {
    if (!valid(detail)) return;
    choice = detail;
    if (native?.saveChoice) native.saveChoice(choice);
    else {
      try { localStorage.setItem("goals.appearance", choice); } catch { /* Session only. */ }
    }
    sync();
  });
  sync();
  system.addEventListener("change", sync);
  window.addEventListener("device-theme", sync);
  window.addEventListener("pageshow", sync);
})();
