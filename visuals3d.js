// Dedicated 3D Cartoon Educational Visual Engine for All 12 Games & Every Question
// Uses a single shared offscreen Three.js WebGL renderer with cached renders + crisp 3D-shaded SVG fallback.
import * as THREE from 'three';

const renderCache = new Map();
let sharedRenderer = null;
let sharedScene = null;
let sharedCamera = null;
let webglDisabled = false;

function getWebGLContext() {
  if (webglDisabled) return null;
  if (sharedRenderer) return { renderer: sharedRenderer, scene: sharedScene, camera: sharedCamera };
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 380;
    sharedRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    sharedRenderer.setSize(640, 380, false);
    sharedRenderer.shadowMap.enabled = true;
    sharedRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    sharedRenderer.toneMappingExposure = 1.15;

    sharedScene = new THREE.Scene();
    sharedCamera = new THREE.PerspectiveCamera(40, 640 / 380, 0.1, 100);
    return { renderer: sharedRenderer, scene: sharedScene, camera: sharedCamera };
  } catch {
    webglDisabled = true;
    return null;
  }
}

function clearScene(scene) {
  while (scene.children.length > 0) {
    const obj = scene.children[0];
    scene.remove(obj);
    obj.traverse?.(child => {
      if (child.geometry) child.geometry.dispose?.();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose?.());
        else child.material.dispose?.();
      }
    });
  }
}

function setupCartoonStudioLighting(scene, bgColor, fogColor, theme = 'light') {
  const isLight = theme !== 'dark';
  scene.background = new THREE.Color(bgColor);
  if (fogColor) scene.fog = new THREE.FogExp2(fogColor, isLight ? 0.018 : 0.032);
  else scene.fog = null;

  const hemi = new THREE.HemisphereLight(isLight ? 0xffffff : 0xeefaff, isLight ? 0x93c5fd : 0x16425b, isLight ? 1.45 : 1.15);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfffaf0, isLight ? 2.15 : 1.85);
  key.position.set(5.5, 8, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  const rim = new THREE.DirectionalLight(isLight ? 0x2dd4bf : 0x63f2e3, isLight ? 1.0 : 0.85);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(9, 9, 0.3, 40),
    new THREE.MeshStandardMaterial({ color: isLight ? 0xbbe6f7 : 0x0e3147, roughness: 0.7, metalness: 0.06 })
  );
  floor.position.y = -2.15;
  floor.receiveShadow = true;
  scene.add(floor);
}

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.35,
    metalness: opts.metalness ?? 0.15,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.25
  });

function addTank(scene, w = 4.6, h = 3.2, d = 2.6, fluidColor = 0x22b5d6, fluidFill = 0.78, y = -0.4) {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9f7ff,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
  wall.position.y = y;
  group.add(wall);

  const fh = h * fluidFill;
  const fluid = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.12, fh, d - 0.12),
    new THREE.MeshStandardMaterial({
      color: fluidColor,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.62
    })
  );
  fluid.position.y = y - h / 2 + fh / 2 + 0.04;
  group.add(fluid);

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.22, d + 0.24), mat(0x1f4e68, { roughness: 0.6 }));
  base.position.y = y - h / 2 - 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);
  scene.add(group);
  return { group, fluidTop: y - h / 2 + fh + 0.04, tankBottom: y - h / 2 + 0.08 };
}

function addArrow3D(scene, x, y, z, dirY = 1, color = 0x53e6d4, scale = 1) {
  const grp = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85 * scale, 14), mat(color, { emissive: color, emissiveIntensity: 0.3 }));
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 16), mat(color, { emissive: color, emissiveIntensity: 0.35 }));
  if (dirY >= 0) {
    shaft.position.y = 0.42 * scale;
    head.position.y = 0.95 * scale;
  } else {
    shaft.position.y = -0.42 * scale;
    head.rotation.z = Math.PI;
    head.position.y = -0.95 * scale;
  }
  grp.add(shaft, head);
  grp.position.set(x, y, z);
  scene.add(grp);
  return grp;
}

function addBubbles(scene, count = 10, spreadX = 3.6, minY = -1.5, maxY = 1.1, seed = 1) {
  const bMat = mat(0xc7fbff, { transparent: true, opacity: 0.65, roughness: 0.1 });
  for (let i = 0; i < count; i++) {
    const s = Math.sin(seed * 31 + i * 17) * 10000;
    const rx = ((s - Math.floor(s)) - 0.5) * spreadX;
    const ry = minY + (((i * 0.37 + seed * 0.13) % 1) * (maxY - minY));
    const rz = (((i * 0.61 + seed * 0.29) % 1) - 0.5) * 1.4;
    const r = 0.06 + (i % 3) * 0.04;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), bMat);
    b.position.set(rx, ry, rz);
    scene.add(b);
  }
}

function addDiver3D(scene, x = 0, y = -0.2, suitColor = 0xf2b949) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 10, 16), mat(suitColor, { roughness: 0.4 }));
  body.rotation.z = Math.PI * 0.38;
  body.castShadow = true;
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), mat(0x285f7c, { roughness: 0.25, metalness: 0.4 }));
  helm.position.set(0.55, 0.18, 0);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), mat(0x7af5ea, { emissive: 0x33c2b5, roughness: 0.1 }));
  visor.position.set(0.68, 0.2, 0.14);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 14), mat(0xddecf2, { metalness: 0.5 }));
  tank.rotation.z = Math.PI * 0.38;
  tank.position.set(-0.08, 0.35, -0.15);
  g.add(body, helm, visor, tank);
  g.position.set(x, y, 0.2);
  scene.add(g);
  return g;
}

function addHydraulicPress3D(scene, opts = {}) {
  const { leftW = 0.55, rightW = 1.25, liftH = 0.6, carColor = 0xeb5a46, fluidColor = 0x20b7d8, showBubble = false } = opts;
  const basePipe = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 1.1), mat(fluidColor, { transparent: true, opacity: 0.85 }));
  basePipe.position.set(0, -1.55, 0);
  scene.add(basePipe);

  const leftCyl = new THREE.Mesh(new THREE.CylinderGeometry(leftW, leftW, 1.9, 24), mat(0xaadff0, { transparent: true, opacity: 0.35 }));
  leftCyl.position.set(-1.35, -0.5, 0);
  const rightCyl = new THREE.Mesh(new THREE.CylinderGeometry(rightW, rightW, 1.9, 28), mat(0xaadff0, { transparent: true, opacity: 0.35 }));
  rightCyl.position.set(1.15, -0.5, 0);
  scene.add(leftCyl, rightCyl);

  const leftPiston = new THREE.Mesh(new THREE.CylinderGeometry(leftW * 0.9, leftW * 0.9, 0.22, 22), mat(0x53e6d4, { metalness: 0.35 }));
  leftPiston.position.set(-1.35, 0.35 - liftH * 0.35, 0);
  const rightPiston = new THREE.Mesh(new THREE.CylinderGeometry(rightW * 0.92, rightW * 0.92, 0.24, 24), mat(0xefbc65, { metalness: 0.4 }));
  rightPiston.position.set(1.15, -0.3 + liftH * 0.75, 0);
  scene.add(leftPiston, rightPiston);

  // Stylized cartoon car on right piston
  if (carColor !== null) {
    const car = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 0.9), mat(carColor, { roughness: 0.28 }));
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.76), mat(0xeefaff, { roughness: 0.15 }));
    cabin.position.set(-0.08, 0.4, 0);
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16), mat(0x1f2b38));
    w1.rotation.x = Math.PI / 2;
    w1.position.set(-0.52, -0.22, 0.42);
    const w2 = w1.clone();
    w2.position.set(0.52, -0.22, 0.42);
    car.add(chassis, cabin, w1, w2);
    car.position.set(1.15, rightPiston.position.y + 0.45, 0);
    scene.add(car);
  }

  if (showBubble) {
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), mat(0xff8c75, { emissive: 0xff5a42 }));
    b1.position.set(-0.2, -1.52, 0.42);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), mat(0xff8c75, { emissive: 0xff5a42 }));
    b2.position.set(0.35, -1.48, 0.42);
    scene.add(b1, b2);
  }
}

function addBoat3D(scene, coinCount = 6, tilt = 0, x = 0, y = 0.05) {
  const hullGrp = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.72, 0.75, 6), mat(0xdce8f0, { roughness: 0.35 }));
  hull.scale.set(1.55, 1, 0.78);
  hull.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.07, 10, 6), mat(0xefbc65, { metalness: 0.4 }));
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.55, 0.78, 1);
  rim.position.y = 0.36;
  hullGrp.add(hull, rim);

  for (let k = 0; k < Math.min(coinCount, 8); k++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), mat(0xffcf56, { metalness: 0.55, roughness: 0.25 }));
    coin.position.set(-0.55 + (k % 4) * 0.36, 0.22 + Math.floor(k / 4) * 0.12, ((k % 2) - 0.5) * 0.28);
    hullGrp.add(coin);
  }
  hullGrp.rotation.z = tilt;
  hullGrp.position.set(x, y, 0);
  scene.add(hullGrp);
  return hullGrp;
}

function addSubmarine3D(scene, y = 0.15, color = 0xf4c44e) {
  const sub = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.5, 12, 22), mat(color, { roughness: 0.3 }));
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.55, 16), mat(0x286787));
  tower.position.set(0.1, 0.5, 0);
  const window1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), mat(0x7af8ee, { emissive: 0x35d6c7 }));
  window1.position.set(-0.45, 0.04, 0.38);
  const window2 = window1.clone();
  window2.position.set(0.1, 0.04, 0.42);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.12), mat(0x95b8c7, { metalness: 0.6 }));
  prop.position.set(-1.18, 0, 0);
  sub.add(body, tower, window1, window2, prop);
  sub.position.set(0, y, 0.2);
  scene.add(sub);
  return sub;
}

function addDam3D(scene, thickBase = true) {
  const water = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 2.8), mat(0x1da8d0, { transparent: true, opacity: 0.66 }));
  water.position.set(-1.35, -0.7, 0);
  scene.add(water);

  // Sloped concrete dam wall (wider at bottom if thickBase, inverted if not)
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const w = thickBase ? 1.55 - i * 0.22 : 0.65 + i * 0.22;
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, 0.54, 2.9), mat(0x9db4c0, { roughness: 0.78 }));
    block.position.set(0.65 + (thickBase ? -i * 0.08 : i * 0.08), -1.6 + i * 0.55, 0);
    block.castShadow = true;
    block.receiveShadow = true;
    scene.add(block);
  }
  addArrow3D(scene, -0.25, -1.3, 1.55, 1, 0xff9a62, 0.7);
  addArrow3D(scene, -0.25, -0.5, 1.55, 1, 0x53e6d4, 0.55);
}

function addLabDensityScene(scene, variant = 0) {
  // Digital balance scale + graduated cylinder + different density blocks
  const scaleBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 1.3), mat(0xe6f2f7, { roughness: 0.35 }));
  scaleBase.position.set(-1.35, -1.65, 0);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.1, 22), mat(0x8bb0c4, { metalness: 0.55 }));
  pan.position.set(-1.35, -1.42, 0);
  const cubeOnScale = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.7, 0.7),
    mat(variant % 2 === 0 ? 0xe8a855 : 0x748a9c, { roughness: 0.45 })
  );
  cubeOnScale.position.set(-1.35, -1.0, 0);
  cubeOnScale.castShadow = true;
  scene.add(scaleBase, pan, cubeOnScale);

  // Graduated cylinder
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 2.6, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xe3fbff, transparent: true, opacity: 0.28, roughness: 0.08 })
  );
  cyl.position.set(1.2, -0.5, 0);
  const cylFluid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 1.55 + (variant % 3) * 0.25, 22),
    mat(variant === 2 ? 0xf2c65a : 0x24b4d8, { transparent: true, opacity: 0.7 })
  );
  cylFluid.position.set(1.2, -1.0 + (variant % 3) * 0.12, 0);
  scene.add(cyl, cylFluid);

  // Floating/sunk sample beside cylinder
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), mat(0x53e6d4, { roughness: 0.3 }));
  sphere.position.set(0.1, -1.45, 0.6);
  scene.add(sphere);
}

function addBarometerScene(scene, variant = 0) {
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 0.45, 26), mat(0x2d5873));
  dish.position.set(0, -1.6, 0);
  const mercuryPool = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.25, 26), mat(0xc4d3de, { metalness: 0.75, roughness: 0.18 }));
  mercuryPool.position.set(0, -1.46, 0);
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 3.0, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xecfbff, transparent: true, opacity: 0.3 })
  );
  tube.position.set(0, 0.0, 0);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.1 - variant * 0.18, 18), mat(0xd8e6f0, { metalness: 0.7 }));
  col.position.set(0, -0.45 - variant * 0.09, 0);
  scene.add(dish, mercuryPool, tube, col);
  addArrow3D(scene, -0.95, -0.4, 0.2, -1, 0xefbc65, 0.8);
  addArrow3D(scene, 0.95, -0.4, 0.2, -1, 0xefbc65, 0.8);
}

function addEurekaCrownScene(scene, variant = 0) {
  const { fluidTop } = addTank(scene, 3.0, 2.5, 2.0, 0x20b5d8, 0.72, -0.55);
  // Spring scale bar above
  const hookRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 12), mat(0xdce8f0, { metalness: 0.5 }));
  hookRod.position.set(0, 1.25, 0);
  const scaleBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.3), mat(0xefbc65, { roughness: 0.35 }));
  scaleBox.position.set(0, 1.45, 0);
  // Crown / test mass submerged
  const crown = new THREE.Mesh(
    variant % 2 === 0 ? new THREE.TorusKnotGeometry(0.32, 0.11, 48, 10) : new THREE.DodecahedronGeometry(0.45),
    mat(0xffcf52, { metalness: 0.65, roughness: 0.25 })
  );
  crown.position.set(0, fluidTop - 0.85, 0);
  scene.add(hookRod, scaleBox, crown);

  // Overflow catch cup on side
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.95, 20), mat(0xaeeeff, { transparent: true, opacity: 0.45 }));
  cup.position.set(2.15, -1.45, 0);
  const caught = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.52, 20), mat(0x28c7e8, { transparent: true, opacity: 0.78 }));
  caught.position.set(2.15, -1.64, 0);
  scene.add(cup, caught);
}

function buildSceneByKey(scene, camera, key, variant = 0, theme = 'light') {
  const isLight = theme !== 'dark';
  const darkPalettes = [
    [0x092438, 0x092438],
    [0x0d2d45, 0x0d2d45],
    [0x152c4a, 0x152c4a],
    [0x182542, 0x182542],
    [0x0c3040, 0x0c3040],
    [0x1d2d40, 0x1d2d40]
  ];
  const lightPalettes = [
    [0xdcf3ff, 0xdcf3ff],
    [0xd2faf3, 0xd2faf3],
    [0xeae4ff, 0xeae4ff],
    [0xfef5d6, 0xfef5d6],
    [0xffe8ee, 0xffe8ee],
    [0xe0f2fe, 0xe0f2fe]
  ];
  const palettes = isLight ? lightPalettes : darkPalettes;
  const pal = palettes[(key.charCodeAt(key.length - 1) + variant) % palettes.length];
  const bg = col => (isLight ? pal[0] : col);
  setupCartoonStudioLighting(scene, pal[0], pal[1], theme);
  camera.position.set(0.6 + (variant % 3) * 0.45, 1.35 + (variant % 2) * 0.4, 6.2);
  camera.lookAt(0, -0.35, 0);

  // Game scenes (12 unique designs)
  if (key === 'game-0-0') {
    setupCartoonStudioLighting(scene, bg(0x062338), bg(0x062338), theme);
    addTank(scene, 5.4, 3.3, 2.4, 0x119ec2, 0.86, -0.3);
    addDiver3D(scene, -0.3, -0.55, 0xf2b949);
    addBubbles(scene, 14, 4.4, -1.5, 1.0, 3);
    addArrow3D(scene, 1.9, -0.9, 0.6, -1, 0x53e6d4, 0.9);
    camera.position.set(0.4, 0.9, 6.0);
    return;
  }
  if (key === 'game-0-1') {
    setupCartoonStudioLighting(scene, bg(0x0e2a42), bg(0x0e2a42), theme);
    addDam3D(scene, true);
    addBubbles(scene, 6, 2.0, -1.5, 0.3, 7);
    camera.position.set(1.2, 1.4, 6.4);
    return;
  }
  if (key === 'game-0-2') {
    setupCartoonStudioLighting(scene, bg(0x16294a), bg(0x16294a), theme);
    addLabDensityScene(scene, 1);
    camera.position.set(-0.5, 1.5, 5.8);
    return;
  }
  if (key === 'game-0-3') {
    setupCartoonStudioLighting(scene, bg(0x1a2240), bg(0x1a2240), theme);
    addBarometerScene(scene, 0);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 24), mat(0x53e6d4, { emissive: 0x188c80 }));
    dial.rotation.x = Math.PI / 2;
    dial.position.set(1.85, 0.25, 0);
    scene.add(dial);
    camera.position.set(0.8, 1.1, 6.0);
    return;
  }
  if (key === 'game-1-0') {
    setupCartoonStudioLighting(scene, bg(0x122b3d), bg(0x122b3d), theme);
    addHydraulicPress3D(scene, { liftH: 0.85, carColor: 0xef5b47 });
    addArrow3D(scene, -1.35, 1.05, 0, -1, 0x53e6d4, 0.65);
    addArrow3D(scene, 1.15, 1.45, 0, 1, 0xefbc65, 0.75);
    camera.position.set(0.3, 1.15, 6.2);
    return;
  }
  if (key === 'game-1-1') {
    setupCartoonStudioLighting(scene, bg(0x23243b), bg(0x23243b), theme);
    addHydraulicPress3D(scene, { liftH: 0.15, carColor: 0x6ba2e6, fluidColor: 0x25a9c9, showBubble: true });
    camera.position.set(-0.6, 0.9, 5.8);
    return;
  }
  if (key === 'game-1-2') {
    setupCartoonStudioLighting(scene, bg(0x102945), bg(0x102945), theme);
    addHydraulicPress3D(scene, { leftW: 0.45, rightW: 1.45, liftH: 0.65, carColor: 0x52d9c8, fluidColor: 0x2c8fe6 });
    camera.position.set(0.9, 1.5, 6.3);
    return;
  }
  if (key === 'game-1-3') {
    setupCartoonStudioLighting(scene, bg(0x1c2c3d), bg(0x1c2c3d), theme);
    addHydraulicPress3D(scene, { leftW: 0.55, rightW: 1.05, liftH: 0.5, carColor: 0xf4b942 });
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.18, 14, 24), mat(0x2f4354, { metalness: 0.5 }));
    wheel.position.set(-2.3, 0.1, 0.4);
    scene.add(wheel);
    camera.position.set(-0.4, 1.2, 6.5);
    return;
  }
  if (key === 'game-2-0') {
    setupCartoonStudioLighting(scene, bg(0x0a2c40), bg(0x0a2c40), theme);
    const { fluidTop, tankBottom } = addTank(scene, 4.8, 3.0, 2.3, 0x1cb2d6, 0.76, -0.4);
    const wood = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), mat(0xdfa156));
    wood.position.set(-1.15, fluidTop - 0.08, 0);
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 18), mat(0x53e6d4));
    mid.position.set(0.1, (fluidTop + tankBottom) / 2, 0.15);
    const steel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 18), mat(0x7c8e9e, { metalness: 0.75 }));
    steel.position.set(1.25, tankBottom + 0.36, 0);
    scene.add(wood, mid, steel);
    addBubbles(scene, 9, 3.8, tankBottom, fluidTop - 0.1, 11);
    camera.position.set(0.2, 1.25, 6.0);
    return;
  }
  if (key === 'game-2-1') {
    setupCartoonStudioLighting(scene, bg(0x0b2a47), bg(0x0b2a47), theme);
    addTank(scene, 5.4, 2.5, 2.8, 0x189ec7, 0.65, -0.65);
    addBoat3D(scene, 7, 0.03, 0, 0.12);
    addArrow3D(scene, -2.0, -0.1, 0.8, 1, 0x53e6d4, 0.85);
    camera.position.set(0.7, 1.45, 5.9);
    return;
  }
  if (key === 'game-2-2') {
    setupCartoonStudioLighting(scene, bg(0x051c2e), bg(0x051c2e), theme);
    addTank(scene, 5.4, 3.2, 2.4, 0x107da1, 0.88, -0.35);
    addSubmarine3D(scene, -0.25, 0xf2bf49);
    addBubbles(scene, 16, 4.4, -1.6, 0.9, 19);
    camera.position.set(-0.5, 0.7, 5.9);
    return;
  }
  if (key === 'game-2-3') {
    setupCartoonStudioLighting(scene, bg(0x142b44), bg(0x142b44), theme);
    addEurekaCrownScene(scene, 0);
    camera.position.set(0.6, 1.25, 6.1);
    return;
  }

  // Question scenes: unique parameterization per question ID!
  const qMatch = /^q-(\d+)-(\d+)$/.exec(key);
  if (qMatch) {
    const lessonIdx = Number(qMatch[1]);
    const qIdx = Number(qMatch[2]);
    const angle = (qIdx % 5 - 2) * 0.42;
    camera.position.set(angle, 1.05 + (qIdx % 3) * 0.3, 5.85 + (qIdx % 2) * 0.4);
    camera.lookAt(0, -0.3, 0);

    if (lessonIdx === 0) {
      if (qIdx === 0 || qIdx === 9) {
        addLabDensityScene(scene, qIdx);
      } else if (qIdx === 1 || qIdx === 3) {
        // Force on area piston / block
        const pad = new THREE.Mesh(new THREE.BoxGeometry(2.2 - (qIdx % 2) * 0.5, 0.4, 1.6), mat(0x2899ba));
        pad.position.set(0, -1.35, 0);
        const block = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.1), mat(0xefbc65));
        block.position.set(0, -0.7, 0);
        scene.add(pad, block);
        addArrow3D(scene, 0, 0.1, 0, -1, 0x53e6d4, 1.1);
      } else if (qIdx === 2 || qIdx === 5 || qIdx === 10) {
        // Dual liquid comparison or graduated cylinders (fresh vs salt)
        addTank(scene, 2.2, 2.7, 1.8, 0x2cc2e8, 0.8, -0.45);
        const rightTank = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 2.7, 1.8),
          new THREE.MeshPhysicalMaterial({ color: 0xe3f9ff, transparent: true, opacity: 0.2 })
        );
        rightTank.position.set(1.6, -0.45, 0);
        const brine = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.1, 1.65), mat(0x16789c, { transparent: true, opacity: 0.72 }));
        brine.position.set(1.6, -0.7, 0);
        scene.add(rightTank, brine);
        scene.children.forEach(c => { if (c.isGroup) c.position.x = -1.55; });
      } else if (qIdx === 4 || qIdx === 6 || qIdx === 7) {
        // Depth lake with points A & B or 3 levels
        const { fluidTop, tankBottom } = addTank(scene, 5.0, 3.0, 2.2, 0x1493b8, 0.82, -0.35);
        const pts = qIdx === 6 ? 3 : 2;
        for (let p = 0; p < pts; p++) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), mat(p === 0 ? 0xefbc65 : 0x53e6d4, { emissive: 0x332200 }));
          const py = qIdx === 7 ? (fluidTop + tankBottom) * 0.5 : fluidTop - 0.55 - p * 0.65;
          const px = pts === 2 ? (p === 0 ? -1.1 : 1.1) : (-1.3 + p * 1.3);
          orb.position.set(px, py, 0.35);
          scene.add(orb);
        }
        addBubbles(scene, 8 + qIdx, 3.8, tankBottom, fluidTop - 0.2, qIdx + 2);
      } else {
        // Dam thickness design (qIdx === 8)
        addDam3D(scene, true);
      }
      return;
    }

    if (lessonIdx === 1) {
      if (qIdx === 3) {
        // Hydraulic brake disc & pedal caliper
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.22, 28), mat(0xb5c9d6, { metalness: 0.65 }));
        disc.rotation.x = Math.PI / 2;
        disc.position.set(0.95, -0.3, 0);
        const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 0.55), mat(0xeb5a46));
        caliper.position.set(0.1, 0.15, 0);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.1, 12), mat(0x2cc2e8));
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(-1.1, 0.15, 0);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 16), mat(0x53e6d4));
        cyl.position.set(-2.1, 0.15, 0);
        scene.add(disc, caliper, pipe, cyl);
      } else if (qIdx === 7 || qIdx === 9) {
        addHydraulicPress3D(scene, { leftW: 0.48, rightW: 1.15, liftH: 0.35, carColor: 0x6ea6e8, showBubble: qIdx === 7 });
      } else {
        const lift = 0.2 + (qIdx % 4) * 0.22;
        const colors = [0xef5b47, 0x53e6d4, 0xf2b949, 0x8ea9ff, 0x4ad4b4];
        addHydraulicPress3D(scene, {
          leftW: 0.42 + (qIdx % 2) * 0.14,
          rightW: 1.05 + (qIdx % 3) * 0.18,
          liftH: lift,
          carColor: colors[qIdx % colors.length]
        });
        addArrow3D(scene, -1.35, 0.95, 0.3, -1, 0x53e6d4, 0.6);
        addArrow3D(scene, 1.15, 1.35, 0.3, 1, 0xefbc65, 0.65);
      }
      return;
    }

    if (lessonIdx === 2) {
      if (qIdx === 0 || qIdx === 2 || qIdx === 4 || qIdx === 9) {
        addEurekaCrownScene(scene, qIdx);
      } else if (qIdx === 3 || qIdx === 6 || qIdx === 7 || qIdx === 8 || qIdx === 10) {
        addTank(scene, 5.2, 2.6, 2.6, 0x1aa4cc, 0.68, -0.55);
        addBoat3D(scene, 3 + (qIdx % 5), qIdx === 8 ? 0.22 : 0.02, 0, 0.08);
        addArrow3D(scene, -1.65, 0.15, 0.7, 1, 0x53e6d4, 0.75);
        addArrow3D(scene, 1.65, 0.65, 0.7, -1, 0xefbc65, 0.75);
      } else {
        const { fluidTop, tankBottom } = addTank(scene, 4.4, 3.0, 2.2, 0x199dc4, 0.76, -0.4);
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.95, 0.95),
          mat(qIdx === 1 ? 0xdfa258 : 0x53e6d4)
        );
        cube.position.set(0, qIdx === 5 ? (fluidTop + tankBottom) * 0.5 : fluidTop - 0.1, 0);
        scene.add(cube);
        addBubbles(scene, 10, 3.4, tankBottom, fluidTop, qIdx + 5);
      }
      return;
    }
  }

  // Fallback custom teacher question 3D scene
  addEurekaCrownScene(scene, variant);
}

export function renderVisualToDataUrl(key, variant = 0, theme = 'light') {
  const cacheKey = `${key}:${variant}:${theme}`;
  if (renderCache.has(cacheKey)) return renderCache.get(cacheKey);
  const ctx = getWebGLContext();
  if (!ctx) return null;
  clearScene(ctx.scene);
  buildSceneByKey(ctx.scene, ctx.camera, key, variant, theme);
  ctx.renderer.render(ctx.scene, ctx.camera);
  const dataUrl = ctx.renderer.domElement.toDataURL('image/png');
  renderCache.set(cacheKey, dataUrl);
  return dataUrl;
}

// Crisp unique 3D-shaded SVG fallback / instant SSR-ready graphic (never repeats)
export function fallback3DSvg(key, altText = 'شكل علمي ثلاثي الأبعاد', paletteIdx = 0, theme = 'light') {
  const isLight = theme !== 'dark';
  const palettes = isLight
    ? [
        ['#e0f2fe', '#bae6fd', '#0284c7', '#f59e0b'],
        ['#ccfbf1', '#99f6e4', '#0d9488', '#f59e0b'],
        ['#ede9fe', '#ddd6fe', '#7c3aed', '#ec4899'],
        ['#fef3c7', '#fde68a', '#0284c7', '#d97706'],
        ['#fce7f3', '#fbcfe8', '#0ea5e9', '#be185d']
      ]
    : [
        ['#0b2c44', '#166682', '#53e6d4', '#efbc65'],
        ['#132a47', '#205b85', '#7be3f5', '#ffcb6b'],
        ['#1d2642', '#314e82', '#82e6d9', '#f7b267'],
        ['#0c333c', '#18757a', '#6bf0d8', '#ffd275'],
        ['#21293d', '#3e5478', '#75d6ff', '#f2a65a']
      ];
  const [bg1, bg2, c1, c2] = palettes[(paletteIdx + key.length) % palettes.length];
  let seed = 0;
  for (let k = 0; k < key.length; k++) seed = (seed * 31 + key.charCodeAt(k)) % 997;

  let bodySvg = '';
  if (key.includes('-1-')) {
    bodySvg = `
      <rect x="75" y="138" width="210" height="30" rx="8" fill="${c1}" opacity="0.72"/>
      <rect x="85" y="75" width="38" height="72" rx="6" fill="#ccefff" opacity="0.55"/>
      <rect x="200" y="65" width="76" height="82" rx="8" fill="#ccefff" opacity="0.55"/>
      <rect x="88" y="88" width="32" height="12" rx="3" fill="${c1}"/>
      <rect x="204" y="80" width="68" height="14" rx="3" fill="${c2}"/>
      <rect x="212" y="54" width="52" height="24" rx="8" fill="#eb5a46"/>
      <path d="M104 42 v34 m-8 -10 l8 10 l8 -10" stroke="${c1}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M238 48 v-24 m-8 10 l8 -10 l8 10" stroke="${c2}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  } else if (key.includes('-2-')) {
    bodySvg = `
      <rect x="55" y="78" width="250" height="96" rx="12" fill="${c1}" opacity="0.24" stroke="${c1}" stroke-width="2"/>
      <path d="M55 96 Q115 86 180 96 T305 96 V174 H55 Z" fill="${c1}" opacity="0.45"/>
      <path d="M115 78 L138 112 H222 L245 78 Z" fill="#ffffff" stroke="${c2}" stroke-width="3"/>
      <circle cx="160" cy="84" r="7" fill="${c2}"/><circle cx="180" cy="84" r="7" fill="${c2}"/><circle cx="200" cy="84" r="7" fill="${c2}"/>
      <path d="M180 144 v-28 m-8 10 l8 -10 l8 10" stroke="${c1}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  } else {
    const cx1 = 110 + (seed % 50);
    const cy1 = 88 + (seed % 34);
    bodySvg = `
      <rect x="65" y="56" width="230" height="118" rx="14" fill="${c1}" opacity="0.2" stroke="${c1}" stroke-width="2"/>
      <path d="M65 82 Q130 72 180 82 T295 82 V174 H65 Z" fill="${c1}" opacity="0.46"/>
      <circle cx="${cx1}" cy="${cy1}" r="16" fill="${c2}"/>
      <circle cx="${360 - cx1}" cy="${cy1 + 14}" r="11" fill="${c1}" opacity="0.88"/>
      <circle cx="${180}" cy="${145 - (seed % 20)}" r="6" fill="#fff" opacity="0.78"/>`;
  }

  return `<svg class="vis3d-svg" viewBox="0 0 360 214" role="img" aria-label="${altText.replace(/"/g, '&quot;')}"><defs><linearGradient id="g-${seed}-${theme}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="360" height="214" rx="16" fill="url(#g-${seed}-${theme})"/>${bodySvg}</svg>`;
}

export function render3DVisualBox({ key, alt, variant = 0, zoomable = false, hotspot = null, extraClass = '', theme = 'light', lang = 'ar' }) {
  const safeAlt = String(alt || (lang === 'en' ? '3D scientific illustration' : 'مجسم ثلاثي الأبعاد')).replace(/"/g, '&quot;');
  const fallback = fallback3DSvg(key, alt, variant, theme);
  const zoomTxt = lang === 'en' ? 'Zoom Visual' : 'تكبير الشكل';
  return `
    <figure class="vis3d-box ${extraClass} ${zoomable ? 'is-zoomable' : ''} ${hotspot ? 'is-hotspot' : ''}" data-vis3d-key="${key}" data-vis3d-variant="${variant}">
      <div class="vis3d-stage" ${hotspot ? `data-hotspot-board="${hotspot.id}"` : ''}>
        ${fallback}
        ${hotspot ? `<div class="hotspot-targets">${hotspot.zones.map(z => `<button type="button" class="hotspot-pin" style="left:${z.x}%;top:${z.y}%" data-hotspot-pick="${z.value}" aria-label="${z.label}"></button>`).join('')}</div>` : ''}
      </div>
      ${zoomable ? `<button type="button" class="vis3d-zoom-btn" data-zoom-vis="${key}" data-zoom-variant="${variant}" data-zoom-alt="${safeAlt}" aria-label="${zoomTxt}">${zoomTxt}</button>` : ''}
    </figure>`;
}

export function hydrateVisuals3d(root = document, liteMode = false, theme = 'light') {
  if (liteMode) return;
  const boxes = [...root.querySelectorAll('[data-vis3d-key]')];
  if (!boxes.length) return;
  for (const box of boxes) {
    if (box.dataset.hydrated === theme) continue;
    const key = box.dataset.vis3dKey;
    const variant = Number(box.dataset.vis3dVariant || 0);
    const dataUrl = renderVisualToDataUrl(key, variant, theme);
    if (dataUrl) {
      const stage = box.querySelector('.vis3d-stage');
      const oldNode = stage?.querySelector('.vis3d-svg, .vis3d-img');
      if (stage && oldNode) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = oldNode.getAttribute('alt') || oldNode.getAttribute('aria-label') || '3D illustration';
        img.className = 'vis3d-img';
        img.loading = 'lazy';
        oldNode.replaceWith(img);
        box.dataset.hydrated = theme;
      }
    }
  }
}
