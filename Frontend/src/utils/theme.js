import { useSyncExternalStore } from "react";

const STORAGE_KEY = "color-scheme";
const THEME_EVENT = "murmur:theme-change";

function getSystemScheme() {
  if (typeof window === "undefined") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getMetaContent() {
  if (typeof document === "undefined") {
    return "light dark";
  }

  return (
    document
      .querySelector('meta[name="color-scheme"]')
      ?.getAttribute("content") || "light dark"
  );
}

function getResolvedScheme() {
  const content = getMetaContent();

  if (content === "light" || content === "dark") {
    return content;
  }

  return getSystemScheme();
}

function subscribe(callback) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function handleStorage(event) {
    if (event.key !== STORAGE_KEY) {
      return;
    }

    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute(
        "content",
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : "light dark",
      );
    }
    callback();
  }

  mediaQuery.addEventListener("change", callback);
  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_EVENT, callback);

  return () => {
    mediaQuery.removeEventListener("change", callback);
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

/**
 * Chuyển đổi chế độ Sáng / Tối theo chuẩn hai trạng thái:
 * nếu trùng với tùy chọn hệ điều hành hiện tại thì xóa override để tự động theo hệ thống.
 */
export function toggleTheme() {
  const current = getResolvedScheme();
  const target = current === "dark" ? "light" : "dark";
  const system = getSystemScheme();
  const nextMeta = target === system ? "light dark" : target;

  try {
    if (target === system) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, target);
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", nextMeta);
  }

  window.dispatchEvent(new Event(THEME_EVENT));
}

export function useTheme() {
  const resolvedTheme = useSyncExternalStore(
    subscribe,
    getResolvedScheme,
    () => "light",
  );

  return {
    resolvedTheme,
    isDark: resolvedTheme === "dark",
    toggleTheme,
  };
}
