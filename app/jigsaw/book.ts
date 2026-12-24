import type { PuzzleCount } from './pieces';

export type ThemeId = 'animals' | 'houses' | 'vehicles' | 'food';

export type Picture = {
  id: string;
  theme: ThemeId;
  title: string;
  src: string;
  count: PuzzleCount;
};

export const themes: { id: ThemeId; title: string }[] = [
  { id: 'animals', title: '动物' },
  { id: 'houses', title: '房子' },
  { id: 'vehicles', title: '交通工具' },
  { id: 'food', title: '美食' },
];

const names: Record<ThemeId, string[]> = {
  animals: ['小狮子', '熊猫吃竹子', '小象玩水', '小兔拔萝卜', '长颈鹿', '秋叶狐狸', '围巾企鹅', '小猫玩线球', '虎鲸跳水', '小熊吃蜜', '孔雀开屏', '小三角龙', '小熊猫', '荷塘青蛙', '海龟探险', '雨林鹦鹉'],
  houses: ['红顶小屋', '蘑菇屋', '彩虹城堡', '海边木屋', '森林树屋', '雪中木屋', '海岸灯塔', '风车小屋', '南瓜屋', '姜饼屋', '江南水乡', '海底宫殿', '茶壶小屋', '极光冰屋', '星空天文台', '花街面包店'],
  vehicles: ['消防车', '校车', '小火车', '螺旋桨飞机', '帆船', '挖掘机', '拖拉机', '潜水艇', '直升机', '冰淇淋车', '热气球', '火箭', '山间缆车', '彩虹电车', '海港轮船', '月球车'],
  food: ['草莓蛋糕', '冰淇淋', '汉堡包', '水果篮', '披萨', '松饼', '汤面', '小熊面包', '甜甜圈', '熊猫包子', '橙汁', '便当', '水果挞', '小熊咖喱饭', '饺子宴', '夏日刨冰'],
};

const counts: PuzzleCount[] = [12, 12, 12, 12, 12, 12, 16, 16, 16, 16, 20, 20, 30, 30, 40, 40];

export const pictures: Picture[] = themes.flatMap(({ id: theme }) =>
  names[theme].map((title, index) => ({
    id: `${theme}-${String(index + 1).padStart(2, '0')}`,
    theme,
    title,
    src: `/jigsaw/${theme}-${String(index + 1).padStart(2, '0')}.webp`,
    count: counts[index],
  })),
);

export function createOrder(count: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return order;
}
