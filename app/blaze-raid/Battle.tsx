import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import type { RaidAudio } from "./audio";
import { type Controls, type Action, formatScore } from "./controls";
import { STAGES, DASH_CD, MAX_HP, WIDTH, type Game } from "./simulation";
import { Icon } from "./icons";
import { BOSS_CARDS } from "./boss-cards";

function readHud(game: Game) {
  const boss = game.bossActive && game.enemies.find((e) => e.kind === "boss");
  const p = game.player;
  return {
    hp: p.hp,
    score: game.score,
    combo: game.combo,
    spread: Math.ceil(p.spread / 60),
    energy: p.energy,
    cooldown: p.dashCooldown,
    progress: Math.round((game.camera / (game.width - WIDTH)) * 100),
    boss: boss ? boss.hp / boss.maxHp : null,
    card: game.bossCard ? BOSS_CARDS[game.bossCard] : null,
  };
}

const pads = [
  ["dash", "冲刺", "dash"],
  ["burst", "爆发", "burst"],
  ["jump", "跳跃", "jump"],
  ["fire", "射击", "fire"],
] as const;

function Stick({ controls }: { controls: Controls }) {
  const pointer = useRef<number | null>(null);
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (pointer.current !== e.pointerId) return;
    const stick = e.currentTarget;
    const bounds = stick.getBoundingClientRect();
    const { x, y } = controls.steer(
      e.pointerId,
      (2 * (e.clientX - bounds.left)) / bounds.width - 1,
      (2 * (e.clientY - bounds.top)) / bounds.height - 1,
    );
    stick.style.setProperty("--stick-x", x * 50 + "%");
    stick.style.setProperty("--stick-y", y * 50 + "%");
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    controls.release(e.pointerId);
    e.currentTarget.style.removeProperty("--stick-x");
    e.currentTarget.style.removeProperty("--stick-y");
    delete e.currentTarget.dataset.active;
  }
  return (
    <button
      type="button"
      className="br-stick"
      aria-label="左右移动摇杆"
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.active = "true";
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span />
    </button>
  );
}

function TouchPad({
  controls,
  cooldown,
  energy,
  fireLocked,
  toggleFire,
}: {
  controls: Controls;
  cooldown: number;
  energy: number;
  fireLocked: boolean;
  toggleFire: () => void;
}) {
  useEffect(() => {
    if (!fireLocked) return;
    controls.setFireLock(true);
    return () => controls.setFireLock(false);
  }, [controls, fireLocked]);

  function press(button: HTMLButtonElement, id: number, action: Action) {
    button.setPointerCapture(id);
    button.dataset.pressed = "true";
    controls.press(id, action);
  }
  function release(button: HTMLButtonElement, id: number) {
    controls.release(id);
    delete button.dataset.pressed;
  }
  return (
    <div className="br-touch" onContextMenu={(e) => e.preventDefault()}>
      <Stick controls={controls} />
      <button
        type="button"
        className="br-fire-lock"
        aria-label="锁定射击"
        aria-pressed={fireLocked}
        onPointerDown={(e) => {
          // A second finger may not generate a click while the stick is held.
          e.preventDefault();
          toggleFire();
        }}
        onClick={(e) => {
          if (e.detail === 0) toggleFire();
        }}
      >
        <Icon name={fireLocked ? "lock" : "unlock"} />
        <small>{fireLocked ? "已锁定" : "锁定射击"}</small>
      </button>
      {pads.map(([action, label, icon]) => (
        <button
          type="button"
          key={action}
          className={"br-" + action}
          aria-label={label}
          data-charging={action === "dash" ? cooldown > 0 : action === "burst" && energy < 100}
          onPointerDown={(e) => {
            e.preventDefault();
            press(e.currentTarget, e.pointerId, action);
          }}
          onPointerUp={(e) => release(e.currentTarget, e.pointerId)}
          onPointerCancel={(e) => release(e.currentTarget, e.pointerId)}
          onLostPointerCapture={(e) => {
            if (e.currentTarget.dataset.pressed) release(e.currentTarget, e.pointerId);
          }}
        >
          <Icon name={icon} />
          <small>{action === "fire" && fireLocked ? "连射中" : label}</small>
        </button>
      ))}
    </div>
  );
}

type BattleProps = {
  game: Game;
  controls: Controls;
  audio: RaidAudio;
  playing: boolean;
  shake: boolean;
  onLoad: () => void;
  onDraw: () => void;
  onError: () => void;
  onFinish: (game: Game) => void;
};

export function Battle({
  game,
  controls,
  audio,
  playing,
  shake,
  onLoad,
  onDraw,
  onFinish,
  onError,
}: BattleProps) {
  const host = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState(() => readHud(game));
  const [fireLocked, setFireLocked] = useState(false);
  const options = useEffectEvent(() => ({ playing, shake }));
  const ready = useEffectEvent(onLoad);
  const end = useEffectEvent(onFinish);
  const draw = useEffectEvent(onDraw);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    let gone = false;
    let dispose: (() => void) | undefined;
    import("./runtime")
      .then(({ mount }) => {
        if (gone || !host.current) return;
        dispose = mount(host.current, game, controls, audio, {
          options: () => options(),
          ready: () => {
            if (!gone) ready();
          },
          hud: () => {
            if (!gone) setHud(readHud(game));
          },
          draw: () => {
            if (!gone) draw();
          },
          finish: () => {
            if (!gone) end(game);
          },
          error: () => {
            if (!gone) fail();
          },
        });
      })
      .catch((error) => {
        console.error(error);
        if (!gone) fail();
      });
    return () => {
      gone = true;
      dispose?.();
      audio.track(null);
    };
  }, [game, controls, audio]);

  const boss = hud.boss !== null;
  useEffect(() => {
    audio.track(playing ? game.stage : null, boss);
  }, [audio, playing, game.stage, boss]);

  const stage = STAGES[game.stage];
  return (
    <>
      <div className="br-frame">
        <div ref={host} className="br-canvas" aria-label={stage.name + "战场"} />
        <div className="br-hud">
          <div className="br-vitals">
            <div className="br-hp" aria-label={"生命 " + hud.hp}>
              {Array.from({ length: MAX_HP }, (_, i) => (
                <span key={i} className={i >= hud.hp ? "br-lost" : ""}>
                  <Icon name="heart" />
                </span>
              ))}
            </div>
            <div
              className="br-meter"
              aria-label={"爆发能量 " + hud.energy}
              data-ready={hud.energy === 100}
            >
              <Icon name="burst" />
              <i>
                <b style={{ width: hud.energy + "%" }} />
              </i>
            </div>
            <div
              className="br-meter"
              aria-label={hud.cooldown ? "冲刺冷却中" : "可冲刺"}
              data-ready={!hud.cooldown}
            >
              <Icon name="dash" />
              <i>
                <b style={{ width: 100 * (1 - hud.cooldown / DASH_CD) + "%" }} />
              </i>
            </div>
            {hud.spread > 0 && <span className="br-spread">散射 {hud.spread}s</span>}
          </div>
          <div className="br-mission">
            {game.difficulty === "hard" && <span className="br-hard">困难</span>}
            {boss ? (
              <>
                <strong>
                  <span className="br-boss-label">BOSS </span>
                  {hud.card ? 2 : 1}/2
                </strong>{" "}
                {stage.boss}
              </>
            ) : (
              <>
                <strong>0{game.stage + 1}</strong> {stage.name}
              </>
            )}
            <i>
              <b
                className={boss ? "br-red" : ""}
                style={{ width: (hud.boss !== null ? hud.boss * 100 : hud.progress) + "%" }}
              />
            </i>
            {boss && hud.card && (
              <span className="br-card-name" style={{ color: hud.card.color }}>
                {hud.card.name}
              </span>
            )}
          </div>
          <div className="br-points">
            {formatScore(hud.score)}
            {hud.combo > 1 && <em key={hud.combo}>{hud.combo} 连击</em>}
          </div>
        </div>
        <div className="br-keys">
          <span>
            <kbd>A</kbd>
            <kbd>D</kbd> 移动
          </span>
          <span>
            <kbd>J</kbd> 连射
          </span>
          <span>
            <kbd>K</kbd> 二段跳
          </span>
          <span>
            <kbd>L</kbd> 冲刺
          </span>
          <span>
            <kbd>I</kbd> 爆发
          </span>
          <span>
            <kbd>Esc</kbd> 暂停
          </span>
        </div>
      </div>
      <div className="br-portrait-note">
        <Icon name="pad" /> 横屏可放大游戏画面
      </div>
      {playing && (
        <TouchPad
          controls={controls}
          energy={hud.energy}
          cooldown={hud.cooldown}
          fireLocked={fireLocked}
          toggleFire={() => setFireLocked((locked) => !locked)}
        />
      )}
    </>
  );
}
