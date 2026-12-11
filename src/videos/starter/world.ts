// Unified Three.js scene controller for "The Shipwreck That Changed Archaeology".
// Syncs all 7 custom 3D sets, PMREM environment maps, 4 named lighting/weather presets,
// CHAR_CEL_UNIFORMS for inverted-hull HeroRig25D characters, warm amber practical spill lights,
// rain/bubbles, cracking rock reveal, and interlocking counter-rotating bronze gears.
import * as THREE from "three";
import { buildAllSets, BuiltSets } from "./build";
import { ctex } from "./paint";
import { LIGHTS, LOOK, LightMode, PresetId, resolveLightMode } from "./lights";
import { getPresetEnvMap } from "./envmap";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { CHAR_CEL_UNIFORMS } from "./rig25d";
import { SHOTS, camAt, F_CRACK, F_STORM, F_LUMP, smooth } from "./story";

const discTex = () =>
  ctex(
    "sunDisc",
    128,
    128,
    (g) => {
      const gr = g.createRadialGradient(64, 64, 48, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.84, "rgba(255,244,210,0.92)");
      gr.addColorStop(1, "rgba(255,220,160,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    },
    false
  );

const haloTex = () =>
  ctex(
    "sunHalo",
    256,
    256,
    (g) => {
      const im = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const u = Math.hypot(x - 127.5, y - 127.5) / 128;
          const a =
            (0.60 * Math.exp(-((u / 0.24) ** 2)) + 0.36 * Math.exp(-((u / 0.58) ** 2))) *
            (1 - Math.min(1, Math.max(0, (u - 0.78) / 0.22)));
          const i = (y * 256 + x) * 4;
          im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
          im.data[i + 3] = Math.round(255 * Math.min(1, a));
        }
      }
      g.putImageData(im, 0, 0);
    },
    false
  );

export class World {
  root = new THREE.Group();
  private sets: BuiltSets;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private warmSpill: THREE.PointLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#9ad0ff", 45, 320);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private lastPreset: PresetId | null = null;
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpTarget = new THREE.Vector3();
  private tmpMat = new THREE.Matrix4();
  private tmpPos = new THREE.Vector3();
  private tmpQuat = new THREE.Quaternion();
  private tmpScl = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() },
        uGain: { value: 0.94 },
      },
      vertexShader:
        "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform vec3 c0, c1, c2, c3, c4;
        uniform vec4 e;
        uniform float uGain;
        varying vec3 vP;
        void main() {
          float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(-0.04, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c * uGain, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), this.skyMat);
    this.sky.renderOrder = -2;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(4.5, 3.2, 1.8), fog: false, depthWrite: false, toneMapped: false })
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(1.4, 0.82, 0.42),
        fog: false,
        depthWrite: false,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    this.sunDisc.renderOrder = -1;
    this.sunHalo.renderOrder = -0.5;
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      R.add(m);
    }

    this.hemi = new THREE.HemisphereLight("#bfe0ff", "#5b7d48", 0.85);
    this.sun = new THREE.DirectionalLight("#fff6df", 3.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 1.5;
    this.sun.shadow.camera.far = 120;
    this.sun.shadow.camera.left = -20;
    this.sun.shadow.camera.right = 20;
    this.sun.shadow.camera.top = 20;
    this.sun.shadow.camera.bottom = -20;
    this.fill = new THREE.DirectionalLight("#7faeff", 0.55);
    this.warmSpill = new THREE.PointLight("#ff9e3d", 0, 14, 1.5);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target, this.warmSpill);

    this.sets = buildAllSets(R);
  }

  private sunDirFor(id: number): THREE.Vector3 {
    let dir = this.sunCache.get(id);
    if (!dir) {
      const s = SHOTS[id - 1] ?? SHOTS[0];
      const L = LIGHTS[s.light];
      const az = ((s.sunAz ?? L.az) * Math.PI) / 180;
      const el = ((s.sunEl ?? L.el) * Math.PI) / 180;
      const c0 = camAt(id, s.a);
      const fw = new THREE.Vector3(c0.look[0] - c0.pos[0], 0, c0.look[2] - c0.pos[2]).normalize();
      if (fw.lengthSq() < 1e-4) fw.set(0, 0, 1);
      const rt = new THREE.Vector3().crossVectors(fw, this.tmpUp).normalize();
      const horiz = fw.clone().multiplyScalar(Math.cos(az)).addScaledVector(rt, Math.sin(az));
      dir = horiz.multiplyScalar(Math.cos(el)).addScaledVector(this.tmpUp, Math.sin(el)).normalize();
      this.sunCache.set(id, dir);
    }
    return dir;
  }

  private applyLight(light: LightMode, setId: string, sdir: THREE.Vector3, scene: THREE.Scene, gl?: THREE.WebGLRenderer) {
    const preset = resolveLightMode(light);
    const L = LIGHTS[preset];
    const K = LOOK[preset];

    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = setId === "seabed_wreck" ? 0.68 : L.hemiI;
    this.sun.color.set(setId === "seabed_wreck" ? "#4eb8e8" : L.sunCol);
    this.sun.intensity = setId === "seabed_wreck" ? 1.85 : L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.fill.color.set(L.fillCol);
    this.fill.intensity = L.fillI;

    this.warmSpill.color.set(L.warmSpillCol);
    if (setId === "museum_lab") {
      this.warmSpill.intensity = 9.5;
      this.warmSpill.position.set(0.22, 2.05, -1.25);
    } else if (setId === "gear_mechanism") {
      this.warmSpill.intensity = 7.2;
      this.warmSpill.position.set(0.0, 2.1, 1.8);
    } else if (setId === "seabed_wreck") {
      this.warmSpill.intensity = 4.2;
      this.warmSpill.position.set(0.75, 1.65, -1.05);
    } else if (preset === "rain_overcast") {
      this.warmSpill.intensity = 2.6;
      this.warmSpill.position.set(0.45, 2.55, 0.5);
    } else {
      this.warmSpill.intensity = 0;
    }

    CHAR_CEL_UNIFORMS.uSunDir.value.copy(sdir);
    CHAR_CEL_UNIFORMS.uTint.value.set(...L.charTint);
    CHAR_CEL_UNIFORMS.uShadeCol.value.setRGB(
      Math.min(1, L.shade[0] * 1.9 + 0.25),
      Math.min(1, L.shade[1] * 1.9 + 0.25),
      Math.min(1, L.shade[2] * 1.9 + 0.28)
    );
    CHAR_CEL_UNIFORMS.uRimCol.value.set(L.charRimCol);
    CHAR_CEL_UNIFORMS.uRimStrength.value = L.charRimStrength;
    CHAR_CEL_UNIFORMS.uWarmPos.value.copy(this.warmSpill.position);
    CHAR_CEL_UNIFORMS.uWarmCol.value.set(L.warmSpillCol);
    CHAR_CEL_UNIFORMS.uWarmIntensity.value =
      preset === "night_warm_spill" ? 2.4 : preset === "rain_overcast" ? 0.75 : 0.0;
    CHAR_CEL_UNIFORMS.uExposureGain.value = preset === "daylight_vivid" ? 1.18 : 1.08;

    if (gl && this.lastPreset !== preset) {
      scene.environment = getPresetEnvMap(gl, preset);
      this.lastPreset = preset;
    }
    (scene as unknown as { environmentIntensity?: number }).environmentIntensity = L.envIntensity;

    const fogHex = setId === "seabed_wreck" ? "#0c2842" : L.fog;
    untone(fogHex, this.fog.color);
    this.fog.near = setId === "seabed_wreck" ? 6 : preset === "dusk_purple_gold" ? 72 : L.fogNear;
    this.fog.far = setId === "seabed_wreck" ? 36 : preset === "dusk_purple_gold" ? 250 : L.fogFar;
    scene.fog = this.fog;

    const u = this.skyMat.uniforms;
    K.sky.c.forEach((hex, idx) => untone(hex, u[`c${idx}`].value));
    u.e.value.set(
      (K.sky.e[1] * Math.PI) / 180,
      (K.sky.e[2] * Math.PI) / 180,
      (K.sky.e[3] * Math.PI) / 180,
      (K.sky.e[4] * Math.PI) / 180
    );
    u.uGain.value = preset === "daylight_vivid" ? 0.88 : preset === "dusk_purple_gold" ? 0.76 : 0.82;
  }

  private animateProps(f: number, setId: string) {
    const d = this.sets.dyn;
    const blink = f % 92 >= 89 ? 1 : 0;

    if (setId === "storm_boat") {
      d.rain.update(f);
      d.stormBoat.rotation.z = Math.sin(f * 0.09) * 0.085;
      d.stormBoat.rotation.x = Math.cos(f * 0.07) * 0.045;
      d.stormBoat.position.y = Math.sin(f * 0.11) * 0.14;
      d.stormWheel.rotation.z = Math.sin(f * 0.12) * 0.65;

      d.captain.pose({
        pos: [0.04, 1.22, -0.35],
        mode: "stand",
        yaw: -0.18 + Math.sin(f * 0.06) * 0.08,
        lean: 0.10,
        headYaw: -0.15,
        expr: f >= F_STORM ? "shock" : "nervous",
        lookX: -0.22,
        sweat: true,
        blink,
        handL: [-0.26, 0.84, 0.56],
        handR: [0.28, 0.86, 0.56],
      });
    } else if (setId === "seabed_wreck") {
      // Animate rising underwater bubbles
      for (let i = 0; i < d.bubbleSeeds.length; i++) {
        const b = d.bubbleSeeds[i];
        const y = (b.y + f * b.spd) % 5.5;
        const x = b.x + Math.sin(f * 0.08 + i) * 0.12;
        this.tmpPos.set(x, y, b.z);
        this.tmpScl.setScalar(b.s);
        this.tmpMat.compose(this.tmpPos, this.tmpQuat, this.tmpScl);
        d.bubbles.setMatrixAt(i, this.tmpMat);
      }
      d.bubbles.instanceMatrix.needsUpdate = true;

      d.diver.pose({
        pos: [0.22, 0.42 + Math.sin(f * 0.06) * 0.14, -1.65],
        mode: "stand",
        yaw: -0.35 + Math.sin(f * 0.04) * 0.06,
        lean: 0.14,
        headYaw: 0.18,
        expr: "shock",
        lookX: 0.25,
        blink,
        handR: [0.45, 1.08, 0.42],
        handL: [-0.36, 0.78, 0.24],
      });
    } else if (setId === "deck_haul") {
      d.deckBoat.rotation.z = Math.sin(f * 0.05) * 0.028;
      d.deckBoat.position.y = Math.sin(f * 0.07) * 0.05;

      d.deckDiver1.pose({
        pos: [-0.95, 0.32, 0.35],
        mode: "stand",
        yaw: 0.55,
        expr: "grin",
        lookX: 0.2,
        blink,
        handR: [0.35, 1.05 + Math.sin(f * 0.12) * 0.06, 0.32],
        handL: [-0.22, 0.88, 0.28],
      });
      d.deckDiver2.pose({
        pos: [1.02, 0.32, -0.05],
        mode: "stand",
        yaw: -0.78,
        lean: 0.12,
        headYaw: -0.15,
        expr: f >= F_LUMP ? "suspicious" : "focused",
        lookX: -0.22,
        blink,
        handL: [-0.42, 0.82, 0.38],
        handR: [0.25, 0.72, 0.22],
      });
    } else if (setId === "museum_storage") {
      const walkX = -2.4 + ((f - 459) / 153) * 4.8;
      d.curator.pose({
        pos: [walkX, Math.abs(Math.sin(f * 0.26)) * 0.05, -2.95],
        mode: "stand",
        yaw: Math.PI * 0.5,
        headYaw: -0.25,
        expr: "neutral",
        blink,
      });
    } else if (setId === "museum_lab") {
      const split = smooth((f - F_CRACK) / 18);
      d.rockLeft.position.x = 0.22 - split * 0.22;
      d.rockLeft.rotation.z = split * 0.38;
      d.rockRight.position.x = 0.22 + split * 0.22;
      d.rockRight.rotation.z = -split * 0.38;

      d.labInnerGears.scale.setScalar(0.35 + split * 0.92);
      d.labInnerGears.position.y = 1.02 + split * 0.12;
      d.labInnerGears.children.forEach((ch, idx) => {
        ch.rotation.z = f * (idx % 2 === 0 ? 0.045 : -0.065);
      });

      const shocked = f >= F_CRACK;
      d.archaeologist.pose({
        pos: [-0.55, 0, -0.45],
        mode: "stand",
        yaw: 0.85,
        lean: shocked ? -0.06 : 0.18,
        headYaw: 0.22,
        expr: shocked ? "shock" : "focused",
        sweat: shocked,
        lookX: 0.28,
        blink,
        handR: [0.42, shocked ? 1.12 : 0.88, 0.38],
        handL: [-0.28, 0.85, 0.25],
      });
    } else if (setId === "gear_mechanism") {
      d.mechRoot.rotation.y = Math.sin((f - 752) * 0.018) * 0.22;
      for (const g of d.mechGears) {
        g.mesh.rotation.z = f * g.speed;
      }
      d.mechHand1.rotation.z = -f * 0.022;
      d.mechHand2.rotation.z = f * 0.036;
    } else if (setId === "cosmos_reveal") {
      for (const g of d.cosmosGears) {
        g.mesh.rotation.z = f * g.speed;
      }
      d.cosmosRings.rotation.y = (f - 888) * 0.012;
      d.planetsGrp.rotation.y = (f - 888) * 0.026;
      d.cosmosHero.pose({
        pos: [-1.42, 0, -0.35],
        mode: "stand",
        yaw: 0.65,
        lean: -0.08,
        headYaw: 0.18,
        expr: "grin",
        lookX: 0.25,
        lookY: 0.35,
        blink,
        handR: [0.46, 1.38 + Math.sin(f * 0.07) * 0.04, 0.35],
        handL: [-0.28, 0.72, 0.15],
      });
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, gl?: THREE.WebGLRenderer): THREE.Vector3 {
    const s = SHOTS[id - 1] ?? SHOTS[0];
    const preset = resolveLightMode(s.light);
    const L = LIGHTS[preset];

    for (const [k, grp] of Object.entries(this.sets.groups)) {
      grp.visible = k === s.set;
    }

    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.fov = c.fov;
    cam.updateProjectionMatrix();
    this.tmpTarget.set(...c.look);
    cam.lookAt(this.tmpTarget);
    if (c.roll) cam.rotateZ((c.roll * Math.PI) / 180);
    cam.updateMatrixWorld();

    const sdir = this.sunDirFor(id);
    this.applyLight(s.light, s.set, sdir, scene, gl);

    this.sun.position.copy(this.tmpTarget).addScaledVector(sdir, 44);
    this.sun.target.position.copy(this.tmpTarget);
    this.sun.target.updateMatrixWorld();
    this.fill.position.copy(this.tmpTarget).addScaledVector(sdir, -28).add(new THREE.Vector3(0, 16, 0));
    this.fill.target.position.copy(this.tmpTarget);
    this.fill.target.updateMatrixWorld();

    this.sky.position.copy(cam.position);
    const hasSun = L.sunDisc !== "#000000" && preset !== "rain_overcast" && preset !== "night_warm_spill";
    this.sunDisc.visible = hasSun;
    this.sunHalo.visible = hasSun;
    if (hasSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sdir, 780);
      this.sunDisc.scale.set(L.sunDiscScale * 0.74, L.sunDiscScale * 0.74, 1);
      (this.sunDisc.material as THREE.SpriteMaterial).color
        .set(preset === "dusk_purple_gold" ? "#ffbe68" : L.sunDisc)
        .multiplyScalar(preset === "dusk_purple_gold" ? 2.4 : 2.1);
      this.sunHalo.position.copy(cam.position).addScaledVector(sdir, 720);
      this.sunHalo.scale.set(L.sunHaloScale * 0.90, L.sunHaloScale * 0.90, 1);
      const hm = this.sunHalo.material as THREE.SpriteMaterial;
      hm.color
        .set(preset === "dusk_purple_gold" ? "#ff7d3b" : "#ffeec2")
        .multiplyScalar(preset === "dusk_purple_gold" ? 0.85 : 0.55);
      hm.opacity = preset === "dusk_purple_gold" ? 0.44 : 0.45;
    }

    this.animateProps(f, s.set);
    return this.tmpTarget;
  }
}
