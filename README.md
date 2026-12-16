# tataki.no

Statisk side for Tataki Digital AS. Ren HTML og CSS, ingen byggesteg, servert av Vercel.

## Struktur

```
index.html              forsiden
cookies.html            /cookies
bade/index.html         /bade
bade/personvern.html    /bade/personvern (lenkes fra App Store)
cv/index.html           /cv (noindex)
css/site.css            all stil
fonts/                  Instrument Sans + Poppins 700 kursiv (woff2)
assets/produkter/       skjermbilder til produktkortene
assets/dither/          statiske dither-bakgrunner (reserve)
images/                 favicon og Bade-bilder
design/                 godkjent designreferanse og oppdraget for redesignet
vercel.json             clean URLs, redirects fra gamle sider, headers
```

## Lokalt

```bash
npx serve .
```

`serve` støtter ikke redirectene i `vercel.json`. Bruk `npx vercel dev` for å teste dem.

## Statistikk

Vercel Web Analytics, lastet med `/_vercel/insights/script.js` på hver side. Må være slått på under Analytics i Vercel-prosjektet. Ingen informasjonskapsler.
