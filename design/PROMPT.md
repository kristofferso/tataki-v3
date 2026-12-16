# Ny tataki.no – oppdrag

Oppdatert versjon av det opprinnelige oppdraget (som var skrevet for Next.js i `tataki-v2`). Siden er nå en **statisk side** i `tataki-v3`: ren HTML, CSS og litt vanilje-JS, ingen byggesteg, servert av Vercel.

## Hva som allerede er gjort

- Innholdet fra tataki-v2 er flyttet over: `/bade`, `/bade/personvern`, `/cookies` og `/cv` (uendret statisk side).
- Blogg, `/vekst`, `/kontakt`, `/takk/*` og claps-API-et er fjernet. 301-redirects til `/` ligger i `vercel.json`.
- Mixpanel og kontaktskjemaet er fjernet. Statistikk går via Vercel Web Analytics (skriptet `/_vercel/insights/script.js` i `<head>` på hver side). Ingen informasjonskapsler.
- Fonter er selvhostet som woff2 i `fonts/` (Instrument Sans variabel 400–700, Poppins 700 kursiv til ordmerket). Fraunces og resten av Poppins er droppet.
- Header, hero, footer og produktlista på forsiden er på plass med innholdet og CSS-en fra `design-referanse.html`, med de statiske dither-PNG-ene som bakgrunn.
- Bilder: produktskjermbilder i `assets/produkter/`, dither-reserver i `assets/dither/`, Bade-bilder i `images/bade/`.

## Grunnlag

- `design/design-referanse.html` er det godkjente designet (laget for et designverktøy med `<x-dc>`, `<sc-for>` og `{{ }}`; produktlista ligger i skriptet nederst). Mål, farger, skrift, avstander, hover og den stablende scrollen skal være så like som mulig.

## Innhold (gjelder fortsatt)

- Header: ordmerket «tataki» (Poppins Bold kursiv, 28 px, bokstavavstand −0,4 px, `#F6F3EA` på `#121212`, radius 11 px, padding `10.5px 16.25px 6.25px 13.75px`, optisk balansert for kursiven, så ikke rund av). Til høyre `hei@tataki.no`.
- Hero: «Digitale produkter som treffer.» og på ny linje i `#8A867D` «Fra skisse til målbare tall.» Instrument Sans 500, stram bokstavavstand. Korttitler Instrument Sans 600.
- Produkter, i rekkefølge: Obao, Ballpark, Svippa, Copybara, Bade (App Store), Analytics.rip. Ginko skal ikke med.
- Footer: «Tataki Digital AS · Org.nr. 926 650 963 · hei@tataki.no» og lenker til de juridiske sidene.
- Juridiske sider: samme header, footer og typografi som forsiden. Ikke rør teksten (unntak: `/cookies` er skrevet om fordi Mixpanel er byttet ut med Vercel Web Analytics).

## Gjenstår

### Kort, scroll og 3D

- Kort ca. 640 px høyt, radius 26 px, `position: sticky`, `top: 24px + 14px × indeks` (gjort i CSS).
- Nettleservinduet (16:10, mørk ramme, tre prikker og adressefelt) kommer opp fra bunnen og kuttes av kanten. Bade viser fire App Store-bilder side om side.
- Hover: `perspective` på scenen, `translateY(-22px) rotateX(9deg)`, 0,8 s `cubic-bezier(.2,.8,.2,1)`. Bade-bildene løfter seg etter tur (gjort i CSS, bak `@media (hover: hover)`).
- **Mobil/berøring:** samme bevegelse når kortet kommer inn i bildet (IntersectionObserver som setter en klasse, f.eks. `.kort.aktiv`), ikke ved hover.
- **Responsivt:** tilpass korthøyde, padding, vinduets bredde og Bade-rekka på 1024 og 390 px.
- Respekter `prefers-reduced-motion`.

### Dither som beveger seg

Én liten JS-modul (`js/dither.js`) som tegner todelt ordnet dithering (Bayer 8×8) i en `<canvas>` bak hvert kort (WebGL-shader, eller 2D hvis det holder ytelsen):

- Myk lyskilde (radial gradient), lysest øverst på midten. Driver sakte (full runde 20–30 s) og følger musepekeren litt over kortet.
- Pikselstørrelse ca. 5 CSS-px, skarpe piksler, samme størrelse uansett kortbredde.
- To farger per kort, lest fra `data-dither="lys,mørk"` på `.kort`:
  - Obao `#1E1E1E` / `#121212` (lys tekst)
  - Ballpark `#5C74C0` / `#4F66AF` (hvit tekst)
  - Svippa `#FFE25A` / `#F6D21E`
  - Copybara `#EBC4AE` / `#DFB197`
  - Bade `#C9D4F1` / `#B5C3E6`
  - Analytics.rip `#E6E3DB` / `#D6D2C8`
- Tegn bare når kortet er synlig (IntersectionObserver), stå stille ved `prefers-reduced-motion`, og la PNG-ene i `assets/dither/` stå som reserve til canvasen er klar.

### Bilder

- Vurder å konvertere skjermbildene i `assets/produkter/` til AVIF/WebP med `<picture>` og `srcset`. Alle `<img>` har allerede `width`/`height` for å unngå layoutskift.

## Krav før ferdig

- Lighthouse mobil: ytelse over 90, ingen layoutskift fra bildene.
- Skjermbilder i 1440, 1024 og 390 px, sammenlignet med `design-referanse.html` i 1280 px.
- Alle lenker ut virker, og `/cookies`, `/bade`, `/bade/personvern` og `/cv` svarer 200. Redirectene svarer 301/308.
- Egen branch og PR med skjermbilder. Ikke deploy til produksjon før Kristoffer har sett den.
