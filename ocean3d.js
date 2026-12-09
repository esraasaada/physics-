import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let activeCleanup = null;

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const CAMERA_PRESETS = {
  overview: { pos: [0.5, 2.6, 13.8], look: [0, -0.4, 0], label: 'نظرة شاملة' },
  ship: { pos: [-3.8, 3.3, 8.6], look: [-3.6, 1.0, 0], label: 'السفينة والطفو' },
  depths: { pos: [2.2, -1.6, 9.2], look: [1.5, -2.2, 0], label: 'الأعماق والغواص' },
  hydraulic: { pos: [6.0, 2.2, 8.0], look: [5.0, 0.9, 0], label: 'المكبس الهيدروليكي' }
};

function detectSoftwareGl() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function destroyOceanScene() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

export function mountOceanScene(container, { lite = false, reduce = false, theme = 'light', lang = 'ar', onModeChange } = {}) {
  destroyOceanScene();
  if (!container) return;

  const use2D = lite || reduce;
  if (use2D) {
    activeCleanup = mountOcean2D(container, { reduce, theme, lang, onModeChange });
    return;
  }

  try {
    activeCleanup = mountOceanWebGL(container, { theme, lang, onModeChange });
  } catch {
    activeCleanup = mountOcean2D(container, { reduce, theme, lang, onModeChange });
  }
}

function mountOceanWebGL(container, { theme = 'light', lang = 'ar', onModeChange } = {}) {
  const isLight = theme !== 'dark';
  const isSoftwareGl = detectSoftwareGl();
  const width = Math.max(320, container.clientWidth || 1200);
  const height = Math.max(320, container.clientHeight || 560);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isLight ? 1.18 : 1.08;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'ocean-canvas';
  renderer.domElement.setAttribute(
    'aria-label',
    lang === 'en'
      ? 'Interactive 3D marine physics world showing buoyancy, pressure, and hydraulic press'
      : 'مشهد بحري علمي ثلاثي الأبعاد يوضح الطفو والضغط والمكبس الهيدروليكي'
  );

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(isLight ? 0xbae6fd : 0x051a2b);
  scene.fog = new THREE.FogExp2(isLight ? 0x9be7f5 : 0x062034, isLight ? 0.017 : 0.024);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
  camera.position.set(...CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 20;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.target.set(...CAMERA_PRESETS.overview.look);

  let activePreset = 'overview';
  let transitioning = false;
  controls.addEventListener('start', () => {
    transitioning = false;
  });

  // Three-point + hemisphere ocean lighting
  const hemi = new THREE.HemisphereLight(isLight ? 0xf0f9ff : 0x88e6ff, isLight ? 0x0ea5e9 : 0x041a2b, isLight ? 1.4 : 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(isLight ? 0xfffbeb : 0xfff1d0, isLight ? 2.6 : 2.2);
  sun.position.set(7, 13, 8);
  if (!isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  scene.add(sun);

  const deepRim = new THREE.DirectionalLight(isLight ? 0x2dd4bf : 0x3adcc9, isLight ? 1.15 : 0.85);
  deepRim.position.set(-8, -4, -6);
  scene.add(deepRim);

  // Materials
  const steelMat = new THREE.MeshStandardMaterial({ color: isLight ? 0x476b85 : 0x3b586d, metalness: 0.65, roughness: 0.28 });
  const hullRedMat = new THREE.MeshStandardMaterial({ color: 0xe14d43, metalness: 0.22, roughness: 0.45 });
  const whiteCabinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.06, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.24 });
  const tealGlowMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x14b8a6, emissiveIntensity: isLight ? 0.55 : 0.8, roughness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, metalness: 0.05, roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 });

  // Seabed with gentle sandy dunes
  const bedGeo = new THREE.PlaneGeometry(42, 24, 32, 16);
  bedGeo.rotateX(-Math.PI / 2);
  const bedPos = bedGeo.attributes.position;
  for (let i = 0; i < bedPos.count; i++) {
    const x = bedPos.getX(i), z = bedPos.getZ(i);
    bedPos.setY(i, Math.sin(x * 0.45) * 0.24 + Math.cos(z * 0.6) * 0.16);
  }
  bedGeo.computeVertexNormals();
  const bed = new THREE.Mesh(bedGeo, new THREE.MeshStandardMaterial({ color: isLight ? 0x3893b8 : 0x0b2a3c, roughness: 0.88, metalness: 0.04 }));
  bed.position.y = -4.6;
  bed.receiveShadow = true;
  scene.add(bed);

  // Animated ocean surface
  const waterGeo = new THREE.PlaneGeometry(36, 18, 48, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const baseWaterY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < baseWaterY.length; i++) {
    baseWaterY[i] = waterGeo.attributes.position.getY(i);
  }
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: isLight ? 0x2dd4bf : 0x1598b4,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: isLight ? 0.56 : 0.68,
    transmission: isSoftwareGl ? 0 : 0.42,
    ior: 1.33,
    clearcoat: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0.75;
  waterMesh.renderOrder = 2;
  scene.add(waterMesh);

  // Underwater front depth tint volume
  const deepVolume = new THREE.Mesh(
    new THREE.BoxGeometry(36, 5.3, 16),
    new THREE.MeshBasicMaterial({ color: isLight ? 0x0284c7 : 0x083852, transparent: true, opacity: isLight ? 0.16 : 0.22, depthWrite: false, side: THREE.BackSide })
  );
  deepVolume.position.y = -1.9;
  scene.add(deepVolume);

  // Sunbeams piercing underwater
  const sunbeamGroup = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7ff5ff,
    transparent: true,
    opacity: 0.075,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  [-4.5, -1.2, 2.4, 5.2].forEach((bx, idx) => {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1 + idx * 0.15, 6.2, 14, 1, true), beamMat);
    beam.position.set(bx, -1.6, -1.8 - (idx % 2) * 0.8);
    beam.rotation.z = -0.18;
    sunbeamGroup.add(beam);
  });
  scene.add(sunbeamGroup);

  // 1. Composite 3D Ship (6+ parts)
  const ship = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.85, 0);
  hullShape.lineTo(1.75, 0);
  hullShape.lineTo(2.35, 0.72);
  hullShape.lineTo(-2.15, 0.72);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  hullGeo.translate(0, 0, -0.65);
  const shipLower = new THREE.Mesh(hullGeo, hullRedMat);
  shipLower.castShadow = true;
  ship.add(shipLower);

  const shipDeck = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 1.44), steelMat);
  shipDeck.position.set(0.05, 0.82, 0);
  ship.add(shipDeck);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 1.08), whiteCabinMat);
  bridge.position.set(-0.65, 1.28, 0);
  bridge.castShadow = true;
  ship.add(bridge);

  const bridgeWindow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.22, 0.92), tealGlowMat);
  bridgeWindow.position.set(-0.65, 1.38, 0);
  ship.add(bridgeWindow);

  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.65, 14), goldMat);
  funnel.position.set(-1.15, 1.78, 0);
  ship.add(funnel);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 1.25, 10), whiteCabinMat);
  mast.position.set(1.15, 1.48, 0);
  ship.add(mast);

  const cargoA = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.8), goldMat);
  cargoA.position.set(0.55, 1.12, 0);
  ship.add(cargoA);

  ship.position.set(-3.7, 0.42, -0.4);
  scene.add(ship);

  // 2. Composite 3D Submarine (7 parts)
  const submarine = new THREE.Group();
  const subBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.85, 8, 18), goldMat);
  subBody.rotation.z = Math.PI / 2;
  subBody.castShadow = true;
  submarine.add(subBody);

  const subTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 18), steelMat);
  subTrim.rotation.z = Math.PI / 2;
  subTrim.position.x = 0.35;
  submarine.add(subTrim);

  const conning = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.34), steelMat);
  conning.position.set(0.1, 0.52, 0);
  submarine.add(conning);

  const periscope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), whiteCabinMat);
  periscope.position.set(0.18, 0.92, 0);
  submarine.add(periscope);

  [-0.45, 0.05, 0.55].forEach(px => {
    const port = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), tealGlowMat);
    port.position.set(px, 0.05, 0.43);
    submarine.add(port);
  });

  const propeller = new THREE.Group();
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.1), steelMat);
    blade.rotation.x = (b * Math.PI) / 3;
    propeller.add(blade);
  }
  propeller.position.set(-1.42, 0, 0);
  submarine.add(propeller);

  submarine.position.set(-2.2, -1.85, 0.8);
  scene.add(submarine);

  // 3. Composite 3D Diver (6 parts)
  const diver = new THREE.Group();
  const wetsuit = new THREE.MeshStandardMaterial({ color: 0x16394d, roughness: 0.55 });
  const diverAccent = new THREE.MeshStandardMaterial({ color: 0xf4b54d, roughness: 0.35 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.52, 6, 12), wetsuit);
  torso.rotation.z = -0.35;
  diver.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), diverAccent);
  head.position.set(0.24, 0.38, 0);
  diver.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.2), tealGlowMat);
  visor.position.set(0.35, 0.39, 0);
  diver.add(visor);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 10), whiteCabinMat);
  tank.position.set(-0.14, 0.12, 0);
  tank.rotation.z = -0.35;
  diver.add(tank);
  const finL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.14), diverAccent);
  finL.position.set(-0.34, -0.42, 0.1);
  finL.rotation.z = -0.25;
  diver.add(finL);
  const finR = finL.clone();
  finR.position.z = -0.1;
  diver.add(finR);
  diver.position.set(1.3, -1.45, 1.3);
  scene.add(diver);

  // 4. Composite 3D Scientific Hydraulic Press on Floating Platform
  const pressGroup = new THREE.Group();
  const dockBase = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.32, 1.7), steelMat);
  dockBase.position.y = 0.72;
  dockBase.receiveShadow = true;
  pressGroup.add(dockBase);

  const fluidPipe = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.32), tealGlowMat);
  fluidPipe.position.set(0, 0.96, 0);
  pressGroup.add(fluidPipe);

  const cylSmall = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 16), steelMat);
  cylSmall.position.set(-0.8, 1.42, 0);
  pressGroup.add(cylSmall);

  const cylLarge = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 20), steelMat);
  cylLarge.position.set(0.75, 1.42, 0);
  pressGroup.add(cylLarge);

  const pistonIn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 14), goldMat);
  pistonIn.position.set(-0.8, 1.95, 0);
  pressGroup.add(pistonIn);

  const pistonOut = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.45, 18), goldMat);
  pistonOut.position.set(0.75, 1.85, 0);
  pressGroup.add(pistonOut);

  const carBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 0.56), hullRedMat);
  carBody.position.set(0.75, 2.24, 0);
  pressGroup.add(carBody);

  pressGroup.position.set(4.8, 0, -0.2);
  scene.add(pressGroup);

  // 5. Floating & Sinking Test Objects + Animated 3D Force Vectors
  function makeForceArrow(colorHex, up = true) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45, roughness: 0.3 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), mat);
    shaft.position.y = up ? 0.32 : -0.32;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 10), mat);
    tip.position.y = up ? 0.72 : -0.72;
    if (!up) tip.rotation.z = Math.PI;
    g.add(tip);
    return g;
  }

  const woodBlockGroup = new THREE.Group();
  const woodCube = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), woodMat);
  woodCube.castShadow = true;
  woodBlockGroup.add(woodCube);
  woodBlockGroup.add(makeForceArrow(0x53e6d4, true));
  woodBlockGroup.add(makeForceArrow(0xefbc65, false));
  woodBlockGroup.position.set(0.2, 0.78, 0.9);
  scene.add(woodBlockGroup);

  const ironBallGroup = new THREE.Group();
  const ironSphere = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 20), ironMat);
  ironSphere.castShadow = true;
  ironBallGroup.add(ironSphere);
  const ironUp = makeForceArrow(0x53e6d4, true);
  ironUp.scale.setScalar(0.62);
  const ironDown = makeForceArrow(0xff8e6b, false);
  ironDown.scale.setScalar(1.25);
  ironBallGroup.add(ironUp, ironDown);
  ironBallGroup.position.set(2.8, -3.55, 0.6);
  scene.add(ironBallGroup);

  // 6. Glowing Instanced Bubbles
  const bubbleCount = 46;
  const bubbleGeo = new THREE.SphereGeometry(0.075, 10, 10);
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xb6fbff,
    emissive: 0x3ed9e6,
    emissiveIntensity: 0.65,
    roughness: 0.1,
    transparent: true,
    opacity: 0.75
  });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  const bubbleData = Array.from({ length: bubbleCount }, () => ({
    x: (Math.random() - 0.5) * 15,
    y: -4.4 + Math.random() * 5.0,
    z: (Math.random() - 0.5) * 5,
    speed: 0.35 + Math.random() * 0.55,
    scale: 0.45 + Math.random() * 1.15,
    phase: Math.random() * Math.PI * 2
  }));
  bubbles.frustumCulled = false;
  scene.add(bubbles);

  let frameId = 0;
  let disposed = false;
  let clock = new THREE.Clock();

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || !gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const delta = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsedTime();

    // Wave vertices
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, baseWaterY[i] + Math.sin(x * 0.6 + t * 1.5) * 0.13 + Math.cos(z * 0.8 + t * 1.1) * 0.08);
    }
    pos.needsUpdate = true;
    waterGeo.computeVertexNormals();

    // Ship bob & roll
    ship.position.y = 0.46 + Math.sin(t * 1.35) * 0.11;
    ship.rotation.z = Math.sin(t * 1.1) * 0.045;
    ship.rotation.x = Math.cos(t * 0.9) * 0.025;

    // Submarine patrol
    submarine.position.x = -2.0 + Math.sin(t * 0.38) * 2.2;
    submarine.position.y = -1.9 + Math.sin(t * 0.9) * 0.25;
    submarine.rotation.y = Math.cos(t * 0.38) >= 0 ? 0 : Math.PI;
    propeller.rotation.x += delta * 12;

    // Diver exploration
    diver.position.y = -1.45 + Math.sin(t * 1.2) * 0.45;
    diver.position.x = 1.35 + Math.cos(t * 0.65) * 0.35;
    finL.rotation.z = -0.25 + Math.sin(t * 5.2) * 0.22;
    finR.rotation.z = -0.25 - Math.sin(t * 5.2) * 0.22;

    // Hydraulic pistons reciprocating conserving A1*d1 = A2*d2
    const stroke = (Math.sin(t * 1.3) + 1) * 0.5;
    pistonIn.position.y = 2.05 - stroke * 0.32;
    pistonOut.position.y = 1.72 + stroke * 0.09;
    carBody.position.y = pistonOut.position.y + 0.38;

    // Floating wood & sinking iron ball
    woodBlockGroup.position.y = 0.72 + Math.sin(t * 1.7 + 1) * 0.09;
    woodBlockGroup.rotation.z = Math.sin(t * 1.2) * 0.06;
    ironBallGroup.position.y = -3.45 + Math.sin(t * 0.8) * 0.08;

    // Sunbeams gentle sway
    sunbeamGroup.children.forEach((b, idx) => {
      b.rotation.z = -0.18 + Math.sin(t * 0.6 + idx) * 0.04;
    });

    // Bubbles rising
    for (let i = 0; i < bubbleCount; i++) {
      const b = bubbleData[i];
      b.y += b.speed * delta;
      if (b.y > 0.7) {
        b.y = -4.3;
        b.x = (Math.random() - 0.5) * 14;
      }
      _dummy.position.set(b.x + Math.sin(t * 2 + b.phase) * 0.08, b.y, b.z);
      _dummy.scale.setScalar(b.scale);
      _dummy.updateMatrix();
      bubbles.setMatrixAt(i, _dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;

    // Smooth camera preset damping
    if (transitioning) {
      const preset = CAMERA_PRESETS[activePreset];
      _targetPos.set(...preset.pos);
      _targetLook.set(...preset.look);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.5, delta);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.5, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.5, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.5, delta);
      if (camera.position.distanceTo(_targetPos) < 0.05) transitioning = false;
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  tick();

  function onResize() {
    if (disposed || !container) return;
    const w = Math.max(320, container.clientWidth || 1200);
    const h = Math.max(320, container.clientHeight || 560);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  const onContextLost = e => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    if (onModeChange) onModeChange('2d');
    mountOcean2D(container, { reduce: false, theme, lang, onModeChange });
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  // Attach dock camera preset API on container
  container._setOceanCamera = key => {
    if (CAMERA_PRESETS[key]) {
      activePreset = key;
      transitioning = true;
    }
  };

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    window.removeEventListener('resize', onResize);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    controls.dispose();
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    renderer.dispose();
  };
}

function mountOcean2D(container, { reduce = false, theme = 'light', lang = 'ar' } = {}) {
  const isLight = theme !== 'dark';
  const canvas = document.createElement('canvas');
  canvas.className = 'ocean-canvas';
  canvas.setAttribute(
    'aria-label',
    lang === 'en'
      ? 'Interactive marine physics scene showing buoyancy, pressure, and hydraulic press'
      : 'مشهد بحري علمي تفاعلي يوضح الطفو والضغط والمكبس الهيدروليكي'
  );
  container.innerHTML = '';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let raf = 0;
  let disposed = false;
  let t = 0;

  const bubbles = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: 0.45 + Math.random() * 0.52,
    r: 2 + Math.random() * 4.5,
    s: 0.04 + Math.random() * 0.07
  }));

  function draw() {
    if (disposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, container.clientWidth || 1200);
    const h = Math.max(320, container.clientHeight || 560);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.save();
    ctx.scale(dpr, dpr);

    // Sky & ocean gradient
    const waterY = h * 0.42;
    const sky = ctx.createLinearGradient(0, 0, 0, waterY);
    sky.addColorStop(0, isLight ? '#e0f2fe' : '#041421');
    sky.addColorStop(1, isLight ? '#7dd3fc' : '#0d3b54');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, waterY);

    const sea = ctx.createLinearGradient(0, waterY, 0, h);
    sea.addColorStop(0, isLight ? '#2dd4bf' : '#0f6a86');
    sea.addColorStop(0.45, isLight ? '#0ea5e9' : '#093c57');
    sea.addColorStop(1, isLight ? '#0369a1' : '#041725');
    ctx.fillStyle = sea;
    ctx.fillRect(0, waterY, w, h - waterY);

    // Sunbeams
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.2 + i * 0.22);
      const grad = ctx.createLinearGradient(bx, waterY, bx - 60, h);
      grad.addColorStop(0, 'rgba(130, 245, 255, 0.14)');
      grad.addColorStop(1, 'rgba(130, 245, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 18, waterY);
      ctx.lineTo(bx + 28, waterY);
      ctx.lineTo(bx + 85, h);
      ctx.lineTo(bx - 75, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Animated waves
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const wy = waterY + Math.sin(x * 0.018 + t * 1.6) * 7 + Math.cos(x * 0.01 - t) * 4;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 148, 178, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#60ebd7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Floating Ship (left-center)
    const sx = w * 0.24;
    const sy = waterY + Math.sin(t * 1.4) * 5;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(t * 1.1) * 0.03);
    ctx.fillStyle = '#c4463d';
    ctx.beginPath();
    ctx.moveTo(-78, -22);
    ctx.lineTo(84, -22);
    ctx.lineTo(62, 16);
    ctx.lineTo(-64, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2f8fb';
    ctx.fillRect(-38, -52, 54, 30);
    ctx.fillStyle = '#53e6d4';
    ctx.fillRect(-30, -45, 38, 10);
    ctx.fillStyle = '#efbc65';
    ctx.fillRect(-56, -68, 14, 24);
    ctx.restore();

    // Submarine underwater
    const subX = w * 0.35 + Math.sin(t * 0.5) * 65;
    const subY = h * 0.68 + Math.sin(t * 1.2) * 8;
    ctx.save();
    ctx.translate(subX, subY);
    ctx.fillStyle = '#efbc65';
    ctx.beginPath();
    ctx.roundRect(-55, -18, 110, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#2d4b5e';
    ctx.fillRect(-16, -34, 28, 18);
    ctx.fillStyle = '#53e6d4';
    [-26, 0, 26].forEach(px => {
      ctx.beginPath();
      ctx.arc(px, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Diver
    const dx = w * 0.56;
    const dy = h * 0.62 + Math.sin(t * 1.5) * 14;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = '#183f54';
    ctx.fillRect(-18, -8, 36, 16);
    ctx.fillStyle = '#f4c065';
    ctx.beginPath();
    ctx.arc(22, -4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#62f2e0';
    ctx.fillRect(23, -8, 9, 7);
    ctx.restore();

    // Hydraulic platform (right)
    const hx = w * 0.78;
    const hy = waterY - 8;
    const stroke = (Math.sin(t * 1.3) + 1) * 0.5;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = '#3b586d';
    ctx.fillRect(-68, 0, 136, 16);
    ctx.fillStyle = '#53e6d4';
    ctx.fillRect(-44, -10, 88, 10);
    ctx.fillStyle = '#efbc65';
    ctx.fillRect(-48, -32 + stroke * 12, 16, 22);
    ctx.fillRect(16, -24 - stroke * 6, 38, 22);
    ctx.fillStyle = '#d14b42';
    ctx.fillRect(12, -40 - stroke * 6, 46, 16);
    ctx.restore();

    // Floating wood vs sinking iron block with force arrows
    const fx = w * 0.48;
    const fy = waterY - 6 + Math.sin(t * 1.8) * 4;
    ctx.fillStyle = '#c88c4b';
    ctx.fillRect(fx - 15, fy - 15, 30, 30);
    drawArrow2D(ctx, fx, fy - 18, fx, fy - 48, '#53e6d4');
    drawArrow2D(ctx, fx, fy + 18, fx, fy + 48, '#efbc65');

    const ix = w * 0.72;
    const iy = h * 0.84;
    ctx.fillStyle = '#607382';
    ctx.beginPath();
    ctx.arc(ix, iy, 15, 0, Math.PI * 2);
    ctx.fill();
    drawArrow2D(ctx, ix, iy - 18, ix, iy - 38, '#53e6d4');
    drawArrow2D(ctx, ix, iy + 18, ix, iy + 54, '#ff9d7a');

    // Bubbles
    ctx.strokeStyle = 'rgba(170, 250, 255, 0.7)';
    ctx.lineWidth = 1.4;
    bubbles.forEach(b => {
      if (!reduce) {
        b.y -= b.s * 0.016;
        if (b.y < 0.43) b.y = 0.96;
      }
      ctx.beginPath();
      ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.restore();
    if (!reduce) {
      t += 0.016;
      raf = requestAnimationFrame(draw);
    }
  }

  draw();
  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
  };
}

function drawArrow2D(ctx, x1, y1, x2, y2, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 7 * Math.cos(angle - 0.5), y2 - 7 * Math.sin(angle - 0.5));
  ctx.lineTo(x2 - 7 * Math.cos(angle + 0.5), y2 - 7 * Math.sin(angle + 0.5));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
