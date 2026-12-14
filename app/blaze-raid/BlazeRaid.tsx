"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { recordScore } from "../lib/score-history";
import {
  createGame,
  retryGame,
  selectBossCard,
  STAGES,
  DIFFICULTIES,
  type Difficulty,
  type Game,
} from "./simulation";
import { Controls, KEYS, formatScore } from "./controls";
import { CAST, STAGE_ART } from "./assets";
import { RaidAudio } from "./audio";
import { Icon, Wordmark, type IconName } from "./icons";
import { Battle } from "./Battle";
import { BossDraft } from "./BossDraft";
import "./raid.css";

const STORAGE = "paper-arcade:blaze-raid:v1";
const DEFAULT = {
  best: 0,
  cleared: 0,
  sound: true,
  music: true,
  shake: true,
  difficulty: "normal" as Difficulty,
};
type Profile = typeof DEFAULT;
type Screen =
  "title" | "loading" | "playing" | "drawing" | "paused" | "failed" | "cleared" | "error";
type Panel = "levels" | "help" | "settings";
type Run = { game: Game; initial: number };

function loadProfile(): Profile {
  const profile = { ...DEFAULT, shake: !matchMedia("(prefers-reduced-motion: reduce)").matches };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "{}");
    for (const flag of ["music", "sound", "shake"] as const) {
      if (typeof saved[flag] === "boolean") profile[flag] = saved[flag];
    }
    if (saved.difficulty === "hard") profile.difficulty = "hard";
    if (Number.isSafeInteger(saved.best)) profile.best = Math.max(0, saved.best);
    if (Number.isInteger(saved.cleared))
      profile.cleared = Math.max(0, Math.min(STAGES.length, saved.cleared));
  } catch {
    /* Private browsing can disable localStorage. */
  }
  return profile;
}

function ActionButton({
  icon,
  primary,
  children,
  onClick,
}: {
  icon?: IconName;
  primary?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className={primary ? "br-button br-primary" : "br-button"} onClick={onClick}>
      <span>
        {icon && <Icon name={icon} />}
        {children}
      </span>
    </button>
  );
}

function Tool({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button className="br-tool" type="button" aria-label={label} title={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

function Cover({
  best,
  difficulty,
  selectDifficulty,
  nextStage,
  open,
  start,
  leave,
}: {
  best: number;
  difficulty: Difficulty;
  selectDifficulty: (difficulty: Difficulty) => void;
  nextStage: number;
  open: (panel: Panel) => void;
  start: () => void;
  leave?: () => void;
}) {
  return (
    <>
      {leave && (
        <button type="button" className="br-library" onClick={leave}>
          <Icon name="back" />
          游戏大厅
        </button>
      )}
      <div className="br-embers" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 101) + "%",
              bottom: ((i * 11) % 28) + "%",
              animationDelay: -i * 0.89 + "s",
              animationDuration: 5 + (i % 7) + "s",
            }}
          />
        ))}
      </div>
      <div className="br-title">
        <h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/blaze-raid/logo.webp"
            fetchPriority="high"
            alt="赤焰突击"
            width="1280"
            height="427"
          />
          <Wordmark />
        </h1>
        <nav className="br-actions" aria-label="主菜单">
          <ActionButton primary icon="play" onClick={start}>
            {nextStage ? `继续第 ${nextStage + 1} 关` : "开始游戏"}
          </ActionButton>
          <div className="br-difficulty" role="group" aria-label="选择难度">
            {(["normal", "hard"] as const).map((mode) => (
              <button
                type="button"
                key={mode}
                aria-pressed={mode === difficulty}
                onClick={() => selectDifficulty(mode)}
              >
                <i aria-hidden="true" />
                {DIFFICULTIES[mode]}
              </button>
            ))}
          </div>
          <ActionButton icon="map" onClick={() => open("levels")}>
            关卡选择
          </ActionButton>
          <ActionButton icon="pad" onClick={() => open("help")}>
            操作说明
          </ActionButton>
        </nav>
      </div>
      <div className="br-best">
        <Icon name="trophy" />
        最高分 <b>{formatScore(best)}</b>
      </div>
      <div className="br-tips">
        <kbd>↑</kbd>
        <kbd>↓</kbd> 选择 <kbd>Enter</kbd> 确认
      </div>
    </>
  );
}

function Manual() {
  return (
    <div className="br-manual">
      <p>向右推进，抵达检查点可恢复生命。击破首领第一条血条后，抽卡决定第二阶段的额外攻击。</p>
      <p className="br-touch-note">拖动左侧摇杆移动。点按锁定射击可持续连射，再点一次解除。</p>
      {[
        ["A D", "移动", "也可使用左右方向键"],
        ["J", "射击", "按住连射，自动瞄准前方敌人"],
        ["K", "跳跃", "也可按空格，空中再按一次二段跳"],
        ["L", "冲刺", "短暂无敌，可越过断桥和弹幕"],
        ["I", "爆发", "能量满时全屏攻击，清除敌弹"],
        ["Esc", "暂停", "切回游戏后按下继续"],
      ].map(([keys, action, detail]) => (
        <div key={action}>
          <span>
            {keys.split(" ").map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
          </span>
          <b>{action}</b>
          <span>{detail}</span>
        </div>
      ))}
      <p>
        拾取 <em>＋</em> 回复生命，<em>S</em> 开启散射，<em>闪电</em> 补充能量。
      </p>
      <p>困难模式下，敌人射击更快，首领生命更高。</p>
    </div>
  );
}

function Modal({ title, close, children }: { title: string; close?: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>(".br-primary, .br-levels [data-current=true]")?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={box}
      className="br-dialog"
      aria-label={title}
      onClick={(e) => {
        if (e.target === box.current) close?.();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
    >
      <section className="br-panel">
        {close && <Tool icon="close" label="关闭" onClick={close} />}
        <h2>{title}</h2>
        {children}
      </section>
    </dialog>
  );
}

export function BlazeRaid({
  arcadeActions,
}: {
  arcadeActions?: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const [profile, setProfile] = useState(DEFAULT);
  const [screen, setScreen] = useState<Screen>("title");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [full, setFull] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [audio] = useState(() => new RaidAudio());
  const [controls] = useState(() => new Controls());
  const playing = screen === "playing";

  useEffect(() => {
    const refresh = () => {
      const saved = loadProfile();
      setProfile(saved);
      audio.configure(saved.sound, saved.music);
    };
    const syncFull = () => setFull(Boolean(document.fullscreenElement));
    refresh();
    window.addEventListener("storage", refresh);
    document.addEventListener("fullscreenchange", syncFull);
    return () => {
      window.removeEventListener("storage", refresh);
      document.removeEventListener("fullscreenchange", syncFull);
      audio.dispose();
    };
  }, [audio]);

  function save(changes: Partial<Profile>) {
    const next = { ...profile, ...changes };
    setProfile(next);
    audio.configure(next.sound, next.music);
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
    } catch {
      /* Session-only progress. */
    }
  }

  function click() {
    audio.unlock();
    audio.cue("click");
  }

  function toggle(flag: "sound" | "music" | "shake") {
    save({ [flag]: !profile[flag] });
    click();
  }

  function open(next: Panel | null) {
    click();
    setPanel(next);
  }

  function launch(game: Game, initial: number) {
    click();
    controls.reset();
    root.current?.scrollIntoView({ block: "start", behavior: "instant" });
    setPanel(null);
    setScreen("loading");
    setRun({ game, initial });
  }

  function start(stage = 0, score = 0) {
    launch(createGame(stage, score, run?.game.difficulty ?? profile.difficulty), score);
  }

  function pause() {
    if (!playing || run?.game.status !== "playing") return;
    controls.reset();
    audio.track(null);
    setScreen("paused");
  }

  function resume() {
    click();
    setScreen("playing");
  }

  function home() {
    click();
    audio.track(null);
    controls.reset();
    setScreen("title");
    setPanel(null);
    setRun(null);
  }

  function finish(game: Game) {
    const cleared = game.status === "cleared";
    save({
      best: Math.max(profile.best, game.score),
      cleared: Math.max(profile.cleared, cleared ? game.stage + 1 : 0),
    });
    recordScore({
      gameId: "blaze-raid",
      gameName: "赤焰突击",
      score: game.score,
      difficulty: DIFFICULTIES[game.difficulty],
      detail: `第 ${game.stage + 1} 关 · ${STAGES[game.stage].name} · ${cleared ? "通关" : "挑战结束"}`,
      completed: cleared,
    });
    setScreen(cleared ? "cleared" : "failed");
  }

  async function fullscreen() {
    click();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.current?.requestFullscreen) await root.current.requestFullscreen();
      else setFull(!full);
    } catch {
      setFull(!full);
    }
  }

  async function library() {
    if (full) await fullscreen();
    window.location.assign("/#library");
  }

  const handleKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !root.current) return;
    if (playing || screen === "loading") {
      const action = KEYS[e.code];
      if (action) {
        e.preventDefault();
        if (!e.repeat) controls.press(e.code, action);
      }
      if (e.code === "Escape" || e.code === "KeyP") {
        // Don't let the same Escape immediately cancel the newly opened dialog.
        e.preventDefault();
        if (!e.repeat) pause();
      }
      return;
    }
    if (e.repeat) return;
    if (screen === "paused" && !panel && e.code === "KeyP") return resume();
    const scope = root.current.querySelector("dialog[open]") ?? root.current.querySelector("nav");
    if (!scope) return;
    const options = Array.from(
      scope.querySelectorAll<HTMLButtonElement>("button:enabled:not(.br-tool)"),
    );
    if (e.code === "Enter" && document.activeElement === document.body) {
      e.preventDefault();
      options[0]?.click();
    }
    if (!options.length || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) return;
    e.preventDefault();
    const here = Math.max(
      0,
      options.findIndex((btn) => btn === document.activeElement),
    );
    const dir = e.code === "ArrowUp" || e.code === "ArrowLeft" ? -1 : 1;
    const grid = scope.querySelector(".br-levels");
    let next = (here + dir + options.length) % options.length;
    if (grid && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      if (options.length > columns) {
        next = here + dir * columns;
        if (next < 0) next += Math.ceil(options.length / columns) * columns;
        else if (next >= options.length) next %= columns;
        next = Math.min(next, options.length - 1);
      }
    }
    options[next].focus({ preventScroll: !grid });
    audio.unlock();
    audio.cue("navigate");
  });
  const lostFocus = useEffectEvent(() => {
    if (screen === "drawing") controls.reset();
    else pause();
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => handleKey(e);
    const up = (e: KeyboardEvent) => controls.release(e.code);
    const blur = () => lostFocus();
    const visibility = () => {
      if (document.hidden) blur();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [controls]);

  const game = run?.game;
  const nextStage = profile.cleared < STAGES.length ? profile.cleared : 0;
  const won = screen === "cleared";
  const final = won && game?.stage === STAGES.length - 1;
  return (
    <section
      ref={root}
      aria-label="赤焰突击"
      className={"br-root" + (full ? " br-full" : "") + (run ? " br-active" : "")}
    >
      {!run && (
        <Cover
          best={profile.best}
          difficulty={profile.difficulty}
          selectDifficulty={(difficulty) => {
            click();
            save({ difficulty });
          }}
          nextStage={nextStage}
          open={open}
          start={() => start(nextStage)}
          leave={arcadeActions ? library : undefined}
        />
      )}
      <div className="br-tools">
        <Tool
          icon={profile.sound ? "sound" : "mute"}
          label={profile.sound ? "静音" : "开启声音"}
          onClick={() => toggle("sound")}
        />
        {!run && <Tool icon="settings" label="游戏设置" onClick={() => open("settings")} />}
        <Tool
          icon={full ? "shrink" : "expand"}
          label={full ? "退出全屏" : "全屏"}
          onClick={fullscreen}
        />
        {run && <Tool icon="pause" label="暂停游戏" onClick={pause} />}
      </div>
      {run && (
        <Battle
          game={run.game}
          audio={audio}
          controls={controls}
          playing={playing}
          shake={profile.shake}
          onLoad={() => setScreen(document.hidden ? "paused" : "playing")}
          onDraw={() => {
            controls.releaseTouches();
            setScreen("drawing");
          }}
          onFinish={finish}
          onError={() => setScreen("error")}
        />
      )}
      {screen === "loading" && (
        <div role="status" className="br-loading">
          正在进入战场…
        </div>
      )}
      {screen === "drawing" && game && (
        <Modal title={STAGES[game.stage].boss + " · 第二阶段"}>
          <BossDraft
            stage={game.stage}
            cards={game.bossHand}
            onSelect={(card) => {
              if (selectBossCard(game, card)) {
                audio.unlock();
                audio.cue("boss");
                setScreen("playing");
              }
            }}
          />
        </Modal>
      )}
      {panel === "levels" && (
        <Modal title="关卡选择" close={() => open(null)}>
          <div className="br-progress">
            <Icon name="trophy" /> {profile.cleared} / {STAGES.length}
          </div>
          <div className="br-levels">
            {STAGES.map(({ name, boss }, index) => {
              const locked = index > profile.cleared;
              const art = STAGE_ART[index];
              return (
                <button
                  key={name}
                  disabled={locked}
                  data-current={index === nextStage}
                  title={locked ? "通过上一关解锁" : art.hint}
                  onClick={() => start(index)}
                  style={{ backgroundImage: `url(${art.backdrop})` }}
                >
                  <span className="br-stage-foe" style={{ backgroundImage: `url(${CAST[art.boss]})` }} />
                  <span className="br-level-head">
                    <strong>0{index + 1}</strong>
                    {index < profile.cleared ? <b>已通关</b> : <Icon name={locked ? "lock" : "play"} />}
                  </span>
                  <span className="br-level-name">
                    {name}
                    <small>首领 · {boss}</small>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="br-level-note">
            {profile.cleared === STAGES.length
              ? "全部关卡已通关，选择任意关卡再次挑战"
              : "通过上一关解锁下一关"}
          </p>
        </Modal>
      )}
      {panel === "help" && (
        <Modal title="操作说明" close={() => open(null)}>
          <Manual />
        </Modal>
      )}
      {panel === "settings" && (
        <Modal title="游戏设置" close={() => open(null)}>
          <div className="br-settings">
            {(["sound", "music", "shake"] as const).map((key, i) => (
              <button
                type="button"
                key={key}
                role="switch"
                aria-checked={profile[key]}
                onClick={() => toggle(key)}
              >
                {["游戏声音", "背景音乐", "画面震动"][i]} <i />
              </button>
            ))}
            {arcadeActions && <div>{arcadeActions}</div>}
          </div>
        </Modal>
      )}
      {!panel && screen === "paused" && run && (
        <Modal title="游戏暂停" close={resume}>
          <div className="br-actions">
            <ActionButton primary icon="play" onClick={resume}>
              继续游戏
            </ActionButton>
            <ActionButton onClick={() => start(run.game.stage, run.initial)}>重新开始本关</ActionButton>
            <ActionButton icon="pad" onClick={() => open("help")}>
              操作说明
            </ActionButton>
            <ActionButton icon="settings" onClick={() => open("settings")}>
              游戏设置
            </ActionButton>
            <ActionButton icon="back" onClick={home}>
              返回主菜单
            </ActionButton>
          </div>
        </Modal>
      )}
      {game && (won || screen === "failed") && (
        <Modal title={final ? "全关通关" : won ? "关卡完成" : "挑战失败"}>
          <div className="br-result">
            <p>
              {DIFFICULTIES[game.difficulty]} · 0{game.stage + 1} {STAGES[game.stage].name} ·{" "}
              {won ? "首领已击败" : "机甲防线未突破"}
            </p>
            <b>{formatScore(game.score)}</b>
            <p>
              本关击破 {game.kills}　·　最高分 {formatScore(profile.best)}
            </p>
          </div>
          {won && !final && (
            <div
              className="br-upcoming"
              style={{
                backgroundImage: `linear-gradient(90deg,#09112aea,#09112ac2,transparent),url(${STAGE_ART[game.stage + 1].backdrop})`,
              }}
            >
              <span>下一关 · {STAGES[game.stage + 1].name}</span>
              {STAGE_ART[game.stage + 1].hint}
            </div>
          )}
          <div className="br-actions">
            <ActionButton
              primary
              icon="play"
              onClick={() => {
                if (!won) launch(retryGame(game), run.initial);
                else if (final) start();
                else start(game.stage + 1, game.score);
              }}
            >
              {!won ? "从检查点重试" : final ? "再玩一次" : "进入下一关"}
            </ActionButton>
            <ActionButton icon="back" onClick={home}>
              返回主菜单
            </ActionButton>
          </div>
        </Modal>
      )}
      {screen === "error" && run && (
        <Modal title="战场载入失败">
          <div className="br-actions">
            <ActionButton primary onClick={() => start(run.game.stage, run.initial)}>
              重新载入
            </ActionButton>
            <ActionButton onClick={home}>返回主菜单</ActionButton>
          </div>
        </Modal>
      )}
    </section>
  );
}
