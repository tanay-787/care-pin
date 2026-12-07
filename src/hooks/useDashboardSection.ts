"use client"

import { useCallback, useSyncExternalStore } from "react"

const sectionChangeEvent = "carepin-dashboard-section-change"

function subscribeToSection(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  window.addEventListener("popstate", onChange)
  window.addEventListener(sectionChangeEvent, onChange)

  return () => {
    window.removeEventListener("hashchange", onChange)
    window.removeEventListener("popstate", onChange)
    window.removeEventListener(sectionChangeEvent, onChange)
  }
}

export function useDashboardSection<Section extends string>(
  sections: readonly Section[],
  defaultSection: Section,
) {
  const getSnapshot = useCallback(() => {
    const section = window.location.hash.slice(1)
    return sections.find((candidate) => candidate === section) ?? defaultSection
  }, [defaultSection, sections])

  const section = useSyncExternalStore(
    subscribeToSection,
    getSnapshot,
    () => defaultSection,
  )

  const setSection = useCallback((nextSection: Section) => {
    const url = new URL(window.location.href)
    url.hash = nextSection
    window.history.pushState(null, "", url)
    window.dispatchEvent(new Event(sectionChangeEvent))
  }, [])

  return [section, setSection] as const
}
