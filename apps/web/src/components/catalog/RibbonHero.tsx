"use client";

/**
 * Scroll-driven 3D ribbon hero (adapted from the "Vante" video-ribbon spec).
 *
 * One number drives everything: scroll progress p ∈ [0,1], smoothed with
 * p += (target − p) · .09. The ribbon slides along a fixed rail, cards are a
 * two-sided strip whose back face flips uv.x so artwork never mirrors, and
 * the cards then land one by one in a calm grid. Cards are FREUS templates:
 * poster images today, VideoTexture automatically once MP4 previews exist.
 */
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { TemplateMeta } from "@/lib/types";
import { useCatalog } from "./CatalogContext";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export function RibbonHero({ templates }: { templates: TemplateMeta[] }) {
  const { open } = useCatalog();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const l1 = useRef<HTMLDivElement>(null);
  const l2 = useRef<HTMLDivElement>(null);
  const cap = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const rule = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed || !canvas.current || !track.current || !stage.current) return;
      const cv = canvas.current;
      const trackEl = track.current;
      const stageEl = stage.current;

      /* ---------- renderer ---------- */
      const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      renderer.setClearColor(0, 0);
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      const scene = new THREE.Scene();
      const FOV = 35;
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

      /* ---------- ribbon path ---------- */
      const SAMPLES = 1200;
      const pathP: InstanceType<typeof THREE.Vector3>[] = [];
      const pathT: InstanceType<typeof THREE.Vector3>[] = [];
      const PH0 = -1.5;
      const PH1 = Math.PI * 2 + 1.35;
      let PATH_L = 1;
      const buildPath = () => {
        const pts = [];
        for (let i = 0; i <= 160; i++) {
          const t = i / 160;
          const ph = mix(PH0, PH1, t);
          const cs = Math.cos(ph);
          const u = 2 * t - 1;
          // a shallow arc close to the camera, then long runs far behind it
          const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
          const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
          pts.push(new THREE.Vector3(edge * Math.sin(ph) * depth * 0.561, 0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63, -depth));
        }
        const path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
        path.arcLengthDivisions = 1500;
        PATH_L = path.getLength();
        pathP.length = 0;
        pathT.length = 0;
        for (let i = 0; i <= SAMPLES; i++) {
          const u = i / SAMPLES;
          pathP.push(path.getPointAt(u));
          pathT.push(path.getTangentAt(u));
        }
      };
      const at = (s: number, op: InstanceType<typeof THREE.Vector3>, ot: InstanceType<typeof THREE.Vector3>) => {
        const f = clamp(s / PATH_L) * SAMPLES;
        const i = Math.min(SAMPLES - 1, Math.floor(f));
        const k = f - i;
        op.lerpVectors(pathP[i]!, pathP[i + 1]!, k);
        ot.lerpVectors(pathT[i]!, pathT[i + 1]!, k).normalize();
      };

      /* ---------- cards ---------- */
      const CARD_W = 2.1;
      const CARD_H = 1.32;
      const GAP = 0.03;
      const STEP = CARD_W + GAP;
      const NX = 28;
      const NY = 3;
      const vs = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
      const fs = `uniform sampler2D map;uniform vec2 cover;uniform float aspect,ready,radius;varying vec2 vUv;
void main(){
  vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
  float px=fwidth(d),a=1.-smoothstep(-px,px,d);
  if(a<.01)discard;
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec3 c=mix(vec3(.075),texture2D(map,(uv-.5)*cover+.5).rgb,ready);
  float edge=smoothstep(-.012-px,-.012,d);
  gl_FragColor=vec4(mix(c,vec3(1.),edge*.1),a);
}`;
      const loader = new THREE.TextureLoader();
      const cards = templates.map((template, i) => {
        const uniforms = {
          map: { value: null as unknown as InstanceType<typeof THREE.Texture> },
          cover: { value: new THREE.Vector2(1, 1) },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 0 },
          radius: { value: 0.018 },
        };
        let video: HTMLVideoElement | null = null;
        const fit = (w: number, h: number) => {
          const va = w / h;
          const ca = CARD_W / CARD_H;
          uniforms.cover.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
          uniforms.ready.value = 1;
        };
        const prep = (tex: InstanceType<typeof THREE.Texture>) => {
          tex.colorSpace = THREE.NoColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          uniforms.map.value = tex;
        };
        if (template.media.preview) {
          video = document.createElement("video");
          Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", src: template.media.preview });
          video.setAttribute("playsinline", "");
          prep(new THREE.VideoTexture(video));
          video.addEventListener("loadeddata", () => fit(video!.videoWidth, video!.videoHeight));
        } else {
          const src = template.media.poster.replace(/\.webp$/, "-hero.webp");
          loader.load(
            src,
            (tex) => {
              prep(tex);
              const img = tex.image as HTMLImageElement;
              fit(img.width, img.height);
            },
            undefined,
            () =>
              loader.load(template.media.poster, (tex) => {
                prep(tex);
                const img = tex.image as HTMLImageElement;
                fit(img.width, img.height);
              }),
          );
        }
        const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
        const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, side: THREE.DoubleSide, uniforms });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        scene.add(mesh);
        return { i, template, video, geo, mat, mesh, rect: null as null | ReturnType<typeof grid> };
      });

      /* ---------- layout ---------- */
      const GZ = 8;
      let W = 1;
      let H = 1;
      let asp = 1;
      let cols = 3;
      let rows = 2;
      let tanH = 0.3153;
      const resize = () => {
        const box = stageEl.getBoundingClientRect();
        W = box.width;
        H = box.height;
        asp = W / H;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(W, H, false);
        camera.aspect = asp;
        camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
        camera.updateProjectionMatrix();
        tanH = Math.tan((camera.fov * Math.PI) / 360);
        cols = asp < 0.9 ? 2 : 3;
        rows = asp < 0.9 ? 3 : 2;
      };
      function grid(i: number) {
        const vh = 2 * GZ * tanH;
        const vw = vh * asp;
        const gw = vw * (cols === 3 ? 0.74 : 0.88);
        const gap = gw * 0.017;
        const cw = (gw - gap * (cols - 1)) / cols;
        const ch = cw / (CARD_W / CARD_H);
        const gh = ch * rows + gap * 1.6 * (rows - 1);
        const c = i % cols;
        const r = Math.floor(i / cols);
        return { x: -gw / 2 + cw / 2 + c * (cw + gap), y: gh / 2 - ch / 2 - r * (ch + gap * 1.6), w: cw, h: ch, vw, vh, c, r };
      }
      resize();
      buildPath();
      window.addEventListener("resize", resize);

      /* ---------- scroll ---------- */
      let target = 0;
      let p = 0;
      const readScroll = () => {
        const top = trackEl.getBoundingClientRect().top + window.scrollY;
        const range = trackEl.offsetHeight - stageEl.offsetHeight;
        target = clamp((window.scrollY - top) / Math.max(1, range));
      };
      window.addEventListener("scroll", readScroll, { passive: true });
      readScroll();
      p = target;

      /* ---------- pose ---------- */
      const op = new THREE.Vector3();
      const ot = new THREE.Vector3();
      const up = new THREE.Vector3();
      const Y = new THREE.Vector3(0, 1, 0);
      const vp = new THREE.Vector3();
      const poseRibbon = (c: (typeof cards)[number], head: number) => {
        const pos = c.geo.attributes.position!;
        const centre = head - c.i * STEP;
        for (let iy = 0; iy <= NY; iy++)
          for (let ix = 0; ix <= NX; ix++) {
            const k = iy * (NX + 1) + ix;
            const lu = ix / NX - 0.5;
            const lv = 0.5 - iy / NY;
            at(centre + lu * CARD_W, op, ot);
            // keep the sheet upright: world Y made perpendicular to the tangent
            up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
            vp.copy(op).addScaledVector(up, lv * CARD_H);
            pos.setXYZ(k, vp.x, vp.y, vp.z);
          }
        pos.needsUpdate = true;
      };
      const poseGrid = (c: (typeof cards)[number], q: number) => {
        const g = grid(c.i);
        const pos = c.geo.attributes.position!;
        const dx = (g.c - (cols - 1) / 2) * 1.2;
        const dy = g.r < rows / 2 ? 1 : -1;
        const ox = dx * g.vw * 0.62 * (1 - q);
        const oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q);
        const tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
        const cs = Math.cos(tilt);
        const sn = Math.sin(tilt);
        for (let iy = 0; iy <= NY; iy++)
          for (let ix = 0; ix <= NX; ix++) {
            const k = iy * (NX + 1) + ix;
            const x = (ix / NX - 0.5) * g.w;
            const y = (0.5 - iy / NY) * g.h;
            pos.setXYZ(k, g.x + ox + x * cs - y * sn, g.y + oy + x * sn + y * cs, -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI));
          }
        pos.needsUpdate = true;
        c.rect = g;
      };

      const RIB_A = 0.14;
      const RIB_B = 0.63;
      const setStyle = (el: HTMLElement | null, prop: "transform" | "opacity", value: string) => {
        if (el) el.style[prop] = value;
      };
      const render = () => {
        const pp = p;
        // headline runs right across the page in opposite directions
        const rise = 1 - out(span(pp, 0, 0.12));
        // "CHEGARASIZ" is longer than the original headline, so it runs further to fully clear the screen
        const run = mix(-50, 112, span(pp, 0, 0.58));
        setStyle(l1.current, "transform", `translate3d(${run}vw,${rise * 34}vh,0)`);
        setStyle(l2.current, "transform", `translate3d(${-run}vw,${rise * 34}vh,0)`);
        setStyle(cap.current, "opacity", String(1 - span(pp, 0.52, 0.57)));
        setStyle(cap.current, "transform", `translate(-50%,calc(-50% + ${rise * 34}vh))`);
        setStyle(intro.current, "opacity", String(1 - span(pp, 0, 0.05)));
        setStyle(rule.current, "transform", `scaleX(${ease(span(pp, 0.72, 0.86))})`);
        // ribbon, then the grid
        const pr = span(pp, RIB_A, RIB_B);
        const head = mix(0, PATH_L + cards.length * STEP, pr);
        for (const c of cards) {
          const s = head - c.i * STEP;
          const end = PATH_L - CARD_W;
          if (s < end) {
            c.mesh.visible = s > CARD_W;
            c.rect = null;
            if (c.mesh.visible) poseRibbon(c, head);
          } else if (c.i < cols * rows) {
            // each card flies to its slot the moment it leaves the rail
            const st = mix(RIB_A, RIB_B, (end + c.i * STEP) / (PATH_L + cards.length * STEP));
            const q = out(span(pp, st, st + 0.13));
            c.mesh.visible = q > 0.001;
            if (c.mesh.visible) poseGrid(c, q);
          } else {
            c.mesh.visible = false;
            c.rect = null;
          }
        }
        renderer.render(scene, camera);
      };

      /* ---------- hover + click (grid only) ---------- */
      const hitTest = (clientX: number, clientY: number) => {
        if (p <= 0.86) return null;
        const box = stageEl.getBoundingClientRect();
        const nx = (clientX - box.left) / W - 0.5;
        const ny = 0.5 - (clientY - box.top) / H;
        let hit: (typeof cards)[number] | null = null;
        for (const c of cards) {
          const g = c.rect;
          if (!g) continue;
          const x = nx * g.vw;
          const y = ny * g.vh;
          if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) hit = c;
        }
        return hit;
      };
      const onMove = (e: PointerEvent) => {
        const hit = hitTest(e.clientX, e.clientY);
        const el = name.current;
        stageEl.style.cursor = hit ? "pointer" : "";
        if (!el) return;
        el.style.opacity = hit ? "1" : "0";
        if (hit) {
          const box = stageEl.getBoundingClientRect();
          el.textContent = hit.template.name;
          el.style.transform = `translate(${e.clientX - box.left + 14}px,${e.clientY - box.top + 16}px)`;
        }
      };
      const onClick = (e: MouseEvent) => {
        const hit = hitTest(e.clientX, e.clientY);
        if (hit) openRef.current(hit.template);
      };
      stageEl.addEventListener("pointermove", onMove);
      stageEl.addEventListener("click", onClick);

      /* ---------- loop (only while the hero is on screen) ---------- */
      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
      });
      io.observe(trackEl);
      let raf = 0;
      const loop = () => {
        if (visible) {
          p += (target - p) * 0.09;
          if (Math.abs(target - p) < 0.00005) p = target;
          for (const c of cards) {
            if (!c.video) continue;
            if (c.mesh.visible && c.video.paused) c.video.play().catch(() => {});
            else if (!c.mesh.visible && !c.video.paused) c.video.pause();
          }
          render();
        }
        raf = requestAnimationFrame(loop);
      };
      loop();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener("resize", resize);
        window.removeEventListener("scroll", readScroll);
        stageEl.removeEventListener("pointermove", onMove);
        stageEl.removeEventListener("click", onClick);
        for (const c of cards) {
          c.video?.pause();
          c.geo.dispose();
          c.mat.dispose();
          (c.mat.uniforms.map?.value as { dispose?: () => void } | null)?.dispose?.();
        }
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [templates]);

  return (
    <div ref={track} className="ribbon-track" aria-label="FREUS AI — chegarasiz yarating">
      <section ref={stage} className="ribbon-stage">
        <h1 aria-label="Chegarasiz yarating">
          <div ref={l1} className="ribbon-hl ribbon-l1" aria-hidden="true">
            <span>CHEGARASIZ</span>
          </div>
          <div ref={l2} className="ribbon-hl ribbon-l2" aria-hidden="true">
            <span>YARATING</span>
          </div>
        </h1>
        <div ref={cap} className="ribbon-cap">
          Gʻoyadan professional videogacha — bitta platformada.
        </div>
        <div ref={intro} className="ribbon-intro" aria-hidden="true">
          <div className="ribbon-glow" />
          <div className="ribbon-cross">
            <i>+</i>
          </div>
        </div>
        <div ref={rule} className="ribbon-rule" aria-hidden="true" />
        <canvas ref={canvas} className="ribbon-gl" aria-hidden="true" />
        <Link href="/templates" className="ribbon-hint">
          LOYIHANI BOSHLASH &nbsp;→
        </Link>
        <footer className="ribbon-bot">
          <p>Logo animatsiya, kino sarlavhalar, reklama va 3D — barchasi FREUS AI jamoasi yaratgan original shablonlar.</p>
          <div className="ribbon-mid">
            LOGO<s>/</s>KINO<s>/</s>REKLAMA<s>/</s>3D
          </div>
          <a href="#katalog" className="ribbon-r">
            KATALOGGA OʻTISH
          </a>
        </footer>
        <div ref={name} className="ribbon-name" aria-hidden="true" />
      </section>
    </div>
  );
}
