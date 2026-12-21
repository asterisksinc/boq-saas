"use client";

import { ArrowRight, Plus, ChevronDown, Search } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import type { BoqTemplate, HelpTopic } from "@/lib/marketing/resources";

// Interactive pieces of the Resources pages: category filters, the BOQ template filter and the Help Center search.

/** Category chips over a grid of server-rendered cards. The first card spans the row while "All" is selected. */
export function FilterableGrid({ groups, items, label }: { groups: readonly string[]; items: { key: string; group: string; node: ReactNode }[]; label: string }) {
  const [group, setGroup] = useState<string>("All");
  const shown = group === "All" ? items : items.filter((item) => item.group === group);
  return (
    <>
      <div className="rs-chips" role="tablist" aria-label={label}>
        {["All", ...groups].map((option) => (
          <button
            type="button"
            role="tab"
            aria-selected={group === option}
            className={`rs-filter ${group === option ? "is-active" : ""}`}
            key={option}
            onClick={() => setGroup(option)}
          >
            {option}
            <span>{option === "All" ? items.length : items.filter((item) => item.group === option).length}</span>
          </button>
        ))}
      </div>
      <div className={`rs-grid ${group === "All" ? "rs-grid--lead" : ""}`}>
        {shown.map((item) => (
          <div className="rs-grid-cell" key={item.key}>
            {item.node}
          </div>
        ))}
      </div>
    </>
  );
}

/** Icons arrive pre-rendered: components can't cross from the server page to this client component. */
type TemplateCard = Omit<BoqTemplate, "icon"> & { icon: ReactNode };

export function BoqTemplateGrid({ templates, types }: { templates: TemplateCard[]; types: readonly string[] }) {
  const [type, setType] = useState<string>("All");
  const shown = type === "All" ? templates : templates.filter((template) => template.type === type);

  return (
    <>
      <div className="rs-chips" role="tablist" aria-label="Template type">
        {["All", ...types].map((option) => (
          <button
            type="button"
            role="tab"
            aria-selected={type === option}
            className={`rs-filter ${type === option ? "is-active" : ""}`}
            key={option}
            onClick={() => setType(option)}
          >
            {option}
            <span>{option === "All" ? templates.length : templates.filter((t) => t.type === option).length}</span>
          </button>
        ))}
      </div>
      <div className="rs-grid rs-grid--templates">
        {shown.map(({ name, type: kind, icon, text, sections, sample }) => (
          <article className="rs-template" key={name}>
            <div className="rs-template-head">
              <span className="rs-icon" aria-hidden="true">
                {icon}
              </span>
              <span className="rs-chip">{kind}</span>
            </div>
            <h3>{name}</h3>
            <p>{text}</p>
            <p className="rs-label">Sections</p>
            <ul className="rs-sections">
              {sections.map((section) => (
                <li key={section}>{section}</li>
              ))}
            </ul>
            <details className="rs-sample">
              <summary>
                Sample lines <ChevronDown aria-hidden="true" />
              </summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {sample.map((line) => (
                    <tr key={line.item}>
                      <td>{line.item}</td>
                      <td>{line.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
            <a className="mp-link rs-template-link" href="/register">
              Use this template <ArrowRight aria-hidden="true" />
            </a>
          </article>
        ))}
      </div>
    </>
  );
}

export function HelpCenterSearch({ topics }: { topics: (Omit<HelpTopic, "icon"> & { id: string })[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const results = useMemo(
    () =>
      q
        ? topics.flatMap((topic) =>
            topic.articles.filter((a) => `${a.q} ${a.a}`.toLowerCase().includes(q)).map((a) => ({ ...a, topic: topic.title })),
          )
        : [],
    [q, topics],
  );

  return (
    <div className="rs-search">
      <label className="rs-search-box">
        <Search aria-hidden="true" />
        <span className="sr-only">Search the Help Center</span>
        <input type="search" placeholder="Search for answers, e.g. GST invoice" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {q ? (
        <div className="rs-search-results" aria-live="polite">
          {results.length ? (
            results.map((result) => (
              <details className="rv-faq-item" key={`${result.topic}-${result.q}`}>
                <summary>
                  <span>
                    <small>{result.topic}</small>
                    {result.q}
                  </span>
                  <span className="rv-faq-toggle" aria-hidden="true">
                    <Plus />
                  </span>
                </summary>
                <p>{result.a}</p>
              </details>
            ))
          ) : (
            <p className="rs-empty">
              No answers for “{query}”. Try another word, or <a href="/contact">contact our team</a>.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
