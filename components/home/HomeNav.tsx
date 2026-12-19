"use client";

import {
  ArrowRight,
  Blocks,
  Building2,
  ChevronDown,
  CircleHelp,
  Compass,
  HardHat,
  Images,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  Menu,
  PencilRuler,
  Ruler,
  ShieldCheck,
  Sofa,
  Store,
  Users,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import ScrollReveal from "@/components/home/ScrollReveal";
import { FEATURE_CARDS, FEATURE_GROUPS, featureHref } from "@/lib/marketing/features";
import { DEMO_HREF } from "@/lib/marketing/lead-form";
import { SOLUTION_DETAILS, SOLUTION_SLUGS, type SolutionSlug } from "@/lib/marketing/solutions";

type MenuItem = { label: string; href: string; text?: string; icon?: LucideIcon };
type MenuId = "product" | "features" | "solutions" | "company";
type TopLink = { label: string; href: string; menu?: MenuId };

const links: TopLink[] = [
  { label: "Product", href: "/product", menu: "product" },
  { label: "Features", href: "/features", menu: "features" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Solutions", href: "/#solutions", menu: "solutions" },
  { label: "Insights", href: "/#insights" },
  { label: "Company", href: "/about", menu: "company" },
];

const PRODUCT_ITEMS: MenuItem[] = [
  { label: "Platform Overview", href: "/product", icon: LayoutDashboard, text: "How every RVYO module connects, from lead to payment." },
  { label: "Client Portal", href: "/client-portal", icon: UserRound, text: "Give clients one place for approvals, documents and payments." },
  { label: "Vendor Marketplace", href: "/vendor-marketplace", icon: Store, text: "Find, compare and work with trusted vendors." },
  { label: "Mood Boards", href: "/features/mood-boards", icon: Images, text: "Create and share client-ready mood boards in a few clicks." },
  { label: "Integrations", href: "/connect", icon: Blocks, text: "Razorpay, WhatsApp, Meta and Google Ads, email and more." },
];

const FEATURE_COLUMNS = FEATURE_GROUPS.map((group) => ({
  title: group,
  items: FEATURE_CARDS.filter((card) => card.group === group).map<MenuItem>((card) => ({
    label: card.name,
    href: card.href ?? (card.slug ? featureHref(card.slug) : "/features"),
    icon: card.icon,
  })),
}));

const SOLUTION_ICONS: Record<SolutionSlug, LucideIcon> = {
  "interior-designers": PencilRuler,
  "interior-design-studios": Compass,
  "architecture-firms": Building2,
  "turnkey-contractors": HardHat,
  "design-build-firms": Ruler,
  "modular-furniture-companies": Sofa,
  "interior-contractors": Wrench,
  "growing-project-teams": Users,
};

const SOLUTION_ITEMS: MenuItem[] = SOLUTION_SLUGS.map((slug) => ({
  label: SOLUTION_DETAILS[slug].name,
  href: `/solutions/${slug}`,
  icon: SOLUTION_ICONS[slug],
}));

const COMPANY_ITEMS: MenuItem[] = [
  { label: "About RVYO", href: "/about", icon: Building2, text: "Who we are and why we build for interior teams." },
  { label: "Security", href: "/security", icon: ShieldCheck, text: "How we protect your business data." },
  { label: "Contact", href: "/contact", icon: Mail, text: "Talk to sales or get help moving your data." },
  { label: "Help Centre", href: "/contact", icon: CircleHelp, text: "Questions about plans, setup or billing." },
];

function ItemLink({ item, onNavigate }: { item: MenuItem; onNavigate: () => void }) {
  const Icon = item.icon;
  return (
    <a className={`rv-mega-item ${item.text ? "has-text" : ""}`} href={item.href} onClick={onNavigate}>
      {Icon ? (
        <span className="rv-mega-icon" aria-hidden="true">
          <Icon />
        </span>
      ) : null}
      <span className="rv-mega-copy">
        <span className="rv-mega-label">{item.label}</span>
        {item.text ? <span className="rv-mega-text">{item.text}</span> : null}
      </span>
    </a>
  );
}

function MenuPanel({ menu, onNavigate }: { menu: MenuId; onNavigate: () => void }) {
  if (menu === "product") {
    return (
      <div className="rv-mega-grid rv-mega-grid--product">
        <div className="rv-mega-col">
          <p className="rv-mega-heading">Platform</p>
          {PRODUCT_ITEMS.map((item) => (
            <ItemLink item={item} key={item.label} onNavigate={onNavigate} />
          ))}
        </div>
        <a className="rv-mega-feature" href={DEMO_HREF} onClick={onNavigate}>
          <span className="rv-mega-heading">See it in action</span>
          <strong>Run your interior design business with clarity.</strong>
          <span>Book a 30-minute walkthrough of leads, BOQs, costing and invoicing.</span>
          <span className="rv-mega-more">
            Book a demo <ArrowRight aria-hidden="true" />
          </span>
        </a>
      </div>
    );
  }
  if (menu === "features") {
    return (
      <>
        <div className="rv-mega-grid rv-mega-grid--features">
          {FEATURE_COLUMNS.map((column) => (
            <div className="rv-mega-col" key={column.title}>
              <p className="rv-mega-heading">{column.title}</p>
              {column.items.map((item) => (
                <ItemLink item={item} key={item.label} onNavigate={onNavigate} />
              ))}
            </div>
          ))}
        </div>
        <a className="rv-mega-footer" href="/features" onClick={onNavigate}>
          Explore all features <ArrowRight aria-hidden="true" />
        </a>
      </>
    );
  }
  if (menu === "solutions") {
    return (
      <>
        <p className="rv-mega-heading">Built for</p>
        <div className="rv-mega-grid rv-mega-grid--solutions">
          {SOLUTION_ITEMS.map((item) => (
            <ItemLink item={item} key={item.label} onNavigate={onNavigate} />
          ))}
        </div>
      </>
    );
  }
  return (
    <div className="rv-mega-grid rv-mega-grid--company">
      {COMPANY_ITEMS.map((item) => (
        <ItemLink item={item} key={item.label} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

export default function HomeNav() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = (id: MenuId) => {
    cancelClose();
    setMenu(id);
  };
  // A short delay lets the pointer travel from the trigger into the panel without it closing.
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setMenu(null), 150);
  };
  const closeAll = useCallback(() => {
    cancelClose();
    setMenu(null);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAll();
    };
    const onPointer = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) closeAll();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menu, closeAll]);

  useEffect(() => cancelClose, []);

  // Panels sit centred under the whole menu (like Stripe's). Nudge one back inside the viewport if it would spill
  // over an edge, and point the caret at the trigger that opened it.
  useLayoutEffect(() => {
    if (!menu) return;
    const panel = document.getElementById(`rv-mega-${menu}`);
    const trigger = panel?.previousElementSibling;
    const card = panel?.querySelector(".rv-mega-card");
    if (!panel || !trigger || !card) return;
    panel.style.setProperty("--rv-mega-shift", "0px");
    const { left, right } = card.getBoundingClientRect();
    const gutter = 16;
    const shift = left < gutter ? gutter - left : right > window.innerWidth - gutter ? window.innerWidth - gutter - right : 0;
    const t = trigger.getBoundingClientRect();
    const caret = t.left + t.width / 2 - ((left + right) / 2 + shift);
    panel.style.setProperty("--rv-mega-shift", `${Math.round(shift)}px`);
    panel.style.setProperty("--rv-caret", `${Math.round(caret)}px`);
  }, [menu]);

  return (
    <header className="rv-nav">
      <ScrollReveal />
      {/* Announcement strip: scrolls away; the bar below stays pinned (see .rv-nav top offset). */}
      <div className="rv-nav-strip">
        <p>
          A new framework for building BOQs.{" "}
          <a href="/product">
            Learn More <ArrowRight aria-hidden="true" />
          </a>
        </p>
      </div>
      <div className="rv-nav-inner">
        <a className="rv-logo" href="/" aria-label="RVYO home">
          RVYO
          <img src="/assets/home/rvyo-mark.svg" alt="" aria-hidden="true" />
        </a>

        <nav className="rv-nav-links" aria-label="Primary navigation" ref={navRef} onMouseLeave={scheduleClose}>
          {links.map((link) =>
            link.menu ? (
              <div
                className={`rv-nav-item ${menu === link.menu ? "is-open" : ""}`}
                key={link.label}
                onMouseEnter={() => show(link.menu!)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) scheduleClose();
                }}
              >
                <button
                  type="button"
                  className="rv-nav-trigger"
                  aria-expanded={menu === link.menu}
                  aria-controls={`rv-mega-${link.menu}`}
                  onClick={() => (menu === link.menu ? closeAll() : show(link.menu!))}
                  onFocus={cancelClose}
                >
                  {link.label}
                  <ChevronDown aria-hidden="true" />
                </button>
                <div
                  className={`rv-mega rv-mega--${link.menu}`}
                  id={`rv-mega-${link.menu}`}
                  hidden={menu !== link.menu}
                  onMouseEnter={cancelClose}
                >
                  <div className="rv-mega-card">
                    <MenuPanel menu={link.menu} onNavigate={closeAll} />
                  </div>
                </div>
              </div>
            ) : (
              <a className="rv-nav-trigger" href={link.href} key={link.label} onMouseEnter={scheduleClose}>
                {link.label}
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
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="rv-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      <nav id="rv-mobile-nav" className={`rv-nav-mobile ${open ? "is-open" : ""}`} aria-label="Mobile navigation">
        {links.map((link) => (
          <a href={link.href} key={link.label} onClick={() => setOpen(false)}>
            {link.label}
          </a>
        ))}
        <a className="rv-nav-mobile-demo" href={DEMO_HREF} onClick={() => setOpen(false)}>
          Book a Demo
        </a>
        <a href="/login" onClick={() => setOpen(false)}>
          Sign in
        </a>
      </nav>
    </header>
  );
}
