// Keep complete URLs here so the same art can be inlined for the file:// release.
export const CAST = {
  hero: "/blaze-raid/cast/hero.png",
  soldier: "/blaze-raid/cast/soldier.png",
  drone: "/blaze-raid/cast/drone.png",
  turret: "/blaze-raid/cast/turret.png",
  spider: "/blaze-raid/cast/spider.png",
  ship: "/blaze-raid/cast/ship.png",
  mech: "/blaze-raid/cast/mech.png",
  wolf: "/blaze-raid/cast/wolf.png",
  scorpion: "/blaze-raid/cast/scorpion.png",
  jelly: "/blaze-raid/cast/jelly.png",
  dragon: "/blaze-raid/cast/dragon.png",
  seraph: "/blaze-raid/cast/seraph.png",
};

export const STAGE_ART = [
  { backdrop: "/blaze-raid/harbor.webp", boss: "spider", hint: "长按射击，自动瞄准前方敌人" },
  { backdrop: "/blaze-raid/factory.webp", boss: "ship", hint: "红光预警时，冲刺离开危险区" },
  { backdrop: "/blaze-raid/fortress.webp", boss: "mech", hint: "二段跳躲开巨像的震荡波" },
  { backdrop: "/blaze-raid/aurora.webp", boss: "wolf", hint: "冰面湿滑，靠近断崖时提前起跳" },
  { backdrop: "/blaze-raid/canyon.webp", boss: "scorpion", hint: "留意落石，跳过反弹的弹幕" },
  { backdrop: "/blaze-raid/abyss.webp", boss: "jelly", hint: "利用浮力跳过环形弹幕" },
  { backdrop: "/blaze-raid/foundry.webp", boss: "dragon", hint: "避开喷焰，冲刺躲过魔龙俯冲" },
  { backdrop: "/blaze-raid/orbit.webp", boss: "seraph", hint: "保留爆发，清除交错弹幕" },
] as const satisfies { backdrop: string; boss: keyof typeof CAST; hint: string }[];
