import { PRODUCTS, ACOUSTIC_PRESETS, PROMO_CODES } from './data.js';
import { initHero3D, initStudio3DViewer, initSonicWave3D, bindTilt3D } from './motion3d.js';

const STORAGE_CART_KEY = 'krona_cart_v1';
const STORAGE_WISH_KEY = 'krona_wish_v1';
const FREE_SHIPPING_THRESHOLD = 500;
const FLAT_SHIPPING_FEE = 25;

// =========================================================
// Application State
// =========================================================
const state = {
  category: 'all',
  sort: 'featured',
  savedOnly: false,
  selectedFinishes: Object.fromEntries(PRODUCTS.map((p) => [p.id, p.finishes[0].id])),
  cart: loadJSON(STORAGE_CART_KEY, []),
  wishlist: loadJSON(STORAGE_WISH_KEY, []),
  promoCode: null,
  checkoutStep: 1,
  shippingData: {
    fullName: '',
    email: '',
    address: '',
    city: '',
    postal: '',
    country: ''
  },
  lastOrder: null
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
    localStorage.setItem(STORAGE_WISH_KEY, JSON.stringify(state.wishlist));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function formatMoney(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2
  }).format(amount);
}

// =========================================================
// Modern Web Guidance: Top-Layer Dialog Helpers & Fallbacks
// =========================================================
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

async function closeTopLayer(dialog) {
  if (!dialog?.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400))
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function wireDialogEnhancements(dialog) {
  // Route cancel (Esc / native light dismiss) through smooth exit fallback
  dialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeTopLayer(dialog);
    }
  });

  // Fallback for browsers without <dialog closedby="any"> support (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        closeTopLayer(dialog);
      }
    });
  }
}

// =========================================================
// Modern Web Guidance: Scroll-Driven Reveal Fallback
// =========================================================
function initScrollRevealFallback() {
  const supportsSDA = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const allowsMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (supportsSDA || !allowsMotion) return;

  const targets = document.querySelectorAll('.reveal-on-scroll');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-fallback-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );

  targets.forEach((el) => {
    el.classList.add('reveal-fallback-hidden');
    observer.observe(el);
  });
}

// =========================================================
// Toast Notifications
// =========================================================
function showToast(message) {
  const region = document.getElementById('toastRegion');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="eyebrow-dot" aria-hidden="true"></span><span>${message}</span>`;
  region.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 2800);
}

// =========================================================
// Catalog Rendering & Filtering
// =========================================================
function getFilteredProducts() {
  let list = [...PRODUCTS];
  if (state.category !== 'all') {
    list = list.filter((p) => p.category === state.category);
  }
  if (state.savedOnly) {
    list = list.filter((p) => state.wishlist.includes(p.id));
  }
  if (state.sort === 'price-asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (state.sort === 'price-desc') {
    list.sort((a, b) => b.price - a.price);
  } else if (state.sort === 'rating') {
    list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  } else {
    list.sort((a, b) => a.featuredRank - b.featuredRank);
  }
  return list;
}

function renderCatalog() {
  const grid = document.getElementById('productGrid');
  const countLabel = document.getElementById('catalogCountLabel');
  const items = getFilteredProducts();

  countLabel.textContent = `${items.length} ${items.length === 1 ? 'object' : 'objects'} available`;

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="empty-catalog">
        <h3 style="font-family: var(--font-display); margin: 0 0 0.5rem;">No objects match your filter</h3>
        <p style="color: var(--text-secondary); margin: 0 0 1.25rem;">
          ${state.savedOnly ? 'Tap the heart icon on any studio object to build your saved collection.' : 'Try clearing your active category filter.'}
        </p>
        <button type="button" class="btn btn-secondary" id="resetFiltersBtn">Reset Filters</button>
      </div>
    `;
    document.getElementById('resetFiltersBtn')?.addEventListener('click', () => {
      state.category = 'all';
      state.savedOnly = false;
      syncFilterUI();
      renderCatalog();
    });
    return;
  }

  grid.innerHTML = items
    .map((product) => {
      const isWished = state.wishlist.includes(product.id);
      const selectedFinishId = state.selectedFinishes[product.id] || product.finishes[0].id;
      const activeFinish = product.finishes.find((f) => f.id === selectedFinishId) || product.finishes[0];
      const badgeClass = product.badge === 'FLAGSHIP' || product.badge === 'LIMITED RUN' ? 'product-badge flagship' : 'product-badge';

      return `
        <article class="product-card" data-product-id="${product.id}">
          <div class="card-media">
            <div class="card-top-bar">
              <span class="${badgeClass}">${product.badge}</span>
              <button
                type="button"
                class="wish-btn"
                data-action="wish"
                data-id="${product.id}"
                aria-pressed="${isWished}"
                aria-label="${isWished ? 'Remove from saved' : 'Save'} ${product.name}"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="${isWished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M12 21s-7-4.35-9.33-8.5C.67 8.95 2.75 5 6.5 5c2.1 0 3.74 1.15 5.5 3.1C13.76 6.15 15.4 5 17.5 5c3.75 0 5.83 3.95 3.83 7.5C19 16.65 12 21 12 21Z" />
                </svg>
              </button>
            </div>
            <picture>
              <source srcset="${product.imageBase}.webp" type="image/webp" />
              <img
                src="${product.imageBase}.jpg"
                alt="${product.name} — ${product.subtitle}"
                width="960"
                height="720"
                loading="lazy"
                decoding="async"
              />
            </picture>
            <button type="button" class="quick-view-trigger" data-action="quick-view" data-id="${product.id}">
              Quick View &amp; Specs
            </button>
          </div>

          <div class="card-body">
            <div class="card-meta-row">
              <span>${product.sku}</span>
              <span class="card-rating">★ ${product.rating.toFixed(1)} (${product.reviews})</span>
            </div>
            <h3 class="card-title">${product.name}</h3>
            <p class="card-subtitle">${product.subtitle}</p>

            <div class="swatch-row" role="group" aria-label="Finish options for ${product.name}">
              ${product.finishes
                .map(
                  (f) => `
                  <button
                    type="button"
                    class="swatch-btn"
                    style="--swatch-hex: ${f.hex}; --swatch-ring: ${f.ring};"
                    data-action="swatch"
                    data-id="${product.id}"
                    data-finish="${f.id}"
                    aria-pressed="${f.id === activeFinish.id}"
                    aria-label="${f.name}"
                    title="${f.name}"
                  ></button>
                `
                )
                .join('')}
              <span class="swatch-label">${activeFinish.name}</span>
            </div>

            <div class="card-footer">
              <div class="price-block">
                <span class="price-now">${formatMoney(product.price)}</span>
                ${product.compareAt ? `<span class="price-compare">${formatMoney(product.compareAt)}</span>` : ''}
              </div>
              <button type="button" class="add-btn" data-action="add-cart" data-id="${product.id}">
                + Add to Bag
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  bindTilt3D('.product-card');
}

function syncFilterUI() {
  document.querySelectorAll('#categoryFilters .filter-pill').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.category === state.category));
  });
  document.getElementById('savedOnlyBtn').setAttribute('aria-pressed', String(state.savedOnly));
}

// =========================================================
// Cart Calculations & Drawer Rendering
// =========================================================
function getCartTotals() {
  const subtotal = state.cart.reduce((sum, item) => {
    const product = PRODUCTS.find((p) => p.id === item.productId);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);

  let discount = 0;
  let discountLabel = '';
  if (state.promoCode && PROMO_CODES[state.promoCode] && subtotal > 0) {
    const promo = PROMO_CODES[state.promoCode];
    discount = promo.type === 'percent' ? +(subtotal * (promo.value / 100)).toFixed(2) : Math.min(subtotal, promo.value);
    discountLabel = `${state.promoCode} (${promo.type === 'percent' ? promo.value + '%' : '$' + promo.value} off)`;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = discountedSubtotal + shipping;
  const itemCount = state.cart.reduce((sum, i) => sum + i.qty, 0);

  return { subtotal, discount, discountLabel, shipping, total, itemCount, discountedSubtotal };
}

function addToCart(productId, finishId = null, qty = 1) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return;
  const chosenFinishId = finishId || state.selectedFinishes[productId] || product.finishes[0].id;
  const finishObj = product.finishes.find((f) => f.id === chosenFinishId) || product.finishes[0];

  const existing = state.cart.find((item) => item.productId === productId && item.finishId === finishObj.id);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ productId, finishId: finishObj.id, qty });
  }
  saveState();
  updateBadgesAndCart();
  showToast(`Added ${product.name} (${finishObj.name}) to bag`);
}

function updateCartItemQty(productId, finishId, delta) {
  const idx = state.cart.findIndex((i) => i.productId === productId && i.finishId === finishId);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) {
    state.cart.splice(idx, 1);
  }
  saveState();
  updateBadgesAndCart();
}

function removeCartItem(productId, finishId) {
  state.cart = state.cart.filter((i) => !(i.productId === productId && i.finishId === finishId));
  saveState();
  updateBadgesAndCart();
}

function updateBadgesAndCart() {
  const totals = getCartTotals();
  document.getElementById('cartCount').textContent = String(totals.itemCount);
  document.getElementById('drawerItemCount').textContent = String(totals.itemCount);
  document.getElementById('wishlistCount').textContent = String(state.wishlist.length);

  // Free shipping progress bar
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - totals.discountedSubtotal);
  const pct = Math.min(100, (totals.discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100);
  document.getElementById('shippingProgressFill').style.width = `${pct}%`;
  const msgEl = document.getElementById('shippingMessage');
  if (totals.itemCount === 0) {
    msgEl.innerHTML = `Add <strong>${formatMoney(FREE_SHIPPING_THRESHOLD)}</strong> for complimentary insured air courier.`;
  } else if (remaining > 0) {
    msgEl.innerHTML = `Add <strong>${formatMoney(remaining)}</strong> more to unlock complimentary express courier.`;
  } else {
    msgEl.innerHTML = `<strong style="color: var(--success);">✓ Unlocked:</strong> Complimentary Insured Express Courier.`;
  }

  // Cart items list
  const listEl = document.getElementById('cartItemsList');
  if (state.cart.length === 0) {
    listEl.innerHTML = `
      <div class="cart-empty">
        <p style="font-size: 1rem; color: var(--text-primary); margin-bottom: 0.4rem;">Your studio bag is empty</p>
        <p style="font-size: 0.84rem; margin: 0 0 1.25rem;">Explore CNC-milled audio and tactile hardware built to last.</p>
        <button type="button" class="btn btn-secondary" data-close-dialog="cartDialog">Continue Exploring</button>
      </div>
    `;
  } else {
    listEl.innerHTML = state.cart
      .map((item) => {
        const product = PRODUCTS.find((p) => p.id === item.productId);
        if (!product) return '';
        const finish = product.finishes.find((f) => f.id === item.finishId) || product.finishes[0];
        return `
          <div class="cart-item">
            <img src="${product.imageBase}.webp" alt="${product.name}" width="76" height="76" />
            <div>
              <div class="cart-item-head">
                <h3>${product.name}</h3>
                <strong style="font-family: var(--font-mono); font-size: 0.88rem;">${formatMoney(product.price * item.qty)}</strong>
              </div>
              <div class="cart-item-variant">${finish.name} · ${product.sku}</div>
              <div class="cart-item-controls">
                <div class="qty-stepper" aria-label="Quantity for ${product.name}">
                  <button type="button" data-cart-op="dec" data-id="${item.productId}" data-finish="${item.finishId}" aria-label="Decrease quantity">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-op="inc" data-id="${item.productId}" data-finish="${item.finishId}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="remove-item-btn" data-cart-op="rm" data-id="${item.productId}" data-finish="${item.finishId}">Remove</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // Totals
  document.getElementById('summarySubtotal').textContent = formatMoney(totals.subtotal);
  const discountLine = document.getElementById('discountLine');
  if (totals.discount > 0) {
    discountLine.hidden = false;
    document.getElementById('discountLabel').textContent = totals.discountLabel;
    document.getElementById('summaryDiscount').textContent = `-${formatMoney(totals.discount)}`;
  } else {
    discountLine.hidden = true;
  }
  document.getElementById('summaryShipping').textContent = totals.shipping === 0 ? 'Complimentary' : formatMoney(totals.shipping);
  document.getElementById('summaryTotal').textContent = formatMoney(totals.total);
  document.getElementById('proceedCheckoutBtn').disabled = state.cart.length === 0;
}

// =========================================================
// Quick-View Modal
// =========================================================
function openQuickView(productId) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  let activeFinishId = state.selectedFinishes[product.id] || product.finishes[0].id;
  let qty = 1;

  const dialog = document.getElementById('quickViewDialog');
  document.getElementById('qvTitle').textContent = `${product.name} · ${product.sku}`;

  function renderQV() {
    const activeFinish = product.finishes.find((f) => f.id === activeFinishId) || product.finishes[0];
    document.getElementById('quickViewContent').innerHTML = `
      <div class="qv-media">
        <picture>
          <source srcset="${product.imageBase}.webp" type="image/webp" />
          <img src="${product.imageBase}.jpg" alt="${product.name}" width="960" height="720" />
        </picture>
      </div>
      <div class="qv-details">
        <div>
          <div style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--accent-bright); letter-spacing: 0.1em; text-transform: uppercase;">
            ${product.categoryLabel} · ★ ${product.rating.toFixed(1)} (${product.reviews} verified)
          </div>
          <h3 style="font-family: var(--font-display); font-size: 1.55rem; margin: 0.35rem 0 0.25rem;">${product.name}</h3>
          <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">${product.description}</p>
        </div>

        <div>
          <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 0.45rem;">
            Finish: <strong style="color: var(--text-primary);">${activeFinish.name}</strong>
          </div>
          <div class="swatch-row" style="margin-bottom: 0;">
            ${product.finishes
              .map(
                (f) => `
                <button
                  type="button"
                  class="swatch-btn"
                  style="--swatch-hex: ${f.hex}; --swatch-ring: ${f.ring};"
                  data-qv-finish="${f.id}"
                  aria-pressed="${f.id === activeFinish.id}"
                  aria-label="${f.name}"
                ></button>
              `
              )
              .join('')}
          </div>
        </div>

        <div class="qv-specs">
          ${product.specs
            .map((s) => `<div class="qv-spec"><span>${s.label}</span><strong>${s.value}</strong></div>`)
            .join('')}
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--border-subtle);">
          <div class="price-block">
            <span class="price-now" style="font-size: 1.4rem;">${formatMoney(product.price * qty)}</span>
            ${product.compareAt ? `<span class="price-compare">${formatMoney(product.compareAt * qty)}</span>` : ''}
          </div>
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <div class="qty-stepper">
              <button type="button" id="qvDec" aria-label="Decrease quantity">−</button>
              <span>${qty}</span>
              <button type="button" id="qvInc" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn-primary" id="qvAddBtn">Add to Bag</button>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll('[data-qv-finish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFinishId = btn.dataset.qvFinish;
        state.selectedFinishes[product.id] = activeFinishId;
        renderCatalog();
        renderQV();
      });
    });

    document.getElementById('qvDec').addEventListener('click', () => {
      qty = Math.max(1, qty - 1);
      renderQV();
    });
    document.getElementById('qvInc').addEventListener('click', () => {
      qty = Math.min(10, qty + 1);
      renderQV();
    });
    document.getElementById('qvAddBtn').addEventListener('click', async () => {
      addToCart(product.id, activeFinishId, qty);
      await closeTopLayer(dialog);
      document.getElementById('cartDialog').showModal();
    });
  }

  renderQV();
  dialog.showModal();
}

// =========================================================
// Multi-Step Interactive Checkout Modal
// =========================================================
function openCheckout() {
  state.checkoutStep = 1;
  renderCheckout();
  document.getElementById('checkoutDialog').showModal();
}

function renderCheckout() {
  const totals = getCartTotals();
  const body = document.getElementById('checkoutBody');
  const stepsBar = document.querySelectorAll('#checkoutStepsBar .checkout-step');

  stepsBar.forEach((el) => {
    const stepNum = Number(el.dataset.step);
    el.classList.toggle('active', stepNum === state.checkoutStep);
    el.classList.toggle('done', stepNum < state.checkoutStep);
  });

  if (state.checkoutStep === 3 && state.lastOrder) {
    body.innerHTML = `
      <div class="confirmation-box">
        <div class="confirmation-check" aria-hidden="true">✓</div>
        <h3 style="font-family: var(--font-display); font-size: 1.75rem; margin: 0 0 0.35rem;">Order Reserved</h3>
        <p style="color: var(--text-secondary); margin: 0;">
          Your KRONA hardware is queued for final acoustic calibration in Stockholm.
        </p>
        <div class="order-code">${state.lastOrder.orderId}</div>
        <p style="color: var(--text-secondary); font-size: 0.88rem; max-width: 44ch; margin: 0 auto 1.5rem;">
          A dispatch confirmation for <strong>${formatMoney(state.lastOrder.total)}</strong> (${state.lastOrder.itemCount} ${
      state.lastOrder.itemCount === 1 ? 'object' : 'objects'
    }) has been prepared for <strong>${state.lastOrder.email}</strong>. Estimated courier delivery: <strong>3–5 business days</strong>.
        </p>
        <button type="button" class="btn btn-primary" data-close-dialog="checkoutDialog">Return to Storefront</button>
      </div>
    `;
    return;
  }

  const sidebarHTML = `
    <aside class="checkout-sidebar">
      <h3 style="font-family: var(--font-display); font-size: 1rem; margin: 0 0 1rem;">Order Summary</h3>
      <div style="display: grid; gap: 0.65rem; margin-bottom: 1rem; font-size: 0.83rem;">
        ${state.cart
          .map((item) => {
            const p = PRODUCTS.find((pr) => pr.id === item.productId);
            const f = p.finishes.find((fi) => fi.id === item.finishId) || p.finishes[0];
            return `
              <div style="display: flex; justify-content: space-between; gap: 0.6rem;">
                <div>
                  <strong style="display: block;">${p.name} × ${item.qty}</strong>
                  <span style="color: var(--text-muted); font-size: 0.74rem;">${f.name}</span>
                </div>
                <span style="font-family: var(--font-mono);">${formatMoney(p.price * item.qty)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
      <div class="summary-lines" style="margin-bottom: 0; border-top: 1px solid var(--border-subtle); padding-top: 0.85rem;">
        <div class="summary-line"><span>Subtotal</span><span>${formatMoney(totals.subtotal)}</span></div>
        ${
          totals.discount > 0
            ? `<div class="summary-line"><span>Discount</span><span style="color: var(--success);">-${formatMoney(totals.discount)}</span></div>`
            : ''
        }
        <div class="summary-line"><span>Courier</span><span>${totals.shipping === 0 ? 'Complimentary' : formatMoney(totals.shipping)}</span></div>
        <div class="summary-line total"><span>Total</span><span>${formatMoney(totals.total)}</span></div>
      </div>
    </aside>
  `;

  if (state.checkoutStep === 1) {
    const d = state.shippingData;
    body.innerHTML = `
      <form id="shippingForm">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="font-family: var(--font-display); margin: 0;">Shipping Destination</h3>
          <button type="button" class="btn btn-ghost" id="fillDemoShippingBtn" style="padding: 0.35rem 0.75rem; font-size: 0.75rem;">Fill Demo</button>
        </div>
        <div class="form-grid">
          <div class="field full">
            <label for="coName">Full Name</label>
            <input id="coName" required autocomplete="name" value="${d.fullName}" placeholder="Alex Rivera" />
          </div>
          <div class="field full">
            <label for="coEmail">Email for Tracking</label>
            <input id="coEmail" type="email" required autocomplete="email" value="${d.email}" placeholder="alex@studio.design" />
          </div>
          <div class="field full">
            <label for="coAddress">Street Address</label>
            <input id="coAddress" required autocomplete="street-address" value="${d.address}" placeholder="420 Mercer Street, Apt 4B" />
          </div>
          <div class="field">
            <label for="coCity">City</label>
            <input id="coCity" required autocomplete="address-level2" value="${d.city}" placeholder="New York" />
          </div>
          <div class="field">
            <label for="coPostal">Postal Code</label>
            <input id="coPostal" required autocomplete="postal-code" value="${d.postal}" placeholder="10013" />
          </div>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 0.7rem; margin-top: 1.35rem;">
          <button type="submit" class="btn btn-primary">Continue to Payment →</button>
        </div>
      </form>
      ${sidebarHTML}
    `;

    document.getElementById('fillDemoShippingBtn').addEventListener('click', () => {
      document.getElementById('coName').value = 'Mubashir Ghaffar';
      document.getElementById('coEmail').value = 'studio@krona-collector.io';
      document.getElementById('coAddress').value = '740 Design Boulevard, Suite 12';
      document.getElementById('coCity').value = 'Lahore';
      document.getElementById('coPostal').value = '54000';
    });

    document.getElementById('shippingForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.shippingData = {
        fullName: document.getElementById('coName').value.trim(),
        email: document.getElementById('coEmail').value.trim(),
        address: document.getElementById('coAddress').value.trim(),
        city: document.getElementById('coCity').value.trim(),
        postal: document.getElementById('coPostal').value.trim()
      };
      state.checkoutStep = 2;
      renderCheckout();
    });
  } else if (state.checkoutStep === 2) {
    body.innerHTML = `
      <form id="paymentForm">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="font-family: var(--font-display); margin: 0;">Demo Payment Method</h3>
          <span style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--success);">● Simulated Checkout</span>
        </div>
        <p style="font-size: 0.8rem; color: var(--text-muted); margin: 0 0 1rem;">
          No real payment is charged in this interactive storefront demo.
        </p>
        <div class="form-grid">
          <div class="field full">
            <label for="cardNum">Demo Card Number</label>
            <input id="cardNum" required value="4242 •••• •••• 4242" />
          </div>
          <div class="field">
            <label for="cardExp">Expiry</label>
            <input id="cardExp" required value="09 / 29" />
          </div>
          <div class="field">
            <label for="cardCvc">Security Code</label>
            <input id="cardCvc" required value="842" />
          </div>
        </div>
        <div style="display: flex; justify-content: space-between; gap: 0.7rem; margin-top: 1.35rem;">
          <button type="button" class="btn btn-ghost" id="backToShippingBtn">← Back</button>
          <button type="submit" class="btn btn-primary">Complete Order · ${formatMoney(totals.total)}</button>
        </div>
      </form>
      ${sidebarHTML}
    `;

    document.getElementById('backToShippingBtn').addEventListener('click', () => {
      state.checkoutStep = 1;
      renderCheckout();
    });

    document.getElementById('paymentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const rand = Math.floor(1000 + Math.random() * 9000);
      state.lastOrder = {
        orderId: `KRN-2026-${rand}`,
        total: totals.total,
        itemCount: totals.itemCount,
        email: state.shippingData.email || 'collector@krona.studio'
      };
      state.cart = [];
      state.promoCode = null;
      saveState();
      updateBadgesAndCart();
      state.checkoutStep = 3;
      renderCheckout();
      showToast(`Order ${state.lastOrder.orderId} confirmed`);
    });
  }
}

// =========================================================
// Interactive Acoustic Signature Lab + 3D Wave Ribbon
// =========================================================
function initAcousticLab() {
  const eqBarsEl = document.getElementById('eqBars');
  eqBarsEl.innerHTML = Array.from({ length: 12 }, () => `<div class="eq-bar"></div>`).join('');
  const sonicWave3D = initSonicWave3D(document.getElementById('sonicWave3dCanvas'));

  function applyPreset(key) {
    const preset = ACOUSTIC_PRESETS[key];
    if (!preset) return;
    document.getElementById('presetTagline').textContent = preset.tagline;
    document.getElementById('eqModeLabel').textContent = preset.label.toUpperCase();
    document.getElementById('metricStage').textContent = preset.metrics.stage;
    document.getElementById('metricThd').textContent = preset.metrics.thd;
    document.getElementById('metricDynamics').textContent = preset.metrics.dynamics;
    document.getElementById('metricSampling').textContent = preset.metrics.sampling;

    const bars = eqBarsEl.querySelectorAll('.eq-bar');
    preset.bars.forEach((h, i) => {
      if (bars[i]) bars[i].style.setProperty('--bar-h', `${h}%`);
    });

    document.querySelectorAll('#presetTabs .preset-tab').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.preset === key));
    });

    sonicWave3D.setPreset(key);
  }

  document.getElementById('presetTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    applyPreset(btn.dataset.preset);
  });

  applyPreset('neutral');
}

// =========================================================
// Interactive 360° 3D Studio Controls
// =========================================================
function initStudio3DSection() {
  const canvas = document.getElementById('studio3dCanvas');
  const hudEl = document.getElementById('studio3dHud');
  const explodeBtn = document.getElementById('toggleExplodeBtn');
  const wireBtn = document.getElementById('toggleWireframeBtn');
  const orbitBtn = document.getElementById('toggleOrbitBtn');
  const resetBtn = document.getElementById('reset3dBtn');
  const themeRow = document.getElementById('theme3dRow');

  if (!canvas) return;

  const syncButtons = (s) => {
    explodeBtn?.setAttribute('aria-pressed', String(s.targetExploded >= 0.45));
    wireBtn?.setAttribute('aria-pressed', String(Boolean(s.wireframe)));
    orbitBtn?.setAttribute('aria-pressed', String(Boolean(s.autoOrbit)));
  };

  const viewer = initStudio3DViewer(canvas, { hudEl, syncButtons });
  if (!viewer) return;

  explodeBtn?.addEventListener('click', () => {
    const isExp = viewer.toggleExploded();
    explodeBtn.setAttribute('aria-pressed', String(isExp));
  });

  wireBtn?.addEventListener('click', () => {
    const isWire = viewer.toggleWireframe();
    wireBtn.setAttribute('aria-pressed', String(isWire));
  });

  orbitBtn?.addEventListener('click', () => {
    const isOrbit = viewer.toggleAutoOrbit();
    orbitBtn.setAttribute('aria-pressed', String(isOrbit));
  });

  resetBtn?.addEventListener('click', () => {
    viewer.resetView();
    syncButtons(viewer.getState());
  });

  themeRow?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-3d-theme]');
    if (!pill) return;
    viewer.setTheme(pill.dataset['3dTheme']);
    themeRow.querySelectorAll('[data-3d-theme]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === pill));
    });
  });
}

// =========================================================
// Command Search Modal (⌘K / Ctrl+K / /)
// =========================================================
function renderSearchResults(query = '') {
  const q = query.trim().toLowerCase();
  const listEl = document.getElementById('searchResultsList');
  const matches = q
    ? PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
    : PRODUCTS.slice(0, 5);

  if (matches.length === 0) {
    listEl.innerHTML = `<p style="padding: 1.5rem; text-align: center; color: var(--text-muted); margin: 0;">No studio objects matching “${query}”.</p>`;
    return;
  }

  listEl.innerHTML = matches
    .map(
      (p) => `
      <button type="button" class="search-result-item" data-search-pick="${p.id}">
        <img src="${p.imageBase}.webp" alt="${p.name}" width="56" height="42" />
        <div style="flex: 1;">
          <strong style="display: block; font-size: 0.92rem;">${p.name}</strong>
          <span style="font-size: 0.78rem; color: var(--text-secondary);">${p.subtitle}</span>
        </div>
        <span style="font-family: var(--font-mono); color: var(--accent-bright); font-weight: 700;">${formatMoney(p.price)}</span>
      </button>
    `
    )
    .join('');
}

// =========================================================
// Global Event Wiring
// =========================================================
function init() {
  // Wire Modern Web Guidance enhancements on all <dialog> modals
  document.querySelectorAll('dialog').forEach(wireDialogEnhancements);

  // Close buttons for any dialog
  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-dialog]');
    if (closeBtn) {
      const targetDialog = document.getElementById(closeBtn.dataset.closeDialog);
      if (targetDialog) closeTopLayer(targetDialog);
    }
  });

  // Hero quick add
  document.getElementById('heroQuickAddBtn').addEventListener('click', () => {
    addToCart('aura-01', 'obsidian-copper', 1);
    document.getElementById('cartDialog').showModal();
  });

  // Header actions
  document.getElementById('openCartBtn').addEventListener('click', () => {
    document.getElementById('cartDialog').showModal();
  });

  document.getElementById('headerWishBtn').addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    syncFilterUI();
    renderCatalog();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  const searchDialog = document.getElementById('searchDialog');
  const searchInput = document.getElementById('commandSearchInput');
  document.getElementById('openSearchBtn').addEventListener('click', () => {
    searchInput.value = '';
    renderSearchResults('');
    searchDialog.showModal();
    searchInput.focus();
  });

  searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
  document.getElementById('searchResultsList').addEventListener('click', async (e) => {
    const pick = e.target.closest('[data-search-pick]');
    if (!pick) return;
    await closeTopLayer(searchDialog);
    openQuickView(pick.dataset.searchPick);
  });

  // Keyboard shortcut ⌘K / Ctrl+K
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchDialog.open) {
        closeTopLayer(searchDialog);
      } else {
        searchInput.value = '';
        renderSearchResults('');
        searchDialog.showModal();
        searchInput.focus();
      }
    }
  });

  // Category & toolbar controls
  document.getElementById('categoryFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    syncFilterUI();
    renderCatalog();
  });

  document.getElementById('savedOnlyBtn').addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    syncFilterUI();
    renderCatalog();
  });

  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  // Footer quick category jumps
  document.querySelectorAll('[data-footer-cat]').forEach((link) => {
    link.addEventListener('click', () => {
      state.category = link.dataset.footerCat;
      state.savedOnly = false;
      syncFilterUI();
      renderCatalog();
    });
  });

  // Product Grid delegation (swatches, wishlist, quick view, add to bag)
  document.getElementById('productGrid').addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-action]');
    if (!trigger) return;
    const { action, id, finish } = trigger.dataset;

    if (action === 'swatch') {
      state.selectedFinishes[id] = finish;
      renderCatalog();
    } else if (action === 'wish') {
      const idx = state.wishlist.indexOf(id);
      const product = PRODUCTS.find((p) => p.id === id);
      if (idx === -1) {
        state.wishlist.push(id);
        showToast(`Saved ${product.name} to wishlist`);
      } else {
        state.wishlist.splice(idx, 1);
        showToast(`Removed ${product.name} from wishlist`);
      }
      saveState();
      updateBadgesAndCart();
      renderCatalog();
    } else if (action === 'quick-view') {
      openQuickView(id);
    } else if (action === 'add-cart') {
      addToCart(id);
    }
  });

  // Cart item quantity & removal
  document.getElementById('cartItemsList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cart-op]');
    if (!btn) return;
    const { cartOp, id, finish } = btn.dataset;
    if (cartOp === 'inc') updateCartItemQty(id, finish, 1);
    else if (cartOp === 'dec') updateCartItemQty(id, finish, -1);
    else if (cartOp === 'rm') removeCartItem(id, finish);
  });

  // Promo code form
  document.getElementById('promoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('promoInput');
    const status = document.getElementById('promoStatus');
    const code = input.value.trim().toUpperCase();
    if (PROMO_CODES[code]) {
      state.promoCode = code;
      status.className = 'promo-status ok';
      status.textContent = `✓ Applied: ${PROMO_CODES[code].label}`;
      updateBadgesAndCart();
    } else {
      status.className = 'promo-status err';
      status.textContent = 'Invalid code. Try KRONA15 or STUDIO50.';
    }
  });

  // Proceed to Checkout
  document.getElementById('proceedCheckoutBtn').addEventListener('click', async () => {
    await closeTopLayer(document.getElementById('cartDialog'));
    openCheckout();
  });

  // Newsletter form
  document.getElementById('newsletterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newsletterEmail');
    showToast(`Confirmed: ${input.value} added to Series 05 Dispatch`);
    input.value = '';
  });

  // Initial render & 3D motion engine startup
  renderCatalog();
  updateBadgesAndCart();
  initHero3D(document.getElementById('hero3dCanvas'));
  initStudio3DSection();
  initAcousticLab();
  bindTilt3D('.bento-card');
  initScrollRevealFallback();
}

init();
