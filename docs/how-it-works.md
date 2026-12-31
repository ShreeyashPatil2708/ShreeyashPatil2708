# How it works

Two SVGs, rebuilt every hour by a GitHub Action and committed back to this repo.
`README.md` just points at them.

## Running it yourself

```sh
export GH_TOKEN=$(gh auth token)
node scripts/build.mjs
open preview.html
```

Needs Node 22 or newer. There are no dependencies to install.

Open `preview.html` rather than the SVG files directly. It loads them through `<img>`,
which is what GitHub does, and that mode cannot run scripts or load external fonts and
images. Something broken in that way looks fine in a directly-opened SVG and blank on
GitHub.

## Changing things

Nearly everything is in `scripts/config.mjs`:

| What | Where |
| --- | --- |
| The four project cards | `PINNED_PROJECTS` |
| Name, tagline, website | `PROFILE` |
| City for the window and clock | `CITY` |
| The cat's name | `CAT_NAME` |
| How many commits scroll past | `COMMIT_COUNT` |
| Colours | `COLORS` |

The cat's poses are pixel grids at the top of `scripts/lib/cat.mjs` — edit the rows to
redraw her. `buildRoutine` at the bottom of that file decides what she does and in what
order.

## The parts

| File | Does |
| --- | --- |
| `scripts/build.mjs` | Fetches, renders, writes, bumps the README cache version |
| `scripts/fetch/weather.mjs` | Open-Meteo. No API key |
| `scripts/fetch/github.mjs` | Commits, totals, streaks, languages, projects, avatar |
| `scripts/render/room.mjs` | The room |
| `scripts/render/stats.mjs` | The stats card |
| `scripts/lib/font.mjs` | The 5x7 pixel font |
| `scripts/lib/weatherScene.mjs` | What is happening outside the window |
| `scripts/lib/cat.mjs` | The cat |

## Two things worth knowing

**Animation is SMIL, not CSS.** `<animate>` and `<animateTransform>`, never `@keyframes`
and never JavaScript. SMIL is the one approach that reliably survives the way GitHub
serves README images.

**The README's image URLs carry a `?v=` number.** GitHub caches README images by URL, so
without a changing URL the old picture keeps showing. `build.mjs` bumps it each run.

## Cost

Nothing. GitHub Actions is free with unlimited minutes on public repositories, Open-Meteo
needs no account, and the run uses about three GitHub API calls against a limit of 5,000
an hour.

The hourly commits are made by `github-actions[bot]`, so they do not show up on the
contribution graph. Pushing with a personal access token instead would attribute all 24
a day to you and fill the graph in, which is why the workflow does not do that.
