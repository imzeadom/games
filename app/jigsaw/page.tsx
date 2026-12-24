"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { PwaMenuActions } from "../pwa-register";
import { pictures, themes } from "./book";
import type { ThemeId } from "./book";
import { usePuzzle } from "./usePuzzle";
import PuzzleBoard from "./PuzzleBoard";
import { Icon } from "./Icons";
import { puzzleCounts, type PuzzleCount } from "./pieces";
import styles from "./jigsaw.module.css";

const themeIcons: Record<ThemeId, "animal" | "house" | "car" | "food"> = { animals: "animal", houses: "house", vehicles: "car", food: "food" };
const themeColors: Record<ThemeId, string> = { animals: "#f5ac55", houses: "#73cba6", vehicles: "#7fc2ec", food: "#f28b9b" };

export default function JigsawPage() {
  const game = usePuzzle();
  const [pieceFilter, setPieceFilter] = useState<PuzzleCount | null>(null);
  const [more, setMore] = useState(false);
  const [preview, setPreview] = useState(false);
  const [hint, setHint] = useState(0);
  const winActionRef = useRef<HTMLButtonElement>(null);
  const done = Boolean(game.current && game.placed.length === game.current.count);
  const nextPictures = useMemo(() => pieceFilter === null ? pictures : pictures.filter((picture) => picture.count === pieceFilter), [pieceFilter]);
  const filtered = useMemo(() => nextPictures.filter((picture) => picture.theme === game.theme), [game.theme, nextPictures]);

  useEffect(() => { if (done) winActionRef.current?.focus(); }, [done, game.roundKey]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (more) setMore(false);
        else if (game.current) { game.back(); setPreview(false); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, more]);

  const back = () => { game.back(); setPreview(false); setHint(0); };
  const start = (picture: (typeof pictures)[number]) => { game.start(picture); setPreview(false); setHint(0); };
  const next = () => { game.next(nextPictures); setPreview(false); setHint(0); };

  return <main className={`${styles.page} ${game.current ? styles.playing : styles.library}`}>
    {!game.current && <header className={styles.header}>
      <Link href="/#library" className={styles.roundButton} aria-label="返回游戏厅"><Icon name="back"/></Link>
      <h1 className={styles.logo} aria-label="拼图乐园"><span>拼</span><span>图</span><span>乐</span><span>园</span><i><Icon name="piece"/></i></h1>
      <div className={styles.headerActions}>
        <button type="button" className={styles.roundButton} aria-label={game.sound ? "关闭声音" : "打开声音"} aria-pressed={game.sound} onClick={game.toggleSound}><Icon name={game.sound ? "sound" : "mute"}/></button>
        <div className={styles.moreWrap}><button type="button" className={styles.roundButton} aria-label="更多选项" aria-expanded={more} onClick={() => setMore(!more)}><Icon name="more"/></button>
          {more && <div className={styles.moreMenu}><p>拖动拼片，或先点拼片再点它的位置。慢慢来，每一片都会找到家。</p><PwaMenuActions/></div>}
        </div>
      </div>
    </header>}

    {!game.current ? game.ready ? <section className={styles.gallery} aria-label="挑选拼图">
      <div className={styles.themeTabs} role="tablist" aria-label="拼图主题">
        {themes.map((theme) => <button key={theme.id} type="button" role="tab" aria-selected={game.theme === theme.id} className={`${styles.themeTab} ${game.theme === theme.id ? styles.themeActive : ""}`} style={{ "--theme-color": themeColors[theme.id] } as React.CSSProperties} onClick={() => game.setTheme(theme.id)}><Icon name={themeIcons[theme.id]}/><span>{theme.title}</span></button>)}
      </div>
      <div className={styles.pieceFilters} role="group" aria-label="拼图片数">
        {[null, ...puzzleCounts].map((count) => <button key={count ?? "all"} type="button" aria-pressed={pieceFilter === count} className={pieceFilter === count ? styles.pieceFilterActive : ""} onClick={() => setPieceFilter(count)}>{count === null ? "全部" : `${count}片`}</button>)}
      </div>
      <div className={`${styles.cards} ${filtered.length <= 2 ? styles.cardsCompact : ""}`}>
        {filtered.map((picture, index) => {
          const progress = game.progress[picture.id] ?? 0;
          const completed = game.completed.includes(picture.id);
          return <button type="button" className={styles.card} key={picture.id} onClick={() => start(picture)} aria-label={`${picture.title}，${picture.count}片${completed ? "，已完成" : progress ? `，已拼${progress}片` : ""}`}>
            <span className={styles.cardImage}><Image src={picture.src} alt="" fill sizes="(max-width: 620px) 46vw, (max-width: 900px) 30vw, 260px" priority={index < 4} unoptimized/><span className={styles.cardShine}/>{completed && <span className={styles.completed}><Icon name="star"/></span>}</span>
            <span className={styles.cardFoot}><b>{picture.title}</b><small><Icon name="piece"/> {picture.count}片{completed ? <em>拼好啦</em> : progress > 0 ? <em>已拼 {progress}片</em> : null}</small></span>
          </button>;
        })}
      </div>
    </section> : <div className={styles.galleryLoading} role="status">正在准备拼图…</div> : <section className={styles.game} aria-label={`${game.current.title}拼图`}>
      <div className={styles.gameTop}>
        <button type="button" className={styles.backToGallery} onClick={back}><Icon name="back"/><span>选图</span></button>
        <div className={styles.gameTitle}><b>{game.current.title}</b><span>{game.placed.length} / {game.current.count} 片</span></div>
        <div className={styles.gameActions}>
          <button type="button" className={styles.roundButton + " " + styles.gameSound} aria-label={game.sound ? "关闭声音" : "打开声音"} aria-pressed={game.sound} onClick={game.toggleSound}><Icon name={game.sound ? "sound" : "mute"}/></button>
          <div className={styles.moreWrap}><button type="button" className={styles.roundButton + " " + styles.gameSound} aria-label="更多选项" aria-expanded={more} onClick={() => setMore(!more)}><Icon name="more"/></button>
            {more && <div className={styles.moreMenu}><p>拖动拼片，或先点拼片再点它的位置。慢慢来，每一片都会找到家。</p><PwaMenuActions/></div>}
          </div>
        </div>
      </div>
      <div className={styles.boardArea}>
        <PuzzleBoard key={game.roundKey} src={game.current.src} title={game.current.title} count={game.current.count} placed={game.placed} order={game.order} onPlace={game.place} onSelect={game.playPick} hint={hint} preview={preview} completedPanel={done ? <div className={styles.winCard} role="region" aria-labelledby="winTitle"><div className={styles.confetti} aria-hidden="true"><Icon name="sparkle"/><Icon name="star"/><Icon name="sparkle"/></div><span className={styles.winStar}><Icon name="star"/></span><h2 id="winTitle">拼得真棒！</h2><p>你把 {game.current.title} 拼完整啦</p><div className={styles.winActions}><button type="button" ref={winActionRef} onClick={() => { game.restart(); setHint(0); }}><Icon name="restart"/>再玩一次</button><button type="button" className={styles.nextButton} onClick={next}>下一张<Icon name="next"/></button></div><button type="button" className={styles.winBack} onClick={back}>回到选图</button></div> : undefined}/>
      </div>
      {!done && <div className={styles.gameControls}>
        <span className={styles.help}><Icon name="sparkle"/>拖动拼片，或点拼片再点空位</span>
        <div className={styles.controlButtons}>
          <button type="button" className={preview ? styles.activeControl : ""} aria-pressed={preview} onClick={() => setPreview(!preview)}><Icon name="eye"/><span>{preview ? "收起原图" : "看原图"}</span></button>
          <button type="button" onClick={() => setHint((value) => value + 1)}><Icon name="hint"/><span>提示</span></button>
        </div>
      </div>}
      <span className={styles.live} aria-live="polite">{done ? "太棒啦，拼图完成！" : ""}</span>
    </section>}
  </main>;
}
