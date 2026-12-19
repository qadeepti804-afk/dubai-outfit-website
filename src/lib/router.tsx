import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

/**
 * The shop's two kinds of page: the home page (/) and one page per collection (/coleccion/<category id>).
 * No router library: plain links (<a href="/coleccion/kurti">) are caught below and shown without a reload,
 * and the Worker's single-page fallback serves index.html for /coleccion/... on a direct visit or reload.
 */
export type Route = { name: "home" } | { name: "collection"; id: string };

const COLLECTION_PREFIX = "/coleccion/";

export const collectionPath = (id: string) => `${COLLECTION_PREFIX}${encodeURIComponent(id)}`;

export function parseRoute(pathname: string): Route {
  if (pathname.startsWith(COLLECTION_PREFIX)) {
    const raw = pathname.slice(COLLECTION_PREFIX.length).replace(/\/+$/, "");
    if (raw && !raw.includes("/")) {
      try {
        return { name: "collection", id: decodeURIComponent(raw) };
      } catch {
        // A malformed %-escape: treat it as an unknown collection.
        return { name: "collection", id: raw };
      }
    }
  }
  return { name: "home" };
}

/** Paths this page can show itself; anything else (/admin, /media/…, files) is a normal link. */
const isShopPath = (pathname: string) => pathname === "/" || pathname.startsWith(COLLECTION_PREFIX);

type RouterValue = { route: Route; navigate: (to: string) => void };

const RouterContext = createContext<RouterValue | null>(null);

/** What to do with the scroll position once the new page has rendered. */
type PendingScroll = { kind: "top" } | { kind: "hash"; id: string } | { kind: "restore"; y: number } | null;

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(() => window.location.pathname);
  const pending = useRef<PendingScroll>(null);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.href);
    // Remember where this page was scrolled, so Back returns to the same spot (e.g. the collection tiles).
    window.history.replaceState({ ...(window.history.state ?? {}), scrollY: window.scrollY }, "");
    window.history.pushState({}, "", url.pathname + url.search + url.hash);
    pending.current = url.hash ? { kind: "hash", id: decodeURIComponent(url.hash.slice(1)) } : { kind: "top" };
    setPath(url.pathname);
  }, []);

  // Back / forward between the shop's pages.
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const y = (event.state as { scrollY?: unknown } | null)?.scrollY;
      pending.current = typeof y === "number" ? { kind: "restore", y } : window.location.hash ? { kind: "hash", id: decodeURIComponent(window.location.hash.slice(1)) } : { kind: "top" };
      setPath(window.location.pathname);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Plain links to another shop page open without a reload. Same-page links (#faq on the home page),
  // new-tab clicks, other sites and /admin are left to the browser.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || !isShopPath(url.pathname) || url.pathname === window.location.pathname) return;
      event.preventDefault();
      navigate(url.href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate]);

  // After the new page is on screen: top of the page, the linked section, or the remembered position.
  useLayoutEffect(() => {
    const next = pending.current;
    pending.current = null;
    if (!next) return;
    if (next.kind === "top") window.scrollTo({ top: 0, behavior: "instant" });
    else if (next.kind === "restore") window.scrollTo({ top: next.y, behavior: "instant" });
    else document.getElementById(next.id)?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [path]);

  const value = useMemo(() => ({ route: parseRoute(path), navigate }), [path, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error("useRouter must be used inside RouterProvider");
  return value;
}
