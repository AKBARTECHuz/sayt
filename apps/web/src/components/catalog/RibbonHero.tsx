"use client";

/**
 * Home intro: a continuous 3D ribbon of message cards — plain, serious ideas
 * about business and brand — flowing through space behind the headline.
 * It plays on load — no scrolling required.
 *
 * Geometry follows the "video ribbon" rail: a centripetal Catmull-Rom path
 * that starts small and far away, swings close in a shallow arc, wraps the
 * left edge and runs away along the top. Cards are a two-sided strip (the
 * back face flips uv.x so text never mirrors). Cards are drawn on canvas at
 * up to 2048 px wide and mipmapped, so they stay crisp near and far. The strip
 * loops forever; scroll adds speed and the pointer gently steers the camera.
 * Without WebGL the same cards drift as a tilted HTML wall.
 */
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { HERO_MESSAGES, drawHeroCard, loadCardFonts } from "@/lib/hero-cards";
import { readSettings } from "@/lib/prefs";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export function RibbonHero({ backdrop = false, paused = false }: { backdrop?: boolean; paused?: boolean } = {}) {
  // While hidden (e.g. during a chat) the ribbon stops rendering to save GPU and battery.
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  const stage = useRef<HTMLElement & HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  // Bumped when the GPU drops the WebGL context: a fresh canvas is mounted and the ribbon restarts.
  const [epoch, setEpoch] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Headline entrance runs even before WebGL is up.
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};


    (async () => {
      const THREE = await import("three");
      if (disposed || !canvas.current || !stage.current) return;
      const cv = canvas.current;
      const stageEl = stage.current;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        setFallback(true);
        return;
      }
      renderer.setClearColor(0, 0);
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      const scene = new THREE.Scene();
      const FOV = 35;
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

      /* ---------- rail ---------- */
      const SAMPLES = 1200;
      const pathP: InstanceType<typeof THREE.Vector3>[] = [];
      const pathT: InstanceType<typeof THREE.Vector3>[] = [];
      const PH0 = -1.5;
      const PH1 = Math.PI * 2 + 1.35;
      const pts = [];
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const ph = mix(PH0, PH1, t);
        const cs = Math.cos(ph);
        const u = 2 * t - 1;
        const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
        const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
        pts.push(new THREE.Vector3(edge * Math.sin(ph) * depth * 0.561, 0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63, -depth));
      }
      const path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
      path.arcLengthDivisions = 1500;
      const PATH_L = path.getLength();
      for (let i = 0; i <= SAMPLES; i++) {
        const u = i / SAMPLES;
        pathP.push(path.getPointAt(u));
        pathT.push(path.getTangentAt(u));
      }
      const at = (s: number, op: InstanceType<typeof THREE.Vector3>, ot: InstanceType<typeof THREE.Vector3>) => {
        const f = clamp(s / PATH_L) * SAMPLES;
        const i = Math.min(SAMPLES - 1, Math.floor(f));
        const k = f - i;
        op.lerpVectors(pathP[i]!, pathP[i + 1]!, k);
        ot.lerpVectors(pathT[i]!, pathT[i + 1]!, k).normalize();
      };

      /* ---------- textures (shared) ---------- */
      const CARD_W = 2.1;
      const CARD_H = 1.32;
      const GAP = 0.06;
      const STEP = CARD_W + GAP;
      const NX = 40;
      const NY = 3;
      const small = window.innerWidth < 768;
      const TEX_W = small ? 1024 : 2048;
      const TEX_H = Math.round((TEX_W * CARD_H) / CARD_W);
      const fonts = await loadCardFonts();
      const mark = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = "/brand/freus-mark.png";
      });
      if (disposed) {
        renderer.dispose();
        return;
      }
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures = HERO_MESSAGES.map((message, index) => {
        const c = document.createElement("canvas");
        c.width = TEX_W;
        c.height = TEX_H;
        drawHeroCard(c, message, index, fonts, mark);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.NoColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAniso;
        return { tex, cover: new THREE.Vector2(1, 1), ready: 1 };
      });

      const vs = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
      const fs = `uniform sampler2D map;uniform vec2 cover;uniform float aspect,ready,radius,alpha;varying vec2 vUv;
void main(){
  vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
  float px=fwidth(d),a=1.-smoothstep(-px,px,d);
  if(a<.01)discard;
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec3 c=mix(vec3(.075),texture2D(map,(uv-.5)*cover+.5).rgb,ready);
  float edge=smoothstep(-.012-px,-.012,d);
  gl_FragColor=vec4(mix(c,vec3(1.),edge*.14),a*alpha);
}`;

      // Enough cards to fill the whole rail, cycling through the messages.
      const COUNT = Math.ceil(PATH_L / STEP) + 1;
      const LOOP = COUNT * STEP;
      const placeholder = new THREE.DataTexture(new Uint8Array([20, 20, 22, 255]), 1, 1);
      placeholder.needsUpdate = true;
      const cards = Array.from({ length: COUNT }, (_, i) => {
        const slot = textures[i % textures.length]!;
        const uniforms = {
          map: { value: placeholder as InstanceType<typeof THREE.Texture> },
          cover: { value: slot.cover },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 0 },
          radius: { value: 0.035 },
          alpha: { value: 1 },
        };
        const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
        const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, side: THREE.DoubleSide, uniforms, depthWrite: false });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        scene.add(mesh);
        return { i, slot, geo, mat, mesh, uniforms };
      });

      /* ---------- size ---------- */
      let H = 1;
      // Render scale; lowered automatically on slow GPUs (see the frame loop).
      let quality = Math.min(window.devicePixelRatio, 2);
      const resize = () => {
        const box = stageEl.getBoundingClientRect();
        H = box.height;
        const asp = box.width / box.height;
        renderer.setPixelRatio(quality);
        renderer.setSize(box.width, box.height, false);
        camera.aspect = asp;
        camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize);

      /* ---------- input: pointer steers, scroll accelerates ---------- */
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const onPointer = (e: PointerEvent) => {
        const box = stageEl.getBoundingClientRect();
        pointer.tx = ((e.clientX - box.left) / box.width - 0.5) * 2;
        pointer.ty = ((e.clientY - box.top) / box.height - 0.5) * 2;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });
      let lastY = window.scrollY;
      let boost = 0;
      const onScroll = () => {
        const dy = window.scrollY - lastY;
        lastY = window.scrollY;
        boost = clamp(boost + Math.abs(dy) * 0.02, 0, 6);
        const fade = clamp(window.scrollY / (H * 0.8));
        if (backdrop) {
          // Scrolling away: the ribbon dims and recedes.
          cv.style.opacity = String(1 - fade * 0.9);
          cv.style.transform = `translate3d(0, ${(-fade * 50).toFixed(1)}px, 0) scale(${(1 - fade * 0.1).toFixed(3)})`;
        }
        if (copy.current) {
          copy.current.style.opacity = String(1 - fade);
          copy.current.style.transform = `translate3d(0, ${(-fade * 60).toFixed(1)}px, 0)`;
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true });

      /* ---------- pose ---------- */
      const op = new THREE.Vector3();
      const ot = new THREE.Vector3();
      const up = new THREE.Vector3();
      const Y = new THREE.Vector3(0, 1, 0);
      const vp = new THREE.Vector3();
      const pose = (c: (typeof cards)[number], centre: number) => {
        const pos = c.geo.attributes.position!;
        for (let iy = 0; iy <= NY; iy++)
          for (let ix = 0; ix <= NX; ix++) {
            const k = iy * (NX + 1) + ix;
            at(centre + (ix / NX - 0.5) * CARD_W, op, ot);
            up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
            vp.copy(op).addScaledVector(up, (0.5 - iy / NY) * CARD_H);
            pos.setXYZ(k, vp.x, vp.y, vp.z);
          }
        pos.needsUpdate = true;
        c.geo.computeBoundingSphere();
      };

      /* ---------- loop (only while on screen) ---------- */
      const reduce = readSettings().reduceMotion;
      const CRUISE = 1.25; // rail units per second
      let offset = PATH_L * 0.38; // start with the near arc already filled
      let speed = reduce ? 0 : 9; // whoosh in, then settle to cruise
      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
      });
      io.observe(stageEl);
      let last = performance.now();
      const started = last;
      let raf = 0;
      // Slow GPUs: measure frame time and lower the render scale until it runs smoothly.
      let sampleStart = 0;
      let samples = 0;
      const frame = (now: number) => {
        const raw = (now - last) / 1000;
        // Time-based motion: a slow machine still moves at the same speed, just in bigger steps.
        const dt = Math.min(0.25, raw);
        last = now;
        if (visible && !pausedRef.current && document.visibilityState === "visible") {
          if (raw < 0.5) {
            if (samples === 0) sampleStart = now;
            samples += 1;
            if (samples === 40) {
              const avg = (now - sampleStart) / 39;
              const floor = 0.75;
              if (avg > 26 && quality > floor) {
                quality = Math.max(floor, quality > 1.25 ? 1 : quality - 0.25);
                resize();
              }
              samples = 0;
            }
          }
          const target = reduce ? 0 : CRUISE + boost;
          speed += (target - speed) * (1 - Math.exp(-dt * 1.8));
          boost *= Math.exp(-dt * 2.5);
          offset = (offset + speed * dt) % LOOP;
          const intro = reduce ? 1 : clamp((now - started) / 1400);
          pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3));
          pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3));
          // The pointer turns the ribbon: camera drifts, looks across and rolls a little.
          const steer = reduce ? 0 : 1;
          camera.position.set(pointer.x * 0.7 * steer, -pointer.y * 0.4 * steer, 0);
          camera.lookAt(pointer.x * 1.4 * steer, -pointer.y * 0.75 * steer, -12);
          camera.rotateZ(-pointer.x * 0.05 * steer);
          for (const c of cards) {
            let s = (offset + c.i * STEP) % LOOP;
            if (s < 0) s += LOOP;
            const onRail = s > CARD_W * 0.5 && s < PATH_L - CARD_W * 0.5;
            c.mesh.visible = onRail;
            if (!onRail) continue;
            if (c.uniforms.ready.value === 0 && c.slot.ready) {
              c.uniforms.map.value = c.slot.tex!;
              c.uniforms.ready.value = 1;
            }
            // fade at both ends of the rail so cards never pop in or out
            const edgeFade = Math.min(span(s, CARD_W * 0.5, CARD_W * 3), 1 - span(s, PATH_L - CARD_W * 3, PATH_L - CARD_W * 0.5));
            c.uniforms.alpha.value = edgeFade * intro;
            pose(c, s);
          }
          renderer.render(scene, camera);
          rendered += 1;
        }
        raf = requestAnimationFrame(frame);
      };
      let rendered = 0;
      raf = requestAnimationFrame(frame);

      // Phones and laptops drop WebGL contexts (backgrounding, GPU resets): restart instead of freezing.
      const onLost = (event: Event) => {
        event.preventDefault();
        cancelAnimationFrame(raf);
        if (epoch >= 3) setFallback(true);
        else window.setTimeout(() => !disposed && setEpoch((n) => n + 1), 250);
      };
      cv.addEventListener("webglcontextlost", onLost);
      // If nothing could be drawn (blocked or broken WebGL), show the CSS ribbon instead.
      const watchdog = window.setTimeout(() => {
        if (!disposed && rendered === 0 && visible && !pausedRef.current && document.visibilityState === "visible") setFallback(true);
      }, 4000);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(watchdog);
        cv.removeEventListener("webglcontextlost", onLost);
        io.disconnect();
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        for (const c of cards) {
          c.geo.dispose();
          c.mat.dispose();
        }
        for (const t of textures) t.tex.dispose();
        placeholder.dispose();
        renderer.dispose();
      };
    })().catch(() => setFallback(true));

    return () => {
      disposed = true;
      cleanup();
    };
  }, [backdrop, epoch]);

  const fallbackWall = fallback ? (
    <div className="hero-fallback" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="hero-fallback-row" data-reverse={row % 2 ? "true" : undefined}>
          {[...HERO_MESSAGES, ...HERO_MESSAGES].map((m, i) => (
            <div key={`${m.label}-${i}`} className="hero-fallback-card" data-variant={(i % 4).toString()}>
              <span>{`${String((i % HERO_MESSAGES.length) + 1).padStart(2, "0")} · ${m.label.toUpperCase()}`}</span>
              <strong>{m.text}</strong>
            </div>
          ))}
        </div>
      ))}
    </div>
  ) : null;

  if (backdrop) {
    // Background-only ribbon for the AI hero: no copy, no pointer capture.
    return (
      <div ref={stage} className="ribbon-backdrop" aria-hidden="true">
        {fallback ? null : <canvas key={epoch} ref={canvas} className="hero-gl" />}
        {fallbackWall}
        <div className="ribbon-backdrop-shade" />
      </div>
    );
  }

  return (
    <section ref={stage} className="hero-stage" aria-labelledby="hero-title" data-ready={ready ? "true" : undefined}>
      <canvas ref={canvas} className="hero-gl" aria-hidden="true" />
      {fallback ? (
        <div className="hero-fallback" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <div key={row} className="hero-fallback-row" data-reverse={row % 2 ? "true" : undefined}>
              {[...HERO_MESSAGES, ...HERO_MESSAGES].map((m, i) => (
                <div key={`${m.label}-${i}`} className="hero-fallback-card" data-variant={(i % 4).toString()}>
                  <span>{`${String((i % HERO_MESSAGES.length) + 1).padStart(2, "0")} · ${m.label.toUpperCase()}`}</span>
                  <strong>{m.text}</strong>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : null}
      <div className="hero-vignette" aria-hidden="true" />
      <div ref={copy} className="hero-copy">
        <h1 id="hero-title" className="hero-title">
          <span className="hero-line hero-line-1">BIZNESINGIZNI</span>{" "}
          <span className="hero-line hero-line-2">
            YANADA <em>KUCHLI</em> QILING
          </span>
        </h1>
        <p className="hero-sub">
          Reklama, mahsulot taqdimoti va ijtimoiy tarmoqlar uchun professional videolar — gʻoyani yozing, AI videoni tuzadi.
        </p>
        <div className="hero-actions">
          <a href="/yaratish" className="btn" data-variant="primary" style={{ height: 50, paddingInline: 24, fontSize: 15 }}>
            Video yaratish <ArrowRight size={17} aria-hidden />
          </a>
          <a href="#videolar" className="btn" style={{ height: 50, paddingInline: 22, fontSize: 15 }}>
            Videolar <ArrowDown size={17} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
