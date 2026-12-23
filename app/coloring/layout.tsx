import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "涂色乐园｜纸上游戏厅",
  description: "挑选动物、植物、怪兽、外星人和小房子线稿，用喜欢的颜色画出自己的作品。",
  alternates: { canonical: "https://games.imzeadom.chatgpt.site/coloring" },
};

export default function ColoringLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
