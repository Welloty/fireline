# game-site

The website for the game Fireline was created primarily using AI. The project is distributed under the GPL-3.0 license.

## News publishing

News are stored in `news/data/list.json`. After adding, editing, unpublishing, or removing an item, run `node news/generate-articles.mjs` before publishing. This generates article pages under `news/articles/` with article-specific social preview metadata.