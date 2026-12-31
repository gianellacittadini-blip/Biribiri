 let PRODUCTS = [];
const WA = '5493564669802';
let cart = [];
const CART_KEY = 'biribiri.cart.v1';
let catalogReady = false;

function restoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(saved)) return;
    const quantities = new Map();

    for (const item of saved) {
      if (!item || typeof item.id !== 'string' || !Number.isSafeInteger(item.qty) || item.qty <= 0) continue;
      quantities.set(item.id, Math.min(999, (quantities.get(item.id) || 0) + item.qty));
    }

    cart = PRODUCTS.filter(p =>
      quantities.has(p.id) &&
      typeof p.price === 'number' &&
      Number.isFinite(p.price) &&
      p.price >= 0
    ).map(p => ({ ...p, qty: quantities.get(p.id) }));
  } catch (error) {}
}

function saveCart() {
  if (!catalogReady) return;
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart.map(({ id, qty }) => ({ id, qty }))));
  } catch (error) {}
}

function catalogLoaded() {
  catalogReady = true;
  restoreCart();
  renderCart();
}

const money = n => new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0
}).format(n);

const wa = text => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);

const grid = document.getElementById('productGrid');

function renderProducts() {
  let list = PRODUCTS.filter(p => {
    const q = document.getElementById('search').value.toLowerCase().trim();
    const c = document.getElementById('filter').value;

    return (!q || (p.name + ' ' + p.desc).toLowerCase().includes(q)) &&
      (!c || p.cats.includes(c));
  });

  const sort = document.getElementById('sort').value;

  if (sort === 'asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'desc') list.sort((a, b) => b.price - a.price);

  grid.innerHTML = list.map(p => `
    <article class="product-card">
      <div class="product-photo">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        ${p.tag ? `<span class="product-tag">${p.tag}</span>` : ''}
      </div>
      <h3>${p.name}</h3>
      <p>${p.desc}</p>
      <div class="product-bottom">
        <strong class="price">${p.price == null ? 'Consultar precio' : money(p.price)}</strong>
        ${p.price == null
          ? `<button class="add-button" data-consult="${p.id}">Consultar</button>`
          : `<button class="add-button" data-add="${p.id}">＋ Agregar</button>`}
      </div>
    </article>
  `).join('');

  document.getElementById('noProducts').hidden = !!list.length;
}

function go(page) {
  document.querySelectorAll('.page').forEach(el =>
    el.classList.toggle('active', el.id === 'page-' + page)
  );

  document.querySelectorAll('.nav button').forEach(b =>
    b.classList.toggle('active', b.dataset.page === page)
  );

  document.getElementById('nav').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-page]').forEach(b =>
  b.addEventListener('click', () => go(b.dataset.page))
);

document.querySelectorAll('[data-go]').forEach(b =>
  b.addEventListener('click', () => go(b.dataset.go))
);

document.querySelectorAll('[data-category]').forEach(b =>
  b.addEventListener('click', () => {
    document.getElementById('filter').value =
      b.dataset.category === 'personalizados' ? '' : b.dataset.category;

    renderProducts();
    go('productos');
  })
);

document.getElementById('menuBtn').addEventListener('click', () =>
  document.getElementById('nav').classList.toggle('open')
);

['search', 'filter', 'sort'].forEach(id =>
  document.getElementById(id).addEventListener(
    id === 'search' ? 'input' : 'change',
    renderProducts
  )
);

grid.addEventListener('click', e => {
  const c = e.target.closest('[data-consult]');

  if (c) {
    const p = PRODUCTS.find(x => x.id === c.dataset.consult);

    window.open(
      wa('¡Hola Biribiri! Quería consultar el precio y la disponibilidad de ' + p.name + '.'),
      '_blank',
      'noopener'
    );

    return;
  }

  const b = e.target.closest('[data-add]');
  if (!b) return;

  const p = PRODUCTS.find(x => x.id === b.dataset.add);
  const found = cart.find(x => x.id === p.id);

  if (found) found.qty++;
  else cart.push({ ...p, qty: 1 });

  renderCart();
  document.getElementById('cartOverlay').classList.add('open');
});

function renderCart() {
  saveCart();

  document.getElementById('cartCount').textContent =
    cart.reduce((n, p) => n + p.qty, 0);

  const el = document.getElementById('cartContent');

  if (!cart.length) {
    el.innerHTML = '<p class="cart-empty">Tu bolsita está vacía por ahora. Elegí tu primera creación. ✨</p>';
    return;
  }

  const total = cart.reduce((n, p) => n + p.price * p.qty, 0);

  el.innerHTML = '<ul class="cart-list">' + cart.map(p => `
    <li class="cart-item">
      <img src="${p.image}" alt="">
      <div>
        <strong>${p.name}</strong>
        <small>${money(p.price)} c/u</small>
        <div class="qty">
          <button data-qty="-1" data-id="${p.id}">−</button>
          <b>${p.qty}</b>
          <button data-qty="1" data-id="${p.id}">＋</button>
        </div>
      </div>
      <button class="remove" data-remove="${p.id}">Quitar</button>
    </li>
  `).join('') + '</ul>' +
    '<div class="cart-total"><span>Total estimado</span><span>' +
    money(total) +
    '</span></div>' +
    '<button class="whatsapp-checkout" id="checkout">Finalizar pedido por WhatsApp</button>' +
    '<p style="font-size:.8rem;color:#78687c">El total es orientativo. Coordinamos detalles y entrega por WhatsApp.</p>';
}

document.getElementById('cartContent').addEventListener('click', e => {
  const q = e.target.closest('[data-qty]');
  const r = e.target.closest('[data-remove]');

  if (q) {
    const p = cart.find(x => x.id === q.dataset.id);
    p.qty += Number(q.dataset.qty);

    if (p.qty <= 0) cart = cart.filter(x => x !== p);

    renderCart();
  }

  if (r) {
    cart = cart.filter(x => x.id !== r.dataset.remove);
    renderCart();
  }

  if (e.target.id === 'checkout') {
    const total = cart.reduce((n, p) => n + p.price * p.qty, 0);

    const lines = cart.map(p =>
      `• ${p.qty} ${p.name} — ${money(p.price * p.qty)}`
    ).join('\n');

    const message =
      '¡¡HOLA, BIRIBIRI!!\n\n' +
      'Este es mi pedido 💗\n\n' +
      lines +
      '\n\n✨ TOTAL: ' + money(total) + ' ✨';

    window.open(wa(message), '_blank', 'noopener');
  }
});

document.getElementById('cartBtn').addEventListener('click', () => {
  renderCart();
  document.getElementById('cartOverlay').classList.add('open');
});

document.getElementById('closeCart').addEventListener('click', () =>
  document.getElementById('cartOverlay').classList.remove('open')
);

document.getElementById('cartOverlay').addEventListener('click', e => {
  if (e.target.id === 'cartOverlay') {
    e.currentTarget.classList.remove('open');
  }
});

document.getElementById('customForm').addEventListener('submit', e => {
  e.preventDefault();

  const story = document.getElementById('storyInput').value.trim();

  if (story) {
    const message =
      '🌸 Hola, Biribiri. Confío mi pedido personalizado a vos. Tiene una historia detrás y quiero contártela:\n\n' +
      story +
      ' 🌸';

    window.open(wa(message), '_blank', 'noopener');
  }
});

renderCart();

async function loadCatalog() {
  grid.textContent = 'Cargando productos…';

  try {
    const response = await fetch('./productos.json');

    if (!response.ok) throw new Error('HTTP ' + response.status);

    const products = await response.json();

    if (!Array.isArray(products)) {
      throw new Error('Formato de catálogo inválido');
    }

    PRODUCTS = products.filter(p =>
      p.hidden !== true && p.oculto !== true
    );

    catalogLoaded();
    renderProducts();

  } catch (error) {
    console.error('No se pudo cargar el catálogo de BIRIBIRI:', error);

    grid.textContent =
      'No pudimos cargar el catálogo. Volvé a intentar o consultanos por WhatsApp.';

    document.getElementById('noProducts').hidden = true;
  }
}

loadCatalog();
