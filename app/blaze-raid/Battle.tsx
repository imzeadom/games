import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RaidAudio } from "./audio";
import { type Controls, type Action, formatScore } from "./controls";
import { STAGES, DASH_CD, MAX_HP, WIDTH, type Game } from "./simulation";
import { Icon } from "./icons";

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
    boss: boss ? boss.hp / boss.maxHp : 0,
  };
}

const pads = [
  ["left", "向左", "back"],
  ["right", "向右", "back"],
  ["dash", "冲刺", "dash"],
  ["burst", "爆发", "burst"],
  ["jump", "跳跃", "jump"],
  ["fire", "射击", "fire"],
] as const;

function TouchPad({
  controls,
  cooldown,
  energy,
}: {
  controls: Controls;
  cooldown: number;
  energy: number;
}) {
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
      {pads.map(([action, label, icon]) => (
        <button
          key={action}
          className={"br-" + action}
          aria-label={label}
          data-charging={action === "dash" ? cooldown > 0 : action === "burst" && energy < 100}
          onPointerDown={(e) => {
            e.preventDefault();
            press(e.currentTarget, e.pointerId, action);
          }}
          onPointerMove={(e) => {
            if (
              (action === "left" || action === "right") &&
              e.currentTarget.hasPointerCapture(e.pointerId)
            ) {
              const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("button");
              if (target && target !== e.currentTarget && target.matches(".br-left,.br-right")) {
                release(e.currentTarget, e.pointerId);
                press(target, e.pointerId, action === "left" ? "right" : "left");
              }
            }
          }}
          onPointerUp={(e) => release(e.currentTarget, e.pointerId)}
          onPointerCancel={(e) => release(e.currentTarget, e.pointerId)}
          onLostPointerCapture={(e) => {
            if (e.currentTarget.dataset.pressed) release(e.currentTarget, e.pointerId);
          }}
        >
          <Icon name={icon} />
          {action !== "left" && action !== "right" && <small>{label}</small>}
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
  onFinish,
  onError,
}: BattleProps) {
  const host = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState(() => readHud(game));
  const options = useEffectEvent(() => ({ playing, shake }));
  const ready = useEffectEvent(onLoad);
  const end = useEffectEvent(onFinish);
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

  const boss = Boolean(hud.boss);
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
            {hud.boss ? (
              <>
                <strong>BOSS</strong> {stage.boss}
              </>
            ) : (
              <>
                <strong>0{game.stage + 1}</strong> {stage.name}
              </>
            )}
            <i>
              <b
                className={hud.boss ? "br-red" : ""}
                style={{ width: (hud.boss ? hud.boss * 100 : hud.progress) + "%" }}
              />
            </i>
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
      {playing && <TouchPad controls={controls} energy={hud.energy} cooldown={hud.cooldown} />}
    </>
  );
}
