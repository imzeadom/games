// Hand-set on a 16px grid so the controls keep the same silhouette at HUD scale.
const paths = {
  play: "M3 1h2v1h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H9v2H7v1H5v1H3z",
  pause: "M3 2h4v12H3zM9 2h4v12H9z",
  map: "M0 4h2V3h2V2h2v10H4v1H2v1H0zM7 2h1v1h2v1h1v10h-1v-1H8v-1H7zM12 4h2V3h2v10h-2v1h-2z",
  pad: "M2 3h12v1h1v2h1v7h-3v-1h-1v-1H4v1H3v1H0V6h1V4h1zM3 5v2H1v1h2v2h2V8h2V7H5V5zM12 5v2h2V5zM9 8v2h2V8z",
  sound:
    "M0 6h3V5h1V4h1V3h2V2h1v12H7v-1H5v-1H4v-1H3v-1H0zM10 5h1v1h1v4h-1v1h-1zM12 2h1v1h1v1h1v2h1v4h-1v2h-1v1h-1v1h-1v-2h1v-2h1V6h-1V4h-1z",
  mute: "M0 6h3V5h1V4h1V3h2V2h1v12H7v-1H5v-1H4v-1H3v-1H0zM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z",
  expand: "M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3z",
  shrink: "M4 1h2v5H1V4h3zM10 1h2v3h3v2h-5zM1 10h5v5H4v-3H1zM10 10h5v2h-3v3h-2z",
  settings:
    "M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z",
  back: "M6 2h3v2H7v2H5v1h10v2H5v1h2v2h2v2H6v-2H4v-2H2V9H1V7h1V6h2V4h2z",
  close: "M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z",
  trophy:
    "M3 1h10v1h3v5h-1v1h-1v1h-3v1H9v2h3v1h1v2H3v-2h1v-1h3v-2H5V9H2V8H1V7H0V2h3zM2 4v2h1v1h1V6H3V4zM13 4v2h-1v1h1V6h1V4zM5 3v3h1V3z",
  lock: "M5 1h6v1h1v1h1v4h1v8H2V7h1V3h1V2h1zM6 3v1H5v3h6V4h-1V3zM7 9v3h2V9z",
  unlock: "M3 7V3h1V2h1V1h6v1h1v1h1v2h-2V4h-1V3H6v1H5v3h9v8H2V7zM7 9v3h2V9z",
  dash: "M0 2h4v2h2v2h2v4H6v2H4v2H0v-2h2v-2h2V6H2V4H0zM8 2h4v2h2v2h2v4h-2v2h-2v2H8v-2h2v-2h2V6h-2V4H8z",
  burst: "M8 0h6v2h-2v2h-2v2h5v2h-2v2h-2v2H9v2H7v2H4v-3h1v-3H1V8h2V6h2V4h1V2h2z",
  jump: "M6 2h4v2h2v2h2v2h2v2h-4V9h-2v6H6V9H4v1H0V8h2V6h2V4h2z",
  fire: "M12 0h4v4h-1v2h-1v1h-1v1h-1v1h-1v1H9V9H8V8H7V7H6V5h1V4h1V3h1V2h1V1h2zM4 7h1v1h1v1h1v1h1v1h1v1H8v1H6v-1H5v-1H4v-1H3V8h1zM0 13h1v-1h2v1H2v1H0zM3 15h1v-1h1v2H3z",
  heart:
    "M2 2h4v1h1v1h2V3h1V2h4v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3v-1H2V9H1V8H0V4h1V3h1zM2 4v2h2V4z",
};

export type IconName = keyof typeof paths;
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      className="br-icon"
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
    >
      <path fillRule="evenodd" d={paths[name]} />
    </svg>
  );
}

// The logo's English wordmark uses the same grid as the menu icons.
const letters: Record<string, string> = {
  B: "M0 0h5v1h1v2H5v1h1v2H5v1H0zM2 1v2h2V1zM2 4v2h2V4z",
  L: "M0 0h2v5h4v2H0z",
  A: "M1 0h4v1h1v6H4V5H2v2H0V1h1zM2 1v3h2V1z",
  Z: "M0 0h6v2H5v1H4v1H3v1h3v2H0V5h1V4h1V3h1V2H0z",
  E: "M0 0h6v2H2v1h3v1H2v1h4v2H0z",
  R: "M0 0h5v1h1v3H5v1h1v2H4V6H3V5H2v2H0zM2 1v2h2V1z",
  I: "M0 0h4v1H3v5h1v1H0V6h1V1H0z",
  D: "M0 0h5v1h1v5H5v1H0zM2 1v5h2V1z",
};

export function Wordmark() {
  return (
    <svg
      viewBox="-32 -1 151 10"
      className="br-wordmark"
      aria-label="BLAZE RAID"
      role="img"
      fill="currentColor"
    >
      <path
        fill="#ffad2d"
        d="M-30 1h26l-1 2h-21zM-24 4h18l-1 2h-13zM92 1h26l-5 2H91zM91 4h19l-5 2H90z"
      />
      {Array.from("BLAZE RAID", (letter, index) =>
        letter === " " ? null : (
          <path
            key={index}
            transform={`translate(${index * 9 + (index > 5 ? -1 : 0) + (index === 9 ? -2 : 0) + 2} 0) skewX(-13)`}
            d={letters[letter]}
            fillRule="evenodd"
          />
        ),
      )}
    </svg>
  );
}
