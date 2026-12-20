"use client";

import { Moon, Sun } from "lucide-react";

export const THEME_KEY = "qs.theme";

/** Runs before the page is drawn, so there is no flash of the wrong theme. */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})()`;

/** Moon in light mode (switches to dark), Sun in dark mode (switches to light). CSS decides which icon shows. */
export function ThemeToggle() {
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* the choice just will not be remembered */ }
  }
  return (
    <button className="theme-toggle" type="button" onClick={toggle} aria-label="Switch between light and dark mode" title="Light / dark mode">
      <Moon className="icon-moon" size={18} />
      <Sun className="icon-sun" size={18} />
    </button>
  );
}
