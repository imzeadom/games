import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "拼图乐园｜纸上游戏厅",
  description: "挑选动物、房子、交通工具或美食主题，在 12、16、20、30 或 40 片拼图中慢慢拼出喜欢的图画。",
  alternates: { canonical: "https://games.imzeadom.chatgpt.site/jigsaw" },
  manifest: "/manifest-jigsaw.webmanifest",
};

export default function JigsawLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
