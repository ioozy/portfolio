# Rita Chen (陳竹筠)

My data work so far is in real estate: cleaning sales records, geocoding them and running regressions. I am a co-author of a 2025 journal paper on the Taipei Dome and nearby home prices. I study land economics at National Chengchi University (graduating July 2027) and have completed the Interdisciplinary AI Micro-Program. Available full-time from September 2027.

This repository is the source of my portfolio site, in English and Chinese.

[Site](https://ritachen.vercel.app/en/) · [中文](https://ritachen.vercel.app/) · [How I built this site](https://ritachen.vercel.app/en/build-log/) · [LinkedIn](https://www.linkedin.com/in/rita-chen-22774725b/)

## Work with data

Team projects are marked as team work, with my own part stated.

| Work | What I did |
|---|---|
| [The Taipei Dome and nearby housing prices](https://ritachen.vercel.app/en/work/taipei-dome/) | Team project; co-author of the paper in 土地問題研究季刊 (no. 96, Dec 2025). The study uses 180 home sales near the Dome from Taiwan's actual-price registration, the government record of closed sales. My part: cleaning the records, geocoding them and computing distances to the Dome, and the regression (a hedonic model, in Excel). Against the post-restart period, prices were about a tenth lower during the construction halt and the planning period; this is an association, and the gaps are not separated from market-wide trends. |
| [KPMG real estate advisory internship](https://ritachen.vercel.app/en/work/kpmg-advisory/) | Jul 2025–Jun 2026; client names withheld. Helped full-time colleagues review valuation reports: recalculated figures and formulas, and checked property data. Updated and cleaned the database of major property transactions from public filings every month. |
| [104 Job Bank high school account management](https://ritachen.vercel.app/en/work/teen-audience-104/) | Team project. As Campus Ambassador, then Ambassador Lead, I logged Instagram insights in Excel for weekly and monthly reviews. During my ambassador year (Jan 2023–Jan 2024), the team's account grew from about 20K to 32K followers. |

The Dome map in this repo uses only the date, period, distance and bearing of each sale. No addresses, prices or floor areas are stored here.

Also on the site: a course team project on land-use control in Chiayi, two exhibitions at Canada TAIWANfest (I was sole curator of one), and leading the events team for NCCU Music Festival 2025 with another lead.

![Home page](public/og/en/home.png)

## Built with AI tools

The code for this site was written by AI tools, Claude Code and Codex. I decide the content and the layout, and a change goes live only after I have looked at it.

- **Process.** For a new layout, the AI first makes two or three versions. I pick one and point out what to change, the AI implements it, the automated checks run, and I review the result before it is merged.
- **Checks.** Dates and numbers that have not been verified are flagged in the source, and the production build will not publish until I confirm them. More than 380 automated tests also cover content rules, colour contrast, fonts and layout.
- **Review.** Before I see a larger change, separate AI reviewers check it for engineering, design, copy and content. Small fixes get fewer checks.
- **Decision log.** Every design decision is recorded with the reason, who proposed it and the date: more than 350 entries in [`docs/decisions.md`](docs/decisions.md) (in Chinese).
- **Avoiding the generic AI look.** A research note in the repo lists 37 traits that designers link to AI-generated sites, and the layout is checked against it.

## Technical notes

- Static site built with [Astro](https://astro.build), deployed on Vercel. No client-side framework; each page ships at most 8 KB of JavaScript (gzip).
- Each piece of work is one Markdown file, with English and Chinese in the same frontmatter.
- The Chinese font is subset to the characters the site uses, and each page has alternate-language links, structured data and a share image.

## Run locally

Requires Node 22.18 or later.

```bash
npm install
npm run dev      # http://localhost:4321
npm run verify   # types, tests, build and page checks
```

The Chinese source font (`fonts-src/ChironGoRoundTC-wght.ttf`, about 51 MB) is not in the repo. `npm run dev`, `build` and `verify` download it first and check its sha256; if the download fails, they stop. To skip it, set `fonts.cjkSubset` to `false` in `site.config.ts` and Chinese text falls back to the system sans-serif.

## Repository layout

| Path | Contents |
|---|---|
| `src/content/work/` | One file per piece of work |
| `src/content/projects/` | Project pages under a piece of work |
| `src/data/` | Profile, roles, tools, Dome data |
| `src/i18n/ui.ts` | Interface text in English and Chinese |
| `src/styles/tokens.css` | Colours, type sizes, spacing |
| `integrations/` | Chinese font subsetting |
| `scripts/` | Post-build page checks, font report, share images |
| `tests/` | Tests run by `npm test` |
| `docs/` | Spec, decision log, maintenance notes (in Chinese) |

Commands, error codes, the résumé request form, fonts and photos are covered in [`docs/handbook.md`](docs/handbook.md) (in Chinese).

## License

The text, photos and my own drawings on the site are copyright Rita Chen; please ask before reusing them. Copyright in the Dome paper belongs to the journal; the site shows only the citation, a summary in my own words and figures I redrew. The code currently has no open-source license. Fonts are under their own licenses in `fonts-src/licenses/`. The raw data, including prices, stays with me and is not in this repo.
