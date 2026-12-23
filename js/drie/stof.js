// Gedeeld door je haas en de oefenpop: vormen uitpakken en de stof waaruit alles gemaakt is.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, MeshPhysicalMaterial, SRGBColorSpace } from '../../lib/three.js';

const lijst = [];
export const vergeetVormen = () => { for (const b of lijst) b.clear(); };
/** Geeft een functie die een vorm uit het model haalt. weg: driehoeken waarvan elk punt onder deze stof zit, tekenen we niet. */
export function uitpakker(DELEN, DATA) {
  const bytes = (() => { const t = atob(DATA); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; })();
  const bak = new Map();
  lijst.push(bak);
  return (naam, weg = 0) => {
    const sleutel = `${naam}|${weg}`;
    if (bak.has(sleutel)) return bak.get(sleutel);
    const [, n, m, P, N, C, bot, I, rijk] = DELEN.find(([d]) => d === naam);
    const g = new BufferGeometry();
    const [plek, richt, kleur] = [new Float32Array(n * 3), new Int8Array(n * 4), new Uint8Array(n * 4)];
    const [p, q, c] = [new Int16Array(bytes, P, n * 3), new Int8Array(bytes, N, n * 3), new Uint8Array(bytes, C, n * rijk)];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { plek[i * 3 + k] = (p[i * 3 + k] / 32767) * 1.2 + (k === 1 ? 1 : 0); richt[i * 4 + k] = q[i * 3 + k]; if (k < rijk) kleur[i * 4 + k] = c[i * rijk + k]; }
    g.setAttribute('position', new BufferAttribute(plek, 3));
    g.setAttribute('normal', new BufferAttribute(richt, 4, true));
    g.setAttribute('schaduw', new BufferAttribute(kleur, 4, true));
    const vast = typeof bot === 'number';
    const [J, W] = vast ? [new Uint8Array(n * 4), new Uint8Array(n * 4)] : bot.map((b) => new Uint8Array(bytes, b, n * 4));
    if (vast) for (let i = 0; i < n; i++) { J[i * 4] = bot; W[i * 4] = 255; }
    g.setAttribute('skinIndex', new BufferAttribute(J, 4));
    g.setAttribute('skinWeight', new BufferAttribute(W, 4, true));
    let idx = new Uint16Array(bytes, I, m);
    if (weg) { const over = []; for (let i = 0; i < m; i += 3) if (!(kleur[idx[i] * 4 + 2] & kleur[idx[i + 1] * 4 + 2] & kleur[idx[i + 2] * 4 + 2] & weg)) over.push(idx[i], idx[i + 1], idx[i + 2]); idx = new Uint16Array(over); }
    g.setIndex(new BufferAttribute(idx, 1));
    bak.set(sleutel, g);
    return g;
  };
}
/**
 * Een zacht, mat materiaal met onze eigen schaduw in de plooien en een lichte rand, zoals vinyl speelgoed.
 * kop en verf: eigen stukjes shader. verf mag diffuseColor aanpassen en heeft vRust (de plek in rust).
 */
export function stof(kleur, opties = {}, { donker = [0.34, 0.3, 0.4], rand = 0.22, kop = '', verf = '', relief = '', gloei = '', eigen = {}, naam = 'gewoon' } = {}) {
  const m = new MeshPhysicalMaterial({ color: kleur, roughness: 0.62, metalness: 0, ...opties });
  m.userData.eigen = { donker: { value: new Color(...donker) }, randje: { value: rand }, flits: { value: 0 }, flitsKleur: { value: new Color('#fff') }, ...eigen };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.eigen);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 schaduw; varying vec4 vSchaduw; varying vec3 vRust;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSchaduw = schaduw; vRust = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vSchaduw; varying vec3 vRust; uniform vec3 donker; uniform float randje; uniform float flits; uniform vec3 flitsKleur;\nfloat rand_(float d, float a){ float w = fwidth(d); return smoothstep(a + w, a - w, d); }\n${kop}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${verf}\ndiffuseColor.rgb *= mix(donker, vec3(1.0), smoothstep(0.0, 0.92, vSchaduw.r));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${relief}`)
      .replace('#include <opaque_fragment>', `{ float kant = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6); outgoingLight += (diffuseColor.rgb * 0.75 + 0.12) * kant * randje * mix(0.4, 1.0, vSchaduw.r); }\n${gloei}\noutgoingLight = mix(outgoingLight, flitsKleur, flits);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `haas-${naam}`;
  return m;
}
/** het startnummer: jouw kilometers */
export function maakBord(tekst) {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 240;
  const x = c.getContext('2d');
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false;
  t.zet = (s) => { if (t.staat === s) return; t.staat = s; x.fillStyle = '#fff'; x.fillRect(0, 0, 384, 240); x.fillStyle = '#d92d1a'; x.fillRect(0, 0, 384, 44); x.fillStyle = '#0b0b0b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${s.length > 3 ? 138 : 168}px Anybody, sans-serif`; x.fillText(s, 192, 150, 340); for (const [a, b] of [[24, 22], [360, 22], [24, 218], [360, 218]]) { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fillStyle = '#8a8580'; x.fill(); } t.needsUpdate = true; };
  t.zet(tekst);
  return t;
}
