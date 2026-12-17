// Produktkortene på forsiden.
//
// Bevegelse med fjærer (respons + demping, som Apple beskriver dem), så alt
// starter fra der det er nå og kan avbrytes midt i:
//  - Løft: enheten stiger kritisk dempet og faller tilbake underdempet,
//    så den lander med et lite dupp – tyngdekraft.
//  - Trykk: enheten presses ned raskt og spretter opp når du slipper.
//  - Vipp: enheten heller litt mot pekeren.
//  - Stabel: kortet som dekkes krymper og mørkner, direkte koblet til scroll.
//  - Dither: todelt Bayer 8×8 i <canvas>, lyskilden følger pekeren på fjær.
(() => {
  const reduser = matchMedia("(prefers-reduced-motion: reduce)");
  const mus = matchMedia("(hover: hover) and (pointer: fine)");
  const smal = matchMedia("(max-width: 760px)");

  // ---------------------------------------------------------------- fjær

  // respons = tid (s) til ca. målet, demping 1 = ingen sprett, < 1 = sprett
  const lagFjaer = (x = 0) => ({ x, v: 0, mal: x, k: 0, c: 0 });
  const sikt = (f, mal, respons, demping) => {
    f.mal = mal;
    f.k = (2 * Math.PI / respons) ** 2;
    f.c = (4 * Math.PI * demping) / respons;
  };
  const SUB = 1 / 240;
  const steg = (f, dt) => {
    for (let t = 0; t < dt; t += SUB) {
      const h = Math.min(SUB, dt - t);
      f.v += (-f.k * (f.x - f.mal) - f.c * f.v) * h;
      f.x += f.v * h;
    }
    if (Math.abs(f.v) < 1e-4 && Math.abs(f.x - f.mal) < 1e-4) {
      f.x = f.mal;
      f.v = 0;
      return false;
    }
    return true;
  };

  // Løft og fall: ulik karakter på vei opp og ned
  const OPP = [0.5, 1]; // rolig, kritisk dempet
  const NED = [0.42, 0.55]; // faller og dupper
  const TRYKK = [0.14, 1]; // snapper ned
  const SLIPP = [0.34, 0.5]; // spretter opp
  const VIPP = [0.6, 0.85];

  // ------------------------------------------------------------ rAF-løkke

  const jobber = new Set();
  let ramme = 0;
  let forrige = 0;
  const loop = (t) => {
    const dt = Math.min((t - forrige) / 1000 || 1 / 60, 1 / 30);
    forrige = t;
    for (const jobb of jobber) if (!jobb(dt, t)) jobber.delete(jobb);
    ramme = jobber.size ? requestAnimationFrame(loop) : 0;
  };
  const kjor = (jobb) => {
    jobber.add(jobb);
    if (!ramme) {
      forrige = performance.now();
      ramme = requestAnimationFrame(loop);
    }
  };

  // ------------------------------------------------------------- enheter

  const kortene = [...document.querySelectorAll(".kort")];

  const lagEnhet = (el, i, type) => ({
    el,
    skygge: el.querySelector(".skygge"),
    type,
    // telefonene får litt ulik responstid, så de løfter seg som en bølge
    faktor: 1 + i * 0.09,
    lift: lagFjaer(),
    vx: lagFjaer(),
    vy: lagFjaer(),
  });

  const tegnEnhet = (e) => {
    const p = e.lift.x;
    const tx = e.vx.x;
    const ty = e.vy.x;
    const smalt = smal.matches;
    if (e.type === "vindu") {
      const y = (smalt ? 16 : 22) * p;
      e.el.style.transform = `translate3d(0, ${-y}px, 0) rotateX(${9 * p - 3 * ty}deg) rotateY(${4 * tx}deg)`;
    } else {
      // Eget perspektiv per telefon: en delt 3D-kontekst (preserve-3d)
      // gjør at Chrome rastrerer telefonene uskarpt.
      const y = (smalt ? 24 : 36) * p;
      e.el.style.transform = `perspective(1300px) translate3d(0, ${-y}px, 0) scale(${1 + 0.03 * p}) rotateX(${9 * p - 3 * ty}deg) rotateY(${5 * tx}deg)`;
    }
    e.skygge.style.opacity = Math.max(0, Math.min(1, p)).toFixed(3);
  };

  const kort = kortene.map((el) => {
    const enheter = [
      ...[...el.querySelectorAll(".enhet")].map((e, i) => lagEnhet(e, i, "vindu")),
      ...[...el.querySelectorAll(".mock")].map((e, i) => lagEnhet(e, i, "mock")),
    ];
    const k = { el, enheter, hover: false, trykk: false, synlig: false, aktiv: false, peker: null };

    const anim = (dt) => {
      let igang = false;
      for (const e of enheter) {
        igang = steg(e.lift, dt) | igang;
        igang = steg(e.vx, dt) | igang;
        igang = steg(e.vy, dt) | igang;
        tegnEnhet(e);
      }
      return igang;
    };

    k.oppdater = () => {
      const oppe = k.hover || k.aktiv;
      for (const e of enheter) {
        let [r, d] = oppe ? OPP : NED;
        let mal = oppe ? 1 : 0;
        if (k.trykk) [r, d, mal] = [...TRYKK, 0.45];
        else if (k.sluppet) [r, d] = SLIPP;
        sikt(e.lift, mal, r * e.faktor, d);
        const [px, py] = k.peker && k.hover ? k.peker : [0, 0];
        sikt(e.vx, px, VIPP[0] * e.faktor, VIPP[1]);
        sikt(e.vy, py, VIPP[0] * e.faktor, VIPP[1]);
      }
      k.sluppet = false;
      if (reduser.matches) {
        // Ingen fjær: hopp rett til målet
        // Redusert bevegelse: enhetene står stille, kun skyggen viser hover
        for (const e of enheter) {
          for (const f of [e.lift, e.vx, e.vy]) f.x = f.mal = f.v = 0;
          tegnEnhet(e);
          e.skygge.style.opacity = oppe ? "1" : "0";
        }
        return;
      }
      kjor(anim);
    };

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      k.hover = true;
      k.oppdater();
    });
    el.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      k.hover = false;
      k.trykk = false;
      k.peker = null;
      k.oppdater();
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      k.peker = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1];
      if (k.hover) k.oppdater();
    });
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      k.trykk = true;
      k.oppdater();
    });
    const slipp = () => {
      if (!k.trykk) return;
      k.trykk = false;
      k.sluppet = true;
      k.oppdater();
    };
    el.addEventListener("pointerup", slipp);
    el.addEventListener("pointercancel", slipp);
    return k;
  });

  // Berøring: løft når kortet er godt inne i bildet
  const lofter = new IntersectionObserver(
    (oppf) => {
      for (const o of oppf) {
        const k = kort.find((x) => x.el === o.target);
        const aktiv = !mus.matches && o.isIntersecting;
        if (aktiv !== k.aktiv) {
          k.aktiv = aktiv;
          k.oppdater();
        }
      }
    },
    { rootMargin: "0px 0px -35% 0px", threshold: 0.35 }
  );
  kortene.forEach((k) => lofter.observe(k));

  // ---------------------------------------------------------------- inngang

  // Hvert kort glir inn første gang det kommer i bildet. Kort som kommer
  // samtidig får forsinkelse etter tur med avtagende mellomrom, så de går
  // som en bølge og ikke som en metronom.
  const BOLGE = [0, 90, 160, 215, 255, 285];
  let forsteRunde = true;
  const vis = (el, ms) => {
    el.style.setProperty("--forsinkelse", ms + "ms");
    el.classList.add("vist");
    setTimeout(() => el.style.removeProperty("--forsinkelse"), ms + 1200);
  };
  if ("IntersectionObserver" in window) {
    const inngang = new IntersectionObserver(
      (oppf) => {
        const nye = oppf
          .filter((o) => o.isIntersecting)
          .map((o) => o.target)
          .sort((a, b) => kortene.indexOf(a) - kortene.indexOf(b));
        // Ved første lasting venter kortene til overskriften har startet
        const start = forsteRunde ? 180 : 0;
        forsteRunde = false;
        nye.forEach((el, i) => {
          inngang.unobserve(el);
          vis(el, start + BOLGE[Math.min(i, BOLGE.length - 1)]);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );
    kortene.forEach((k) => inngang.observe(k));
  } else {
    kortene.forEach((k) => k.classList.add("vist"));
  }

  // ---------------------------------------------------------------- stabel

  // Kortet som dekkes av de neste krymper litt og mørkner – direkte på scroll,
  // ingen fjær, så det følger fingeren 1:1.
  const dimmere = kortene.map((el) => {
    const d = document.createElement("div");
    d.className = "dimme";
    d.setAttribute("aria-hidden", "true");
    el.append(d);
    return d;
  });
  const TRINN = 0.02; // skalering per kort som ligger oppå
  let stabelRamme = 0;
  const stabel = () => {
    stabelRamme = 0;
    if (reduser.matches) return;
    const topper = kortene.map((el) => el.getBoundingClientRect().top);
    const h = kortene[0].offsetHeight;
    // Hvor langt kort j har lagt seg over kort j-1 (0 = ikke nådd, 1 = på plass)
    const dekning = topper.map((t, j) =>
      j === 0 ? 0 : Math.max(0, Math.min(1, 1 - (t - topper[j - 1]) / h))
    );
    // Dybden er summen av kortene som ligger oppå, så hvert lag gir like
    // stort trinn i bredde – stabelen smalner jevnt bakover.
    let dybde = 0;
    for (let i = kortene.length - 1; i >= 0; i--) {
      kortene[i].style.transform = dybde > 0.001 ? `scale(${1 - TRINN * dybde})` : "";
      dimmere[i].style.opacity = (0.1 * Math.min(dybde, 1.5)).toFixed(3);
      dybde += dekning[i];
    }
  };
  const planleggStabel = () => {
    if (!stabelRamme) stabelRamme = requestAnimationFrame(stabel);
  };
  addEventListener("scroll", planleggStabel, { passive: true });
  addEventListener("resize", planleggStabel);
  stabel();

  // ---------------------------------------------------------------- dither

  const PIKSEL = 5; // CSS-px per ditherpiksel, uavhengig av kortbredde
  const RUNDE = 25000; // ms for én full runde med lyskilden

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

  const tegnDither = (d, t) => {
    if (!d.piksler) return;
    const { w, h, piksler, lys, mork } = d;
    const a = (t / RUNDE) * Math.PI * 2;
    // Lyskilden: øverst på midten, driver i en liten ellipse, pluss fjær mot pekeren
    const cx = 0.5 + 0.09 * Math.sin(a) + d.lx.x;
    const cy = -0.04 + 0.05 * Math.cos(a * 2) + d.ly.x;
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
        let v = 1 - Math.sqrt(dx * dx + dy2);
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

  const synlige = new Set();
  const ditherJobb = (dt, t) => {
    for (const d of synlige) {
      steg(d.lx, dt);
      steg(d.ly, dt);
      tegnDither(d, t);
    }
    return synlige.size > 0 && !reduser.matches && !document.hidden;
  };
  const startDither = () => {
    if (synlige.size && !reduser.matches) kjor(ditherJobb);
  };

  const dithere = new Map();
  for (const k of kort) {
    const el = k.el;
    if (!el.dataset.dither) continue;
    const [lys, mork] = el.dataset.dither.split(",").map(hex);
    const canvas = document.createElement("canvas");
    canvas.className = "dither";
    canvas.setAttribute("aria-hidden", "true");
    el.prepend(canvas);
    const d = {
      canvas, lys, mork, ctx: canvas.getContext("2d", { alpha: false }),
      w: 0, h: 0, bilde: null, piksler: null,
      lx: lagFjaer(), ly: lagFjaer(),
    };
    dithere.set(el, d);

    new ResizeObserver(() => {
      d.w = Math.ceil(el.offsetWidth / PIKSEL);
      d.h = Math.ceil(el.offsetHeight / PIKSEL);
      canvas.width = d.w;
      canvas.height = d.h;
      canvas.style.width = d.w * PIKSEL + "px";
      canvas.style.height = d.h * PIKSEL + "px";
      d.bilde = d.ctx.createImageData(d.w, d.h);
      d.piksler = new Uint32Array(d.bilde.data.buffer);
      tegnDither(d, performance.now());
    }).observe(el);

    // Lyset trekkes mot pekeren, sakte og mykt – som en lampe som svinger
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      sikt(d.lx, (px - 0.5) * 0.3, 1.1, 0.75);
      sikt(d.ly, (py + 0.04) * 0.15, 1.1, 0.75);
    });
    el.addEventListener("pointerleave", () => {
      sikt(d.lx, 0, 1.4, 0.8);
      sikt(d.ly, 0, 1.4, 0.8);
    });
  }

  // Tegn bare synlige kort
  const synlig = new IntersectionObserver((oppf) => {
    for (const o of oppf) {
      const d = dithere.get(o.target);
      if (!d) continue;
      if (o.isIntersecting) synlige.add(d);
      else synlige.delete(d);
    }
    startDither();
  });
  dithere.forEach((_, el) => synlig.observe(el));

  document.addEventListener("visibilitychange", startDither);
  reduser.addEventListener("change", () => {
    startDither();
    stabel();
    kort.forEach((k) => k.oppdater());
  });
})();
