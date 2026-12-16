// Produktkortene på forsiden:
// 1) Todelt ordnet dithering (Bayer 8×8) i en <canvas> bak hvert kort.
//    En myk lyskilde øverst på midten driver sakte og følger pekeren litt.
// 2) På berøringsskjerm løfter enheten seg når kortet kommer inn i bildet.
(() => {
  const PIKSEL = 5; // CSS-px per ditherpiksel, uavhengig av kortbredde
  const RUNDE = 25000; // ms for én full runde med lyskilden
  const reduser = matchMedia("(prefers-reduced-motion: reduce)");
  const beroring = matchMedia("(hover: none)");

  // Bayer 8×8, normalisert til (0, 1)
  const BAYER = new Float32Array([
     0, 32,  8, 40,  2, 34, 10, 42,
    48, 16, 56, 24, 50, 18, 58, 26,
    12, 44,  4, 36, 14, 46,  6, 38,
    60, 28, 52, 20, 62, 30, 54, 22,
     3, 35, 11, 43,  1, 33,  9, 41,
    51, 19, 59, 27, 49, 17, 57, 25,
    15, 47,  7, 39, 13, 45,  5, 37,
    63, 31, 55, 23, 61, 29, 53, 21,
  ].map((v) => (v + 0.5) / 64));

  const hex = (h) => {
    const n = parseInt(h.trim().slice(1), 16);
    // ImageData er RGBA i minnet; Uint32 på little-endian er ABGR
    return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
  };

  const kortene = [...document.querySelectorAll(".kort[data-dither]")];
  const aktive = new Set();
  let ramme = 0;

  const lagDither = (kort) => {
    const [lys, mork] = kort.dataset.dither.split(",").map(hex);
    const canvas = document.createElement("canvas");
    canvas.className = "dither";
    canvas.setAttribute("aria-hidden", "true");
    kort.prepend(canvas);
    const ctx = canvas.getContext("2d", { alpha: false });
    const d = {
      kort, canvas, ctx, lys, mork,
      w: 0, h: 0, bilde: null, piksler: null,
      peker: null, mx: 0, my: 0, // pekeren glattet
    };

    const tilpass = () => {
      const r = kort.getBoundingClientRect();
      d.w = Math.ceil(r.width / PIKSEL);
      d.h = Math.ceil(r.height / PIKSEL);
      canvas.width = d.w;
      canvas.height = d.h;
      canvas.style.width = d.w * PIKSEL + "px";
      canvas.style.height = d.h * PIKSEL + "px";
      d.bilde = ctx.createImageData(d.w, d.h);
      d.piksler = new Uint32Array(d.bilde.data.buffer);
      tegn(d, performance.now());
    };
    new ResizeObserver(tilpass).observe(kort);

    kort.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = kort.getBoundingClientRect();
      d.peker = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    });
    kort.addEventListener("pointerleave", () => (d.peker = null));
    return d;
  };

  const tegn = (d, t) => {
    if (!d.piksler) return;
    const { w, h, piksler, lys, mork } = d;
    const a = (t / RUNDE) * Math.PI * 2;
    // Lyskilden: øverst på midten, driver i en liten ellipse
    let cx = 0.5 + 0.09 * Math.sin(a);
    let cy = -0.04 + 0.05 * Math.cos(a * 2);
    // Følg pekeren litt (glattet)
    const [px, py] = d.peker || [cx, cy];
    d.mx += ((d.peker ? (px - cx) * 0.3 : 0) - d.mx) * 0.06;
    d.my += ((d.peker ? (py - cy) * 0.15 : 0) - d.my) * 0.06;
    cx += d.mx;
    cy += d.my;
    // Radien i ditherpiksler, med fast forhold så lyset ser likt ut på alle bredder
    const rx = Math.max(w * 0.46, 70);
    const ry = h * 0.66;
    const sx = cx * w;
    const sy = cy * h;
    for (let y = 0; y < h; y++) {
      const dy = (y + 0.5 - sy) / ry;
      const dy2 = dy * dy;
      const rad = y * w;
      const brad = (y & 7) * 8;
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - sx) / rx;
        const dist = Math.sqrt(dx * dx + dy2);
        let v = 1 - dist;
        v = v > 0 ? v * v * (3 - 2 * v) * 0.62 : 0;
        piksler[rad + x] = v > BAYER[brad + (x & 7)] ? lys : mork;
      }
    }
    d.ctx.putImageData(d.bilde, 0, 0);
    if (!d.klar) {
      d.klar = true;
      d.canvas.classList.add("klar");
    }
  };

  const loop = (t) => {
    ramme = 0;
    for (const d of aktive) tegn(d, t);
    if (aktive.size && !reduser.matches && !document.hidden) {
      ramme = requestAnimationFrame(loop);
    }
  };
  const start = () => {
    if (!ramme && aktive.size && !reduser.matches) ramme = requestAnimationFrame(loop);
  };

  const dithere = new Map(kortene.map((k) => [k, lagDither(k)]));

  // Tegn bare synlige kort
  const synlig = new IntersectionObserver((oppf) => {
    for (const o of oppf) {
      const d = dithere.get(o.target);
      if (o.isIntersecting) aktive.add(d);
      else aktive.delete(d);
    }
    start();
  });
  kortene.forEach((k) => synlig.observe(k));

  document.addEventListener("visibilitychange", start);
  reduser.addEventListener("change", start);

  // Berøring: løft enheten når kortet er godt inne i bildet
  const lofter = new IntersectionObserver(
    (oppf) => {
      for (const o of oppf) {
        o.target.classList.toggle("aktiv", beroring.matches && o.isIntersecting);
      }
    },
    { rootMargin: "0px 0px -35% 0px", threshold: 0.35 }
  );
  kortene.forEach((k) => lofter.observe(k));
})();
