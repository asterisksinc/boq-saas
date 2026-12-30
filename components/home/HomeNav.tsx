"use client";

import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import MotionController from "@/components/site/MotionController";
import { DEMO_HREF } from "@/lib/marketing/lead-form";
import { isMenu, NAVIGATION, type NavFeature, type NavItem, type NavMenu } from "@/lib/site/navigation";

// Website header: a mega menu with a pointer or keyboard, a drawer with sections on small screens.
// The menus are disclosures (button + aria-expanded), the pattern WAI-ARIA recommends for site navigation: role="menu"
// would hide the links from screen reader link lists. Arrow keys are added on top; Tab keeps its normal order.

type MenuId = NavMenu["id"];

const OPEN_DELAY = 90;
const SWITCH_DELAY = 60;
const CLOSE_DELAY = 180;
/** A click this soon after a hover opened the panel means "open", not "close". */
const HOVER_CLICK_GRACE = 500;

function ItemLink({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const Icon = item.icon;
  return (
    <a className="rv-mega-item" href={item.href} onClick={onNavigate}>
      <span className="rv-mega-icon" aria-hidden="true">
        <Icon />
      </span>
      <span className="rv-mega-copy">
        <span className="rv-mega-label">{item.label}</span>
        <span className="rv-mega-text">{item.text}</span>
      </span>
    </a>
  );
}

function FeaturePanel({ feature, onNavigate }: { feature: NavFeature; onNavigate: () => void }) {
  return (
    <a className="rv-mega-feature" href={feature.href} onClick={onNavigate}>
      <span className="rv-mega-tag">{feature.tag}</span>
      <strong>{feature.title}</strong>
      <span className="rv-mega-feature-text">{feature.text}</span>
      <span className="rv-mega-more">
        {feature.cta} <ArrowRight aria-hidden="true" />
      </span>
    </a>
  );
}

function MenuPanel({ menu, onNavigate }: { menu: NavMenu; onNavigate: () => void }) {
  return (
    <>
      <div className="rv-mega-body">
        <div className="rv-mega-columns">
          {menu.columns.map((column) => (
            <div className="rv-mega-col" key={column.title}>
              <p className="rv-mega-heading">{column.title}</p>
              <ul aria-label={column.title}>
                {column.items.map((item) => (
                  <li key={item.href}>
                    <ItemLink item={item} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {menu.feature ? <FeaturePanel feature={menu.feature} onNavigate={onNavigate} /> : null}
      </div>
      {menu.footer ? (
        <a className="rv-mega-footer" href={menu.footer.href} onClick={onNavigate}>
          {menu.footer.label} <ArrowRight aria-hidden="true" />
        </a>
      ) : null}
    </>
  );
}

/** The nearest link in the direction of the arrow key, among those that share a row (left, right) or column (up, down). */
function nearest(links: HTMLElement[], from: HTMLElement, key: string): HTMLElement | undefined {
  const a = from.getBoundingClientRect();
  const sideways = key === "ArrowLeft" || key === "ArrowRight";
  const sign = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  let best: HTMLElement | undefined;
  let bestScore = Infinity;
  for (const link of links) {
    const b = link.getBoundingClientRect();
    const along = sign * (sideways ? b.left - a.left : b.top - a.top);
    const aligned = sideways ? b.top < a.bottom && b.bottom > a.top : b.left < a.right && b.right > a.left;
    if (link === from || along < 8 || !aligned) continue;
    const score = along + 3 * Math.abs(sideways ? b.top - a.top : b.left - a.left);
    if (score < bestScore) [best, bestScore] = [link, score];
  }
  return best;
}

function Drawer({ dialog }: { dialog: React.RefObject<HTMLDialogElement | null> }) {
  const close = () => dialog.current?.close();
  return (
    // showModal() makes the page behind inert, keeps focus inside, closes on Esc and returns focus to the menu button.
    <dialog
      className="rv-drawer"
      id="rv-drawer"
      aria-label="Site menu"
      ref={dialog}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="rv-drawer-sheet">
        <div className="rv-drawer-top">
          <a className="rv-logo" href="/" aria-label="RYVO home">
            RYVO
            <img src="/assets/home/rvyo-mark.svg" alt="" aria-hidden="true" width={20} height={13} />
          </a>
          <button className="rv-nav-toggle" type="button" aria-label="Close menu" onClick={close}>
            <X aria-hidden="true" />
          </button>
        </div>
        <nav className="rv-drawer-links" aria-label="Site menu">
          {NAVIGATION.map((entry) =>
            isMenu(entry) ? (
              <details key={entry.id} name="rv-drawer">
                <summary>
                  {entry.label} <ChevronDown aria-hidden="true" />
                </summary>
                <div className="rv-drawer-panel">
                  {entry.columns.map((column) => (
                    <div key={column.title}>
                      {entry.columns.length > 1 ? <p className="rv-mega-heading">{column.title}</p> : null}
                      <ul>
                        {column.items.map((item) => (
                          <li key={item.href}>
                            <ItemLink item={item} onNavigate={close} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {entry.footer ? (
                    <a className="rv-drawer-all" href={entry.footer.href} onClick={close}>
                      {entry.footer.label} <ArrowRight aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </details>
            ) : (
              <a className="rv-drawer-link" href={entry.href} key={entry.id} onClick={close}>
                {entry.label}
              </a>
            ),
          )}
        </nav>
        <div className="rv-drawer-actions">
          <a className="rv-nav-cta" href="/register" onClick={close}>
            Get Started
          </a>
          <a className="rv-nav-cta rv-nav-cta--dark" href={DEMO_HREF} onClick={close}>
            Book a Demo
          </a>
          <a className="rv-drawer-signin" href="/login" onClick={close}>
            Sign in
          </a>
        </div>
      </div>
    </dialog>
  );
}

export default function HomeNav() {
  const [menu, setMenu] = useState<MenuId | null>(null);
  /** Which way the pointer moved between two open menus, so the new panel slides in from that side. */
  const [from, setFrom] = useState<"none" | "left" | "right">("none");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredAt = useRef(0);
  const navRef = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const show = useCallback((id: MenuId) => {
    cancel();
    setMenu((current) => {
      const at = (value: MenuId) => NAVIGATION.findIndex((entry) => entry.id === value);
      setFrom(!current || current === id ? "none" : at(id) > at(current) ? "right" : "left");
      return id;
    });
  }, []);
  const closeAll = useCallback(() => {
    cancel();
    setMenu(null);
  }, []);
  const later = (delay: number, run: () => void) => {
    cancel();
    timer.current = setTimeout(run, delay);
  };

  // Hover intent: a pointer that only crosses the bar opens nothing, and one that slips off a panel has time to return.
  const hover = (id: MenuId) => {
    if (menu === id) return cancel();
    later(menu ? SWITCH_DELAY : OPEN_DELAY, () => {
      hoveredAt.current = Date.now();
      show(id);
    });
  };

  useEffect(() => cancel, []);

  useEffect(() => {
    if (!menu) return;
    const outside = (event: Event) => {
      if (!navRef.current?.contains(event.target as Node)) closeAll();
    };
    // Esc also closes a panel that the pointer opened, when focus is elsewhere on the page.
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const hadFocus = document.getElementById(`rv-mega-${menu}`)?.contains(document.activeElement);
      closeAll();
      if (hadFocus) document.getElementById(`rv-trigger-${menu}`)?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [menu, closeAll]);

  // Panels sit centred under the whole bar. Nudge one back inside the window if it would spill over an edge, and point
  // the caret at the trigger that opened it.
  useLayoutEffect(() => {
    if (!menu) return;
    const panel = document.getElementById(`rv-mega-${menu}`);
    const trigger = document.getElementById(`rv-trigger-${menu}`);
    const bar = navRef.current;
    if (!panel || !trigger || !bar) return;
    const gutter = 16;
    const width = panel.offsetWidth;
    const b = bar.getBoundingClientRect();
    const t = trigger.getBoundingClientRect();
    const view = document.documentElement.clientWidth;
    // Narrow panels sit under their own trigger, wide ones under the middle of the bar.
    const wanted = (width > b.width ? b.left + b.width / 2 : t.left + t.width / 2) - width / 2;
    const left = Math.max(gutter, Math.min(wanted, view - gutter - width));
    panel.style.setProperty("--rv-mega-left", `${Math.round(left - b.left)}px`);
    panel.style.setProperty("--rv-caret", `${Math.round(t.left + t.width / 2 - left)}px`);
  }, [menu]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const { key } = event;
    const move = (to: HTMLElement | null | undefined) => {
      if (!to) return;
      event.preventDefault();
      to.focus();
    };
    const triggers = Array.from(navRef.current!.querySelectorAll<HTMLElement>(".rv-nav-trigger"));
    const at = triggers.indexOf(target);
    if (at >= 0) {
      const id = target.dataset.menu as MenuId | undefined;
      const go = (index: number) => {
        const next = triggers[(index + triggers.length) % triggers.length];
        move(next);
        const nextId = next.dataset.menu as MenuId | undefined;
        if (menu) nextId ? show(nextId) : closeAll();
      };
      if (key === "ArrowRight") go(at + 1);
      else if (key === "ArrowLeft") go(at - 1);
      else if (key === "Home") go(0);
      else if (key === "End") go(triggers.length - 1);
      else if (key === "ArrowDown" && id) {
        event.preventDefault();
        show(id);
        // The panel becomes focusable once React has marked it open.
        requestAnimationFrame(() => document.querySelector<HTMLElement>(`#rv-mega-${id} a`)?.focus());
      }
      return;
    }
    if (!menu) return;
    const links = Array.from(document.querySelectorAll<HTMLElement>(`#rv-mega-${menu} a`));
    if (!links.includes(target)) return;
    if (key === "Home") move(links[0]);
    else if (key === "End") move(links[links.length - 1]);
    else if (key.startsWith("Arrow")) {
      event.preventDefault();
      move(nearest(links, target, key) ?? (key === "ArrowUp" ? document.getElementById(`rv-trigger-${menu}`) : null));
    }
  };

  return (
    <header className="rv-nav">
      <MotionController />
      {/* Announcement strip: scrolls away; the bar below stays pinned (see .rv-nav top offset). */}
      <div className="rv-nav-strip">
        <p>
          A new framework for building BOQs.{" "}
          <a href="/product">
            Learn More <span className="rv-sr">about RYVO</span> <ArrowRight aria-hidden="true" />
          </a>
        </p>
      </div>
      <div className="rv-nav-inner">
        <a className="rv-logo" href="/" aria-label="RYVO home">
          RYVO
          <img src="/assets/home/rvyo-mark.svg" alt="" aria-hidden="true" width={20} height={13} />
        </a>

        <nav
          className={`rv-nav-links ${menu ? "has-open" : ""}`}
          aria-label="Primary navigation"
          ref={navRef}
          onKeyDown={onKeyDown}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") later(CLOSE_DELAY, closeAll);
          }}
        >
          {NAVIGATION.map((entry) =>
            isMenu(entry) ? (
              <div
                className={`rv-nav-item ${menu === entry.id ? "is-open" : ""}`}
                key={entry.id}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") hover(entry.id);
                }}
              >
                <button
                  type="button"
                  className="rv-nav-trigger"
                  id={`rv-trigger-${entry.id}`}
                  data-menu={entry.id}
                  aria-expanded={menu === entry.id}
                  aria-controls={`rv-mega-${entry.id}`}
                  onClick={() => {
                    if (menu !== entry.id) show(entry.id);
                    else if (Date.now() - hoveredAt.current > HOVER_CLICK_GRACE) closeAll();
                  }}
                >
                  {entry.label}
                  <ChevronDown aria-hidden="true" />
                </button>
                <div className={`rv-mega rv-mega--${entry.id}`} id={`rv-mega-${entry.id}`} data-from={from} onPointerEnter={cancel}>
                  <div className="rv-mega-card">
                    <MenuPanel menu={entry} onNavigate={closeAll} />
                  </div>
                </div>
              </div>
            ) : (
              <a
                className="rv-nav-trigger"
                href={entry.href}
                key={entry.id}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse" && menu) later(CLOSE_DELAY, closeAll);
                }}
              >
                {entry.label}
              </a>
            ),
          )}
        </nav>

        <div className="rv-nav-right">
          <a className="rv-nav-cta" href="/register">
            Get Started
          </a>
          <a className="rv-nav-cta rv-nav-cta--dark" href={DEMO_HREF}>
            Book a Demo
          </a>
          <button
            className="rv-nav-toggle"
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-controls="rv-drawer"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </div>
      <Drawer dialog={drawer} />
    </header>
  );
}
