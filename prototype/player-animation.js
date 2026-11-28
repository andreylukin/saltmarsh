import * as THREE from "three";

// `dash` and `swing` are simulation states, not animation timers. Rising edges
// start one-shot clips; holding either state cannot restart a finished clip.
export function createPlayerAnimation(model, clips) {
  const mixer = new THREE.AnimationMixer(model);
  const actions = Object.fromEntries(clips.map((clip) => [clip.name, mixer.clipAction(clip)]));
  for (const name of ["idle", "run", "dash", "swing_1"]) {
    if (!actions[name]) throw new Error(`Missing player animation: ${name}`);
  }
  for (const name of ["dash", "swing_1"]) {
    actions[name].setLoop(THREE.LoopOnce, 1);
    actions[name].clampWhenFinished = true;
  }

  let current = null;
  let oneShot = false;
  let previousDash = false;
  let previousSwing = false;
  let moving = false;
  const play = (name, fade) => {
    if (current === name) return;
    const next = actions[name];
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (current) actions[current].crossFadeTo(next, fade, false);
    current = name;
  };
  const onFinished = (event) => {
    if (current && event.action === actions[current] && oneShot) {
      oneShot = false;
      play(moving ? "run" : "idle", 0.12);
    }
  };
  mixer.addEventListener("finished", onFinished);
  play("idle", 0);

  return {
    get current() { return current; },
    update(state, delta) {
      moving = Boolean(state.moving);
      const dash = Boolean(state.dash);
      const swing = Boolean(state.swing);
      if (dash && !previousDash) {
        oneShot = true;
        // A new press may restart the same action after a short release.
        if (current === "dash") current = null;
        play("dash", 0.04);
      } else if (swing && !previousSwing && current !== "dash") {
        oneShot = true;
        if (current === "swing_1") current = null;
        play("swing_1", 0.04);
      } else if (!oneShot) {
        play(moving ? "run" : "idle", 0.12);
      }
      previousDash = dash;
      previousSwing = swing;
      mixer.update(Math.max(0, delta));
    },
    dispose() {
      mixer.removeEventListener("finished", onFinished);
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    },
  };
}
