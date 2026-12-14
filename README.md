# Yesterdial

**Tune in to yesterday.**

Yesterdial is a 1940s console radio, in a living room, that tunes into old-time radio stations streamed
straight from the [Internet Archive](https://archive.org/details/oldtimeradio). Live at **https://yesterdial.com** (the old https://pikemalltech.github.io/oldtime-radio/ address redirects there).

**Just double-click `docs/index.html`** (or serve `docs/` with any static server).

## Using it

* **First visit**: a short guided tour highlights the real controls (Power, dial and tuning knob, Program Guide, control bar) and ends with a "Switch on the radio" button. It is shown once per browser. The ❓ Help button (or `H`) replays it; add `?tour=1` to the address to force it or `?tour=0` to suppress it.
* **Power knob**: switch on (the tubes take a moment to warm up). Browsers need a click before they will play sound.
* **Tuning**: drag the big knob, scroll over the radio, press ← → (Shift for bigger steps), or click a station name on the dial.
  Hover over (or keyboard-focus) a station name on the dial for a tip with its full name, a description, and what is on the air there right now.
  Between stations you hear static and a heterodyne whistle; the green "magic eye" narrows as you lock on.
* **About** (top-right corner): who made the shows possible, with thanks to the Internet Archive, the Old Time Radio Researchers and LibriVox, and a **Donate to the Internet Archive** button. The same donation link is in the corner, in the Program Guide footer and on the last step of the tour.
* **Program Guide** (the magazine on the sideboard, or press `G`): *Special Broadcasts* coming up, plus what is on now / next / later on every station. Each station lists a description, the shows it carries and the years covered (worked out from its lineup, so it stays accurate).
* **Share** (🔗): copies a link such as `index.html#crime` that opens with the dial set to that station (the visitor
  still has to click Power, because browsers block autoplay). Station ids: `mystery shadow sherlock scifi crime spies adventure western comedy sitcom variety playhouse history chills bedtime`.
  The address bar updates as you tune, so you can also just copy it. Links only work for other people once the site is hosted.
* **Sleep timer** (🌙, or `S`): cycles 15 → 30 → 45 → 60 → 90 min → off. Volume fades over the last 45 seconds, then the radio switches off.
* **Lean in** (🔍, or `Z`): zooms right up to the dial and knobs so the station names are as large as the screen allows; click again (or `Z`) to step back. Your choice is remembered.
* Keys: `Space` power · `↑ ↓` or `[ ]` next/previous station · `+ -` volume · `S` sleep · `Z` lean in · `G` guide · `H` help tour · `Esc` close the guide.

## Seasonal decor

The room redecorates itself from the date on the listener's clock (checked every few minutes, so it changes at midnight too). Each theme
changes the wall colour, curtains, rug, armchairs and lampshade, the night scene outside the window, the strings of lights / bunting /
garland along the top of the wall, and the props on the sideboard.

| Theme | When | Outside the window | Props |
|---|---|---|---|
| Winter | Dec–Feb | snowfall, pine tree | cocoa mug, candle, icy fairy lights |
| Valentine's | Feb 7–15 | rising hearts | roses, heart box of chocolates, heart bunting, pink lights |
| Spring | Mar–May | blossom tree, drifting petals | tulips, potted plant, flower garland |
| Summer | Jun–Aug | sunset, fireflies | sunflowers, potted plant, patio lights |
| Fourth of July | Jun 28–Jul 5 | fireworks | flag, red-white-and-blue bunting |
| Autumn | Sep–Nov | harvest moon, falling leaves | pumpkins, candle, leaf garland and wreath |
| Halloween | Oct 18–Nov 1, and every Friday the 13th | bats, haunted hill | jack-o'-lantern, cobwebs, spider, bunting |
| Thanksgiving | 10 days before the 4th Thursday of November | autumn scene | pumpkins, candle, garland and wreath |
| Christmas | Dec 10–Jan 1 | snow, lit houses | tree, presents, wreath, garland, coloured lights |

Preview any theme by adding `?theme=` to the address, e.g. `index.html?theme=halloween` (themes: spring summer autumn winter valentines july4 halloween thanksgiving christmas).
Seasons follow the northern hemisphere and US holidays. Edit `pick()` in `docs/seasons.js` to change the dates; the palettes and props are in `docs/seasons.css`.

## Stations (15)

Mystery Theater 600 · **The Shadow Knows 671** · Baker Street Radio 741 · Rocket Radio 812 · Crime Beat 882 · Spies & Lawmen 953 · Adventure Hour 1024 ·
Western Trail 1094 · Laugh Parade 1165 · Sitcom Row 1235 · Showtime Variety 1306 · Radio Playhouse 1377 · The Home Front 1447 · Chiller Hour 1518 · Bedtime Stories 1588

* **The Shadow Knows**: the whole run of *The Shadow* (200 episodes, 1937–54).
* **Mystery Theater**: *Suspense*, *Inner Sanctum Mysteries*, *The Whistler*, *The Mysterious Traveler* and *CBS Radio Mystery Theater* (1974–82).
* **Crime Beat** adds *Night Beat* and *The Saint* (the Vincent Price series) to Dragnet, Johnny Dollar, Philip Marlowe, Sam Spade and Richard Diamond.
* **Western Trail** adds *Have Gun, Will Travel*; **Laugh Parade** adds *The Bob Hope Show*.
* **Adventure Hour** adds *Escape* and *The Adventures of Superman* (a few consecutive serial chapters, in order, starting at the beginning of a story).
* **Rocket Radio** adds *Mindwebs* and a pool of **Ray Bradbury** radio adaptations (*Suspense*, *Dimension X*, *X Minus One*, BBC's *Tales of the Bizarre*, NPR's *Bradbury 13* and more).
* **Chiller Hour** adds *Inner Sanctum*, *Suspense*, *Nightfall* (CBC) and *The Price of Fear* (BBC) to *Escape*, *Quiet, Please*, *Lights Out* and more.
* **Baker Street Radio** shuffles the Basil Rathbone/Nigel Bruce, Tom Conway and John Stanley radio dramas, and weaves in
  *The Hound of the Baskervilles* (a LibriVox reading) as a serial: one chapter at a time, in order, between the dramas.
* **Bedtime Stories** plays fairy tales and fables at random (Grimm, Andersen, English fairy tales, Aesop, *Just So Stories*, Beatrix Potter)
  and reads *Winnie-the-Pooh*, *The Wind in the Willows* and *Alice in Wonderland* a chapter at a time, in order. Set the sleep timer.
  Book chapters show "(LibriVox)" instead of a year; LibriVox recordings are public domain, read by volunteers.

## How the "live radio" works

`docs/channels.json` (and `channels.js`, the same data as a script so the page works from `file://`) lists the episodes for each
station (item id, file name, duration). Each station is a loop:

```
position = (now − station.epoch) mod loopLength
```

so everyone hears the same programme at the same offset, with no server. Audio is never copied or re-hosted: the browser
streams `archive.org/download/<item>/<file>` directly.

## Scheduled specials

A special takes over one station during a window of the **listener's local time**, then the station drops back into its
normal loop. Being on that station at the switchover is seamless: the show changes right on the dot (and an episode that would run
over the start of a special is cut off, like a real station going to a scheduled broadcast).

| Special | When | Station |
|---|---|---|
| Friday the 13th Fright Night | every Friday the 13th, all day | Chiller Hour |
| Halloween Week of Horrors | Oct 25–31 | Chiller Hour, Mystery Theater |
| Christmas on the Radio | Dec 14–26 | Laugh Parade, Sitcom Row, Radio Playhouse, Mystery Theater, Western Trail |
| Christmas Music Hall · Ghost Stories for Christmas · A Merry Crime Beat · Christmas on the Home Front | Dec 14–26 | Showtime Variety · Chiller Hour · Crime Beat · The Home Front |
| A Sherlock Holmes Christmas | Dec 14–26 | Baker Street Radio |
| Christmas Bedtime Stories (*’Twas the Night Before Christmas*, *A Christmas Carol*, short Christmas stories) | Dec 14–26 | Bedtime Stories |
| *The Cinnamon Bear* (1937), the whole 26-chapter serial in order, 2–3 chapters a night | Dec 14–25, 6 pm | Bedtime Stories |
| Christmas Eve Radio Theater (*A Christmas Carol* with Welles and Barrymore, *It’s a Wonderful Life*, *Miracle on 34th Street*…) | Dec 24–25 | Radio Playhouse |
| The Shadow’s Christmas Eve | Dec 24, 8 pm | The Shadow Knows |
| The Year in Review | Dec 27–Jan 1 | The Home Front |
| New Year’s Eve Dance Party · New Year’s on the Radio · New Year’s Eve Mysteries | Dec 31–Jan 1 | Showtime Variety · Laugh Parade, Sitcom Row · Mystery Theater |
| The Shadow: *The Man Who Murdered Time* | Dec 31, 11 pm | The Shadow Knows |
| Fourth of July Celebration | Jul 1–4 | The Home Front |
| Veterans Day Salute | Nov 9–11 | The Home Front |
| Baker Street Book Club: *The Hound of the Baskervilles*, a complete reading from chapter 1 | Fridays 8 pm–2 am | Baker Street Radio |
| CBS Radio Mystery Theater: the Creaking Door Hour (every night at eleven) | nightly 11 pm–midnight | Mystery Theater |
| Friday the 13th: The Shadow Knows; The Shadow’s Halloween | Fri 13th all day; Oct 25–31 | The Shadow Knows |
| Ray Bradbury Birthday Week | Aug 19–25 (he was born Aug 22, 1920) | Rocket Radio |
| Sunday Night Suspense | Sundays 8–11 pm | Mystery Theater |
| Sunday Night with Jack Benny | Sundays 7–9 pm | Laugh Parade |
| Saturday Night Roundup (Gunsmoke) | Saturdays 7–10 pm | Western Trail |
| Saturday Morning Serials | Saturdays 9 am–noon | Adventure Hour |

Themed ones (holidays, Halloween) pick episodes whose titles match a keyword filter; the Christmas and New Year specials also hand-pick
recordings from the Internet Archive's *500 OTR Christmas Shows* and *Christmas Mysteries* collections. A range can wrap the year
(`from: '12-31', to: '01-01'`), take a nightly slot (`daily: { from: '18:00', to: '19:00' }`), play once (`once: true`) or be a
serial spread over its nights in order (`serial: true`).

**Holiday Radio Guide.** `docs/holiday/` is a printable magazine-style guide (served at `/holiday/`) with nightly listings from `listings.json`. Regenerate the listings with `node scripts/build-holiday-guide.cjs http://localhost:8099/` while `docs/` is being served locally, then re-save the PDF from `/holiday/?print`.

**The midnight moment.** At midnight on New Year's Eve (each listener's own clock) `docs/newyear.js` dims every station for a
ten-second countdown, three bells and a music-box *Auld Lang Syne* (synthesized, no recording), then brings the programme back.
With the radio off it is visual only. Try it any time with `?midnight=test` on the address.

## Editing stations and specials

Everything is configured at the top of `scripts/build-channels.mjs`:

* `SHOWS`: archive.org item id → display name. `OPTS`: per-item options (duration limits, `ordered` for books and serials, chapter `titles`, `take`).
* `CHANNELS`: station id, name, dial position (`kc`, keep ~75 apart), optional `count`, and which shows it carries (an array inside `sources` merges several items into one pool).
* `SPECIALS`: id, title, station, rule (`weekly`, `range` or `friday13`), optional `filter` regex, episode `count`, sources.

```bash
npm run build:data
# behind a proxy:  NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/path/to/ca.pem npm run build:data
```

The script fetches each item's file list, drops fragments and serialized chapters (<14 min), de-duplicates, cleans titles,
shuffles with a fixed seed and interleaves the shows so each station alternates like a real lineup. Re-running it changes
every loop, which re-syncs everyone.

## Finding more content

See the notes in the project chat; in short: the Old Time Radio Researchers "Singles" items on archive.org (237 series,
the source of most of this), other Internet Archive collections (Command Performance / G.I. Jive, big-band transcriptions,
the Great 78 Project, LibriVox), Library of Congress, and the Radio Gold Index as a reference for descriptions and air dates.
Always check each item's license.

## Notes

* Many OTRR files are licensed **CC BY-NC-ND**. The site only links and streams (no copies or edits), but keep it
  non-commercial and keep the per-programme "source" links. Check any series you add.
* Fonts (Limelight, Old Standard TT, Special Elite) load from Google Fonts and degrade gracefully to serif.

## Using your own domain (set up for yesterdial.com)

This is already done for yesterdial.com (Namecheap DNS pointing at GitHub Pages, custom domain set in Settings → Pages, `docs/CNAME` committed). The steps are kept here for reference or for a different domain.

1. **Register the domain.** Don't change anything in the repo yet: adding a `CNAME` before the domain exists makes GitHub redirect the working
   `github.io` address to a domain that doesn't resolve, so the site goes dark.
2. **Add DNS records** at your registrar:
   * four `A` records on the apex (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   * (optional) four `AAAA` records on `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   * one `CNAME` record: host `www`, value `pikemalltech.github.io`
3. **Switch the site over:** `node scripts/use-domain.mjs yesterdial.com`, then commit and push. This writes `docs/CNAME` and updates the canonical,
   Open Graph and Twitter URLs in `docs/index.html`. (`node scripts/use-domain.mjs --github` undoes it.)
4. In the repository's **Settings → Pages**, confirm the custom domain is `yesterdial.com`, wait for the DNS check to pass, then tick **Enforce HTTPS**.

## Publishing (GitHub Pages)

The site is static; `docs/` is the whole thing. In the repository's Settings → Pages, set *Deploy from a branch*, branch `main`, folder `/docs`.
Any push to `main` then republishes it. Opening `docs/index.html` straight from disk also works.

## Live listener counts and visit stats (optional)

`stats-worker/` is a small Cloudflare Worker that counts how many people are tuned in to each station right now (shown in the Program Guide, the dial tips,
the control bar and a corner chip) and keeps simple anonymous visit stats on a private dashboard. It is switched off until `docs/stats-config.js` has a URL.
See `stats-worker/README.md` for what it stores (no cookies, no personal data) and how to deploy it.

## Stereo Reel (prototype)

`docs/stereo/` is a one-reel virtual stereoscope (live at `/stereo/`, not yet linked from the radio). Seven stereograph cards of the American West from the
Library of Congress, each split into left/right photos, aligned for height and convergence, and viewable as wiggle, red/cyan, headset (side-by-side) or cross-eye.
Scenes live in `docs/stereo/reels.json` (mirrored in `reels.js`), images in `docs/stereo/img/`. All cards are listed by the Library as "No known restrictions on publication."

## A note on rights

The older shows (1930s–50s) are mostly public domain or shared under Creative Commons. Some later ones on the dial are almost
certainly still under copyright even where the uploader marked them otherwise: *CBS Radio Mystery Theater* (1974–82), *Mindwebs*, *Nightfall*,
*The Price of Fear*, and the BBC and NPR Bradbury programmes. This site hosts none of the audio; it streams from the Internet Archive's copies, which
the Archive can remove at any time (the build skips anything that has gone). Remove a show from `SHOWS` / `CHANNELS` in `scripts/build-channels.mjs` and re-run `npm run build:data` to drop it.

## License

The code in this repository is released under the [MIT License](LICENSE).

The radio programmes and readings are **not** part of this repository and are not covered by that license. They are streamed
directly from the Internet Archive and remain under their own terms (many Old Time Radio Researchers files are CC BY-NC-ND,
LibriVox recordings are public domain). Keep the site non-commercial and keep the per-programme "source" links.
