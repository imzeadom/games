import type { CSSProperties } from "react";
import { STAGE_ART } from "./assets";
import { BOSS_CARDS, type BossCard } from "./boss-cards";

// Each silhouette previews the attack, even without the card's accent colour.
const symbols: Record<BossCard, string> = {
  pulse:
    "M10 1h4v3h-4zM4 4h3v3H4zM17 4h3v3h-3zM1 10h3v4H1zM20 10h3v4h-3zM4 17h3v3H4zM17 17h3v3h-3zM10 20h4v3h-4zM10 7h4v2h2v2h2v2h-2v2h-2v2h-4v-2H8v-2H6v-2h2V9h2z",
  thunder:
    "M12 1h8v2h-2v3h-2v3h-2v1h6v2h-2v2h-3v2h-2v2h-3v2H8v2H5v-2h1v-3h2v-3h1v-1H4v-2h2V9h2V6h2V3h2z",
  wave: "M2 5h3v2h3v3h2v3h4v-3h2V7h3V5h3v4h-2v5h-3v2H7v-2H4V9H2zM1 15h2v2h3v2h4v3H5v-2H3v-2H1zM23 15h-2v2h-3v2h-4v3h5v-2h2v-2h2zM11 2h2v7h-2z",
  hail: "M8 2h3v4H9v4H7v3H4V9h2V6h2zM15 5h3v4h-2v4h-2v3h-3v-4h2V9h2zM21 3h3v4h-2v4h-3V7h2zM2 15h4v4H2zM9 18h4v4H9zM17 14h4v4h-4z",
  rock: "M2 13h2v-3h3V7h3V5h4V3h4V1h5v5h-2v4h-2v4h-2v3h-3v3h-3v2H5v-2H2zM6 13v5h5v-2h2v-4h-2v-2H8v3z",
};

export function BossDraft({
  stage,
  cards,
  onSelect,
}: {
  stage: number;
  cards: readonly BossCard[];
  onSelect: (card: BossCard) => void;
}) {
  return (
    <div className="br-draft">
      <p>抽取一张卡，决定首领的额外攻击</p>
      <div className="br-cards">
        {cards.map((id, index) => {
          const card = BOSS_CARDS[id];
          return (
            <button
              type="button"
              key={id}
              style={{ "--accent": card.color } as CSSProperties}
              onClick={() => onSelect(id)}
            >
              <span
                className="br-card-art"
                style={{ backgroundImage: `url(${STAGE_ART[stage].backdrop})` }}
                aria-hidden="true"
              >
                <b>0{index + 1}</b>
                <svg viewBox="0 0 24 24" fill="currentColor" shapeRendering="crispEdges">
                  <path d={symbols[id]} fillRule="evenodd" />
                </svg>
              </span>
              <strong>{card.name}</strong>
              <span>{card.effect}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
