type Tool = "fill" | "brush" | "crayon" | "stars" | "eraser";

const ink = "#292538";

export function ToolIcon({ tool }: { tool: Tool }) {
  const index: Record<Tool, number> = { fill: 0, brush: 1, crayon: 2, stars: 3, eraser: 4 };
  return <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" overflow="hidden"><image width={500} height={100} x={-index[tool] * 100} href="/coloring/tools.webp" /></svg>;
}

type IconName = "back" | "gallery" | "save" | "print" | "undo" | "redo" | "clear" | "prev" | "next" | "close" | "check" | "more" | "paw" | "palette";

export function Icon({ name }: { name: IconName }) {
  const common = { "aria-hidden": true as const, fill: "none", stroke: "currentColor", strokeWidth: 2.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "gallery") return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><rect x="4" y="7" width="19" height="19" rx="3" fill="#ffc95b"/><rect x="9" y="4" width="19" height="20" rx="3" fill="#fff"/><circle cx="22" cy="10" r="2" fill="#ff8b86" stroke="none"/><path d="m11 20 5-6 3 3 2-2 5 6" fill="#8bd7ae"/><path d="M9 8h8" stroke="#92bdf3"/></svg>;
  if (name === "palette") return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M16 4C8 4 4 10 4 17s5 11 11 11c2 0 3-1 3-3 0-1-1-2-1-3 0-2 1-3 3-3h3c4 0 6-3 5-7C27 7 22 4 16 4Z" fill="#ffd184"/><circle cx="10" cy="13" r="2" fill="#ef6680"/><circle cx="16" cy="9" r="2" fill="#79c7ef"/><circle cx="23" cy="12" r="2" fill="#7acb91"/><circle cx="10" cy="20" r="2" fill="#a480eb"/></svg>;
  const path = (() => {
    switch (name) {
      case "back": return <path d="m19 6-10 10 10 10M10 16h16"/>;
      case "save": return <><path d="M16 5v16m-6-6 6 6 6-6"/><path d="M5 21v5h22v-5"/></>;
      case "print": return <><path d="M9 10V4h14v6M9 22H6a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-3"/><path d="M9 18h14v10H9zM24 14h.01"/></>;
      case "undo": return <path d="M10 9H4l6-6M4 9h14a9 9 0 0 1 0 18h-4"/>;
      case "redo": return <path d="M22 9h6l-6-6m6 6H14a9 9 0 0 0 0 18h4"/>;
      case "clear": return <><path d="M7 10h18l-1.5 16h-15zM5 7h22M12 7V4h8v3"/><path d="M13 13v9m6-9v9" strokeWidth="2"/></>;
      case "prev": return <path d="m20 6-10 10 10 10"/>;
      case "next": return <path d="m12 6 10 10-10 10"/>;
      case "close": return <path d="m8 8 16 16M24 8 8 24"/>;
      case "check": return <path d="m5 16 7 7L27 7"/>;
      case "more": return <><circle cx="6" cy="16" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="2" fill="currentColor" stroke="none"/><circle cx="26" cy="16" r="2" fill="currentColor" stroke="none"/></>;
      case "paw": return <><ellipse cx="16" cy="21" rx="7" ry="6" fill="currentColor" stroke="none"/><ellipse cx="7" cy="13" rx="3" ry="4" fill="currentColor" stroke="none"/><ellipse cx="13" cy="8" rx="3" ry="4" fill="currentColor" stroke="none"/><ellipse cx="20" cy="8" rx="3" ry="4" fill="currentColor" stroke="none"/><ellipse cx="26" cy="13" rx="3" ry="4" fill="currentColor" stroke="none"/></>;
      default: return null;
    }
  })();
  return <svg viewBox="0 0 32 32" {...common}>{path}</svg>;
}
