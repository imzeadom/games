import type { Metadata, Viewport } from "next";
import { SITE_URL } from "../site";

const title = "赤焰突击｜纸上游戏厅";
const description = "横版像素射击游戏。从黄昏港口一路闯到星环核心，挑战八大机甲首领。";
const url = SITE_URL + "/blaze-raid";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  icons: { icon: "/blaze-raid/icon-192.png", apple: "/blaze-raid/icon-192.png" },
  appleWebApp: { capable: true, title: "赤焰突击", statusBarStyle: "black-translucent" },
  openGraph: { title, description, url, images: [url + "/cover.webp"] },
  twitter: { card: "summary_large_image", title, description, images: [url + "/cover.webp"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#101226",
};

export default function RaidLayout({ children }: { children: React.ReactNode }) {
  return children;
}
