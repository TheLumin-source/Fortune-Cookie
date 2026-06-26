'use strict';

/* ------------------------------------------------------------------ *
 * ShopFind — search products across online catalogs, Google-style.
 *
 * It queries free, public, key-less product APIs and merges the
 * results into one ranked list. It also builds "search on a real
 * store" links (Amazon, eBay, etc.) so a query always leads somewhere.
 * ------------------------------------------------------------------ */

// Demo catalogs we can actually search without API keys. Each one is
// normalized into a common product shape by its `parse` function.
const CATALOGS = [
  {
    store: 'MainStreet',
    url: (q) => `https://dummyjson.com/products/search?q=${encodeURIComponent(q)}&limit=24`,
    parse: (data) =>
      (data.products || []).map((p) => ({
        id: `ms-${p.id}`,
        store: 'MainStreet',
        title: p.title,
        description: p.description || '',
        price: Number(p.price) || 0,
        rating: Number(p.rating) || 0,
        image: p.thumbnail || (p.images && p.images[0]) || '',
        link: `https://dummyjson.com/products/${p.id}`,
      })),
  },
  {
    store: 'Bazaar',
    url: (q) => `https://api.escuelajs.co/api/v1/products/?title=${encodeURIComponent(q)}&limit=24`,
    parse: (data) =>
      (Array.isArray(data) ? data : []).map((p) => ({
        id: `bz-${p.id}`,
        store: 'Bazaar',
        title: p.title,
        description: p.description || '',
        price: Number(p.price) || 0,
        rating: 0,
        image: pickImage(p.images),
        link: `https://api.escuelajs.co/api/v1/products/${p.id}`,
      })),
  },
];

// Real stores we link out to for any query.
const REAL_STORES = [
  { name: 'Amazon', emoji: '📦', url: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}` },
  { name: 'eBay', emoji: '🏷️', url: (q) => `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}` },
  { name: 'Walmart', emoji: '🛒', url: (q) => `https://www.walmart.com/search?q=${encodeURIComponent(q)}` },
  { name: 'Etsy', emoji: '🎨', url: (q) => `https://www.etsy.com/search?q=${encodeURIComponent(q)}` },
  { name: 'AliExpress', emoji: '🚢', url: (q) => `https://www.aliexpress.com/wholesale?SearchText=${encodeURIComponent(q)}` },
  { name: 'Google Shopping', emoji: '🔍', url: (q) => `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}` },
];

// The Platzi catalog sometimes returns malformed image arrays like
// ['["https://..."]'] — dig out the first usable URL.
function pickImage(images) {
  if (!Array.isArray(images)) return '';
  for (const raw of images) {
    if (typeof raw !== 'string') continue;
    const match = raw.match(/https?:\/\/[^\s"'\]\\]+/);
    if (match) return match[0];
  }
  return '';
}

// ---- DOM references ----
const el = {
  app: document.getElementById('app'),
  form: document.getElementById('search-form'),
  input: document.getElementById('search-input'),
  clear: document.getElementById('clear-btn'),
  controls: document.getElementById('controls'),
  meta: document.getElementById('results-meta'),
  sort: document.getElementById('sort-select'),
  storeFilter: document.getElementById('store-select'),
  maxPrice: document.getElementById('max-price'),
  storelinks: document.getElementById('storelinks'),
  status: document.getElementById('status'),
  results: document.getElementById('results'),
};

// Holds the raw (unfiltered) results for the current query so that
// changing sort/filters never needs a refetch.
let lastResults = [];
let lastQuery = '';
let requestToken = 0; // guards against out-of-order async responses

// ---- Search flow ----
async function search(query) {
  const q = query.trim();
  if (!q) return;

  lastQuery = q;
  el.input.value = q;
  toggleClear();
  el.app.classList.remove('app--home');
  el.app.classList.add('app--results');
  document.title = `${q} — ShopFind`;
  updateUrl(q);

  renderStoreLinks(q);
  el.storelinks.hidden = false;
  el.results.innerHTML = '';
  el.controls.hidden = true;
  setStatus(`<span class="status__spinner"></span>Searching online stores for “${escapeHtml(q)}”…`);

  // The bundled catalog is always available — it guarantees results
  // even with no network or when the live APIs are blocked.
  const items = searchLocal(q);

  const token = ++requestToken;
  const settled = await Promise.allSettled(
    CATALOGS.map((c) => fetchCatalog(c, q))
  );
  if (token !== requestToken) return; // a newer search superseded this one

  let failures = 0;
  for (const r of settled) {
    if (r.status === 'fulfilled') items.push(...r.value);
    else failures += 1;
  }

  lastResults = dedupe(items);

  if (lastResults.length === 0) {
    el.controls.hidden = true;
    setStatus('');
    el.results.innerHTML = emptyState(q, failures === CATALOGS.length);
    return;
  }

  setStatus('');
  populateStoreFilter(lastResults);
  el.controls.hidden = false;
  render();
}

async function fetchCatalog(catalog, q) {
  const res = await fetch(catalog.url(q), { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${catalog.store} responded ${res.status}`);
  const data = await res.json();
  return catalog.parse(data).filter((p) => p.title && p.price >= 0);
}

// Search the bundled catalog (from data.js) by matching query terms
// against each product's title and description.
function searchLocal(q) {
  const picks = typeof SHOPFIND_PICKS !== 'undefined' ? SHOPFIND_PICKS : [];
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  return picks.filter((p) => {
    const haystack = `${p.title} ${p.description} ${p.keywords || ''}`.toLowerCase();
    return terms.some((t) => haystack.includes(t));
  });
}

// Collapse near-identical titles from the same store.
function dedupe(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = `${item.store}|${item.title.toLowerCase().trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

// ---- Rendering ----
function render() {
  let items = lastResults.slice();

  const storeVal = el.storeFilter.value;
  if (storeVal !== 'all') items = items.filter((p) => p.store === storeVal);

  const max = parseFloat(el.maxPrice.value);
  if (!Number.isNaN(max)) items = items.filter((p) => p.price <= max);

  items.sort(sorters[el.sort.value] || sorters.relevance);

  el.meta.innerHTML = `<strong>${items.length}</strong> item${items.length === 1 ? '' : 's'} for “${escapeHtml(lastQuery)}”`;

  if (items.length === 0) {
    el.results.innerHTML = `<div class="empty"><div class="empty__emoji">🧐</div><p>No items match these filters. Try widening your price range.</p></div>`;
    return;
  }

  el.results.innerHTML = items.map(card).join('');
}

const sorters = {
  relevance: (a, b) => relevanceScore(b) - relevanceScore(a),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  'rating-desc': (a, b) => b.rating - a.rating,
};

// Relevance favors title matches on the query terms, then rating.
function relevanceScore(item) {
  const terms = lastQuery.toLowerCase().split(/\s+/).filter(Boolean);
  const title = item.title.toLowerCase();
  let score = 0;
  for (const t of terms) {
    if (title.includes(t)) score += 10;
  }
  if (title.startsWith(terms[0] || '')) score += 5;
  return score + item.rating;
}

function card(item) {
  const img = item.image
    ? `<img src="${escapeAttr(item.image)}" alt="${escapeAttr(item.title)}" loading="lazy" onerror="this.style.display='none'" />`
    : '<span style="font-size:2rem">🛍️</span>';
  const rating = item.rating
    ? `<span class="card__rating"><span class="star">★</span> ${item.rating.toFixed(1)}</span>`
    : '<span class="card__rating"></span>';
  const desc = item.description
    ? `<p class="card__desc">${escapeHtml(item.description)}</p>`
    : '';
  return `
    <a class="card" href="${escapeAttr(item.link)}" target="_blank" rel="noopener noreferrer">
      <div class="card__media">${img}</div>
      <div class="card__body">
        <span class="card__store">${escapeHtml(item.store)}</span>
        <h3 class="card__title">${escapeHtml(item.title)}</h3>
        ${desc}
        <div class="card__footer">
          <span class="card__price">$${item.price.toFixed(2)}</span>
          ${rating}
        </div>
      </div>
    </a>`;
}

function renderStoreLinks(q) {
  const links = REAL_STORES.map(
    (s) =>
      `<a class="storelink" href="${escapeAttr(s.url(q))}" target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">${s.emoji}</span>${escapeHtml(s.name)}
      </a>`
  ).join('');
  el.storelinks.innerHTML = `<span class="storelinks__label">Search “${escapeHtml(q)}” on:</span>${links}`;
}

function populateStoreFilter(items) {
  const stores = [...new Set(items.map((i) => i.store))].sort();
  const current = el.storeFilter.value;
  el.storeFilter.innerHTML =
    '<option value="all">All stores</option>' +
    stores
      .map((s) => `<option value="${escapeAttr(s)}">${escapeHtml(s)} (${items.filter((i) => i.store === s).length})</option>`)
      .join('');
  if ([...el.storeFilter.options].some((o) => o.value === current)) {
    el.storeFilter.value = current;
  }
}

function emptyState(q, allFailed) {
  if (allFailed) {
    return `<div class="empty">
      <div class="empty__emoji">📡</div>
      <p>Couldn't reach the product catalogs. Check your connection and try again.</p>
      <p>You can still search “${escapeHtml(q)}” on a real store using the links above.</p>
    </div>`;
  }
  return `<div class="empty">
    <div class="empty__emoji">🔍</div>
    <p>No catalog items found for “${escapeHtml(q)}”.</p>
    <p>Try the real-store links above, or search for something more general.</p>
  </div>`;
}

// ---- Small helpers ----
function setStatus(html) {
  el.status.innerHTML = html;
  el.status.classList.toggle('status__error', false);
}

function toggleClear() {
  el.clear.hidden = el.input.value.length === 0;
}

function updateUrl(q) {
  const url = new URL(window.location.href);
  url.searchParams.set('q', q);
  window.history.replaceState({}, '', url);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}
function escapeAttr(str) {
  return escapeHtml(str);
}

// ---- Event wiring ----
el.form.addEventListener('submit', (e) => {
  e.preventDefault();
  search(el.input.value);
});

el.input.addEventListener('input', toggleClear);

el.clear.addEventListener('click', () => {
  el.input.value = '';
  toggleClear();
  el.input.focus();
});

el.sort.addEventListener('change', render);
el.storeFilter.addEventListener('change', render);
el.maxPrice.addEventListener('input', debounce(render, 250));

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => search(chip.textContent));
});

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

// Support deep links and back/forward: ?q=...
window.addEventListener('popstate', bootFromUrl);
function bootFromUrl() {
  const q = new URLSearchParams(window.location.search).get('q');
  if (q) search(q);
}
bootFromUrl();
