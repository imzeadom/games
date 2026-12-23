type IconName = "back" | "sound" | "mute" | "more" | "animal" | "house" | "car" | "food" | "piece" | "star" | "eye" | "hint" | "restart" | "next" | "close" | "check" | "sparkle";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function Icon({ name }: { name: IconName }) {
  const p = (() => {
    switch (name) {
      case "back": return <><path d="m19 6-10 10 10 10M10 16h16"/></>;
      case "sound": return <><path d="M4 13v6h5l7 5V6l-7 7H4Z"/><path d="M20 11a7 7 0 0 1 0 10M23 7a12 12 0 0 1 0 18"/></>;
      case "mute": return <><path d="M4 13v6h5l7 5V6l-7 7H4Z"/><path d="m21 13 7 7m0-7-7 7"/></>;
      case "more": return <><circle cx="6" cy="16" r="2" fill="currentColor"/><circle cx="16" cy="16" r="2" fill="currentColor"/><circle cx="26" cy="16" r="2" fill="currentColor"/></>;
      case "animal": return <><ellipse cx="16" cy="21" rx="7" ry="6" fill="currentColor"/><ellipse cx="7" cy="13" rx="3" ry="4" fill="currentColor"/><ellipse cx="13" cy="8" rx="3" ry="4" fill="currentColor"/><ellipse cx="20" cy="8" rx="3" ry="4" fill="currentColor"/><ellipse cx="26" cy="13" rx="3" ry="4" fill="currentColor"/></>;
      case "house": return <><path d="m3 15 13-11 13 11v13H3z" fill="#ffbf59"/><path d="M8 28V17h7v11M20 18h4v4h-4z" fill="#fff"/></>;
      case "car": return <><path d="m4 19 2-7h15l6 7v7H4z" fill="#f36c62"/><path d="m9 12 3-6h7l3 6" fill="#9bd9f3"/><circle cx="9" cy="26" r="3" fill="#5e5a50"/><circle cx="22" cy="26" r="3" fill="#5e5a50"/></>;
      case "food": return <><path d="M4 17h24v4a7 7 0 0 1-7 7h-10a7 7 0 0 1-7-7z" fill="#88d6b2"/><path d="M6 16c1-7 5-11 10-11s9 4 10 11" fill="#ff8f9a"/><path d="M16 4v4M11 9h.1M20 10h.1"/></>;
      case "piece": return <path d="M4 4h9c-2 4 0 7 3 7s5-3 3-7h9v9c-4-2-7 0-7 3s3 5 7 3v9h-9c2-4 0-7-3-7s-5 3-3 7H4v-9c4 2 7 0 7-3s-3-5-7-3z" fill="#f6bb52"/>;
      case "star": return <path d="m16 3 4 8 9 1-6.5 6 1.7 9L16 22.5 7.8 27l1.7-9L3 12l9-1z" fill="#ffc746" stroke="#e59c32"/>;
      case "eye": return <><path d="M2.5 16s5-8 13.5-8 13.5 8 13.5 8-5 8-13.5 8S2.5 16 2.5 16Z"/><circle cx="16" cy="16" r="4"/></>;
      case "hint": return <><path d="M11 22h10m-9 4h8m-4-23a9 9 0 0 0-5 16c1 .7 1 1.7 1 3h8c0-1.3 0-2.3 1-3a9 9 0 0 0-5-16Z" fill="#ffe287"/></>;
      case "restart": return <><path d="M5 12a11 11 0 1 1-1 8M5 4v8h8"/><path d="M16 9v7l5 3"/></>;
      case "next": return <path d="M5 16h21m-9-9 9 9-9 9"/>;
      case "close": return <path d="m8 8 16 16m0-16L8 24"/>;
      case "check": return <path d="m5 16 7 7L27 7"/>;
      case "sparkle": return <><path d="m16 2 2.8 9.2L28 14l-9.2 2.8L16 26l-2.8-9.2L4 14l9.2-2.8z" fill="#ffe789"/><path d="m26 22 .8 2.5L29 25l-2.2.8L26 28l-.8-2.2L23 25l2.2-.5z" fill="#fff"/></>;
      default: return null;
    }
  })();
  return <svg viewBox="0 0 32 32" width="1em" height="1em" aria-hidden="true" {...stroke}>{p}</svg>;
}

export type { IconName };
