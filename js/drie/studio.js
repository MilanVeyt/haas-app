// De ruimte rond je haas: licht, schaduw en camera.
import { BackSide, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, SphereGeometry, SRGBColorSpace, WebGLRenderer } from '../../lib/three.js';

let r = null;
let omgeving = null;
let meld = () => {};
export const bijVerlies = (f) => { meld = f; };
/** Eén tekenaar voor de hele app: gsm's laten er maar een paar tegelijk toe. */
export function tekenaar() {
  if (r) return r;
  const canvas = document.createElement('canvas');
  r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  r.setClearColor(0x000000, 0);
  canvas.addEventListener('webglcontextlost', () => { r = null; omgeving = null; meld(); }, { once: true });
  return r;
}
function maakOmgeving(rend) {
  if (omgeving) return omgeving;
  // een fotostudio: een groot zacht vlak boven, een smalle strook links en een zachte gloed van onder
  const s = new Scene();
  const vlak = (w, h, k, sterk, p) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k).multiplyScalar(sterk), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new Mesh(new SphereGeometry(20, 16, 12), new MeshBasicMaterial({ color: new Color('#a3a6ab'), side: BackSide })));
  vlak(9, 9, '#fffaf4', 5.5, [2, 9, 5]);
  vlak(3, 12, '#ffffff', 6, [-9, 2, 3]);
  vlak(5, 9, '#dfe8ff', 3, [9, 3, -5]);
  vlak(16, 16, '#f1eeea', 1.7, [0, -8, 0]);
  const p = new PMREMGenerator(rend);
  omgeving = p.fromScene(s, 0.03).texture;
  p.dispose();
  return omgeving;
}
export function maakRuimte({ grond = '#20222a', donkerte = 0.24, bereik = 1.6 } = {}) {
  const scene = new Scene();
  scene.environment = maakOmgeving(tekenaar());
  scene.environmentIntensity = 0.62;
  const camera = new PerspectiveCamera(24, 1, 0.1, 60);
  const zon = new DirectionalLight('#fff4e6', 2.3);
  zon.position.set(1.5, 5.4, 2.6);
  zon.castShadow = true;
  zon.shadow.mapSize.set(1024, 1024);
  Object.assign(zon.shadow.camera, { left: -bereik, right: bereik, top: bereik * 1.3, bottom: -bereik, near: 0.5, far: 12 });
  zon.shadow.radius = 7; zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.02;
  const rand = new DirectionalLight('#ffffff', 1.5);
  rand.position.set(-2.4, 2.6, -3.2);
  const vloer = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: grond, opacity: donkerte }));
  vloer.rotation.x = -Math.PI / 2; vloer.receiveShadow = true;
  scene.add(zon, zon.target, rand, new HemisphereLight('#ffffff', '#f2ece6', 0.62), vloer);
  const wie = new Group();
  scene.add(wie);
  return { scene, camera, zon, wie, vloer };
}
