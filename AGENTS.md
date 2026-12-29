# Agent instructions

The website of the WordPress theme Plastc: a home page and the documentation, as static pages. The layout, components, search and commands come from the package [documentation-site](https://github.com/thomasguillot/documentation-site), which is built with Astro and Fumadocs. Its README describes what a page in Markdown can use, and `npx site` lists every command.

## Run it

```sh
npm install
npm run draft    # builds, checks and serves the draft on http://localhost:4405
```

A draft lands in `dist-draft/` and has a page with every component at `/draft/components/`. What gets published is `dist/`, which only `npm run build` writes. For work on a page, `npx site dev` reloads it after every change.

## Where things live

| Path | What it holds |
| --- | --- |
| `site.config.mjs` | The facts about the site: address, sidebar, sources, texts for search engines |
| `family.json` | The sites that this one knows, and which are out. The same file in each of them |
| `look.mjs` | The design: tokens that point to values of the theme |
| `mark.svg`, `mark-dark.svg` | The mark in the header, for the Light and for the Dark style. `look.css` says which one shows |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | The browser tab and the home screen. All five come from the site of the Plastc library, `site/public/` in its repository. `favicon.svg` keeps only the light cap, because the dark one cannot be seen on a dark tab |
| `src/pages/index.astro` | The home page |
| `images/` | The pictures of the documentation, and the social image |
| `mark.svg` | The mark in the header, and the icon |
| `social.mjs` | What the social image shows |
| `scripts/generate.mjs` | Reads the theme and writes its facts and the design |
| `scripts/pictures.mjs` | Takes the pictures |
| `generated/` | Written by the commands. Never edit it by hand |
| `sources/` | The products, fetched from GitHub. Not in Git |

## Refresh it after a release of Plastc

The scripts read the theme from `sources/`, at the version in `ref` in `site.config.mjs`. Set it to the tag of the new release, then run these in this order:

| Command | What it does | Time |
| --- | --- | --- |
| `npm run sources` | Fetches the products from GitHub | 1 minute |
| `npm run generate` | Facts and design, into `generated/` | seconds |
| `npm run docs` | The pages of the documentation, and what the search reads | seconds |
| `npm run parts` | The live parts at the top of the home page and the pictures of the patterns. Then run `npm run generate` again | 1 minute |
| `npm run pictures` | Every picture. Takes the start of a name or two: `npm run pictures -- shop- logo-1` | 10 minutes |
| `npm run social` | The social image, from the home page of the last draft | seconds |

In full: `npm run sources`, `npm run generate`, `npm run parts`, `npm run generate`, `npm run docs`, `npm run pictures`, `npm run social`.

- WordPress runs in throwaway sites that the scripts start and delete. They share a port, so run one at a time. The scripts that take pictures need a browser once: `npx playwright-core install chromium`.
- A script checks what it needs before it changes anything, and replaces its old output only when the new one is complete.
- `generated/data/made-from.json` holds the commit that each part was made from. The build fails when a product has moved on.
- The build also makes `llms.txt`, `llms-full.txt` and a Markdown version of every page. Never edit them. The versions come from the product through `npm run generate`, the tagline is in `family.json`, and what else the product needs (`alone`), the license and the sidebar are in `site.config.mjs`. After a change to any of these, read `dist/llms.txt` before you publish: its first lines have to be true, and every page has to be in the right group. The files go live only when the site is published, so publish it after every release.
- When a control in the editor gets another name, `npm run pictures` says which picture it could not take. It does not notice an ugly crop, so look at every new picture.

## Check it

| Command | What it checks |
| --- | --- |
| `npm run build` | Fails on a dead link, a missing picture, or a page that is in no menu. Its last line has to say 0 problems |
| `npm run audit` | Every page at four widths: accessibility, contrast, broken pictures, printing, and no JavaScript. Run `npm run draft` first |
| `npm run types` | The TypeScript |
| `npx site compare old new` | What differs for a visitor between two builds, with pictures. In a pull request, CI does this |
| `npm run family` | Whether the sites next to this folder have the same `family.json`. `npx site family copy` copies those of this one to the others |

Then look at the site at 390 and 1440 pixels.

## Publish it

The owner decides when. The site goes out when Plastc is released and public, with its `docs/` on `main`: "Improve this page" leads there. First set `out` to true in `family.json`, which lets search engines in. Once the site is published, run `npx site family copy`: it gives the file to the other sites, which link to this one after their next update. Do not do that earlier, or their links lead nowhere.

Spacefast is the host. `sf` is its command line tool: `npx spacefast`, signed in to the account of the owner.

1. Run `npm run build`, then `npm run ready`. Both have to say 0 problems. `ready` requests every address outside the site, and refuses a build that failed or is older than the source.
2. Publish the folder:

   ```sh
   cd dist
   sf publish . --prebuilt --team thomasguillot --slug plastc-wp --name "Plastc" --access private --spa false --message "First version of the site" --no-open --wait --yes
   ```

3. The first time, before the Space is public, turn off everything that Spacefast adds to the pages. The footer says that the site does not track, and Stats sets cookies. Call `updateSpace` of the Spacefast API, or the tool of that name in its MCP server, with the id of the Space:

   ```json
   { "spaceId": "…", "body": { "config": { "spaceBar": "off", "superpowers": { "enabled": false, "disable_all_injection": true } } } }
   ```

   Turning off single tags is not enough.
4. The first time, make the Space public and let search engines in:

   ```sh
   sf access set --space plastc-wp --level public --role viewer --indexing
   ```

5. Run `npm run live`. It fails on a cookie, a request to another server, a script of the host, missing security headers, a page that does not open, or a site that search engines are told to skip.
6. Signed out, in a window of 390 pixels and in one of 1440, open the home page and a search, try a style, and press "Try it in WordPress Playground": WordPress has to open with the demo content and its shop. Press the download button.

For an update, name the Space in place of the team, slug, name and access: `sf publish . --prebuilt --space plastc-wp --spa false --message "What changed" --no-open --wait --yes`. Steps 3 and 4 are done then.

When a page of the published site gets another address, add the old one to `moved` in `site.config.mjs`, which redirects it.

## Update the package

```sh
npm run update
```

It takes the newest version of documentation-site and compares the site before and after. Dependabot opens the same update as a pull request, where CI makes the comparison.

A change to a component, the layout or a check belongs in that package, because other sites use it too. To try one here before it has a version, run `npm install ../documentation-site`, and do not commit that.

## Rules

- State no fact about Plastc by hand if `scripts/generate.mjs` can read it.
- The home page is for visitors who do not know Plastc, and it is about Plastc only. It says that it is free and open source. It does not say who makes it. Keep names out of titles, descriptions, social images and the search.
- To change the look, change `look.mjs`, which names values of the theme, so the site follows the theme. Text has a contrast of WCAG AA. The audit measures it.
- Every page reads without JavaScript.
- No tracking, no cookies, no pop-ups. The footer says so.
- Write in US English, in short, plain sentences. No hype, no em dashes, no invented numbers, no testimonials.
- The demo is not on the site. "Try it in WordPress Playground" opens it in WordPress Playground, from `blueprint.json` on the main branch of the theme, with the shop, so it needs no work after a release. `demos` in `site.config.mjs` names it.
- What the home page shows of the theme is `parts` in `site.config.mjs`: patterns, with a selector for the live parts. They live in a shadow root, so their styles and those of the page do not touch, and they take the values of the page.
- A visitor can try the styles of the theme on the whole site, until the tab closes.
- The site in every picture is called Plastc. Take every window 1280 by 900 pixels at density 2, a phone 390 by 844 at 2, and the header in the editor 1440 wide.
- Every company, person and shop is made up. Never name or hint at a real one.
- The site has no About page, because it has no approved words for one.
