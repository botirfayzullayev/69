(() => {
  const root = document.documentElement;
  const btn = document.createElement("button");
  btn.id = "theme";

  let saved = null;
  try {
    saved = localStorage.getItem("ohang-theme");
  } catch {}

  function apply(theme) {
    root.dataset.theme = theme;
    btn.textContent = theme === "light" ? "🌙 Tungi" : "☀️ Yorug‘";
  }

  apply(
    saved ||
      (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"),
  );

  btn.onclick = () => {
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    apply(theme);
    try {
      localStorage.setItem("ohang-theme", theme);
    } catch {}
  };

  document.querySelector("nav").append(btn);
})();
