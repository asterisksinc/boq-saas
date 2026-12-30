# Public website notes

Checked on 31 December 2026 (local production build): Lighthouse 97 to 100 for performance, 100 for accessibility, best practices and SEO on Home, Product, Features, Pricing, Solutions and Contact (phone). Layout shift is 0. No sideways scroll on 20 pages at 360, 768, 1024, 1280, 1440 and 1536. No automated WCAG 2.2 A/AA findings on 18 pages at 1280 or 8 pages at 360.

## Page coverage
| Design | Route | Status |
|---|---|---|
| Home | `/` | Complete |
| Product Overview | `/product` | Complete |
| Features | `/features` | Complete |
| Feature Detail | `/features/[slug]` (15) | Complete |
| Moodboard | `/features/mood-boards` | Complete |
| Solutions Template | `/solutions/[slug]` (8) | Complete |
| Integrations | `/connect` | Complete |
| Integration Detail | `/connect/[slug]` (6) | Complete |
| Vendor Marketplace | `/vendor-marketplace` | Complete |
| Client Portal | `/client-portal` | Complete |
| Pricing | `/pricing` | Complete, Premium price missing |
| Company | `/about` | Complete, quotes and figures hidden until real |
| Contact | `/contact` | Complete |
| Book a Demo | `/book-a-demo` | Complete |
| Legal | 7 policies | Complete, legal entity name missing |
| No design | `/resources`, `/blog`, `/guides`, `/boq-templates`, `/costing-templates`, `/product-updates`, `/help-center`, `/faqs` | Already existed; kept in the site style |

## Menu map
Source: `lib/site/navigation.ts`. `tests/site-navigation.test.ts` fails if a link has no page or a feature, solution or resource page is left out.

| Group | Links | Panel |
|---|---|---|
| Product | Platform Overview, Client Portal, Vendor Marketplace, Mood Boards, Integrations, Security | Book a Demo |
| Features | 15 features in 4 groups | Explore all features |
| Solutions | 8 business types | Book a Demo |
| Pricing | Direct link | |
| Resources | Blog, Guides, Product Updates, BOQ Templates, Costing Templates, Help Center, FAQs | Latest article, Resource Center |
| Company | About RYVO, Contact | |

- Opens 90 ms after the pointer settles, closes 180 ms after it leaves. Click, Enter and Space also toggle.
- Left and Right move between groups, Down enters a panel, arrows move by position, Home and End jump, Esc closes and returns focus.
- The panels are disclosures (`aria-expanded`, `aria-controls`), not `role="menu"`: that role would take the links out of screen reader link lists.
- Up to 960px the links move into a modal drawer with sections. Focus stays inside and returns to the menu button.
- The Analytics feature card has no page, so it is not in the menu.

## Motion
Tokens are in `app/motion.css`: 50, 100, 200, 300, 400 and 600 ms; 40 ms stagger; four easing curves. Only transform and opacity move. No animation repeats forever.

| Where | Motion | Reduced motion |
|---|---|---|
| Every section | Fades up once when scrolled to | Shown at once |
| Home hero | Dashboard lifts, cards arrive in order, bands follow the scroll | Still |
| Product windows | Counters, chart tooltip, tabs, row updates | Values change without motion |
| Small scenes | Each plays its own entrance once | Final state |
| Integrations | Dots travel to the hub | Hidden |
| Closing card | Two scenes at different depths | Still |
| Menu | Panel fades down; content slides from the side the pointer came from | Instant |

## Home hero, before and after
| | Before | After |
|---|---|---|
| Product visual | Dashboard faded out at the bottom | Whole dashboard, usable |
| Depth | None | Three cards: enquiry, approved BOQ, payment |
| Background | Endless loop, 321 kB image | One entrance, then scroll-linked; 34 kB, 7 kB on phones |
| Trust strip | None | The six real integrations |
| Phone Lighthouse | 65, LCP 8.5 s | 100, LCP 1.1 s |

## Layout changes
| Page | Section | What changed | Why |
|---|---|---|---|
| Home | Hero | Floating cards, tool strip instead of a customer-logo row | Asked for in the brief; no approved customer logos. **Review** |
| All | Product images | Live windows with sample data replace screenshots | Asked for in the brief. **Review** |
| All | Header | Resources group added, "Insights" from the design not used | Matches pages that exist. **Review** |
| All | Fades over dashboards | Removed | The windows can now be used |
| All | Headings | Urbanist instead of Geist | Owner's typeface decision |
| Product | Flow | Interactive steps before the platform map; template bento removed | Follows the PDF order; the bento was not in it |
| Product | Hero window | Full container width | Readable at laptop sizes |
| Legal | Text column | 720px instead of about 600px | Comfortable line length |
| Vendor Marketplace | Four cards | 5/7 over 7/5 columns | No empty slot |
| About | Core features heading | Centred | Matches the grid under it |
| Integrations | End of page | Help card added, copy from Product Overview | Gives an exit |
| All | Small text | Muted grey and green slightly darker; footer links 24px tall | WCAG 2.2 AA |

## Components
| Component | Use |
|---|---|
| `components/site/SiteShell` | Frame of every public page |
| `components/site/MotionController` | The only scroll and pointer script. Mark up with `data-scene`, `data-parallax` (`--depth`), `data-depth`, `data-depth-area` |
| `components/home/HomeNav` | Header menu and drawer |
| `components/home/HeroCards` | Floating cards in the home hero |
| `components/illustrations/Scene` | Small illustration: `<Scene scene={S.leads} size="sm" />`, scenes in `lib/illustrations/scenes.ts` |
| `components/illustrations/ProductWindow` | Window frame, always labelled "Sample data" |
| `DashboardView`, `TableView`, `TodayView`, `BoardView`, `PortalView`, `FlowView` | Interactive windows. `TableView` reads `lib/illustrations/tables.ts` |
| `components/illustrations/useLive` | `useCount` and `useSteps`; both stop off screen and with reduced motion |
| `components/site/Proof` | Quotes and figures; renders nothing until `lib/marketing/proof.ts` has real entries |
