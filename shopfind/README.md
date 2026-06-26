# ShopFind 🛍️

A small app that helps you **find items on online stores**, the way you'd run a
normal Google search. Type what you want, hit Enter, and ShopFind searches
multiple product catalogs at once — then ranks, sorts, and filters the results
into one clean list. It also gives you one-click "search this on a real store"
links (Amazon, eBay, Walmart, Etsy, AliExpress, Google Shopping).

## Features

- **Google-style search box** that recenters into a results view after you search.
- **Multi-store search** across free, public product catalogs, merged into one grid.
- **Sort** by relevance, price (low→high / high→low), or rating.
- **Filter** by store and by maximum price.
- **Real-store quick links** so every query leads somewhere you can actually buy.
- **Shareable URLs** — the search query lives in `?q=`, so links and back/forward work.
- **Works offline** — a bundled local catalog always returns results, so the app
  never comes up empty even with no internet or when the live APIs are blocked.
- **Zero build, zero API keys, zero dependencies.** Just static HTML/CSS/JS.

## Run it

It's a static site — no install step.

```bash
cd shopfind
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just open `shopfind/index.html` directly in a browser. (Using a local server
is recommended so the browser sends normal `https` requests to the catalog APIs.)

## How it works

ShopFind searches a bundled local catalog plus two free, key-less product APIs,
normalizing every response into one common shape:

| Store label    | Source                                   |
|----------------|------------------------------------------|
| ShopFind Picks | bundled in `data.js` (always available)  |
| MainStreet     | `dummyjson.com/products/search`          |
| Bazaar         | `api.escuelajs.co` (Platzi Fake Store)   |

The local catalog is searched instantly so results always appear; the two API
calls run in parallel (`Promise.allSettled`) and augment them when online, so one
slow or failing catalog never blocks the others. Results are de-duplicated,
scored for relevance (with keyword/synonym matching — "shoes" finds sneakers),
and rendered as cards. Filtering and sorting happen client-side, so they're
instant and never trigger a refetch.

> These are **demo catalogs**, so prices and items are illustrative. To shop for
> real, use the real-store links shown above the results.

## Project layout

```
shopfind/
├── index.html   # markup + search UI
├── styles.css   # styling (light theme, responsive grid)
├── data.js      # bundled local catalog ("ShopFind Picks")
├── app.js       # search, fetch/merge, ranking, rendering
└── README.md
```

## Extending it

- **Add a store:** push a new entry into `CATALOGS` in `app.js` with a `url(q)`
  builder and a `parse(data)` that maps the response to the common product shape.
- **Add a real-store link:** add an entry to `REAL_STORES`.
- **Swap in a real API:** replace a catalog's `url`/`parse` with a keyed endpoint
  (e.g. an Amazon/eBay partner API) behind your own small proxy.
