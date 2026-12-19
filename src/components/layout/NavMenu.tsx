"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type NavItem = {
  href: string;
  label: string;
  match?: "exact" | "prefix" | "none";
};

function isActive(pathname: string, item: NavItem) {
  if (item.match === "none") return false;

  const path = item.href.split(/[?#]/)[0];
  if (!path) return false;

  if (item.match === "exact" || path === "/") {
    return pathname === path;
  }

  return pathname === path || pathname.startsWith(`${path}/`);
}

export function DesktopNav({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();

  return (
    <nav className="site-nav" aria-label={label}>
      {items.map(item => {
        const active = isActive(pathname, item);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);
  const isOpen = open && openPath === pathname;
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();

    const desktopQuery = window.matchMedia("(min-width: 820px)");
    function onDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;
      const links = panelRef.current?.querySelectorAll<HTMLAnchorElement>("a");
      if (!links?.length) return;
      const first = links[0];
      const last = links[links.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    desktopQuery.addEventListener("change", onDesktop);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktopQuery.removeEventListener("change", onDesktop);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="mobile-nav">
      <button
        ref={toggleRef}
        className="mobile-nav__toggle"
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => {
          if (isOpen) {
            setOpen(false);
            return;
          }
          setOpenPath(pathname);
          setOpen(true);
        }}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
          {isOpen ? (
            <path
              d="m6 6 12 12M18 6 6 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M4 7h16M4 12h16M4 17h16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
      {isOpen
        ? createPortal(
            <>
              <button
                className="mobile-nav__scrim"
                type="button"
                aria-label="Fermer le menu"
                tabIndex={-1}
                onClick={() => setOpen(false)}
              />
              <nav ref={panelRef} id={panelId} className="mobile-nav__panel" aria-label={label}>
                {items.map(item => {
                  const active = isActive(pathname, item);
                  return (
                    <Link
                      key={item.href}
                      className="mobile-nav__link"
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </>,
            document.body
          )
        : null}
    </div>
  );
}
