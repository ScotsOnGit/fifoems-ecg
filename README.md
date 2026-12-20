# FIFOEMS ECG learning site

The static source for [ecg.fifoems.app](https://ecg.fifoems.app), an educational site for learning ECG interpretation. It is a separate project from the FIFOEMS mobile guidelines app and its `fifoemscontent` repository.

## Local preview

The site has no build step. From this directory, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Project structure

- `index.html`, `learn/`, `rhythms/`, `twelve/`, `practice/`, `quiz/`, `reference/`, `sources/` and `search/` contain the site pages.
- `assets/` contains the shared styles, scripts and graphics.
- `content/` contains the search index used by the static search page.
- `generate-rhythm-pages.py` and `generate-twelve-pages.py` generate the library pages from the ECG model and page definitions.

The ECG content is educational and is not a clinical decision tool. Clinical content has not been independently reviewed. Feedback and corrections can be reported through the public GitHub issue tracker linked from the site footer.
