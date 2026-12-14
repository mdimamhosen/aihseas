# AI-HSEAS lab website

One page. No npm install, no outside services. You need Node 18 or newer.

## Change the text, people or papers
1. Open `content.json`.
2. Replace a `null` with the real detail, in quotes. Empty details do not show on the page; `node build.mjs` lists what is still missing.
3. Put photos in `images/` and write the path, for example `"photo": "images/asif.jpg"`.
4. Set `nameChecked` and `textApproved` to `true` only after the supervisor agrees.

A person: `{ "name": "", "role": "", "link": null }`

A paper: `{ "title": "", "year": 2026, "authors": [""], "venue": "", "url": "", "code": null, "fields": ["health"] }`
26 papers from Google Scholar are kept in `papers-saved.json`. To show them, copy its whole list into `publications`.

Fields: `health`, `speech`, `environment`, `autonomous`.

## See it
1. `node build.mjs`
2. `python3 -m http.server 8917 --bind 127.0.0.1 --directory dist`
3. Open http://localhost:8917

Opening `dist/index.html` by double click shows the text but not the 3D story.

## Put it online (Cloudflare)
1. `node build.mjs` makes the review version. Search engines are told not to list it.
2. `npx wrangler pages deploy dist --project-name ai-hseas-lab --branch main --force` uploads `dist/` to https://ai-hseas-lab.pages.dev. Keep `--force`: without it, Cloudflare uploads to its newer system, which has a different address.
3. When the supervisor has approved the name and text, use `node build.mjs --publish` in step 1 instead. It stops and lists what is missing, and the result can appear in Google.

## Change the look
| What | Where in `src/` |
|---|---|
| Colours, camera and caption space for each chapter | list `CH` at the top of `scene.js` |
| What the dots form | `shapes.js` |
| Opening: glowing dots, then the flight through the H | `loader.js` |
| Sunrise, trees, light rays | `rays.js` |
| Voice picture | `voice.js` |
| Footer string and stretching name | `footer.js` |
| Page text style | `style.css` |

The opening plays once per visit. A reload, the Back button or a link to one section shows the page straight away. To see the opening again, open the site in a new tab. Add `?hold=0.5` to freeze the loader half way, or `?open=0.4` to freeze the reveal.
# aihseas
# aihseas
