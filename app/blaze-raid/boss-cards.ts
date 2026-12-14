export const BOSS_CARDS = {
  pulse: {
    name: "星环脉冲",
    effect: "向四周释放环形弹幕",
    color: "#cba0ff",
  },
  thunder: {
    name: "追踪落雷",
    effect: "连续两次锁定你的位置落雷",
    color: "#ffcf55",
  },
  wave: {
    name: "震地冲击",
    effect: "沿地面向两侧发出冲击波",
    color: "#ff8559",
  },
  hail: {
    name: "极寒冰雨",
    effect: "从空中降下一排斜飞的冰雹",
    color: "#71efff",
  },
  rock: {
    name: "陨石风暴",
    effect: "在你身边降下会反弹的陨石",
    color: "#ff86aa",
  },
} as const;

export type BossCard = keyof typeof BOSS_CARDS;

export function drawBossCards(random = Math.random): BossCard[] {
  const deck = Object.keys(BOSS_CARDS) as BossCard[];
  return Array.from({ length: 3 }, () => deck.splice(Math.floor(random() * deck.length), 1)[0]);
}
