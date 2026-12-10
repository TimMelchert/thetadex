// Kleiner 3D-Betrachter für GLB-Dateien (ab 1.13.33, Pen & Paper: Tipp auf das Bild eines Bogens).
// Ohne fremde Bibliothek (STAND.md 1.5): liest die GLB-Datei selbst und zeichnet sie mit WebGL 2.
// Kann: Dreiecke, Knoten mit Verschiebung, Drehung und Größe, Farbbild (baseColorTexture), KHR_mesh_quantization.
// Kann nicht: Draco-Kompression, Animation, Licht und Schatten aus der Datei. Dann kommt eine klare Meldung.
// Bedienung: ziehen = drehen, Mausrad oder zwei Finger auseinander = näher und weiter (zur Stelle unter Maus bzw. Fingern),
// zwei Finger ziehen oder rechte Maustaste (oder Umschalt + ziehen) = verschieben, Doppeltipp = zurück zum Anfang.

const ART = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const ANZAHL = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TEILER = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const ERLAUBT = ['KHR_mesh_quantization'];

// --- GLB lesen ---

function leseGlb(puffer) {
    const dv = new DataView(puffer);
    if (puffer.byteLength < 20 || dv.getUint32(0, true) !== 0x46546C67) throw new Error('Die Datei ist kein GLB-Modell.');
    let json = null;
    let bin = null;
    for (let pos = 12; pos + 8 <= puffer.byteLength;) {
        const laenge = dv.getUint32(pos, true);
        const typ = dv.getUint32(pos + 4, true);
        const stueck = new Uint8Array(puffer, pos + 8, laenge);
        if (typ === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(stueck));
        else if (typ === 0x004E4942) bin = stueck;
        pos += 8 + laenge;
    }
    if (!json || !bin) throw new Error('Die GLB-Datei ist unvollständig.');
    const fremd = (json.extensionsRequired || []).filter((x) => !ERLAUBT.includes(x));
    if (fremd.length) throw new Error('Dieses Modell ist gepackt (' + fremd.join(', ') + '). Bitte ohne Kompression speichern.');
    return { json, bin };
}

// Liest einen Accessor als Float32Array (Indizes als Uint32Array). Normierte Ganzzahlen werden zu -1..1 bzw. 0..1.
function leseAccessor(g, nr, alsIndex = false) {
    const a = g.json.accessors[nr];
    const n = ANZAHL[a.type];
    const Typ = ART[a.componentType];
    if (!n || !Typ) throw new Error('Unbekanntes Datenformat im Modell.');
    const aus = alsIndex ? new Uint32Array(a.count * n) : new Float32Array(a.count * n);
    if (a.bufferView == null) return aus;
    const bv = g.json.bufferViews[a.bufferView];
    const start = g.bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0);
    const schritt = bv.byteStride || n * Typ.BYTES_PER_ELEMENT;
    const dv = new DataView(g.bin.buffer);
    const teiler = a.normalized ? TEILER[a.componentType] : 1;
    const lies = {
        5120: (o) => dv.getInt8(o), 5121: (o) => dv.getUint8(o), 5122: (o) => dv.getInt16(o, true),
        5123: (o) => dv.getUint16(o, true), 5125: (o) => dv.getUint32(o, true), 5126: (o) => dv.getFloat32(o, true)
    }[a.componentType];
    for (let i = 0; i < a.count; i++) {
        const o = start + i * schritt;
        for (let k = 0; k < n; k++) {
            const w = lies(o + k * Typ.BYTES_PER_ELEMENT);
            aus[i * n + k] = teiler > 1 ? Math.max(w / teiler, -1) : w;
        }
    }
    return aus;
}

// --- Kleine Matrix-Rechnung (4 × 4, spaltenweise wie in WebGL) ---

function mal(a, b) {
    const m = new Float32Array(16);
    for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) {
        m[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3];
    }
    return m;
}

function ausTrs(k) {
    if (k.matrix) return new Float32Array(k.matrix);
    const [x, y, z, w] = k.rotation || [0, 0, 0, 1];
    const [sx, sy, sz] = k.scale || [1, 1, 1];
    const [tx, ty, tz] = k.translation || [0, 0, 0];
    return new Float32Array([
        (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
        2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
        2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
        tx, ty, tz, 1
    ]);
}

const EINS = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function perspektive(winkel, verhaeltnis, nah, fern) {
    const f = 1 / Math.tan(winkel / 2);
    const m = new Float32Array(16);
    m[0] = f / verhaeltnis; m[5] = f; m[10] = (fern + nah) / (nah - fern); m[11] = -1; m[14] = 2 * fern * nah / (nah - fern);
    return m;
}

function drehX(w) { const c = Math.cos(w), s = Math.sin(w); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
function drehY(w) { const c = Math.cos(w), s = Math.sin(w); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
function schiebe(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }

// --- Modell in einfache Teile zerlegen (alles schon in Weltkoordinaten) ---

function teileAus(g) {
    const teile = [];
    const j = g.json;
    const szene = j.scenes ? j.scenes[j.scene || 0] : { nodes: (j.nodes || []).map((_, i) => i) };
    const besuche = (nr, eltern) => {
        const k = j.nodes[nr];
        const welt = mal(eltern, ausTrs(k));
        if (k.mesh != null) {
            for (const p of j.meshes[k.mesh].primitives) {
                if (p.mode != null && p.mode !== 4) continue;   // nur Dreiecke
                if (p.attributes.POSITION == null) continue;
                const pos = leseAccessor(g, p.attributes.POSITION);
                const uv = p.attributes.TEXCOORD_0 != null ? leseAccessor(g, p.attributes.TEXCOORD_0) : null;
                let index = p.indices != null ? leseAccessor(g, p.indices, true) : null;
                if (!index) { index = new Uint32Array(pos.length / 3); index.forEach((_, i) => { index[i] = i; }); }
                for (let i = 0; i < pos.length; i += 3) {
                    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
                    pos[i] = welt[0] * x + welt[4] * y + welt[8] * z + welt[12];
                    pos[i + 1] = welt[1] * x + welt[5] * y + welt[9] * z + welt[13];
                    pos[i + 2] = welt[2] * x + welt[6] * y + welt[10] * z + welt[14];
                }
                const mat = p.material != null ? j.materials[p.material] : {};
                const pbr = mat.pbrMetallicRoughness || {};
                teile.push({
                    pos, uv, index, normale: normalen(pos, index),
                    farbe: pbr.baseColorFactor || [1, 1, 1, 1],
                    bild: pbr.baseColorTexture && uv ? pbr.baseColorTexture.index : null
                });
            }
        }
        for (const kind of k.children || []) besuche(kind, welt);
    };
    for (const nr of szene.nodes || []) besuche(nr, EINS);
    if (!teile.length) throw new Error('Im Modell ist nichts zum Zeigen.');
    return teile;
}

// Glatte Normalen aus den Dreiecken (die Normalen aus der Datei braucht es so nicht, und Drehungen stimmen immer)
function normalen(pos, index) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < index.length; i += 3) {
        const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const p of [a, b, c]) { n[p] += nx; n[p + 1] += ny; n[p + 2] += nz; }
    }
    for (let i = 0; i < n.length; i += 3) {
        const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
        n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
    }
    return n;
}

async function bildAusDatei(g, nr) {
    const tex = g.json.textures[nr];
    const quelle = tex && g.json.images[tex.source];
    if (!quelle || quelle.bufferView == null) return null;
    const bv = g.json.bufferViews[quelle.bufferView];
    const bytes = new Uint8Array(g.bin.buffer, g.bin.byteOffset + (bv.byteOffset || 0), bv.byteLength);
    return createImageBitmap(new Blob([bytes], { type: quelle.mimeType || 'image/png' }));
}

// --- Zeichnen ---

const ECKEN = `#version 300 es
in vec3 aPos; in vec3 aNorm; in vec2 aUv;
uniform mat4 uProj, uSicht;
out vec3 vNorm; out vec2 vUv;
void main() { vNorm = mat3(uSicht) * aNorm; vUv = aUv; gl_Position = uProj * uSicht * vec4(aPos, 1.0); }`;

const FLAECHEN = `#version 300 es
precision mediump float;
in vec3 vNorm; in vec2 vUv;
uniform sampler2D uBild; uniform vec4 uFarbe; uniform bool uMitBild;
out vec4 farbe;
void main() {
    vec3 n = normalize(vNorm);
    if (!gl_FrontFacing) n = -n;
    float licht = 0.7 + 0.4 * max(dot(n, normalize(vec3(0.4, 0.6, 1.0))), 0.0);
    vec4 grund = uFarbe * (uMitBild ? texture(uBild, vUv) : vec4(1.0));
    farbe = vec4(grund.rgb * licht, 1.0);
}`;

function programm(gl) {
    const teil = (art, text) => {
        const s = gl.createShader(art);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Grafik-Fehler: ' + gl.getShaderInfoLog(s));
        return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, teil(gl.VERTEX_SHADER, ECKEN));
    gl.attachShader(p, teil(gl.FRAGMENT_SHADER, FLAECHEN));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Grafik-Fehler: ' + gl.getProgramInfoLog(p));
    return p;
}

// Zeigt ein GLB-Modell (ArrayBuffer) in der Leinwand. Gibt eine Funktion zurück, die alles wieder freigibt.
export async function zeigeModell(leinwand, puffer) {
    const gl = leinwand.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('Dieses Gerät kann keine 3D-Grafik (WebGL 2) zeigen.');
    const g = leseGlb(puffer);
    const teile = teileAus(g);
    const p = programm(gl);
    gl.useProgram(p);
    const ort = (n) => gl.getUniformLocation(p, n);
    const bilder = new Map();

    // Mitte und Größe für die Kamera
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const t of teile) {
        for (let i = 0; i < t.pos.length; i += 3) for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], t.pos[i + k]); max[k] = Math.max(max[k], t.pos[i + k]);
        }
    }
    const mitte = min.map((v, k) => (v + max[k]) / 2);
    const groesse = Math.max(Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]), 1e-6);

    for (const t of teile) {
        t.vao = gl.createVertexArray();
        gl.bindVertexArray(t.vao);
        const puffern = (daten, name, n) => {
            const stelle = gl.getAttribLocation(p, name);
            if (stelle < 0) return;
            if (!daten) { gl.disableVertexAttribArray(stelle); gl.vertexAttrib2f(stelle, 0, 0); return; }
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(stelle);
            gl.vertexAttribPointer(stelle, n, gl.FLOAT, false, 0, 0);
        };
        puffern(t.pos, 'aPos', 3);
        puffern(t.normale, 'aNorm', 3);
        puffern(t.uv, 'aUv', 2);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t.index, gl.STATIC_DRAW);
        t.anzahl = t.index.length;
        t.pos = t.normale = t.uv = t.index = null;   // Speicher frei, alles liegt jetzt in der Grafikkarte
        if (t.bild != null && !bilder.has(t.bild)) {
            const b = await bildAusDatei(g, t.bild).catch(() => null);
            let tex = null;
            if (b) {
                tex = gl.createTexture();
                gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b);   // Farben bleiben, wie sie in der Datei stehen
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                b.close();
            }
            bilder.set(t.bild, tex);
        }
    }
    gl.bindVertexArray(null);

    // Blickwinkel: gedreht um die Hochachse (y), geneigt (x), Abstand
    const start = { y: 0, x: 0.08, abstand: groesse * 1.6, px: 0, py: 0 };
    let blick = { ...start };
    let geplant = false;
    let aus = false;

    function zeichne() {
        geplant = false;
        if (aus) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(leinwand.clientWidth * dpr)), h = Math.max(1, Math.round(leinwand.clientHeight * dpr));
        if (leinwand.width !== w || leinwand.height !== h) { leinwand.width = w; leinwand.height = h; }
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);   // Umhänge und Stoffe sind oft nur eine Fläche: beide Seiten zeigen
        const sicht = mal(schiebe(blick.px, blick.py, -blick.abstand), mal(drehX(blick.x), mal(drehY(blick.y), schiebe(-mitte[0], -mitte[1], -mitte[2]))));
        gl.uniformMatrix4fv(ort('uProj'), false, perspektive(0.6, w / h, groesse / 100, groesse * 10));
        gl.uniformMatrix4fv(ort('uSicht'), false, sicht);
        gl.uniform1i(ort('uBild'), 0);
        for (const t of teile) {
            const tex = t.bild != null ? bilder.get(t.bild) : null;
            gl.uniform4fv(ort('uFarbe'), t.farbe);
            gl.uniform1i(ort('uMitBild'), tex ? 1 : 0);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.bindVertexArray(t.vao);
            gl.drawElements(gl.TRIANGLES, t.anzahl, gl.UNSIGNED_INT, 0);
        }
        gl.bindVertexArray(null);
    }
    const neu = () => { if (!geplant) { geplant = true; requestAnimationFrame(zeichne); } };

    // Bedienung mit Maus, Finger und Stift
    const finger = new Map();
    let letzterAbstand = 0;
    let letzterTipp = 0;
    // Größe eines Bildschirmpunkts in der Ebene der Modellmitte
    const proPunkt = () => 2 * blick.abstand * Math.tan(0.3) / Math.max(leinwand.clientHeight, 1);
    // Verschieben um dx, dy Bildschirmpunkte
    const schieben = (dx, dy) => { const f = proPunkt(); blick.px += dx * f; blick.py -= dy * f; neu(); };
    // Näher oder weiter (f < 1 = näher). x, y = Stelle auf dem Bildschirm, die dabei stehen bleibt (sonst die Mitte).
    const nah = (f, x = null, y = null) => {
        const alt = blick.abstand;
        blick.abstand = Math.min(Math.max(alt * f, groesse * 0.08), groesse * 4);
        if (x != null) {
            const k = blick.abstand / alt, rand = leinwand.getBoundingClientRect(), p = (alt * 2 * Math.tan(0.3)) / Math.max(rand.height, 1);
            const ox = (x - rand.left - rand.width / 2) * p, oy = -(y - rand.top - rand.height / 2) * p;
            blick.px += ox * (k - 1);
            blick.py += oy * (k - 1);
        }
        neu();
    };
    const runter = (e) => {
        leinwand.setPointerCapture(e.pointerId);
        // Rechte oder mittlere Maustaste oder Umschalt-Taste: verschieben statt drehen
        finger.set(e.pointerId, { x: e.clientX, y: e.clientY, schieben: e.button === 1 || e.button === 2 || e.shiftKey });
        if (finger.size === 1) {
            const jetzt = Date.now();
            if (jetzt - letzterTipp < 300) { blick = { ...start }; neu(); }
            letzterTipp = jetzt;
        }
        letzterAbstand = 0;
    };
    const bewegt = (e) => {
        const alt = finger.get(e.pointerId);
        if (!alt) return;
        if (finger.size === 2) {
            // Zwei Finger: Mitte verschiebt, Abstand zoomt (zur Stelle zwischen den Fingern)
            const [a0, b0] = [...finger.values()];
            finger.set(e.pointerId, { ...alt, x: e.clientX, y: e.clientY });
            const [a, b] = [...finger.values()];
            schieben((a.x + b.x - a0.x - b0.x) / 2, (a.y + b.y - a0.y - b0.y) / 2);
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (letzterAbstand && d) nah(letzterAbstand / d, (a.x + b.x) / 2, (a.y + b.y) / 2);
            letzterAbstand = d;
            return;
        }
        finger.set(e.pointerId, { ...alt, x: e.clientX, y: e.clientY });
        if (finger.size !== 1) return;
        if (alt.schieben) { schieben(e.clientX - alt.x, e.clientY - alt.y); return; }
        blick.y += (e.clientX - alt.x) * 0.01;
        blick.x = Math.min(Math.max(blick.x + (e.clientY - alt.y) * 0.01, -1.4), 1.4);
        neu();
    };
    const hoch = (e) => { finger.delete(e.pointerId); letzterAbstand = 0; };
    const rad = (e) => { e.preventDefault(); nah(e.deltaY > 0 ? 1.1 : 1 / 1.1, e.clientX, e.clientY); };
    const menue = (e) => e.preventDefault();   // rechte Maustaste verschiebt, kein Menü
    const tasten = (e) => {
        const schritt = { ArrowLeft: [0, -0.15], ArrowRight: [0, 0.15], ArrowUp: [-0.1, 0], ArrowDown: [0.1, 0] }[e.key];
        if (schritt && e.shiftKey) { e.preventDefault(); schieben(-schritt[1] * 100, -schritt[0] * 150); return; }
        if (schritt) { e.preventDefault(); blick.x = Math.min(Math.max(blick.x + schritt[0], -1.4), 1.4); blick.y += schritt[1]; neu(); }
        if (e.key === '+') nah(1 / 1.1);
        if (e.key === '-') nah(1.1);
    };
    leinwand.addEventListener('pointerdown', runter);
    leinwand.addEventListener('pointermove', bewegt);
    leinwand.addEventListener('pointerup', hoch);
    leinwand.addEventListener('pointercancel', hoch);
    leinwand.addEventListener('wheel', rad, { passive: false });
    leinwand.addEventListener('keydown', tasten);
    leinwand.addEventListener('contextmenu', menue);
    const beobachter = 'ResizeObserver' in window ? new ResizeObserver(neu) : null;
    if (beobachter) beobachter.observe(leinwand);
    neu();

    return () => {
        aus = true;
        if (beobachter) beobachter.disconnect();
        leinwand.removeEventListener('pointerdown', runter);
        leinwand.removeEventListener('pointermove', bewegt);
        leinwand.removeEventListener('pointerup', hoch);
        leinwand.removeEventListener('pointercancel', hoch);
        leinwand.removeEventListener('wheel', rad);
        leinwand.removeEventListener('keydown', tasten);
        leinwand.removeEventListener('contextmenu', menue);
        const verlust = gl.getExtension('WEBGL_lose_context');
        if (verlust) verlust.loseContext();
    };
}
