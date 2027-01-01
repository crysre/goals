// Run before the first paint. Android also sends live UI mode changes when
// WebView keeps reporting the activity's original color scheme.
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  function sync() {
    const dark = window.DeviceTheme?.isDark() ?? system.matches;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
  sync();
  system.addEventListener("change", sync);
  window.addEventListener("device-theme", sync);
  window.addEventListener("pageshow", sync);
})();
