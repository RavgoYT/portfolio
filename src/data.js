// Everything personal lives here. Edit freely; the page rebuilds from it.

export const me = {
  name: 'Rav',
  github: 'RavgoYT',
  tz: 'America/Los_Angeles',
  // a couple of lines, no more
  intro: 'Physics at UW. I build rocket software, photograph the night sky, and make little tools for the web.',
  id: [
    ['Based in', 'Seattle, WA'],
    ['Studying', 'Physics, UW'],
  ],
  photo: '/me.webp', // a file in /public (keep it small: the full-size original is in originals/, git-ignored). Empty shows a placeholder frame.
}

// ── Socials ─────────────────────────────────────────────────────────────────
// Shown in the "Elsewhere" folder, the menu and the end of the page.
// Set `url` to '' to hide one. An entry with `copy` and no url copies on click.
export const socials = [
  // an alias on the domain that forwards to my inbox (the resume's web copy uses it too)
  { k: 'Email', v: 'contact@ravgo.dev', url: 'mailto:contact@ravgo.dev' },
  { k: 'Discord', v: 'ravgo', copy: 'ravgo' },
  { k: 'Instagram', v: '@bridgeboy_rav', url: 'https://www.instagram.com/bridgeboy_rav/' },
  { k: 'LinkedIn', v: 'in/ravnoorg', url: 'https://www.linkedin.com/in/ravnoorg/' },
  { k: 'GitHub', v: 'RavgoYT', url: 'https://github.com/RavgoYT' },
]

// ── Instagram ───────────────────────────────────────────────────────────────
// Just drop photos into the  instagram/  folder (next to package.json). Every
// jpg / png / webp / avif in there becomes the grid, sorted by filename, so
// name them 1.jpg, 2.jpg… to set the order. Six fills it neatly (3 across).
// Each photo links to your profile. Optional: link one to its own post here,
// by filename (on Instagram: share icon → Copy link).
export const instagramLinks = {
  // 'sunset.jpg': 'https://www.instagram.com/p/XXXXXXXX/',
}

// ── Astrophotography ────────────────────────────────────────────────────────
// Drop photos into the  astro/  folder (next to package.json). They're resized
// for the web and shown big, in a row, sorted by file name. The file name is
// the caption: "01 Orion Nebula - M42.jpg" shows as "Orion Nebula | M42" (the
// leading number only sets the order; " - " becomes " | "). Camera names like
// DSC08367.jpg get no caption. To write one anyway, add it here by file name:
// Photos listed here also come first, in this order.
export const astroNotes = {
  "The_Elephant's_Trunk.jpg": "Elephant's Trunk | IC 1396",
  'The_Crescent_and_Butterfly.png': 'Crescent & Butterfly | NGC 6888',
  'v2Collinder_399.jpg': 'Coathanger | Collinder 399',
  'North_and_Pelican.png': 'North America & Pelican | NGC 7000',
  'harvest_moon_super_stack.jpg': 'Harvest Moon | Stacked',
}

// ── Live sites ──────────────────────────────────────────────────────────────
// Found automatically: `npm run sites` (also runs before every build) looks up
// every *.ravgo.dev that has had an HTTPS certificate, keeps the ones that
// still load, and saves them to src/sites.json with each page's <title>.
// Use these to tidy that list up. Keys are the subdomain ('colors', not the URL).
export const firstSites = ['axia'] // shown first, in this order (always checked, even if brand new)
export const siteNotes = {
  axia: 'Graphs worth sharing',
  colors: 'Palette generator',
  compress: 'Image + video compressor',
  duellum: '1v1 square shooter',
  issues: 'Markdown issue forms → Discord',
  mazes: 'Maze generator + solver',
  slate: 'Docs editor',
  space: '3D solar system, to scale',
}
export const hiddenSites = ['bbg', 'quest', 'photos'] // found, but not shown
export const extraSites = [] // anything not on ravgo.dev: { host: 'name.com', url: 'https://name.com/', title: 'What it is' }

// ── Projects ────────────────────────────────────────────────────────────────
// Which repos show up:
//   Add the GitHub topic below to a repo (repo page → ⚙ next to "About" →
//   Topics) and ONLY tagged repos are shown. Until at least one repo has it,
//   every public non-fork repo shows except those in `hidden`.
export const showTopic = 'portfolio'
export const hidden = ['RavgoYT', 'ipas', 'DiscordThemes', 'NitroPerks', 'ColabNotebooks', 'scripts', 'talonsite', 'AnimatedFlowers', 'BioInvasion', 'Canvas', 'ParticleGenerativeFlowers', 'HieraMou']

// Repos to show first, in this order. The rest follow, most recently pushed first.
export const pinned = ['axia', 'gunnarz', 'BulbRemote', 'ColorVisualizer', 'solarsystem', 'Duellum']

// Projects with no public repo, shown alongside the GitHub ones. Same folder,
// written by hand: the facts take the place of GitHub's numbers, and `about`
// (paragraphs) takes the place of the readme. `name` is the link: ravgo.dev/#gunnarz
export const showcase = [
  {
    name: 'gunnarz',
    title: 'Gunnarz.io',
    blurb: 'A multiplayer top-down shooter in the browser. Pick a gun, armor and a color, drop into a lobby of up to 80 players, and earn perks as your score climbs.',
    lang: 'C + TypeScript',
    live: 'https://gunnarz.pages.dev/',
    liveLabel: 'Play it', // the button's text (defaults to "Open site")
    started: '2023',
    updated: '2026-12-19',
    facts: [['Server', 'Plain C'], ['Client', 'TypeScript']],
    tags: ['multiplayer', 'webgl', 'websockets', 'wasm', 'game'],
    images: [
      { src: '/projects/gunnarz/gameplay.webp', caption: 'A lobby mid-fight, with the leaderboard and perk slots' },
      { src: '/projects/gunnarz/perks.webp', caption: 'Picking a perk once your score opens a slot' },
      { src: '/projects/gunnarz/menu.webp', caption: 'The menu: weapon, color and armor' },
      { src: '/projects/gunnarz/dash.webp', caption: 'The dash perk' },
    ],
    about: [
      "The server, written in C, runs the whole game; the browser client is TypeScript and WebGL, and runs the server's own movement code so you move the instant you press a key.",
    ],
  },
]

// Dress a project up. Keys are repo names (case-insensitive).
//   title   display name (defaults to the repo name, with spaces added)
//   blurb   replaces the GitHub description
//   live    "Open site" link (defaults to the repo's homepage field)
//   images  files in /public/projects/<repo>/, as 'path' or { src, caption }
// With no images here, the thumbnail is the first image in the repo's README,
// then the linked site's share image, then GitHub's preview card.
export const projects = {
  axia: {
    blurb: 'A graphing and editing tool for clean, publication-ready plots.',
  },
  hieramou: { title: 'HieraMou' },
}
