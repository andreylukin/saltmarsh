// Optional 3D view of the existing dive. The simulation remains the source of truth.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createFairground } from "./fairground.js";
import { createPlayerAnimation } from "./player-animation.js";
import { createEnemyVisual } from "./enemy-visual.js";
import { createTideVisual } from "./tide-visual.js";
import { createFairPropVisual } from "./fair-props.js";
import { createCombatEffects } from "./combat-effects.js";
import { createCupHazard } from "./cup-hazard.js";
import { createLookdev, dressSalvager } from "./lookdev.js";
import { characterModel } from "./character.js";
import { createContactShadows } from "./contact-shadows.js";
import { refineSalvagerProportions } from "./salvager-proportions.js";
import { loadExperimentalAdult } from "./experimental-adult-loader.js";
import { createCoastVisual } from "./coast-visual.js";
import { loadCoastalPlayerSprite } from "./coastal-player-sprite.js";

if (!new URLSearchParams(location.search).has("2d")) {
  const canvas = document.getElementById("cv");
  const view = document.createElement("canvas");
  view.className = "view dive3d";
  view.setAttribute("aria-hidden", "true");
  canvas.parentElement.prepend(view);
  Object.assign(view.style, { position: "absolute", inset: "0", pointerEvents: "none" });
  const message = document.createElement("div");
  Object.assign(message.style, { position: "absolute", bottom: "12px", left: "12px", padding: "3px 8px", background: "#0b1018dd", color: "#efe7d6", pointerEvents: "none" });
  canvas.parentElement.append(message);
  const overlay = document.createElement("canvas");
  overlay.width = 480; overlay.height = 320; overlay.className = "view";
  Object.assign(overlay.style, { position: "absolute", inset: "0", background: "transparent", pointerEvents: "none" });
  canvas.parentElement.append(overlay);
  const hud = overlay.getContext("2d");

  try {
    const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#111c2d");
    const sceneFog = new THREE.Fog("#111c2d", 500, 1000); scene.fog = sceneFog;
    const options = new URLSearchParams(location.search);
    const lookdevMode = options.has("lookdev");
    const adultMode = options.has("adult");
    const spriteMode = options.has("coast") && !options.has("mesh");
    const cameraDirection = new THREE.Vector3();
    const camera = new THREE.OrthographicCamera(-240, 240, 160, -160, 1, 1200);
    // The tall lookdev stalls otherwise protrude beyond the upper frame.
    // Translate the camera and target together; do not alter the viewing angle.
    const frameHeight = lookdevMode ? 40 : 0;
    camera.position.set(240, 490 + frameHeight, 503);
    camera.lookAt(240, frameHeight, 160);
    camera.updateMatrixWorld();
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), point = new THREE.Vector3();
    window.DIVE_PROJECT_POINTER = (clientX, clientY) => {
      const rect = view.getBoundingClientRect();
      pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(pointer, camera);
      return ray.ray.intersectPlane(ground, point) ? { x: point.x, y: point.z } : null;
    };
    const screen = (x, y, height = 0) => { const p = new THREE.Vector3(x, height, y).project(camera); return { x: (p.x + 1) * 240, y: (1 - p.y) * 160 }; };
    scene.add(new THREE.HemisphereLight(0x9bb9e7, 0x493326, 1.7));
    const light = new THREE.DirectionalLight(0xffc788, 2);
    light.position.set(100, 300, 200); scene.add(light);
    const box = new THREE.BoxGeometry(1, 1, 1);
    const sphere = new THREE.SphereGeometry(1, 12, 8);
    const materials = new Map();
    const gateIron = new THREE.MeshStandardMaterial({ color: 0xc8b28c, metalness: 0.3, roughness: 0.75 });
    const gateWarning = new THREE.MeshStandardMaterial({ color: 0xd9a45e, emissive: 0x8c3f12, emissiveIntensity: 0.7, roughness: 0.65 });
    const material = (color) => {
      if (!materials.has(color)) materials.set(color, new THREE.MeshToonMaterial({ color }));
      return materials.get(color);
    };
    const mesh = (geometry, color, x, y, z, w, h, d, parent = scene) => {
      const m = new THREE.Mesh(geometry, material(color));
      m.position.set(x, y, z); m.scale.set(w, h, d); parent.add(m); return m;
    };
    const fairground = createFairground(); scene.add(fairground.group);
    const lookdevScene = new THREE.Group(); scene.add(lookdevScene);
    const lookdev = lookdevMode ? createLookdev(lookdevScene) : null;
    const fairBulbs = [];
    fairground.group.traverse((object) => { if (object.isInstancedMesh && object.geometry.type === "SphereGeometry") fairBulbs.push(object); });
    const coastVisual = createCoastVisual(scene);
    if (lookdev) lookdev.ready.then(() => { view.dataset.lookdevReady = "true"; }).catch((error) => console.warn("Lookdev assets unavailable.", error));
    const tide = createTideVisual(); scene.add(tide.group);
    const effects = createCombatEffects(); scene.add(effects.group);
    const contactShadows = createContactShadows(); scene.add(contactShadows.group);
    const cup = createCupHazard(); scene.add(cup.group);
    const roomGroup = new THREE.Group(); scene.add(roomGroup);
    const actors = new THREE.Group(); scene.add(actors);
    const passVisual = new THREE.Group(); actors.add(passVisual); passVisual.visible = false;
    mesh(box, "#d8b773", 0, 8, 0, 12, 16, 2, passVisual);
    mesh(box, "#514735", 0, 10, 1.1, 6, 2, 0.5, passVisual);
    const entities = new Map();
    const enemyVisuals = new Map();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    let playerModel, animation, previousTime = 0, previousPosition, requestedAppearance, adultFailed = false;
    let spriteFailed = false, spriteTask, contextLost = false, library;
    function installCharacter(model, nextAnimation, appearance, kind) {
      animation?.dispose();
      if (playerModel) scene.remove(playerModel);
      playerModel = model;
      animation = nextAnimation;
      scene.add(model);
      view.dataset.characterReady = "true";
      view.dataset.characterAppearance = appearance;
      view.dataset.characterModel = kind;
    }
    function loadCharacter(appearance) {
      requestedAppearance = appearance;
      if (spriteMode && !spriteFailed) {
        if (view.dataset.characterModel === "coastal-sprite") {
          view.dataset.characterAppearance = appearance;
        } else {
          spriteTask ??= loadCoastalPlayerSprite().then(({ model, animation: spriteAnimation }) => {
            if (contextLost) { spriteAnimation.dispose(); return; }
            installCharacter(model, spriteAnimation, requestedAppearance, "coastal-sprite");
          }).catch(error => {
            console.warn("Coastal sprites unavailable; using a 3D character.", error);
            spriteFailed = true;
            if (!contextLost) loadCharacter(requestedAppearance);
          });
        }
        return;
      }
      if (adultMode && !adultFailed) {
        loadExperimentalAdult(loader).then(({ model, animation: adultAnimation }) => {
          if (requestedAppearance !== appearance) { adultAnimation.dispose(); return; }
          if (animation) animation.dispose();
          if (playerModel) scene.remove(playerModel);
          playerModel = model; playerModel.scale.setScalar(16); scene.add(playerModel);
          animation = adultAnimation;
          view.dataset.characterReady = "true"; view.dataset.characterAppearance = appearance;
          view.dataset.characterModel = "experimental-adult";
        }).catch((error) => {
          console.warn("Experimental adult unavailable; using the existing character.", error);
          message.textContent = "Adult preview unavailable; using the existing character."; message.hidden = false;
          adultFailed = true; loadCharacter(requestedAppearance);
        });
        return;
      }
      library ??= loader.loadAsync("/models/anims/humanoid.glb");
      Promise.all([loader.loadAsync(characterModel(appearance)), library]).then(([character, clips]) => {
        if (requestedAppearance !== appearance) return;
        if (animation) animation.dispose();
        if (playerModel) scene.remove(playerModel);
        playerModel = character.scene; playerModel.scale.setScalar(10); scene.add(playerModel);
        refineSalvagerProportions(playerModel);
        view.dataset.salvagerReady = String(dressSalvager(playerModel));
        animation = createPlayerAnimation(playerModel, clips.animations);
        view.dataset.characterReady = "true"; view.dataset.characterAppearance = appearance;
        view.dataset.characterModel = "standard";
      }).catch((error) => console.warn("Character model unavailable; using a placeholder.", error));
    }
    loadCharacter("hooded");
    let room = null, locked = false, gateKey = "", propVisuals = [], chestVisual, chestKey;
    const clear = (group) => { while (group.children.length) group.remove(group.children[0]); };
    const wall = (x, z, w, d) => {
      mesh(box, "#253044", x, 12, z, w, 24, d, roomGroup);
      // A weathered coping separates the room edge from the dark water and floor.
      const horizontal = w > d;
      mesh(box, "#3c4650", x + (horizontal ? 0 : x < 240 ? 7 : -7), 24.5, z + (horizontal ? z < 160 ? 7 : -7 : 0), horizontal ? w : 2, 1, horizontal ? 2 : d, roomGroup);
    };
    function buildRoom(S) {
      propVisuals.forEach((visual) => visual.dispose()); propVisuals = [];
      clear(roomGroup); room = S.room; locked = room.kind === "boss" && S.enemies.length > 0; gateKey = JSON.stringify(room.gates || {});
      const open = (side) => (room.doors[side] && !locked) || (side === "s" && room.kind === "gate");
      for (const [side, z] of [["n", 8], ["s", 312]]) {
        if (open(side)) { wall(107, z, 214, 16); wall(373, z, 214, 16); }
        else wall(240, z, 480, 16);
      }
      for (const [side, x] of [["w", 8], ["e", 472]]) {
        if (open(side)) { wall(x, 67, 16, 134); wall(x, 253, 16, 134); }
        else wall(x, 160, 16, 320);
      }
      if (!locked) for (const side of Object.keys(room.gates || {})) if (room.gates[side]) {
        const horizontal = side === "n" || side === "s";
        const gx = horizontal ? 240 : side === "w" ? 8 : 472;
        const gz = horizontal ? side === "n" ? 8 : 312 : 160;
        // Cross rails and a warning lamp make the obstruction read as a locked
        // industrial gate, including at the small overhead gameplay scale.
        const rail = (offset, height, width, railHeight, depth, mat = gateIron) => {
          const part = mesh(box, "#766c59", gx + (horizontal ? offset : 0), height, gz + (horizontal ? 0 : offset), horizontal ? width : depth, railHeight, horizontal ? depth : width, roomGroup);
          part.material = mat;
        };
        for (let i = 0; i < 6; i++) {
          rail(-21 + i * 8.4, 12, 3, 24, 4);
        }
        rail(0, 5, 51, 3, 5);
        rail(0, 20, 51, 3, 5);
        rail(-26, 13, 5, 26, 6);
        rail(26, 13, 5, 26, 6);
        rail(26, 27, 5, 3, 6, gateWarning);
      }
      for (const p of room.props) {
        const visual = createFairPropVisual(S.coast && p.name === "stall" ? { ...p, name: "crate" } : p); roomGroup.add(visual.group); propVisuals.push(visual);
      }
    }
    function sync(key, geometry, color, x, y, z, w, h, d) {
      let m = entities.get(key);
      if (!m) { m = mesh(geometry, color, x, y, z, w, h, d, actors); entities.set(key, m); }
      m.material = material(color); m.position.set(x, y, z); m.scale.set(w, h, d); return m;
    }
    const oldFrame = window.DIVEDRAW.frame;
    window.DIVEDRAW.frame = (S, now) => {
      if (!S) return;
      coastVisual.update(S);
      lookdevScene.visible = !S.coast;
      fairBulbs.forEach((bulb) => { bulb.visible = !S.coast && !lookdev; });
      scene.fog = S.coast ? null : sceneFog;
      const appearance = S.character?.appearance === "bareheaded" ? "bareheaded" : "hooded";
      if (appearance !== requestedAppearance) loadCharacter(appearance);
      // The original canvas stays in place for pointer input and the fallback view.
      const adultNotice = adultMode && (!spriteMode || spriteFailed) ? (adultFailed ? "Adult preview unavailable; using the existing character. " : "Experimental adult: oilskin outfit unfinished. ") : "";
      message.textContent = adultNotice + (S.msg || ""); message.hidden = !message.textContent;
      if (room !== S.room || locked !== (S.room.kind === "boss" && S.enemies.length > 0) || gateKey !== JSON.stringify(S.room.gates || {})) buildRoom(S);
      const visible = new Set([S.p, ...S.enemies, ...S.shots, ...S.room.loot]);
      if (S.room.chest) visible.add(S.room.chest);
      for (const [key, m] of entities) if (!visible.has(key)) { actors.remove(m); entities.delete(key); }
      for (const [key, visual] of enemyVisuals) if (!visible.has(key)) { visual.dispose(); enemyVisuals.delete(key); }
      const p = S.p;
      if (S.coast) {
        // A closer follow camera makes the character and equipment readable.
        // Keep the room edges in frame when approaching doors or extraction.
        camera.zoom = 1.4;
        const halfWidth = (camera.right - camera.left) / (2 * camera.zoom);
        const marginX = Math.min(240, halfWidth);
        const centerX = THREE.MathUtils.clamp(p.x, marginX, 480 - marginX);
        const centerZ = THREE.MathUtils.clamp(p.y, 100, 220);
        camera.position.set(centerX + 197, 490 + frameHeight, centerZ + 281);
        camera.lookAt(centerX, frameHeight, centerZ);
        camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      } else if (camera.zoom !== 1) {
        camera.zoom = 1; camera.position.set(240, 490 + frameHeight, 503);
        camera.lookAt(240, frameHeight, 160); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      }
      const pass = S.room.explorationPickup;
      passVisual.visible = Boolean(pass && !pass.claimed);
      if (passVisual.visible) passVisual.position.set(pass.x, 0, pass.y);
      contactShadows.update(p, S.enemies);
      const placeholder = sync(p, sphere, "#f4d4ab", p.x, 12, p.y, 8, 12, 8);
      if (playerModel) {
        placeholder.visible = false;
        playerModel.position.set(p.x, 0, p.y);
        const sprite = view.dataset.characterModel === "coastal-sprite";
        const heading = sprite && p.dash > 0
          ? Math.atan2(p.dx, p.dy) : Math.atan2(p.fx, p.fy);
        if (!sprite) playerModel.rotation.y = heading;
        const moving = previousPosition && Math.hypot(p.x - previousPosition.x, p.y - previousPosition.y) > 0.1;
        camera.getWorldDirection(cameraDirection);
        const cameraYaw = Math.atan2(-cameraDirection.x, -cameraDirection.z);
        animation.update({ dash: p.dash > 0, swing: p.swing > 0, moving, heading, cameraYaw, masked: S.coast?.maskOn },
          previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0);
        if (sprite) {
          view.dataset.spriteState = animation.current;
          view.dataset.spriteFrame = animation.frame;
          view.dataset.spriteDirection = animation.direction;
          view.dataset.spriteMask = animation.masked ? "on" : "off";
        }
        previousPosition = { x: p.x, y: p.y }; previousTime = now;
      }
      for (const e of S.enemies) {
        let visual = enemyVisuals.get(e);
        if (!visual) { visual = createEnemyVisual(e.type); enemyVisuals.set(e, visual); actors.add(visual.group); }
        if (e.type === "crab") lookdev?.attachCrab(visual.group);
        visual.update(e, now, S.settings?.reducedMotion);
      }
      for (const shot of S.shots) sync(shot, sphere, "#ffd6e8", shot.x, 8, shot.y, shot.r, shot.r, shot.r);
      for (const item of S.room.loot) sync(item, sphere, "#ffd23f", item.x, 6 + (S.settings?.reducedMotion ? 0 : Math.sin(now / 220 + item.x) * 2), item.y, 5, 5, 5);
      if (chestKey !== S.room.chest) {
        if (chestVisual) chestVisual.dispose();
        chestKey = S.room.chest; chestVisual = chestKey ? createFairPropVisual({ ...chestKey, name: "chest" }) : null;
        if (chestVisual) actors.add(chestVisual.group);
      }
      if (chestVisual) chestVisual.update(chestKey);
      hud.clearRect(0, 0, 480, 320);
      if (S.coast && S.room.gas) {
        hud.fillStyle = "#102b2be8"; hud.fillRect(14, 12, 93, 13);
        hud.font = '700 7px "Barlow Condensed", sans-serif'; hud.textAlign = "left";
        hud.fillStyle = "#b1e6d9"; hud.fillText("GAS: MASK REQUIRED", 19, 21);
      }
      if (S.coast && S.room.artifactPickup && !S.room.artifactPickup.claimed) {
        const pos = screen(S.room.artifactPickup.x, S.room.artifactPickup.y, 20);
        hud.fillStyle = "#101927e6"; hud.fillRect(pos.x - 23, pos.y - 12, 46, 10);
        hud.font = '700 6px "Barlow Condensed", sans-serif'; hud.textAlign = "center";
        hud.fillStyle = "#d9e6d6"; hud.fillText("ARTIFACT", pos.x, pos.y - 5);
      }
      if (passVisual.visible) {
        const pos = screen(pass.x, pass.y, 20);
        hud.fillStyle = "#101927e6"; hud.fillRect(pos.x - 35, pos.y - 13, 70, 10);
        hud.fillStyle = "#d8b773"; hud.fillRect(pos.x - 35, pos.y - 13, 2, 10);
        hud.font = '600 6px "Barlow Condensed", sans-serif'; hud.textAlign = "center";
        hud.fillStyle = "#efe7d6"; hud.fillText("MAINTENANCE PASS", pos.x + 1, pos.y - 6);
      }
      if (S.room.kind === "gate") {
        const pos = screen(240, 300, 0);
        hud.fillStyle = "#101927e6"; hud.fillRect(pos.x - 21, pos.y - 9, 42, 9);
        hud.font = '600 6px "Barlow Condensed", sans-serif'; hud.textAlign = "center";
        hud.fillStyle = "#efe7d6"; hud.fillText("EXIT TO SHORE", pos.x, pos.y - 3);
      }
      for (const e of S.enemies) if (e.hp < e.max) {
        const pos = screen(e.x, e.y, e.r * 2);
        hud.fillStyle = "#2a1515"; hud.fillRect(pos.x - 10, pos.y - 4, 20, 3);
        hud.fillStyle = "#ff5a52"; hud.fillRect(pos.x - 10, pos.y - 4, 20 * e.hp / e.max, 3);
      }
      hud.font = '600 11px "Barlow Condensed", sans-serif'; hud.textAlign = "center";
      for (const item of S.texts) { const pos = screen(item.x, item.y, 16); hud.globalAlpha = Math.min(1, item.life * 2); hud.fillStyle = item.color; hud.fillText(item.text, pos.x, pos.y); }
      hud.globalAlpha = 1;
      // Draw known passages separately from rooms: neighboring squares do not
      // necessarily share a doorway, especially after a shortcut is opened.
      const mapWidth = S.floor.width ?? 4, mapHeight = S.floor.height ?? 3;
      const mapX = 458 - mapWidth * 11;
      hud.fillStyle = "#101927e6"; hud.fillRect(mapX - 5, 10, mapWidth * 11 + 9, mapHeight * 11 + 16);
      hud.font = '600 6px "Barlow Condensed", sans-serif'; hud.textAlign = "left";
      hud.fillStyle = "#d2c7b1"; hud.fillText(S.coast ? "COAST MAP" : "FAIR MAP", mapX, 17);
      const steps = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
      for (const r of Object.values(S.floor.rooms)) if (r.seen) {
        const x = mapX + r.x * 11, y = 22 + r.y * 11;
        for (const side of Object.keys(r.doors)) {
          hud.fillStyle = r.gates?.[side] ? "#d8b773" : "#88919a";
          if (side === "n" || side === "s") hud.fillRect(x + 3, side === "n" ? y - 2 : y + 9, 3, 2);
          else hud.fillRect(side === "w" ? x - 2 : x + 9, y + 3, 2, 3);
        }
      }
      for (const r of Object.values(S.floor.rooms)) {
        if (!r.seen && !Object.keys(r.doors).some((d) => {
          const step = steps[d];
          return S.floor.rooms[S.floor.key(r.x + step[0], r.y + step[1])]?.seen;
        })) continue;
        hud.fillStyle = r === S.room ? "#ffd23f" : r.seen ? "#b7b1aa" : "#4a5360";
        const x = mapX + r.x * 11, y = 22 + r.y * 11;
        hud.fillRect(x, y, 9, 9);
        if (r.seen) for (const [side, blocked] of Object.entries(r.gates || {})) if (blocked) {
          hud.fillStyle = "#d8b773";
          if (side === "n" || side === "s") hud.fillRect(x + 2, side === "n" ? y - 1 : y + 9, 5, 2);
          else hud.fillRect(side === "w" ? x - 1 : x + 9, y + 2, 2, 5);
        }
      }
      tide.update(S.tide, now, S.settings?.reducedMotion);
      effects.update(S, now, S.settings?.reducedMotion);
      cup.update(S.cup, S.settings?.reducedMotion);
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width && height && (view.width !== Math.round(width * renderer.getPixelRatio()) || view.height !== Math.round(height * renderer.getPixelRatio()))) {
        const aspect = width / height;
        const halfHeight = aspect >= 1.5 ? 160 : 240 / aspect;
        camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect;
        camera.top = halfHeight; camera.bottom = -halfHeight; camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      }
      renderer.render(scene, camera);
    };
    // The 2D canvas is retained for controls and can be restored on WebGL loss.
    canvas.style.opacity = "0";
    view.addEventListener("webglcontextlost", (event) => { event.preventDefault(); contextLost = true; window.DIVEDRAW.frame = oldFrame; delete window.DIVE_PROJECT_POINTER; canvas.style.opacity = ""; if (animation) animation.dispose(); enemyVisuals.forEach((visual) => visual.dispose()); propVisuals.forEach((visual) => visual.dispose()); if (chestVisual) chestVisual.dispose(); gateIron.dispose(); gateWarning.dispose(); coastVisual.dispose(); lookdev?.dispose(); fairground.dispose(); tide.dispose(); effects.dispose(); contactShadows.dispose(); cup.dispose(); view.remove(); message.remove(); overlay.remove(); });
  } catch (error) {
    delete window.DIVE_PROJECT_POINTER; view.remove(); message.remove(); overlay.remove();
    console.warn("3D view unavailable; using the existing view.", error);
  }
}
