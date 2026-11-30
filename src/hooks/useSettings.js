import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  FONT_STYLES,
  SETTINGS_STORAGE_KEY,
  THEME_PRESETS,
  TOKEN_CSS_VARS,
} from "../constants/settings";

function normalizePreset(raw) {
  const preset = raw.preset === "notebook" ? "paper" : raw.preset;
  const font = raw.font === "editorial" ? "serif" : raw.font;
  return { ...DEFAULT_SETTINGS, ...raw, ...(preset ? { preset } : {}), ...(font ? { font } : {}) };
}

function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}");
    const { _tokens, _codeTone, ...rest } = raw;
    return normalizePreset(rest);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function getPreset(presetId) {
  return THEME_PRESETS.find((p) => p.id === presetId) || null;
}

export function applySettings(settings) {
  const root = document.documentElement;
  const preset = getPreset(settings.preset);
  const tokens = preset?.tokens || null;

  if (settings.mode === "light" || settings.mode === "dark") {
    root.setAttribute("data-theme", settings.mode);
  } else {
    root.removeAttribute("data-theme");
  }

  if (settings.preset && settings.preset !== "clean-sheet") {
    root.setAttribute("data-preset", settings.preset);
  } else {
    root.removeAttribute("data-preset");
  }

  if (settings.palette && settings.palette !== "ocean") {
    root.setAttribute("data-palette", settings.palette);
  } else {
    root.removeAttribute("data-palette");
  }

  if (preset?.codeTone === "light") {
    root.setAttribute("data-code", "light");
  } else {
    root.removeAttribute("data-code");
  }

  for (const [tokenKey, cssVar] of Object.entries(TOKEN_CSS_VARS)) {
    if (tokens && tokens[tokenKey]) {
      root.style.setProperty(cssVar, tokens[tokenKey]);
    } else {
      root.style.removeProperty(cssVar);
    }
  }

  const font = FONT_STYLES.find((f) => f.id === settings.font) || FONT_STYLES[0];
  root.style.setProperty("--font-sans", font.stack);
  if (font.headingStack) {
    root.style.setProperty("--font-heading", font.headingStack);
  } else {
    root.style.removeProperty("--font-heading");
  }
  if (font.monoStack) {
    root.style.setProperty("--font-mono", font.monoStack);
  } else {
    root.style.removeProperty("--font-mono");
  }

  const meta = document.getElementById("theme-color");
  if (meta) {
    const isDark =
      settings.mode === "dark" ||
      (settings.mode !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    meta.setAttribute("content", tokens?.canvas || (isDark ? "#0d161a" : "#f4f6f4"));
  }
}

/**
 * Persists theme preset, appearance mode, accent palette, and font style in localStorage.
 */
export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    applySettings(settings);
    try {
      const preset = getPreset(settings.preset);
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          ...settings,
          _tokens: preset?.tokens || null,
          _codeTone: preset?.codeTone || null,
        })
      );
    } catch {}
  }, [settings]);

  const applyPreset = useCallback((presetId) => {
    const preset = getPreset(presetId);
    if (!preset) return;
    setSettings({
      preset: preset.id,
      mode: preset.mode,
      palette: preset.palette,
      font: preset.font,
    });
  }, []);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => {
      if (key === "mode" || key === "palette") {
        return {
          ...prev,
          preset: "clean-sheet",
          [key]: value,
          ...(key === "mode" && !["ocean", "indigo", "emerald", "amber", "rose"].includes(prev.palette)
            ? { palette: "ocean" }
            : {}),
        };
      }
      return { ...prev, [key]: value };
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return { settings, applyPreset, updateSetting, resetSettings };
}
