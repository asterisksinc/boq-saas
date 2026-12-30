"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import Scene from "@/components/illustrations/Scene";
import { sceneForHref } from "@/lib/illustrations/scenes";
import { FEATURE_CARDS, FEATURE_GROUPS, featureHref, type FeatureGroup } from "@/lib/marketing/features";

// Features page capability grid — Figma "BOQ DESIGN ARENA" › Features. Styles in app/features/features.css.

const TABS = ["All", ...FEATURE_GROUPS] as const;
type Tab = "All" | FeatureGroup;

export default function FeatureGrid() {
  const [tab, setTab] = useState<Tab>("All");
  const cards = tab === "All" ? FEATURE_CARDS : FEATURE_CARDS.filter((card) => card.group === tab);

  return (
    <>
      <div className="fx-tabs" role="group" aria-label="Filter features">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            className={tab === name ? "is-active" : undefined}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <ul className="fx-grid" aria-label={`${tab} features`}>
        {cards.map(({ name, text, slug, href }) => {
          const link = slug ? featureHref(slug) : href;
          return (
          <li className="fx-grid-card" key={name}>
            <div className="fx-grid-media" aria-hidden="true">
              <Scene scene={sceneForHref(link)} size="sm" />
            </div>
            <div className="fx-grid-body">
              <h3>{name}</h3>
              <p>{text}</p>
              <a className="fx-grid-link" href={link ?? "/register"}>
                {link ? "Learn More" : "Get Started"} <span className="rv-sr">about {name}</span> <ArrowRight aria-hidden="true" />
              </a>
            </div>
          </li>
          );
        })}
      </ul>
    </>
  );
}
