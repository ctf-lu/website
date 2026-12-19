# Gaart & Heem website

The website of the Liga Gaart an Heem, built with [Hugo](https://gohugo.io). Hugo turns the files in this folder into plain web pages, which are then put online.

## What lives where

| To change… | Edit… |
|---|---|
| Events | `data/termine/` (one file per event) |
| Reports from the sections | `data/berichte/` (one file per report) |
| Deadlines for sections | `data/fristen.yaml` |
| Magazine covers and sample | `data/magazin.yaml` |
| Photos in the strip under the welcome | `data/fotos.yaml` |
| Sections (search, map, section pages) | `data/sektionen.yaml` |
| Jotform / shop / social media links | `data/links.yaml` |
| Kleingärtnerbörse listings (sample data for now) | `data/boerse.yaml` |
| Members' page texts and questions | `content/mitglieder/_index.<language>.md` |
| Homepage texts | `content/_index.de.md`, `_index.fr.md`, `_index.en.md` |
| Landing page texts | `content/<page>/_index.<language>.md` |
| Buttons, menu and footer texts | `i18n/de.yaml`, `fr.yaml`, `en.yaml` |
| Main menu (what is in it, where links go) | `layouts/_partials/menue.html`; its texts are the `m_…` lines in `i18n/`, its look is `assets/css/menue.css` |
| Phone, address, e-mail | `hugo.toml` |
| Design (colours, spacing, layout) | `assets/css/site.css`, `assets/css/seiten.css` |
| Page structure | `layouts/` |

Your colleague edits everything in `data/` through the editing screen (Pages CMS). Its setup is in `.pages.yml`.

## How changes get published

**For now (test phase):** every change saved to the `main` branch is built automatically by GitHub and published about two minutes later on the test version at **https://ctf.folio.lu** (GitHub Pages). The build instructions are in `.github/workflows/testseite.yml`.

- The test version tells search engines not to list it, but anyone with the address can open it.
- The site is also rebuilt every night, so past events disappear even when nothing changed.
- If a build fails, the previous version stays online. GitHub shows the error under *Actions*.

**Later (live site):** the final host for www.ctf.lu is not decided yet (VO/Plesk or statichost.eu). Once it is, design changes will go to a test copy first and content changes straight to the live site.

## Section finder and map

- Every section in `data/sektionen.yaml` gets its own page (`/sektion/<name>/`, FR/EN `/section/<name>/`), plus a list of all sections grouped by municipality (`/sektion/`).
- **Map pin = town centre** from the official place list, unless `breite`/`laenge` are filled in (e.g. for city districts). The town must be spelt as in the official list.
- **Melusina** (`zentral: true`) has no pin and always appears last in the search results.
- The place and postcode list (`assets/daten/orte.json`) comes from the land registry's address data (BD-Adresses, public domain). To refresh it: download `addresses.csv` from data.public.lu and run `ruby werkzeuge/orte.rb addresses.csv assets/daten/orte.json`.
- The map is fully self-hosted in `static/karte/` (map file, fonts, map program). Licences: `static/karte/LIZENZEN.txt`. The map must credit OpenStreetMap, as it does in the corner.
- Contact and join buttons use the `kontakt_sektion` and `mitglied_werden` forms in `data/links.yaml` and add `?sektion=<name>`. Jotform can prefill a field called "sektion" from that.

## Things to know

- **Languages:** if the French or English fields of an event or report are left empty, the German text is shown instead.
- **Past events and deadlines** disappear on their own. Visitors' browsers hide them, even if the site hasn't been rebuilt.
- **E-mail addresses** are stored backwards in the page code so spam robots can't read them. Visitors see a normal, clickable address.
- **Fonts** are stored with the site (`static/fonts/`). No connection to Google.
- **Calendar subscription:** `/index.ics` is created automatically from events and deadlines.
- **Matomo:** there's a marked spot in `layouts/baseof.html` for the tracking code.

## Still to do

- `[ORT]`, `[PLZ]`, `[ADRESSE]`, `[SEKTION]`, `[BEISPIEL]`: placeholder content to replace.
- `"#"` in `data/links.yaml`: forms not created yet. Until they exist, these links lead to the members' page.
- French and English texts are drafts by Claude and need checking.
- Landing pages, the imprint, privacy and accessibility pages are placeholders.
