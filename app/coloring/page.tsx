"use client";

import Link from "next/link";
import NextImage from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, ToolIcon } from "./icons";
import { loadOutline, pictures, themes, type Picture } from "./book";
import { loadDrawing, saveDrawing } from "./drawings";
import { ColoringEngine, type Tool } from "./paint";
import { PwaMenuActions } from "../pwa-register";
import styles from "./coloring.module.css";

type ColorChoice = { value: string; title: string };
const palette: ColorChoice[] = [
  { value: "#ff5b55", title: "番茄红" }, { value: "#ff8b36", title: "橘子橙" },
  { value: "#ffc43d", title: "向日葵黄" }, { value: "#fff06a", title: "柠檬黄" },
  { value: "#ed7ba8", title: "草莓粉" }, { value: "#a779e9", title: "葡萄紫" },
  { value: "#4c89e8", title: "晴空蓝" }, { value: "#83cdf0", title: "浅海蓝" },
  { value: "#39c3ba", title: "薄荷绿" }, { value: "#49ae6a", title: "叶子绿" },
  { value: "#9bc94d", title: "青苹果绿" }, { value: "#f1c7a2", title: "桃子色" },
  { value: "#a66d49", title: "可可棕" }, { value: "#292538", title: "墨水色" },
  { value: "#ffffff", title: "白色" },
];
const tools: { id: Tool; name: string }[] = [
  { id: "fill", name: "填色" }, { id: "brush", name: "画笔" }, { id: "crayon", name: "蜡笔" }, { id: "stars", name: "星星" }, { id: "eraser", name: "橡皮" },
];

export default function ColoringPage() {
  const [picture, setPicture] = useState<Picture>(pictures[0]);
  const [storageChecked, setStorageChecked] = useState(false);
  const [themeId, setThemeId] = useState<string>(themes[0].id);
  const [tool, setTool] = useState<Tool>("fill");
  const [color, setColor] = useState("#ff8b36");
  const [customColor, setCustomColor] = useState("#ff8b36");
  const [brushSize, setBrushSize] = useState(44);
  const [readyPicture, setReadyPicture] = useState("");
  const ready = readyPicture === picture.id;
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [savedThumbs, setSavedThumbs] = useState<Record<string, string>>({});
  const [more, setMore] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [toast, setToast] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outlineRef = useRef<HTMLCanvasElement | null>(null);
  const printDialogRef = useRef<HTMLDialogElement>(null);
  const printCanvasRef = useRef<HTMLCanvasElement>(null);
  const printChoiceRef = useRef<"original" | "colored">("colored");
  const engineRef = useRef<ColoringEngine | null>(null);
  const loadId = useRef(0);
  const enginePictureId = useRef("");
  const pointerRef = useRef<number | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announce = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1700);
  }, []);
  const syncHistory = useCallback(() => {
    setCanUndo(Boolean(engineRef.current?.canUndo));
    setCanRedo(Boolean(engineRef.current?.canRedo));
  }, []);
  const saveCurrent = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || enginePictureId.current !== picture.id) return;
    void saveDrawing(picture.id, engine.snapshot()).then(syncHistory).catch(() => announce("暂时存不下来，作品还在画板上哦"));
    try { localStorage.setItem("paper-arcade-coloring", picture.id); } catch { announce("作品会留在画板上，刷新后可能不见哦"); }
    syncHistory();
  }, [announce, picture.id, syncHistory]);

  useEffect(() => {
    let cancelled = false;
    const restoreRecent = async () => {
      await Promise.resolve();
      if (cancelled) return;
      try {
        const stored = localStorage.getItem("paper-arcade-coloring");
        const recent = pictures.find((item) => item.id === stored);
        if (recent) {
          setPicture(recent);
          setThemeId(recent.theme);
        }
      } catch {
        // The page remains usable when browser storage is unavailable.
      }
      setStorageChecked(true);
    };
    void restoreRecent();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!storageChecked) return;
    const requestId = ++loadId.current;
    let cancelled = false;
    engineRef.current = null;
    enginePictureId.current = "";
    const initialize = async () => {
      try {
        const [outline, saved] = await Promise.all([loadOutline(picture), loadDrawing(picture.id)]);
        if (cancelled || requestId !== loadId.current || !canvasRef.current) return;
        let savedImage: HTMLImageElement | undefined;
        let savedUrl: string | undefined;
        if (saved) {
          savedUrl = URL.createObjectURL(saved);
          savedImage = new window.Image(); savedImage.src = savedUrl;
          try { await savedImage.decode(); } catch { savedImage = undefined; }
        }
        if (cancelled || requestId !== loadId.current || !canvasRef.current) { if (savedUrl) URL.revokeObjectURL(savedUrl); return; }
        const engine = new ColoringEngine(canvasRef.current, outline, savedImage);
        outlineRef.current = outline;
        if (savedUrl) URL.revokeObjectURL(savedUrl);
        engineRef.current = engine;
        enginePictureId.current = picture.id;
        try { localStorage.setItem("paper-arcade-coloring", picture.id); } catch { /* Drawing can continue without local storage. */ }
        setReadyPicture(picture.id); syncHistory();
      } catch {
        if (!cancelled && requestId === loadId.current) announce("这张画没打开，再点一次试试");
      }
    };
    void initialize();
    return () => { cancelled = true; };
  }, [picture, storageChecked, announce, syncHistory]);

  useEffect(() => {
    const dialog = printDialogRef.current;
    if (!dialog) return;
    if (printDialogOpen && !dialog.open) dialog.showModal();
    if (!printDialogOpen && dialog.open) dialog.close();
  }, [printDialogOpen]);

  useEffect(() => {
    if (!printDialogOpen || !ready) return;
    const coloredPreview = document.querySelector<HTMLCanvasElement>(`[data-print-preview="colored"]`);
    const originalPreview = document.querySelector<HTMLCanvasElement>(`[data-print-preview="original"]`);
    const colored = canvasRef.current;
    const outline = outlineRef.current;
    for (const [preview, source] of [[coloredPreview, colored], [originalPreview, outline]] as const) {
      const context = preview?.getContext("2d");
      if (!preview || !context || !source) continue;
      context.fillStyle = "#fff";
      context.fillRect(0, 0, preview.width, preview.height);
      context.drawImage(source, 0, 0, preview.width, preview.height);
    }
  }, [printDialogOpen, ready, picture.id]);

  useEffect(() => {
    const canvas = printCanvasRef.current;
    if (!canvas) return;
    const renderPrint = () => {
      const context = canvas.getContext("2d");
      const source = printChoiceRef.current === "original" ? outlineRef.current : canvasRef.current;
      if (!context || !source) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
    };
    const onAfterPrint = () => {
      printChoiceRef.current = "colored";
      setPrintDialogOpen(false);
    };
    window.addEventListener("beforeprint", renderPrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", renderPrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, []);

  useEffect(() => {
    if (!gallery) return;
    let cancelled = false;
    const currentPictures = themes.find((theme) => theme.id === themeId)?.pictures ?? [];
    const buildSavedThumbs = async () => {
      const entries = await Promise.all(currentPictures.map(async (item) => {
        try {
          const saved = await loadDrawing(item.id);
          if (!saved) return undefined;
          const outline = await loadOutline(item);
          const image = new window.Image();
          const url = URL.createObjectURL(saved);
          image.src = url;
          try { await image.decode(); } finally { URL.revokeObjectURL(url); }
          const preview = document.createElement("canvas");
          preview.width = 240; preview.height = 180;
          const context = preview.getContext("2d");
          if (!context) return undefined;
          context.drawImage(image, 0, 0, preview.width, preview.height);
          context.drawImage(outline, 0, 0, preview.width, preview.height);
          return [item.id, preview.toDataURL("image/png")] as const;
        } catch {
          return undefined;
        }
      }));
      if (!cancelled) setSavedThumbs((current) => ({ ...current, ...Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => Boolean(entry))) }));
    };
    void buildSavedThumbs();
    return () => { cancelled = true; };
  }, [gallery, themeId]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
      if (gallery || printDialogOpen) return;
      event.preventDefault();
      const engine = engineRef.current;
          if (!engine || enginePictureId.current !== picture.id) return;
      if (event.shiftKey) engine.redo(); else engine.undo();
      syncHistory(); saveCurrent();
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [gallery, printDialogOpen, picture.id, saveCurrent, syncHistory]);

  const selectPicture = (next: Picture) => {
    setReadyPicture("");
    setThemeId(next.theme); setPicture(next); setGallery(false);
  };
  const currentTheme = themes.find((theme) => theme.id === picture.theme) ?? themes[0];
  const pictureIndex = currentTheme.pictures.findIndex((item) => item.id === picture.id);
  const stepPicture = (step: number) => selectPicture(currentTheme.pictures[(pictureIndex + step + currentTheme.pictures.length) % currentTheme.pictures.length]);
  const pointerPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 1200 / rect.width, y: (event.clientY - rect.top) * 900 / rect.height };
  };
  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready || !engineRef.current || event.button !== 0 || pointerRef.current !== null) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); pointerRef.current = event.pointerId;
    const point = pointerPoint(event); engineRef.current.begin(point.x, point.y, { tool, color, size: brushSize });
    if (tool === "fill") { saveCurrent(); syncHistory(); }
  };
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerRef.current !== event.pointerId) return;
    const point = pointerPoint(event); engineRef.current?.move(point.x, point.y);
  };
  const finishPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerRef.current !== event.pointerId) return;
    pointerRef.current = null;
    if (engineRef.current?.end()) saveCurrent();
    syncHistory();
  };
  const undo = () => { if (engineRef.current?.undo()) saveCurrent(); syncHistory(); };
  const redo = () => { if (engineRef.current?.redo()) saveCurrent(); syncHistory(); };
  const clear = () => { if (engineRef.current?.clear()) saveCurrent(); syncHistory(); setConfirmClear(false); };
  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas || !ready || enginePictureId.current !== picture.id || !engineRef.current) return;
    canvas.toBlob((blob) => {
      if (!blob) { announce("保存没成功，再试一次吧"); return; }
      const url = URL.createObjectURL(blob); const link = document.createElement("a");
      link.href = url; link.download = `涂色乐园-${picture.name}.png`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); announce("画好啦，收进作品夹！");
    }, "image/png");
  };
  const printPicture = (choice: "original" | "colored") => {
    if (!ready || enginePictureId.current !== picture.id) return;
    printChoiceRef.current = choice;
    setPrintDialogOpen(false);
    requestAnimationFrame(() => window.print());
  };

  return <main className={styles.desk}>
    <header className={styles.header}>
      <div className={styles.brand}><Link className={styles.back} href="/#library" aria-label="返回游戏厅"><Icon name="back" /></Link><h1><NextImage src="/coloring/logo.webp" alt="涂色乐园" width={900} height={247} priority unoptimized /></h1></div>
      <div className={styles.actions}>
        <button type="button" className={styles.galleryButton} onClick={() => setGallery(true)}><Icon name="gallery"/><span>选图</span></button>
        <button type="button" className={styles.saveButton} onClick={download} disabled={!ready}><Icon name="save"/><span>保存作品</span></button>
        <button type="button" className={styles.printButton} onClick={() => setPrintDialogOpen(true)} disabled={!ready} aria-label="打印" title="打印"><Icon name="print"/><span>打印</span></button>
        <div className={styles.moreWrap}><button type="button" className={styles.moreButton} aria-label="更多" aria-expanded={more} onClick={() => setMore(!more)}><Icon name="more"/></button>
          {more && <div className={styles.moreMenu}><p>选个颜色，点一下填色，或按住画笔慢慢涂。</p><PwaMenuActions /></div>}
        </div>
      </div>
    </header>
    <section className={styles.playArea} aria-label="涂色画板">
      <aside className={styles.toolTray} aria-label="画笔工具">
        {tools.map((item) => <button type="button" key={item.id} className={`${styles.toolButton} ${tool === item.id ? styles.toolSelected : ""}`} aria-pressed={tool === item.id} onClick={() => setTool(item.id)}><ToolIcon tool={item.id}/><span>{item.name}</span></button>)}
        {tool !== "fill" && <div className={styles.sizes} aria-label="画笔粗细">{[18, 44, 82].map((size) => <button key={size} type="button" aria-label={size === 18 ? "细" : size === 44 ? "中" : "粗"} aria-pressed={brushSize === size} className={brushSize === size ? styles.sizeSelected : ""} onClick={() => setBrushSize(size)}><i style={{ width: `${Math.max(7, size / 4)}px`, height: `${Math.max(7, size / 4)}px` }}/></button>)}</div>}
      </aside>
      <div className={styles.paperStack}>
        <div className={styles.tapeLeft} aria-hidden="true"/><div className={styles.tapeRight} aria-hidden="true"/>
        <div className={styles.paper}><canvas ref={canvasRef} className={`${styles.canvas} ${ready ? "" : styles.canvasLoading}`} aria-label={`${picture.name}涂色画纸`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={finishPointer} onPointerCancel={finishPointer} onLostPointerCapture={finishPointer}/>{!ready && <div className={styles.loading}>画纸准备中…</div>}</div>
      </div>
      <aside className={styles.palette} aria-label="颜色">
        <div className={styles.paletteGrid}>{palette.map((swatch) => <button key={swatch.value} type="button" aria-label={swatch.title} aria-pressed={color === swatch.value} title={swatch.title} className={`${styles.swatch} ${color === swatch.value ? styles.swatchSelected : ""} ${swatch.value === "#ffffff" ? styles.whiteSwatch : ""}`} style={{ "--swatch": swatch.value } as React.CSSProperties} onClick={() => setColor(swatch.value)}>{color === swatch.value && <Icon name="check"/>}</button>)}
          <label className={styles.customSwatch} title="自己挑颜色"><Icon name="palette"/><input type="color" aria-label="自选颜色" value={customColor} onChange={(event) => { setCustomColor(event.target.value); setColor(event.target.value); }}/></label>
        </div>
      </aside>
    </section>
    <nav className={styles.controls} aria-label="画作控制">
      <div className={styles.history}><button type="button" aria-label="撤销" disabled={!canUndo} onClick={undo}><Icon name="undo"/></button><button type="button" aria-label="重做" disabled={!canRedo} onClick={redo}><Icon name="redo"/></button></div>
      <div className={styles.pageNav}><button type="button" aria-label="上一张" onClick={() => stepPicture(-1)}><Icon name="prev"/></button><span className={styles.currentPicture}><Icon name="paw"/><b>{picture.name}</b><small>{pictureIndex + 1} / {currentTheme.pictures.length}</small></span><button type="button" aria-label="下一张" onClick={() => stepPicture(1)}><Icon name="next"/></button></div>
      <button type="button" className={styles.clearButton} onClick={() => setConfirmClear(true)} disabled={!ready}><Icon name="clear"/><span>清空</span></button>
    </nav>
    {gallery && <div className={styles.modalBackdrop} role="presentation" onPointerDown={(event) => { if (event.target === event.currentTarget) setGallery(false); }}><section className={styles.galleryDialog} role="dialog" aria-modal="true" aria-labelledby="galleryTitle"><header className={styles.dialogHeader}><h2 id="galleryTitle">挑一张喜欢的画</h2><button type="button" aria-label="关闭选图" onClick={() => setGallery(false)}><Icon name="close"/></button></header><div className={styles.themeTabs}>{themes.map((theme) => <button type="button" key={theme.id} className={themeId === theme.id ? styles.themeActive : ""} aria-pressed={themeId === theme.id} onClick={() => setThemeId(theme.id)}>{theme.name}</button>)}</div><div className={styles.pictureGrid}>{(themes.find((theme) => theme.id === themeId)?.pictures ?? []).map((item, index) => <button type="button" key={item.id} className={`${styles.pictureCard} ${picture.id === item.id ? styles.pictureActive : ""}`} aria-pressed={picture.id === item.id} onClick={() => selectPicture(item)}><span className={styles.thumb}><NextImage src={savedThumbs[item.id] ?? item.src} alt="" width={100} height={100} unoptimized loading={index > 3 ? "lazy" : "eager"}/></span><b>{item.name}</b><small>{index + 1} / 8</small></button>)}</div></section></div>}
    {confirmClear && <div className={styles.modalBackdrop} role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setConfirmClear(false); }}><section className={styles.confirmDialog} role="dialog" aria-modal="true" aria-labelledby="clearTitle"><div className={styles.confirmIcon}><Icon name="clear"/></div><h2 id="clearTitle">要把这张画擦干净吗？</h2><p>清空后也可以按撤销找回来。</p><div><button type="button" onClick={() => setConfirmClear(false)}>再想想</button><button type="button" onClick={clear}>清空画纸</button></div></section></div>}
    <dialog ref={printDialogRef} className={styles.printDialog} aria-labelledby="printTitle" onClose={() => setPrintDialogOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setPrintDialogOpen(false); }}>
      <header className={styles.dialogHeader}><h2 id="printTitle">选一张打印</h2><button type="button" aria-label="关闭打印选项" onClick={() => setPrintDialogOpen(false)}><Icon name="close"/></button></header>
      <div className={styles.printChoices}>
        <button type="button" className={styles.printChoice} onClick={() => printPicture("original")} disabled={!ready}><canvas data-print-preview="original" width="240" height="180"/><b>打印原图</b></button>
        <button type="button" className={styles.printChoice} onClick={() => printPicture("colored")} disabled={!ready}><canvas data-print-preview="colored" width="240" height="180"/><b>打印涂色图</b></button>
      </div>
    </dialog>
    <section className={styles.printPage} aria-hidden="true"><canvas ref={printCanvasRef} width="1200" height="900"/></section>
    {toast && <div className={styles.toast} role="status"><Icon name="check"/>{toast}</div>}
  </main>;
}
