# 《赤焰突击》角色精灵

角色、敌人与首领均为本项目通过内置 ImageGen 工具生成的原创像素画。素材已裁去空白、按游戏内尺寸缩放并转为透明 PNG，保存在 [public/blaze-raid/cast](../public/blaze-raid/cast/)。

| 文件 | 帧尺寸 | 朝向及用途 |
| --- | --- | --- |
| `hero.png` | 96 × 80 | 向右，横排 6 帧，依次为待机、跑动 4 帧、腾空 |
| `soldier.png` | 74 × 72 | 向左，机械步兵 |
| `drone.png` | 76 × 48 | 向左，无人机 |
| `turret.png` | 93 × 64 | 向左，固定炮台 |
| `spider.png` | 213 × 168 | 向左，第一关首领 |
| `ship.png` | 207 × 144 | 向左，第二关首领 |
| `mech.png` | 221 × 226 | 向左，第三关首领 |
| `wolf.png` | 216 × 142 | 向左，极光冰原的冰牙战狼 |
| `scorpion.png` | 230 × 176 | 向左，赤岩峡谷的狂沙巨蝎 |
| `jelly.png` | 178 × 180 | 向左，深海遗迹的深渊水母 |
| `dragon.png` | 232 × 184 | 向左，熔岩铸炉的炽焰魔龙 |
| `seraph.png` | 230 × 220 | 向左，星环核心的星环主宰 |

主角以帧底边中点为锚点。动画帧共用缩放比例，保留了跨步腾空时脚底的空隙。以下记录生成提示词，便于延续角色风格。

## 主角参考帧

```text
Asset type: single transparent game sprite seed frame for an original retro side-scrolling action arcade platformer.
Make one isolated full-body vivid arcade pixel-art sprite of an adult female sci-fi commando in a ready idle pose, strictly facing RIGHT in side view. Windswept spiky short blue-black hair with electric blue highlights, determined expression, striking large bright red long scarf streaming to the left, tan/gold short tactical jacket over black bodysuit, dark pants with belts, tan knee pads, chunky boots, fingerless gloves, big chunky steel and gold sci-fi blaster held horizontally forward with both hands, brilliant cyan energy details on it. Muzzle clear and pointing to the RIGHT. Standing at the ready, feet planted apart. Slightly exaggerated proportions, about 4 heads tall, head and blaster big for readability. Stylish beautiful richly colored 1990s 16 bit arcade character pixel art, bold near-black chunky pixel outlines, bright saturated colors and clean square pixel clusters with selective single pixel highlights. Draw at around 90 by 80 logical pixels, nearest neighbor enlarged. Readable at 76px height. Center the complete character with transparent padding all around.
No environment, no text, no muzzle flash, no floor shadow, no outline sticker, no thin lines, no smooth painting, no blur. Transparent canvas.
```

## 主角动作图集

将参考帧放在透明画布左上方作为编辑输入。将生成的两行动作整理为一行，帧序从左到右、从上到下。

```text
Use case: sprite animation sheet. Edit this transparent canvas to fill all six slots with exactly six frames of this SAME character, side-view 16-bit arcade female commando always looking RIGHT with blaster held straight forward pointing RIGHT. Grid layout of THREE columns and TWO rows. Preserve transparency. Exact same outfit, hair, face, red scarf, boots and blaster, proportions, color palette, lighting and chunky pixel clusters. Leave transparent gutters between slots. Keep all six sprites completely separate and the same size. NO overlap.
Top left frame: keep original idle pose exactly.
Top center: Running STRIDE pose. Leaning forward, near leg bent reaching way out front, other leg stretched way back.
Top right: Running PASSING pose. Near leg on ground bent beneath body and far knee coming forward, feet crossing.
Bottom left: Running STRIDE with opposite legs now, near leg stretched way back, far leg bent reaching way out front.
Bottom center: Running PASSING pose. Far leg on ground bent beneath body and near knee coming forward, feet crossing.
Bottom right: Jump, both knees tucked up high, scarf trails down behind.
Animate the lower body and scarf, maintain a consistent upper body, hair, face and horizontal blaster position. Readable 16-bit pixel art. Strictly no motion effects, no text, no floor, no shadow, no muzzle flash, no guides and no borders.
```

## 敌人与首领

```text
Asset type: polished videogame sprite sheet containing SIX DIFFERENT enemy robot pixel art sprites on a TRANSPARENT background for an original 1990s style 16-bit side scroller arcade action game. Landscape layout, 3 columns by 2 rows with exactly six equal slots total. One complete self-contained sprite centered within each, clear margins in between each, no overlaps or clipping. Show all six enemies in profile facing to the LEFT.
Top left: Small bipedal robotic infantry soldier with steel indigo armor, tight bright red luminous visor and chunky sci-fi blaster pointing LEFT, stocky and only 3 heads tall.
Top center: small hovering round attack drone, red center lens, floating in mid-air with two side-mounted thrusters.
Top right: autonomous sturdy fixed ground sentry turret on heavy stationary squat base, big laser cannon pointing LEFT.
Bottom left: boss one, wide heavy mechanical spider tank with four sturdy arthropod legs, massive central red glowing eye, striped orange and black armor and silver cannons.
Bottom center: boss two, beautiful menacing purple and polished metallic silver airborne futuristic flying attack ship with huge wing mounted rocket engines, glowing magenta cockpit, sleek wings.
Bottom right: boss three, intimidating towering bipedal crimson red and dark steel armored mecha robot boss with huge chunky shoulders and boots, glowing yellow visor, heavy mechanical arms.
Style/medium: crisp genuine pixel art, big bold outlined pixel shapes and deep ink shadows, rich colorful 16-bit palette, hand placed highlights and specular glints, vibrant jewel-like neon red glowing details. Readable at 80px scale. Visually consistent set, clean silhouettes with thick nearly-black pixel outlines; rich detailed sprites, mechanically believable. Pixel art only, no text, no borders, no background, no labels, no ground shadows, no trails or muzzle flashes, no action effects.
```

## 冰牙战狼、狂沙巨蝎与炽焰魔龙

```text
Asset type: production videogame sprite sheet containing THREE DIFFERENT giant enemy robot boss pixel art sprites on a TRANSPARENT background for an original 1990s style 16-bit side-scroller arcade action game. Wide landscape aspect ratio 3:1. Three columns in a SINGLE horizontal row. Exactly three complete self-contained sprites centered within each of three equal square slots, clear transparent margins in between each, no overlaps or clipping. Show all three enemies in side profile facing LEFT.
Left sprite: ice biome boss, aggressive cobalt-blue and arctic-white mechanical wolf with jagged icy mane, open jaws, bright crimson eye and a power core, massive mechanical paws, standing firmly on the ground, strong and muscular, spiky tail raised to the right. Width to height 1.55 to 1.
Center sprite: canyon biome boss, colossal desert bronze-gold and crimson robotic scorpion with HUGE open pincers, menacing luminous red eyes, sturdy metal legs, a massive plated segmented tail curled up high behind its back and pointing its red stinger to the left. Width to height 1.3 to 1.
Right sprite: volcano biome boss, fearsome obsidian and bright glowing molten orange armored mechanical dragon in flight, facing LEFT with snarling jaws open, massive raised metal bat-like wings, magma vents and mighty claws, hovering in the air. Width to height 1.3 to 1.
Style/medium: crisp genuine pixel art, big bold outlined pixel shapes and deep ink shadows, rich colorful 16-bit palette, hand placed highlights and specular glints, vibrant jewel-like neon glowing details. Readable at 160px scale. Visually consistent set, clean silhouettes with thick nearly-black pixel outlines; rich detailed sprites, mechanically believable. Pixel art only, no text, no borders, no background, no labels, no ground shadows, no trails or flames, no action effects. Keep all subjects wholly within the canvas.
```

## 深渊水母与星环主宰

```text
Asset type: production videogame sprite sheet containing TWO DIFFERENT giant enemy robot boss pixel art sprites on a TRANSPARENT background for an original 1990s style 16-bit side-scroller arcade action game. Wide landscape aspect ratio 2:1. Two columns in a SINGLE horizontal row. Exactly two complete self-contained sprites centered within each of two equal square slots, clear transparent margins in between each, no overlaps or clipping. Both hovering in the air, turned toward the LEFT in three-quarter profile.
LEFT sprite: underwater biome boss, majestic terrifying bioluminescent purple machine jellyfish, massive armored bell shaped head, large red glowing eye, luminous turquoise lights, chunky articulated mechanical tentacles curling beneath with blue electric tips, dark purple and fuchsia highlights. Compact, square silhouette.
RIGHT sprite: space biome final boss, immaculate white and polished gold mechanical angel mecha with enormous articulated golden-edged mechanical feather wings flaring behind, regal RX-robot face with a piercing neon red visor, huge golden halo ring above its head, dark joints, bulky white and gold arms and legs and red gem on its chest. Wings raised up high in the air. Intimidating, powerful, imposing. Compact, square silhouette.
Style/medium: crisp genuine pixel art, big bold outlined pixel shapes and deep ink shadows, rich colorful 16-bit palette, hand placed highlights and specular glints, vibrant jewel-like neon glowing details. Readable at 160px scale. Visually consistent set, clean silhouettes with thick nearly-black pixel outlines; rich detailed sprites, mechanically believable. Pixel art only, no text, no borders, no background, no labels, no ground shadows, no trails or flames, no action effects. Keep all subjects wholly within the canvas.
```
