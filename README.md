# ravgo.dev

My personal site: a sheet of graph paper with folders on it. Instead of scrolling down a page, scrolling flies a camera along a winding path across the sheet: sideways to my live sites, up and back through my projects, then across a row of my astrophotography.

**[ravgo.dev](https://ravgo.dev)**

![The landing view: a big italic RAV, an About folder and an Elsewhere folder on graph paper](docs/home.png)

It's built to look after itself. My live sites, my GitHub projects and my photos all come in automatically at build time, so adding a project means pushing a repo, and adding a photo means dropping it in a folder.

## What it does

- **An opening that shows you the map.** The page opens zoomed far out over the whole sheet. A dashed course plots itself through every stop on the route, each folder stamps down as the line reaches it, then the camera dives back to the start and the name punches in. Any scroll, key or click fast-forwards it, and reduced-motion users skip it.
- **A camera, not a page.** Scroll position drives a camera along a polyline of stops through a 2D "world". It eases out at each stop so you can read what's there before it moves on. Cards fly in and settle as they come close, and the graph paper moves with the camera.
- **Folder cards.** Everything sits in tabbed folders with ruled rows and big condensed type, inspired by the folder cards on Charles Leclerc's site.
- **Live sites, found automatically.** `scripts/sites.mjs` looks up every `*.ravgo.dev` subdomain that has ever had an HTTPS certificate, in public Certificate Transparency logs (via crt.sh). It keeps the ones that still load and saves each page's title and share image.
- **Projects straight from GitHub.** `scripts/github.mjs` snapshots my public repos at build time: descriptions, languages, every image in each README, and the README itself rendered to HTML. Visitors never call the GitHub API, so there's no rate limit and no loading spinner. Each project's thumbnail is the first image in its README. Projects without a public repo (like [Gunnarz.io](https://gunnarz.pages.dev/)) are written by hand in `showcase` in `src/data.js`, with their own facts, screenshots and write-up.
- **Open any project.** Clicking a folder opens it full-screen with an image gallery, links and the sanitized README. Every project has its own link (`ravgo.dev/#axia`), and arrow keys and Esc work.
- **Night sky.** My astrophotography, big and rounded, in a row the camera glides along. I drop the processed images into `astro/`; they're resized, and each frame is sized to its photo's exact shape (recorded at build time), so nothing is cropped or letterboxed. Click one to see it full screen.
- **Drop-in photo grid.** I drop photos straight off my camera into `instagram/`. They get resized to small WebP files (a 45 MB PNG becomes about 300 KB), stripped of camera metadata, and turned into a grid.
- **A phone layout.** Under 760px the camera turns off, and the page becomes a normal scroll with a swipeable rail of projects.
- **[`/work`](https://ravgo.dev/work)**: an unlisted briefing page I share during interviews, with the plots, clips and data behind each project. Every folder has its own link (`/work#monte-carlo`), and number keys jump between them while I'm sharing my screen.

![A row of astrophotographs: the Elephant's Trunk and the Crescent & Butterfly nebulae](docs/night-sky.webp)

![The /work page: an index on the left, project folders with media and stats on the right](docs/work.png)

## Stack

Vanilla JavaScript and CSS, built with [Vite](https://vite.dev), with [Lenis](https://lenis.darkroom.engineering) for smooth scrolling. No framework. The camera, layout and animation are about 400 lines in `src/main.js`.

## Running it

```bash
npm install
npm run dev       # resizes photos, then starts the dev server
npm run build     # refreshes sites, GitHub and photos, then builds to dist/
```

The data scripts also run on their own: `npm run sites`, `npm run github`, `npm run photos`. If one can't reach the network, it keeps the last snapshot, so a build never breaks because crt.sh or GitHub is having a bad day.

### The resume

[`/resume`](https://ravgo.dev/resume) shows my resume as a sheet of paper, with a PDF download. The source is the HTML resume I already keep and edit outside this repo (its path is `RESUME_SRC` in `.env.local`). `npm run resume` copies it into `public/doc/` and prints the PDF with headless Chrome. The repo and site are public, so the phone number is taken out of both copies. Clicking the sheet opens the PDF.

### Staying fresh

The site is hosted on Cloudflare, which rebuilds on every push to this repo. A GitHub Action ([`refresh.yml`](.github/workflows/refresh.yml)) runs the data scripts once a day. If a repo, live site or post actually changed, it commits the new snapshot, and that push sets off the rebuild. A quiet day means no commit and no rebuild. You can also run it by hand from the Actions tab.

Optional environment variables:

| Variable | What it's for |
| --- | --- |
| `GITHUB_TOKEN` | Raises the GitHub API limit during the snapshot (5,000 requests per hour instead of 60) |
| `IG_TOKEN` | Pulls the latest posts from Instagram's API instead of using the dropped-in photos. Keep it in `.env.local` (git-ignored); it never reaches the browser |

## Making it yours

Everything personal is in **`src/data.js`**:

- `me`, `socials`: name, intro line, and the links in the Elsewhere folder.
- `firstSites`, `siteNotes`, `hiddenSites`, `extraSites`: order and tidy up the auto-found site list.
- `astroNotes`: captions (and order) for the photos in `astro/`. Without one, the file name is the caption: `01 Orion Nebula - M42.jpg` reads "Orion Nebula | M42".
- `showTopic`, `hidden`, `pinned`, `projects`: choose which repos show and in what order, and override titles, blurbs or images. Tag a repo with the `portfolio` topic and only tagged repos are shown.

The `/work` page reads from **`src/work.js`**. Each entry takes images, short videos or a YouTube ID.

## Layout

```
index.html, work/index.html   the two pages
src/main.js                   camera, world layout, project viewer
src/github.js                 merges the GitHub snapshot with data.js overrides
src/work-page.js, work.css    the /work page
src/data.js, src/work.js      content
scripts/                      build-time data: sites, github, photos, instagram
astro/, instagram/            drop photos here (originals stay local, resized copies are committed)
```
