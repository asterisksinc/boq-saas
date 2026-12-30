// Global stylesheets of the signed-in product, imported once by the layout of every workspace route.
// They are kept out of the root layout so the public website does not download about 1 MB of CSS it never uses.
// A new top-level workspace route needs a layout.tsx that re-exports components/WorkspaceStyles (see app/projects/layout.tsx).
import "./theme-tokens.css";
import "./theme-tokens-exact.css";
import "./globals.css";
import "./templates-overview.css";
import "./boq-structure-redesign.css";
import "./boq-costing-redesign.css";
import "./boq-rules-redesign.css";
import "./boq-usage-redesign.css";
import "./boq-versions-redesign.css";
import "./boq-activity-redesign.css";
