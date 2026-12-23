"use client";

import { useState } from "react";
import { clearDrawingMemory } from "../coloring/drawings";

const GAME_STORAGE_KEYS = [
  "paper-sudoku-current-game",
  "paper-arcade-1024",
  "paper-arcade-sky-hop-best",
  "paper-arcade-block-puzzle-v1",
  "paper-arcade:blaze-raid:v1",
  "paper-arcade-coloring",
];

export function PrivacyActions() {
  const [message, setMessage] = useState("");

  const clearLocalData = async () => {
    GAME_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));

    clearDrawingMemory();
    let coloringDataCleared = true;
    if ("indexedDB" in window) {
      coloringDataCleared = await new Promise<boolean>((resolve) => {
        const request = window.indexedDB.deleteDatabase("paper-arcade-coloring");
        request.onsuccess = () => resolve(true);
        request.onerror = () => resolve(false);
        request.onblocked = () => resolve(false);
      });
    }

    if ("caches" in window) {
      const cacheNames = await window.caches.keys();
      await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
    }

    setMessage(
      coloringDataCleared
        ? "这台设备上的游戏进度和离线缓存已清除。"
        : "其他涂色页面仍在使用作品数据，请关闭这些页面后再清除一次。",
    );
  };

  return (
    <div className="privacy-actions">
      <button className="primary-button compact-button" onClick={clearLocalData}>
        清除本地游戏数据
      </button>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
