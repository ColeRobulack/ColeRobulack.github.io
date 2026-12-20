# colerobulack.github.io

Personal site. Plain HTML, CSS and a little JavaScript: no build step.

```
index.html              Home: bio, research interests, news, highlights
experience/index.html   Experience & Service: a path through time with a walking bear, then skills
life/index.html         Life: home, sport, coffee, design, places
cv/index.html           CV; "Download PDF" serves cv/Cole-Robulack-CV.pdf, "Print this page" prints it
cv/Cole-Robulack-CV.pdf Static CV for reviewers (regenerate after every CV change, see below)
assets/style.css        All styles (light, dark and seasonal colours are the variables at the top)
assets/site.js          Dark mode, copy-email button, banner bear, daylight panel, title reveal,
                        the Experience path (drawing, scenery, walking bear, filters), CV printing
assets/favicon.svg
assets/cole.jpg         Your headshot
```

## Editing

- The sidebar and the small script in `<head>` are repeated on all four pages. Change them in all four.
- Browsers keep the stylesheet and script for up to 10 minutes. Each page links them with `?v=…`;
  when you change `style.css` or `site.js`, change that value on all four pages so visitors get the new files.
- News items are the `<li>` entries under `<h2>News</h2>` in `index.html`, newest first.
- The banner follows the season: spring (Apr–May), summer (Jun–Aug), fall (Sep–Oct), winter (Nov–Mar).
  Add `?season=summer` (or spring, fall, winter) to any page's address to preview another season.
- The daylight panel works out today's hours of daylight from each town's latitude, in the visitor's browser.

## The Experience path

`experience/index.html` lists every stop as an `<li>` in `<ol class="trail-list">`, newest first. `site.js` draws the
path, rails, scenery and bear from those rows, so editing the list is all it takes. Kinds of row:

- `t-year` (a heading such as 2026; `id` is the target of the jump links), `t-now`, `t-start`.
- `t-item`: a card. `data-type` decides which filter shows it: `work`, `research`, `projects`, `talks`,
  `programs`, `service`, or `media service`. Longer text goes in `<details class="t-more">` (keep the hidden
  "about …" label in its summary).
- `t-mark`: a one-line milestone (`<span class="t-date">`), usually where a role started.
- Rails for long roles: the role's card gets `t-role`, `data-rail="key" data-lane="0|1|2" data-edge="end"` and
  `style="--rail: var(--r-key)"`; its start row gets the same `data-rail` with `data-edge="start"` (milestones in
  between use `data-edge="mid"`). Add the colour `--r-key` in `style.css` (light and dark). Two rails that overlap
  in time need different lanes. A rail with no start row is not drawn.
- `data-bear="Word!"` makes the bear say something when it walks past. `data-scene="name"` puts a landmark under
  the stop; it must match a `data-tpl` template inside `<g class="tr-tpl">` in the same file (silently skipped
  otherwise).
- Everyday scenery is placed automatically and follows the season like the banner.
- The site uses only fonts already on the visitor's device and loads nothing from other servers. Keep it that way:
  no Google Fonts, analytics or embeds.

## Preview locally

```
python3 -m http.server 8095 --bind 127.0.0.1
```

then open http://127.0.0.1:8095.

## Publish on GitHub Pages

1. Create a public repository named `ColeRobulack.github.io` on GitHub.
2. Push this folder to its `main` branch.
3. In the repository's Settings → Pages, set the source to "Deploy from a branch", `main`, `/ (root)`.

The site is then served at https://colerobulack.github.io.

## Regenerate the CV PDF

After any change to `cv/index.html`, with the local preview running on port 8095:

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer \
  --force-prefers-reduced-motion --user-data-dir="$(mktemp -d)" \
  --print-to-pdf="$PWD/cv/Cole-Robulack-CV.pdf" http://127.0.0.1:8095/cv/
```

Check the PDF, then commit it with the page change.
