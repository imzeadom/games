import type { Textures } from "phaser";

// Anchor the forearm separately from the character's stride. Cache the short
// angle sequence once so the screen never has to resample pixels mid-combat.
export function prepareHero(textures: Textures.TextureManager) {
  const source = textures.get("hero").getSourceImage() as HTMLImageElement;
  const atlas = textures.createCanvas("poses", 96 * 6, 104 * 15)!;
  const ctx = atlas.getContext();
  ctx.imageSmoothingEnabled = false;
  [20, 21, 23, 21, 23, 27].forEach((top, pose) => {
    for (let i = -7; i <= 7; i++) {
      const x = 96 * pose,
        y = 104 * (i + 7);
      ctx.drawImage(source, x, 0, 96, 80, x, y + 24, 96, 80);
      if (i !== 0) {
        ctx.save();
        ctx.translate(x + 56, y + 24 + top + 10);
        ctx.clearRect(0, -10, 40, 18);
        ctx.rotate((i * Math.PI) / 18);
        ctx.drawImage(source, x + 54, top, 42, 18, -2, -10, 42, 18);
        ctx.restore();
      }
      atlas.add(pose * 15 + i + 7, 0, x, y, 96, 104);
    }
  });
}

export function prepareHit(textures: Textures.TextureManager, key: string) {
  const source = textures.get(key).getSourceImage() as HTMLImageElement;
  const { width, height } = source;
  const ctx = textures.createCanvas(key + "-hit", width, height)!.getContext();
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(255,224,166,.58)";
  ctx.fillRect(0, 0, width, height);
}
