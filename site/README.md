# site

Source for the website at https://theomgdev.github.io/who-put-this-here/,
which GitHub Pages serves from [`../docs/`](../docs/).

The site presents the paper and its data. It does not add claims of its own:
every number on it is either counted in the browser from the committed data in
[`../experiments/`](../experiments/) or quoted from
[`../paper/PAPER.md`](../paper/PAPER.md).

## Rebuild

```bash
python site/export_data.py   # experiments/ -> docs/data/*.json
node site/build.mjs          # site/pages/*.html + paper/PAPER.md -> docs/
```

No dependencies beyond Python 3 and Node 18 or later. The page bodies are in
[`pages/`](pages/); the shared header, metadata, citation tags, paper rendering
and sitemap are in [`build.mjs`](build.mjs). Scripts and styles live directly in
[`../docs/assets/`](../docs/assets/) and are not built.

The PDF at `docs/paper/who-put-this-here.pdf` and the social card at
`docs/assets/og.png` were rendered from the built pages with a headless browser.
Re-render them when the paper changes. The home pages quote the gallery
case directly from the checked-in E2 records and share [gallery.svg](gallery.svg).
The font files and their SIL Open Font Licences are in docs/assets/fonts/.

## Experiment 1 in the browser

[`../docs/assets/e1-model.js`](../docs/assets/e1-model.js) is a line-by-line
port of [`../experiments/e1_simulation/sim.py`](../experiments/e1_simulation/sim.py):
same model, parameters and agents, with a seeded JavaScript generator in place
of numpy's. Over 40 worlds its means land close to `e1_results.json`; single
worlds differ because the draws differ.
