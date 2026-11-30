// Complete 3D Haarlem Canal World for "The Flower That Bought a Mansion":
// sky shader, golden sun disc + halo, 3-tone clouds, depression-angle canal water, stone quays, cobbled square,
// Dutch stepped-gable town, animated balance scale, spinning windmill sails, gold coin towers, auction & court signs,
// velvet pedestal, waving Dutch flag, foreground props, and cast staging.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, buildTown, makeFgProp, dutchFlagTex, Ray } from "./build";
import { beam, bed, ctex, stoneHD, cobbleHD, grassHD, waterNear, waterFar, cloudHD } from "./paint";
import { Pen, fxAuctionBoard, fxCourtSign } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, D0, SHOTS, PARK, SCALE_AT, AUCTION_AT, COURT_AT, FOREGROUND, ShotDef, V3,
  camAt, scaleTilt, clamp01, smooth, T_BULB_DROP, T_TEN_K, T_PRICE_CUT,
} from "./story";

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
    im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 6; f < s.b + 6; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.55, 0], [0.55, 0], [0, 0.55], [0, -0.35]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

/** 3D giant striped tulip bulb on a wooden scale pan */
const makeScaleBulb = () => {
  const g = new THREE.Group();
  const bulbTex = ctex("bulb3d", 256, 256, (c) => {
    c.fillStyle = "#faf4e6"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#d42b38";
    for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 6, 0, 14, 256);
  });
  const baseM = lam("bulbBase", () => ({ color: "#c98a4a" }));
  const cupM = lam("bulbCup", () => ({ map: bulbTex }));
  const leafM = lam("bulbLeaf", () => ({ color: "#3d9448" }));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), baseM);
  b.scale.set(1, 0.85, 1); b.position.y = 0.36; b.castShadow = true; b.receiveShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.65, 10), leafM);
  stem.position.y = 0.92; stem.castShadow = true;
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), cupM);
  cup.scale.set(0.85, 1.25, 0.85); cup.position.y = 1.48; cup.castShadow = true;
  g.add(b, stem, cup);
  return g;
};

/** miniature 3D Dutch stepped-gable mansion + gold coins for the right scale pan */
const makeMiniMansion = () => {
  const g = new THREE.Group();
  const brickM = lam("miniBrick", () => ({ color: "#c46244" }));
  const trimM = lam("miniTrim", () => ({ color: "#f4ead4" }));
  const roofM = lam("miniRoof", () => ({ color: "#8f97a8" }));
  const goldM = twoTone(new THREE.MeshPhongMaterial({ color: "#f2c438", specular: "#fff3b8", shininess: 65 }), 0.2);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.85), brickM);
  body.position.y = 0.56; body.castShadow = true; body.receiveShadow = true;
  const gable = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.55, 4).rotateY(Math.PI / 4), roofM);
  gable.position.y = 1.35; gable.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.06), trimM);
  door.position.set(0, 0.22, 0.43);
  g.add(body, gable, door);
  for (const [x, z, h] of [[-0.58, 0.2, 0.32], [0.58, 0.15, 0.44], [0.46, -0.25, 0.28]] as const) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, h, 14), goldM);
    c.position.set(x, h / 2 + 0.04, z); c.castShadow = true;
    g.add(c);
  }
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];

  // dynamic hero props
  private scaleGrp = new THREE.Group();
  private scaleBeam = new THREE.Group();
  private panL = new THREE.Group();
  private panR = new THREE.Group();
  private scaleBulb: THREE.Group;
  private windmillSails = new THREE.Group();
  private coinTowers: { m: THREE.Mesh; maxH: number; delay: number }[] = [];
  private coinGrp = new THREE.Group();
  private auctionBoardUp: THREE.Mesh;
  private auctionBoardCrash: THREE.Mesh;
  private auctionSignGrp = new THREE.Group();
  private courtSignGrp = new THREE.Group();
  private pedestalGrp = new THREE.Group();
  private flag: THREE.Mesh;

  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;

    // ---- sky + sun + clouds ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending,
    }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
    };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false })
      );
      const w = 135 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 115 + (i % 4) * 36, Math.sin(a) * d);
      m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground, canal banks, quays, cobblestones, courtyard lawn ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: grassHD() }));
    const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const wallM = lam("wallHD", () => ({ map: stoneHD("wallHD") }));
    const copeM = lam("copeHD", () => ({ map: stoneHD("copeHD") }));
    const bedM = lam("bed", () => ({ map: bed() }));

    // South and North grass plains
    b.add(quadUp(-900, 900, -900, -18, 450, 220), grassM);
    b.add(quadUp(-900, 900, 18, 900, 450, 220), grassM);
    // Cobbled Haarlem Market Square & Quays (leaving the Musical Chairs Courtyard grassy!)
    b.add(quadUp(-120, 44, -55, -18, 41, 9.25, 0.015), cobbleM);
    b.add(quadUp(-120, 120, 18, 25, 60, 1.75, 0.015), cobbleM);
    // Circular sandy-cobble ring under the Musical Chairs
    const ringG = new THREE.CircleGeometry(5.5, 36); ringG.rotateX(-Math.PI / 2);
    b.add(ringG, lam("parkSand", () => ({ color: "#e5cfa0" })), new THREE.Matrix4().makeTranslation(PARK[0], D0 + 0.015, PARK[2]));
    // Canal embankment walls & stone coping
    b.add(wallQuad(-900, 900, -18, 1), wallM);
    b.add(wallQuad(900, -900, 18, -1), wallM);
    for (const s of [-1, 1]) {
      for (const [x0, x1] of [[-500, -3.6], [3.6, 500]]) {
        b.add(boxGeo(V(x0, D0, s < 0 ? -18.5 : 18), V(x1, D0 + 0.45, s < 0 ? -18 : 18.5), 2), copeM);
      }
    }
    b.add(quadUp(-900, 900, -18, 18, 225, 4.5, -0.6 - D0), bedM);
    b.build(R);

    // Static Haarlem Dutch town with camera sight-line culler
    buildTown(R, sightLines());

    // ---- canal river water (depression-angle shader) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "river_tulip";
    const wm = new THREE.Mesh(quadUp(-900, 900, -18, 18, 1, 1, -D0), waterM);
    wm.receiveShadow = true;
    R.add(wm);

    // ---- Hero Prop 1: Giant Wooden Balance Scale (Shot 1) ----
    const woodM = lam("scaleWood", () => ({ map: beam() }));
    const goldM = twoTone(new THREE.MeshPhongMaterial({ color: "#e6b938", specular: "#fff4be", shininess: 65 }), 0.2);
    const ironM = twoTone(new THREE.MeshPhongMaterial({ color: "#434958", specular: "#8a90a0", shininess: 45 }), 0.15);
    this.scaleGrp.position.set(...SCALE_AT);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.2), woodM);
    base.position.y = 0.175; base.castShadow = true; base.receiveShadow = true;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.25, 0.28), woodM);
    post.position.y = 1.75; post.castShadow = true;
    const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), goldM);
    pivot.position.y = 3.35; pivot.castShadow = true;
    this.scaleGrp.add(base, post, pivot);

    this.scaleBeam.position.set(0, 3.35, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.18), woodM);
    bar.castShadow = true;
    this.scaleBeam.add(bar);
    this.scaleGrp.add(this.scaleBeam);

    const makePan = () => {
      const p = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.72, 0.14, 20), goldM);
      plate.position.y = -1.65; plate.castShadow = true; plate.receiveShadow = true;
      p.add(plate);
      for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.72, 6), ironM);
        rod.position.set(Math.cos(a) * 0.42, -0.82, Math.sin(a) * 0.42);
        rod.rotation.z = Math.cos(a) * 0.44;
        rod.rotation.x = -Math.sin(a) * 0.44;
        p.add(rod);
      }
      return p;
    };
    this.panL = makePan(); this.panL.position.set(-1.68, 0, 0);
    this.panR = makePan(); this.panR.position.set(1.68, 0, 0);
    this.scaleBulb = makeScaleBulb();
    this.scaleBulb.position.y = -1.58;
    this.panL.add(this.scaleBulb);
    const mini = makeMiniMansion();
    mini.position.y = -1.58;
    this.panR.add(mini);
    this.scaleBeam.add(this.panL, this.panR);
    R.add(this.scaleGrp);

    // ---- Hero Prop 2: Spinning Dutch Windmill Sails (-36, D0 + 13.8, 40.9) ----
    this.windmillSails.position.set(-36, D0 + 13.8, 40.8);
    const sailCanvas = lam("sailCanvas", () => ({ color: "#f6efe0", side: THREE.DoubleSide }));
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.2, 0.24), woodM);
      spar.position.y = 4.6; spar.castShadow = true;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 7.6, 0.06), sailCanvas);
      cloth.position.set(0.82, 5.1, 0); cloth.castShadow = true;
      arm.add(spar, cloth);
      this.windmillSails.add(arm);
    }
    R.add(this.windmillSails);

    // ---- Hero Prop 3: Rising 3D Gold Coin Stacks (Shot 3: "ten thousand guilders") ----
    for (const [x, z, maxH, delay] of [
      [-1.05, -21.8, 0.72, 0.0], [-0.72, -22.1, 0.96, 0.12], [-1.35, -22.0, 0.54, 0.24],
      [1.05, -21.8, 0.82, 0.08], [0.72, -22.1, 1.05, 0.18], [1.35, -22.0, 0.62, 0.3],
    ] as const) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 1, 16), goldM);
      m.position.set(x, D0, z); m.castShadow = true; m.receiveShadow = true;
      this.coinGrp.add(m);
      this.coinTowers.push({ m, maxH, delay });
    }
    R.add(this.coinGrp);

    // ---- Hero Prop 4: Haarlem Auction Price Board (unlit face for crisp readability) ----
    const mkBoard = (key: string, fn: (p: Pen) => void) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.65, 1.22),
        new THREE.MeshBasicMaterial({ map: ctex(key, 700, 520, (g) => fn(new Pen(g))), alphaTest: 0.5, color: 0xebebeb })
      );
      m.layers.set(NOINK);
      return m;
    };
    this.auctionSignGrp.position.set(AUCTION_AT[0] + 2.35, D0, AUCTION_AT[2] - 0.1);
    const aBack = new THREE.Mesh(new THREE.BoxGeometry(1.74, 1.3, 0.08), woodM);
    aBack.position.set(0, 1.95, 0.04); aBack.castShadow = true;
    const aPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), woodM);
    aPost.position.set(0, 1.2, 0.08); aPost.castShadow = true;
    this.auctionBoardUp = mkBoard("auctUp", (p) => fxAuctionBoard(p, false));
    this.auctionBoardCrash = mkBoard("auctDown", (p) => fxAuctionBoard(p, true));
    for (const bd of [this.auctionBoardUp, this.auctionBoardCrash]) {
      bd.position.set(0, 1.95, -0.02); bd.rotation.y = Math.PI;
    }
    this.auctionSignGrp.add(aBack, aPost, this.auctionBoardUp, this.auctionBoardCrash);
    R.add(this.auctionSignGrp);

    // ---- Hero Prop 5: Court Cancellation Sign (Shot 14) ----
    this.courtSignGrp.position.set(COURT_AT[0] - 2.35, D0, COURT_AT[2] - 0.1);
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.08), woodM);
    cBack.position.set(0, 1.85, 0.04); cBack.castShadow = true;
    const cPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), woodM);
    cPost.position.set(0, 1.1, 0.08); cPost.castShadow = true;
    const cFace = mkBoard("courtSign", (p) => fxCourtSign(p));
    cFace.position.set(0, 1.85, -0.02); cFace.rotation.y = Math.PI;
    this.courtSignGrp.add(cBack, cPost, cFace);
    R.add(this.courtSignGrp);

    // ---- Hero Prop 6: Velvet Pedestal for Finale (Shot 15) ----
    this.pedestalGrp.position.set(0, D0, -23.0);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.92, 16), lam("pedStone", () => ({ map: stoneHD("copeHD") })));
    ped.position.y = 0.46; ped.castShadow = true; ped.receiveShadow = true;
    const velvet = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 16), lam("pedVelvet", () => ({ color: "#a82834" })));
    velvet.position.y = 0.94;
    this.pedestalGrp.add(ped, velvet);
    R.add(this.pedestalGrp);

    // ---- Waving Dutch Flag on the bridge ----
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 8), woodM);
    pole.position.set(3.35, D0 + 3.8, 0); pole.castShadow = true; R.add(pole);
    this.flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.05, 12, 1),
      lam("dutchFlagM", () => ({ map: dutchFlagTex(), side: THREE.DoubleSide }))
    );
    this.flag.position.set(3.35, D0 + 5.3, 0); this.flag.castShadow = true; this.flag.frustumCulled = false;
    R.add(this.flag);

    // ---- Foreground Framing Props ----
    for (const fg of FOREGROUND) {
      const o = makeFgProp(fg.kind, fg.s ?? 1);
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];

    // camera
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    // camera-relative sun & two-tone uniforms
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // sky, fog, golden sun disc, clouds
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }

    // river
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;

    // foreground props
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- pose hero 3D props ----
    this.scaleGrp.visible = id === 1;
    if (id === 1) {
      const tilt = scaleTilt(t);
      this.scaleBeam.rotation.z = tilt;
      this.panL.rotation.z = -tilt;
      this.panR.rotation.z = -tilt;
      const dropU = clamp01((t - (T_BULB_DROP - 0.35)) / 0.35);
      this.scaleBulb.position.y = -1.58 + (1 - dropU * dropU) * 3.8;
    }

    this.windmillSails.rotation.z = -t * 0.45;

    this.coinGrp.visible = id === 3;
    if (id === 3) {
      for (const ct of this.coinTowers) {
        const u = smooth((t - (T_TEN_K + ct.delay)) / 0.45);
        const h = Math.max(0.05, ct.maxH * u);
        ct.m.scale.set(1, h, 1);
        ct.m.position.y = D0 + h / 2;
        ct.m.visible = u > 0.01;
      }
    }

    this.auctionSignGrp.visible = id === 8 || id === 9 || id === 10 || id === 11;
    const crashedBoard = t >= T_PRICE_CUT;
    this.auctionBoardUp.visible = !crashedBoard;
    this.auctionBoardCrash.visible = crashedBoard;

    this.courtSignGrp.visible = id === 14;
    this.pedestalGrp.visible = id === 15;

    // wave Dutch flag
    const fp = this.flag.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++) {
      const u = (i % 13) / 12, y = i < 13 ? 0.525 : -0.525;
      fp.setXYZ(i, -u * 1.8, y + 0.05 * u * Math.sin(t * 4 - u * 3), 0.22 * u * Math.sin(t * 5.2 - u * 4.5));
    }
    fp.needsUpdate = true;

    // ---- cast + 2D FX ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.8))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h) + 0.5))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.32 * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;

function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}

function wallQuad(x0: number, x1: number, z: number, dir: number) {
  const g = new THREE.BufferGeometry(), y0 = -0.6, y1 = D0;
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 0, dir]).flat(), 3));
  const u = Math.abs(x1 - x0) / 4, v = (y1 - y0) / 4;
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
