import { Plus } from "lucide-react";
import { Tag } from "@/components/home/MarketingBlocks";

// Centred FAQ — Figma Features / Feature Detail "Got questions?" block. Styles in app/home.css (.rv-faq).

export default function FaqList({
  tag,
  title,
  text,
  items,
}: {
  tag: string;
  title: string;
  text?: string;
  items: { q: string; a: string }[];
}) {
  return (
    <section className="rv-faq rv-container" id="faq">
      <div className="rv-section-head">
        <Tag>{tag}</Tag>
        <h2 className="rv-h2">{title}</h2>
        {text ? <p className="rv-lead">{text}</p> : null}
      </div>
      <div className="rv-faq-list">
        {items.map((item, i) => (
          <details className="rv-faq-item" key={item.q} open={i === 0}>
            <summary>
              <span>{item.q}</span>
              <span className="rv-faq-toggle" aria-hidden="true">
                <Plus />
              </span>
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
