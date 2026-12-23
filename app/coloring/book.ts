export type Picture = {
  id: string;
  name: string;
  src: string;
  theme: string;
};

const groups = [
  { id: 'animals', name: '动物', names: ['招手小猫', '兔子抱萝卜', '小熊抱心', '大象举花', '小狮子', '小狗', '喷水鲸鱼', '猫头鹰'] },
  { id: 'plants', name: '植物', names: ['向日葵', '苹果树', '仙人掌', '郁金香', '蘑菇', '草莓', '南瓜', '椰子树'] },
  { id: 'monsters', name: '怪兽', names: ['毛毛怪', '独眼飞怪', '小飞龙', '果冻叠叠乐', '围巾雪怪', '三眼怪', '小恐龙', '独角兽'] },
  { id: 'aliens', name: '外星人', names: ['飞碟', '举旗外星人', '星球章鱼', '火箭', '月球车', '太空兔', '机器人', '星球气球'] },
  { id: 'houses', name: '房子', names: ['小屋', '城堡', '蘑菇屋', '灯塔', '树屋', '冰屋', '风车', '糖果屋'] },
  { id: 'vehicles', name: '交通工具', names: ['小汽车', '火车', '飞机', '帆船', '消防车', '热气球', '直升机', '挖掘机'] },
] as const;

export const pictures: Picture[] = groups.flatMap((group) =>
  group.names.map((name, index) => ({
    id: `${group.id}-${index + 1}`,
    name,
    src: `/coloring/pages/${group.id}-${index + 1}.svg`,
    theme: group.id,
  })),
);

export const themes = groups.map((group) => ({
  id: group.id,
  name: group.name,
  pictures: pictures.filter((picture) => picture.theme === group.id),
}));

const ink = '#292538';

function drawDecorations(ctx: CanvasRenderingContext2D, picture: Picture) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = 'transparent';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const heart = (x: number, y: number, scale: number, rotation = 0) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); ctx.scale(scale, scale); ctx.lineWidth = 9 / scale;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-8, 4, -18, -3, -13, -12);
    ctx.bezierCurveTo(-9, -19, -2, -14, 0, -9); ctx.bezierCurveTo(5, -18, 14, -16, 16, -8);
    ctx.bezierCurveTo(18, 0, 8, 8, 0, 12); ctx.closePath(); ctx.stroke(); ctx.restore();
  };
  const star = (x: number, y: number, radius: number, points = 4) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / points;
      const r = i % 2 === 0 ? radius : radius * 0.48;
      const px = x + Math.cos(angle) * r; const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
  };
  const flower = (x: number, y: number, scale: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineWidth = 9 / scale;
    const polar = (angle: number, radius: number) => ({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      const start = polar(a - Math.PI / 5, 25);
      const c1 = polar(a - Math.PI / 10, 48);
      const c2 = polar(a + Math.PI / 10, 48);
      const tipEnd = polar(a + Math.PI / 5, 25);
      if (i === 0) ctx.moveTo(start.x, start.y);
      ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, tipEnd.x, tipEnd.y);
    }
    ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  };
  const footprint = (x: number, y: number, scale: number, rotation = -0.3) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineWidth = 9 / scale;
    ctx.rotate(rotation);
    ctx.beginPath(); ctx.ellipse(0, 12, 25, 20, 0, 0, Math.PI * 2); ctx.stroke();
    for (const [dx, dy, rx, ry] of [[-29, -12, 10, 13], [-10, -24, 10, 13], [12, -23, 10, 13], [31, -10, 10, 13]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };

  if (picture.theme === 'animals') {
    heart(145, 175, 3.2, -0.25); star(1042, 175, 43); star(1090, 238, 21);
    footprint(145, 738, 1.4, -0.4); flower(1050, 738, 1.08);
  } else if (picture.theme === 'plants') {
    flower(150, 175, 1.08); heart(1050, 175, 2.9, 0.2);
    flower(150, 738, 1.08); star(1050, 738, 42, 5);
  } else if (picture.theme === 'monsters') {
    heart(145, 175, 2.9, -0.2); star(1040, 175, 42); star(1090, 238, 21);
    star(150, 738, 40, 5); flower(1050, 738, 1.05);
  } else if (picture.theme === 'aliens') {
    star(145, 175, 42); star(1040, 175, 42); star(1090, 238, 21);
    heart(150, 738, 2.75, 0.2); star(1050, 738, 40, 5);
  } else if (picture.theme === 'houses') {
    heart(145, 175, 2.9, -0.2); star(1040, 175, 42);
    flower(150, 738, 1.05); heart(1050, 738, 2.75, 0.15);
  } else {
    star(145, 175, 42); heart(1050, 175, 2.8, 0.2);
    star(150, 738, 40, 5); flower(1050, 738, 1.05);
  }
  ctx.restore();
}

export async function loadOutline(picture: Picture): Promise<HTMLCanvasElement> {
  const response = await fetch(picture.src);
  if (!response.ok) throw new Error(`Could not load coloring page: ${picture.src}`);
  const svg = new Blob([await response.text()], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable');
    const side = 790;
    ctx.drawImage(image, 600 - side / 2, 450 - side / 2, side, side);
    drawDecorations(ctx, picture);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
