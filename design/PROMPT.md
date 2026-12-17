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

## Bygget

- **Kort og scroll:** sticky-stabling (`top: 24px + 14px × indeks`, tettere på mobil), nettleservindu og Bade-rekke fra bunnen, hover-løft bak `@media (hover: hover)`.
- **Berøring:** `js/kort.js` setter `.aktiv` på kortet når det er godt inne i bildet, og samme løft skjer da.
- **Dither:** `js/kort.js` tegner Bayer 8×8 i en 2D-`<canvas>` per kort, 5 CSS-px per piksel, med farger fra `data-dither`. Lyskilden driver en runde på 25 s og følger musepekeren litt. Kortet tegnes bare når det er synlig, står stille ved `prefers-reduced-motion`, og PNG-ene i `assets/dither/` vises til første bilde er tegnet.
- **Responsivt:** brytpunkt på 1100 og 760 px (kortstørrelse, vindusbredde, Bade viser tre bilder på mobil).
- **Bilder:** WebP i to størrelser med `srcset`, `width`/`height` på alle.
- **Cookies:** `/cookies` er fjernet og sender videre til `/`. Vercel Web Analytics er cookieless.

## Bevegelse (etter Emil Kowalskis animasjonsskills)

- Enhetene drives av fjærer i `js/kort.js` (respons + demping). Løft: kritisk dempet opp (0,5 s), underdempet ned (0,42 s, demping 0,55), så den lander med et lite dupp. Trykk snapper ned (0,14 s), slipp spretter opp (0,34 s, demping 0,5).
- Enheten vipper litt mot pekeren. Bade-telefonene har ulik responstid, så de løfter seg som en bølge.
- Lyset i ditheren følger pekeren på en treg fjær.
- Stabel: hvert kort som ligger oppå skalerer kortet under ned 2 %, så stabelen smalner jevnt bakover. Mørkner litt, 1:1 med scroll.
- Inngang: overskriftslinjene ved lasting, og hvert kort første gang det kommer i bildet (fade + 64 px, 0,9–1,1 s, `cubic-bezier(0.23, 1, 0.32, 1)`). Kort som kommer samtidig går som en bølge: 0, 90, 160, 215, 255 ms.
- Telefonene har eget `perspective()` i stedet for delt `preserve-3d`, som ga uskarp rastrering i Chrome.
- Redusert bevegelse: ingen fjærer, ingen stabel, inngangen bare som fade.

## Sjekket

- Lighthouse mobil (lokalt, uten komprimering): ytelse 100, CLS 0, tilgjengelighet 100.
- Skjermbilder i 1440, 1024 og 390 px.

## Ikke sjekket

- Om lenkene ut svarer (nettverket i byggemiljøet slipper dem ikke gjennom).
- Redirects og headers i `vercel.json` (må testes på en Vercel-preview).
