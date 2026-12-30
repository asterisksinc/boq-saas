import "@/app/workspace-styles";

/** Pass-through layout for workspace routes: loads the product's global stylesheets and adds no markup. */
export default function WorkspaceStyles({ children }: { children: React.ReactNode }) {
  return children;
}
