import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Build a 2D rounded rectangle Shape centered at (0, 0). */
function createRoundedRectShape(width, height, radius) {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

/** Build a UV-mapped rounded-rectangle plane so UI screenshots hug rounded bezels cleanly. */
function createRoundedPlaneGeometry(width, height, radius, segments = 16) {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, segments);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + hw) / width;
    uv[i * 2 + 1] = (pos.getY(i) + hh) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/**
 * True continuous-corner hardware slab using ExtrudeGeometry.
 * Unlike RoundedBoxGeometry (which clamps corner radius to depth/2), XY corner radius
 * stays authentic to flagship phones & macOS windows while chamfered bevels catch speculars.
 */
function createExtrudedSlab(width, height, depth, cornerRadius, bevelSize = 0.012, bevelThickness = 0.014, curveSegments = 22) {
  const innerW = Math.max(0.02, width - bevelSize * 2);
  const innerH = Math.max(0.02, height - bevelSize * 2);
  const innerR = Math.max(0.005, cornerRadius - bevelSize);
  const innerD = Math.max(0.004, depth - bevelThickness * 2);
  const shape = createRoundedRectShape(innerW, innerH, innerR);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelOffset: 0,
    bevelSegments: 6,
    curveSegments,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-contrast architectural studio PMREM environment (0 external HDR bytes).
 * Pairing crisp dark negative-fill bands with bright softboxes gives brushed titanium
 * and curved glass authentic Apple-keynote specular definition.
 */
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xcbd4e6);

  const addPanel = (color, intensity, w, h, pos, rot) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  };

  // Architectural dark studio negative-fill strips so metallic chamfers show crisp contrast
  addPanel(0x182034, 1.0, 18, 4.5, [0, -1.6, -7.2], [0, 0, 0]);
  addPanel(0x1f2740, 1.0, 5.5, 14, [-7.8, -0.4, -2.5], [0, Math.PI * 0.48, 0]);
  addPanel(0x23263d, 1.0, 5.5, 14, [7.8, -0.8, 2.2], [0, -Math.PI * 0.48, 0]);

  // Overhead keynote softbox strip
  addPanel(0xffffff, 4.4, 11, 4.2, [0, 6.4, 2.4], [Math.PI * 0.44, 0, 0]);
  // Cool glacier-blue vertical specular diffuser (left)
  addPanel(0xd4e9ff, 3.4, 4.5, 11, [-6.6, 1.6, 2.8], [0, Math.PI * 0.4, 0.1]);
  // Quiet Tsinghua orchid-pearl rim light (right)
  addPanel(0xeee0ff, 3.1, 4.5, 10, [6.8, 1.2, -1.8], [0, -Math.PI * 0.56, -0.08]);
  // Crisp rear rim strip for silhouette catchlights
  addPanel(0xffffff, 3.0, 14, 2.4, [0, 3.2, -6.4], [0, 0, 0]);
  // Soft porcelain studio bounce underneath
  addPanel(0xf4f6fb, 1.5, 16, 16, [0, -5.6, 0], [-Math.PI * 0.5, 0, 0]);

  const target = pmrem.fromScene(envScene, 0.032);
  envScene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });
  pmrem.dispose();
  return target;
}

/**
 * Translucent optical Liquid Glass shader designed specifically for alpha-transparent WebGL stages.
 * Crystal-clear center lets CSS aurora shine cleanly through, while grazing angles produce
 * authentic Fresnel rim refraction, subtle cyan/orchid chromatic dispersion, and softbox glints.
 */
function createLiquidGlassMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uKeyDir: { value: new THREE.Vector3(-0.48, 0.72, 0.5).normalize() },
      uRimDir: { value: new THREE.Vector3(0.68, 0.35, -0.64).normalize() },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mvPos = viewMatrix * worldPos;
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uKeyDir;
      uniform vec3 uRimDir;
      varying vec3 vNormalW;
      varying vec3 vViewPos;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - (cameraPosition - vViewPos));
        // Compute view vector in world space robustly via viewMatrix transpose approximation:
        // Since camera looks along -Z with no roll, normalize(vViewPos) closely matches world V.
        V = normalize(vViewPos);

        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.35);
        float tightRim = pow(1.0 - ndv, 5.2);

        // Specular keynote softbox highlights
        vec3 H1 = normalize(uKeyDir + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 88.0);
        vec3 H2 = normalize(uRimDir + V);
        float spec2 = pow(max(dot(N, H2), 0.0), 36.0);

        // Subtle chromatic dispersion across grazing rim (glacier cyan <-> Tsinghua orchid)
        float prismShift = 0.5 + 0.5 * sin(N.x * 2.6 - N.y * 2.1 + uTime * 0.6);
        vec3 cyanTint = vec3(0.76, 0.90, 1.0);
        vec3 orchidTint = vec3(0.86, 0.80, 1.0);
        vec3 rimColor = mix(cyanTint, orchidTint, prismShift);

        // Interior subtle frosted depth + luminous white specular rim
        vec3 bodyColor = mix(vec3(0.95, 0.97, 1.0), rimColor, fresnel * 0.85);
        vec3 color = bodyColor * (0.68 + 0.32 * fresnel)
                   + vec3(1.0) * (tightRim * 0.72 + spec1 * 1.15)
                   + rimColor * (spec2 * 0.58);

        float alpha = clamp(0.10 + fresnel * 0.52 + tightRim * 0.28 + spec1 * 0.65 + spec2 * 0.22, 0.0, 0.88);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

/** Soft procedural contact-shadow alpha map under the floating devices. */
function createShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.04, size * 0.5, size * 0.5, size * 0.48);
  g.addColorStop(0, 'rgba(22, 28, 52, 0.22)');
  g.addColorStop(0.42, 'rgba(38, 48, 82, 0.10)');
  g.addColorStop(0.76, 'rgba(64, 76, 118, 0.025)');
  g.addColorStop(1, 'rgba(64, 76, 118, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SCENES = {
  home: { phone: 'home-full.webp', desktop: 'home-desktop.webp', yawOffset: 0, deskTilt: 0.16 },
  schedule: { phone: 'schedule.webp', desktop: 'schedule-landscape.webp', yawOffset: 0.09, deskTilt: 0.11 },
  learn: { phone: 'learn.webp', desktop: 'learn-desktop.webp', yawOffset: -0.08, deskTilt: 0.20 },
  oh: { phone: 'oh.webp', desktop: 'home-desktop.webp', yawOffset: 0.05, deskTilt: 0.14 },
};

export async function mountStudio(host) {
  const canvas = host.querySelector('canvas');
  const poster = host.querySelector('img');
  if (!canvas || !poster) return () => {};

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const previewBase = host.dataset.previewBase || poster.src.replace(/[^/]+$/, '');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const envTarget = createStudioEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const rig = new THREE.Group();
  rig.position.y = 0.14;
  scene.add(rig);

  // Sculptural daylight studio lights complementing PMREM reflections
  const hemi = new THREE.HemisphereLight(0xf8faff, 0xcad2e4, 1.25);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(-3.4, 5.4, 5.2);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xd2e4ff, 1.85);
  rimLight.position.set(4.5, 2.8, -3.4);
  scene.add(rimLight);
  const orchidFill = new THREE.DirectionalLight(0xefe0ff, 1.05);
  orchidFill.position.set(2.6, -2.0, 4.2);
  scene.add(orchidFill);

  // Texture loader with deduplicated cache
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texCache = new Map();
  const loadTex = async (file) => {
    const url = previewBase + file;
    if (texCache.has(url)) return texCache.get(url);
    const tex = await loader.loadAsync(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    texCache.set(url, tex);
    return tex;
  };

  const [initialPhoneTex, initialDesktopTex] = await Promise.all([
    loadTex(SCENES.home.phone),
    loadTex(SCENES.home.desktop),
  ]);

  // ── 1. Companion Floating macOS Liquid Glass Window (Background Spatial Layer) ──
  const desktopGroup = new THREE.Group();
  desktopGroup.position.set(-0.68, 0.16, -0.78);
  desktopGroup.rotation.set(0.025, 0.16, 0.015);
  rig.add(desktopGroup);

  const deskW = 2.44;
  const deskH = 1.60;
  const deskD = 0.036;

  // Frosted crystal-glass shell (translucent physical finish without alpha-canvas whiteout)
  const deskFrameMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f7ff,
    metalness: 0.06,
    roughness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.35,
    iridescenceIOR: 1.35,
    transparent: true,
    opacity: 0.80,
    envMapIntensity: 1.5,
  });
  const deskAluminumMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0d5e0,
    metalness: 0.90,
    roughness: 0.22,
    clearcoat: 0.5,
    envMapIntensity: 1.4,
  });

  const deskChassis = new THREE.Mesh(
    createExtrudedSlab(deskW, deskH, deskD, 0.115, 0.008, 0.009, 18),
    deskFrameMat,
  );
  desktopGroup.add(deskChassis);

  // Subtle precision aluminum backing trim
  const deskBackTrim = new THREE.Mesh(
    createExtrudedSlab(deskW + 0.014, deskH + 0.014, 0.012, 0.12, 0.004, 0.004, 18),
    deskAluminumMat,
  );
  deskBackTrim.position.z = -deskD * 0.5 - 0.004;
  desktopGroup.add(deskBackTrim);

  const deskScreenW = deskW - 0.105;
  const deskScreenH = deskScreenW * (900 / 1440);
  const deskScreenGeo = createRoundedPlaneGeometry(deskScreenW, deskScreenH, 0.072, 14);
  const deskScreenMatA = new THREE.MeshBasicMaterial({ map: initialDesktopTex, toneMapped: false });
  const deskScreenMatB = new THREE.MeshBasicMaterial({
    map: initialDesktopTex,
    toneMapped: false,
    transparent: true,
    opacity: 0,
  });
  const deskScreenA = new THREE.Mesh(deskScreenGeo, deskScreenMatA);
  deskScreenA.position.set(0, -0.026, deskD * 0.5 + 0.003);
  desktopGroup.add(deskScreenA);
  const deskScreenB = new THREE.Mesh(deskScreenGeo, deskScreenMatB);
  deskScreenB.position.set(0, -0.026, deskD * 0.5 + 0.005);
  desktopGroup.add(deskScreenB);

  const deskGlassCoverMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.08,
    roughness: 0.035,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    depthWrite: false,
  });
  const deskGlassCover = new THREE.Mesh(deskScreenGeo, deskGlassCoverMat);
  deskGlassCover.position.set(0, -0.026, deskD * 0.5 + 0.007);
  desktopGroup.add(deskGlassCover);

  // Miniature macOS traffic lights on the floating window title chrome
  const dotGeo = new THREE.CircleGeometry(0.0205, 20);
  [0xff5f57, 0xfebc2e, 0x28c840].forEach((hex, idx) => {
    const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: hex, toneMapped: false }));
    dot.position.set(-deskScreenW * 0.5 + 0.058 + idx * 0.062, deskH * 0.5 - 0.058, deskD * 0.5 + 0.004);
    desktopGroup.add(dot);
  });

  // ── 2. Hero Centerpiece — Precision Brushed Natural Titanium Flagship Phone ──
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.46, -0.02, 0.44);
  rig.add(phoneGroup);

  const phoneW = 1.24;
  const phoneH = 2.56;
  const phoneD = 0.104;
  const outerCornerR = 0.21;

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfd3dc,
    metalness: 0.94,
    roughness: 0.20,
    clearcoat: 0.45,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.45,
  });
  const bezelMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e1015,
    metalness: 0.24,
    roughness: 0.10,
    clearcoat: 0.95,
    clearcoatRoughness: 0.05,
  });
  const rearGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e9f2,
    metalness: 0.10,
    roughness: 0.30,
    clearcoat: 0.80,
    clearcoatRoughness: 0.12,
  });

  // Sculpted natural titanium outer body with true Apple continuous rounded corners + chamfered bevels
  const body = new THREE.Mesh(
    createExtrudedSlab(phoneW, phoneH, phoneD, outerCornerR, 0.016, 0.018, 24),
    titaniumMat,
  );
  phoneGroup.add(body);

  // Matte frosted pearl rear glass backplate
  const rearGlass = new THREE.Mesh(
    createRoundedPlaneGeometry(phoneW - 0.06, phoneH - 0.06, outerCornerR - 0.028, 20),
    rearGlassMat,
  );
  rearGlass.rotation.y = Math.PI;
  rearGlass.position.z = -phoneD * 0.5 - 0.002;
  phoneGroup.add(rearGlass);

  // Rear camera plateau + triple sapphire lenses (visible when user drag-orbits)
  const camPlateau = new THREE.Mesh(
    createExtrudedSlab(0.46, 0.46, 0.028, 0.11, 0.008, 0.008, 16),
    titaniumMat,
  );
  camPlateau.position.set(-0.27, 0.86, -phoneD * 0.5 - 0.012);
  phoneGroup.add(camPlateau);

  const lensRingGeo = new THREE.CylinderGeometry(0.090, 0.095, 0.026, 28);
  const lensGlassGeo = new THREE.CylinderGeometry(0.066, 0.066, 0.030, 28);
  const lensSapphireMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d1a,
    metalness: 0.42,
    roughness: 0.03,
    clearcoat: 1.0,
    iridescence: 0.8,
  });
  for (const [lx, ly] of [[-0.37, 0.96], [-0.37, 0.76], [-0.17, 0.86]]) {
    const ring = new THREE.Mesh(lensRingGeo, titaniumMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(lx, ly, -phoneD * 0.5 - 0.032);
    phoneGroup.add(ring);
    const lens = new THREE.Mesh(lensGlassGeo, lensSapphireMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(lx, ly, -phoneD * 0.5 - 0.034);
    phoneGroup.add(lens);
  }

  // Front obsidian ceramic bezel (true rounded plane inset inside chamfered titanium rim)
  const frontBezel = new THREE.Mesh(
    createRoundedPlaneGeometry(phoneW - 0.044, phoneH - 0.044, outerCornerR - 0.022, 22),
    bezelMat,
  );
  frontBezel.position.z = phoneD * 0.5 + 0.002;
  phoneGroup.add(frontBezel);

  // Concentric rounded-corner OLED display (dual layers for silky crossfade)
  const screenW = 1.124;
  const screenH = screenW * (844 / 390);
  const screenR = 0.156;
  const phoneScreenGeo = createRoundedPlaneGeometry(screenW, screenH, screenR, 22);
  const phoneScreenMatA = new THREE.MeshBasicMaterial({ map: initialPhoneTex, toneMapped: false });
  const phoneScreenMatB = new THREE.MeshBasicMaterial({
    map: initialPhoneTex,
    toneMapped: false,
    transparent: true,
    opacity: 0,
  });
  const phoneScreenA = new THREE.Mesh(phoneScreenGeo, phoneScreenMatA);
  phoneScreenA.position.z = phoneD * 0.5 + 0.0045;
  phoneGroup.add(phoneScreenA);
  const phoneScreenB = new THREE.Mesh(phoneScreenGeo, phoneScreenMatB);
  phoneScreenB.position.z = phoneD * 0.5 + 0.0062;
  phoneGroup.add(phoneScreenB);

  // Optical cover glass specular reflection layer
  const coverGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.09,
    roughness: 0.03,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });
  const coverGlass = new THREE.Mesh(phoneScreenGeo, coverGlassMat);
  coverGlass.position.z = phoneD * 0.5 + 0.0085;
  phoneGroup.add(coverGlass);

  // True stadium-capsule Dynamic Island + tiny optical front camera dot
  const island = new THREE.Mesh(
    createRoundedPlaneGeometry(0.30, 0.074, 0.037, 16),
    new THREE.MeshBasicMaterial({ color: 0x090a0e }),
  );
  island.position.set(0, screenH * 0.5 - 0.072, phoneD * 0.5 + 0.0095);
  phoneGroup.add(island);

  const frontCam = new THREE.Mesh(
    new THREE.CircleGeometry(0.017, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0x162244,
      metalness: 0.5,
      roughness: 0.06,
      clearcoat: 1.0,
      iridescence: 0.85,
    }),
  );
  frontCam.position.set(0.092, screenH * 0.5 - 0.072, phoneD * 0.5 + 0.0102);
  phoneGroup.add(frontCam);

  // Precision machined side titanium buttons
  const powerBtn = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.28, 0.032, 3, 0.007), titaniumMat);
  powerBtn.position.set(phoneW * 0.5 + 0.005, 0.28, 0);
  phoneGroup.add(powerBtn);
  const actionBtn = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.11, 0.032, 3, 0.007), titaniumMat);
  actionBtn.position.set(-phoneW * 0.5 - 0.005, 0.62, 0);
  phoneGroup.add(actionBtn);
  const volUp = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.19, 0.032, 3, 0.007), titaniumMat);
  volUp.position.set(-phoneW * 0.5 - 0.005, 0.36, 0);
  phoneGroup.add(volUp);
  const volDown = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.19, 0.032, 3, 0.007), titaniumMat);
  volDown.position.set(-phoneW * 0.5 - 0.005, 0.11, 0);
  phoneGroup.add(volDown);

  // ── 3. Floating Optical Liquid Glass Accents (True Fresnel Transparency over CSS Aurora) ──
  const liquidGlassMat = createLiquidGlassMaterial();

  // Floating refractive glass capsule (upper-right)
  const glassCapsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.25, 16, 32), liquidGlassMat);
  glassCapsule.position.set(1.42, 0.90, -0.06);
  glassCapsule.rotation.set(0.32, -0.24, -0.58);
  rig.add(glassCapsule);

  // Floating crystal lens sphere (lower-left foreground)
  const glassOrb = new THREE.Mesh(new THREE.SphereGeometry(0.165, 36, 36), liquidGlassMat);
  glassOrb.position.set(-1.38, -0.80, 0.34);
  rig.add(glassOrb);

  // Sculpted floating glass torus lens (upper-left mid-depth)
  const glassRing = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.056, 20, 48), liquidGlassMat);
  glassRing.position.set(-1.54, 0.84, -0.44);
  glassRing.rotation.set(0.45, 0.55, 0.22);
  rig.add(glassRing);

  // ── 4. Ground Ambient Contact Shadow ──
  const shadowTex = createShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), shadowMat);
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.set(0.02, -1.36, -0.08);
  scene.add(shadowPlane);

  // ── 5. Interactive Scene Switcher + Pointer Parallax / Drag Orbit + Cinematic Intro ──
  let activeKey = 'home';
  let fadeT = 1;
  let spinImpulse = 0;
  let switchSeq = 0;

  const buttons = [...host.querySelectorAll('[data-studio-scene]')];
  const switchScene = async (key) => {
    if (!SCENES[key] || key === activeKey) return;
    activeKey = key;
    const seq = ++switchSeq;
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.studioScene === key));
    }
    try {
      const [pTex, dTex] = await Promise.all([
        loadTex(SCENES[key].phone),
        loadTex(SCENES[key].desktop),
      ]);
      if (disposed || seq !== switchSeq) return;
      phoneScreenMatA.map = phoneScreenMatB.opacity > 0.5 ? phoneScreenMatB.map : phoneScreenMatA.map;
      phoneScreenMatA.needsUpdate = true;
      phoneScreenMatB.map = pTex;
      phoneScreenMatB.opacity = 0;
      phoneScreenMatB.needsUpdate = true;

      deskScreenMatA.map = deskScreenMatB.opacity > 0.5 ? deskScreenMatB.map : deskScreenMatA.map;
      deskScreenMatA.needsUpdate = true;
      deskScreenMatB.map = dTex;
      deskScreenMatB.opacity = 0;
      deskScreenMatB.needsUpdate = true;

      fadeT = 0;
      spinImpulse = 0.22;
      schedule();
    } catch {
      /* keep current texture if offline */
    }
  };

  for (const btn of buttons) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      void switchScene(btn.dataset.studioScene);
    });
  }

  let hoverX = 0;
  let hoverY = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragYaw = 0;
  let dragPitch = 0;
  let introT = 0;
  let smoothYaw = -0.02;
  let smoothPitch = 0.08;
  let smoothDeskX = -0.68;
  let smoothPhoneX = 0.46;
  let smoothDeskTilt = 0.16;

  const onPointerMove = (e) => {
    const r = host.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    hoverX = THREE.MathUtils.clamp(nx, -1, 1);
    hoverY = THREE.MathUtils.clamp(ny, -1, 1);
    if (dragging) {
      dragYaw = THREE.MathUtils.clamp((e.clientX - dragStartX) * 0.0085, -0.92, 0.92);
      dragPitch = THREE.MathUtils.clamp((e.clientY - dragStartY) * 0.0052, -0.34, 0.34);
    }
    schedule();
  };
  const onPointerDown = (e) => {
    if (e.target.closest('.studio-controls')) return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    host.classList.add('is-dragging');
    host.classList.add('has-interacted');
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    schedule();
  };
  const onPointerUp = (e) => {
    if (!dragging) return;
    dragging = false;
    dragYaw = 0;
    dragPitch = 0;
    host.classList.remove('is-dragging');
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {}
    schedule();
  };
  const onPointerLeave = () => {
    hoverX = 0;
    hoverY = 0;
    if (!dragging) schedule();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  host.addEventListener('pointerleave', onPointerLeave);

  let raf = 0;
  let visible = true;
  let lost = false;
  let disposed = false;
  let renderWidth = 0;
  let renderHeight = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function draw(now) {
    raf = 0;
    if (disposed || lost || document.hidden || !visible || reduced.matches) return;

    const dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    elapsed += dt;
    introT = Math.min(1, introT + dt * 1.35);
    const introEase = 1 - Math.pow(1 - introT, 3);

    liquidGlassMat.uniforms.uTime.value = elapsed;

    const r = host.getBoundingClientRect();
    const scrollP = THREE.MathUtils.clamp((110 - r.top) / (window.innerHeight * 0.95), 0, 1);

    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width !== renderWidth || height !== renderHeight) {
      renderer.setSize(width, height, false);
      camera.aspect = Math.max(width / Math.max(height, 1), 0.5);
      camera.updateProjectionMatrix();
      renderWidth = width;
      renderHeight = height;
    }

    const isNarrow = camera.aspect < 0.88;
    const targetPhoneX = (isNarrow ? 0.28 : 0.48) - scrollP * 0.14;
    const targetDeskX = (isNarrow ? -0.40 : -0.68) - scrollP * 0.16;
    const activeScene = SCENES[activeKey] || SCENES.home;

    const targetYaw = -0.22 + scrollP * 0.34 + activeScene.yawOffset + hoverX * 0.16 + dragYaw + spinImpulse;
    const targetPitch = 0.04 - scrollP * 0.07 + hoverY * 0.095 + dragPitch;

    const k = 1 - Math.exp(-7.2 * dt);
    smoothYaw += (targetYaw - smoothYaw) * k;
    smoothPitch += (targetPitch - smoothPitch) * k;
    smoothPhoneX += (targetPhoneX - smoothPhoneX) * k;
    smoothDeskX += (targetDeskX - smoothDeskX) * k;
    smoothDeskTilt += (activeScene.deskTilt - smoothDeskTilt) * k;
    spinImpulse *= Math.exp(-6.5 * dt);

    // Smooth dual-layer screen crossfade
    if (fadeT < 1) {
      fadeT = Math.min(1, fadeT + dt * 3.4);
      const eased = 1 - Math.pow(1 - fadeT, 3);
      phoneScreenMatB.opacity = eased;
      deskScreenMatB.opacity = eased;
    }

    // Gentle living float & spatial micro-parallax
    const floatA = Math.sin(elapsed * 1.15) * 0.036;
    const floatB = Math.cos(elapsed * 0.92 + 0.7) * 0.044;
    const introLift = (1 - introEase) * -0.18;

    rig.position.y = 0.14 + introLift;
    rig.rotation.y = smoothYaw * 0.42;
    rig.rotation.x = smoothPitch * 0.55;

    phoneGroup.position.x = smoothPhoneX;
    phoneGroup.position.y = -0.02 + floatA;
    phoneGroup.rotation.y = smoothYaw * 0.58;
    phoneGroup.rotation.x = smoothPitch * 0.45;
    phoneGroup.rotation.z = -0.028 + scrollP * 0.042 + Math.sin(elapsed * 0.72) * 0.008;

    desktopGroup.position.x = smoothDeskX - hoverX * 0.07;
    desktopGroup.position.y = 0.14 + floatB - hoverY * 0.05;
    desktopGroup.rotation.y = smoothDeskTilt + smoothYaw * 0.22;
    desktopGroup.rotation.x = 0.025 + smoothPitch * 0.18;

    // Floating optical Liquid Glass accents drift on independent depth waves
    glassCapsule.position.y = 0.90 + Math.sin(elapsed * 1.3 + 0.4) * 0.075 - hoverY * 0.06;
    glassCapsule.position.x = 1.42 + hoverX * 0.08;
    glassCapsule.rotation.x = 0.32 + elapsed * 0.24;
    glassCapsule.rotation.z = -0.58 + Math.sin(elapsed * 0.65) * 0.14;

    glassOrb.position.y = -0.80 + Math.cos(elapsed * 1.05 + 1.2) * 0.065 + hoverY * 0.05;
    glassOrb.position.x = -1.38 - hoverX * 0.09;

    glassRing.position.y = 0.84 + Math.sin(elapsed * 0.9 + 2.3) * 0.07 - hoverY * 0.04;
    glassRing.rotation.x = 0.45 + Math.sin(elapsed * 0.55) * 0.22;
    glassRing.rotation.y = 0.55 + elapsed * 0.32;

    // Shadow subtly breathes with device elevation
    const shadowScale = (1 - floatA * 1.2) * (0.92 + 0.08 * introEase);
    shadowPlane.scale.set(shadowScale, shadowScale, 1);
    shadowMat.opacity = (0.78 - floatA * 1.5) * introEase;

    // Fit camera distance cleanly to aspect ratio so both devices sit gracefully framed
    const baseDist = isNarrow ? 7.65 : 6.75;
    camera.position.set(hoverX * 0.08, 0.08 - hoverY * 0.06, baseDist - scrollP * 0.32);
    camera.lookAt(0, 0.06, 0);

    renderer.render(scene, camera);

    if (host.dataset.studioReady !== '1') {
      host.dataset.studioReady = '1';
      host.classList.add('is-ready');
    }

    raf = requestAnimationFrame(draw);
  }

  function schedule() {
    if (!raf && !disposed && !lost && !document.hidden && visible && !reduced.matches) {
      lastTime = performance.now();
      raf = requestAnimationFrame(draw);
    }
  }

  const onResize = () => schedule();
  const onScroll = () => schedule();
  const onVisibility = () => {
    if (document.hidden && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      schedule();
    }
  };
  const onMotion = () => {
    if (reduced.matches) {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      host.classList.remove('is-ready');
      delete host.dataset.studioReady;
    } else {
      schedule();
    }
  };
  const onContextLost = (e) => {
    e.preventDefault();
    lost = true;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    host.classList.remove('is-ready');
    delete host.dataset.studioReady;
  };
  const onContextRestored = () => {
    lost = false;
    schedule();
  };

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) schedule();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { threshold: 0.02 },
  );
  io.observe(host);

  const ro = new ResizeObserver(onResize);
  ro.observe(host);

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  reduced.addEventListener('change', onMotion);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  if (!reduced.matches) schedule();

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
    host.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibility);
    reduced.removeEventListener('change', onMotion);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    for (const tex of texCache.values()) tex.dispose();
    shadowTex.dispose();
    envTarget.dispose();
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    renderer.dispose();
  };
}
