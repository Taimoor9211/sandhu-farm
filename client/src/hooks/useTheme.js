import { useSyncExternalStore } from "react"

/* The theme is a `dark` class on <html>, set before paint by the script in index.html.
   These helpers read and change it without a theme library. */

function subscribe(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

export function useIsDark() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false
  )
}

export function setTheme(dark) {
  document.documentElement.classList.toggle("dark", dark)
  try {
    localStorage.setItem("farm-theme", dark ? "dark" : "light")
  } catch {}
}
