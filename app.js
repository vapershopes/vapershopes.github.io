// Razz Bar 60K · tienda (clientes) y panel de vendedor.
// El stock vive en stock.json, en este mismo repositorio de GitHub.
{
const OWNER = 'vapershopes', REPO = 'vapershopes.github.io', BRANCH = 'main', FILE = 'stock.json';
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}`;
const MODE = document.body.dataset.mode;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const eur = n => (Math.round(n * 100) / 100).toString().replace('.', ',') + ' €';
const user = u => String(u || '').trim().replace(/^@/, '').replace(/[^A-Za-z0-9._]/g, '');
const units = f => (typeof f.stock === 'number') ? Math.max(0, f.stock) : (f.on === false ? 0 : null);
const avail = f => { const u = units(f); return u === null || u > 0; };
const maxQ = f => { const u = units(f); return u === null ? 20 : Math.min(20, u); };
const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const dmUrl = u => mobile ? `https://ig.me/m/${encodeURIComponent(u)}` : `https://www.instagram.com/${encodeURIComponent(u)}/`;
const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';
const store = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
};

let S = null;

// Stock: primero la API de GitHub (al día), si falla la copia publicada en la web.
async function loadStock() {
  try {
    const r = await fetch(API + `?ref=${BRANCH}&t=${Date.now()}`, {headers: {Accept: 'application/vnd.github.raw+json'}, cache: 'no-store'});
    if (r.ok) return await r.json();
  } catch (e) {}
  const r = await fetch(`${FILE}?t=${Date.now()}`, {cache: 'no-store'});
  if (!r.ok) throw new Error('No se pudo cargar el stock');
  return await r.json();
}

/* ---------------- Clientes ---------------- */
function client() {
  const qty = {};
  let current = '';
  const accounts = () => (S.igs || []).map(user).filter(Boolean);
  const orderText = f => { const q = qty[f.id] || 1; return `¡Hola! Quiero ${q} Razz Bar 60K sabor ${f.name} (${eur(S.price * q)}). ¿Está disponible?`; };

  function render() {
    $('shop').textContent = S.shop;
    document.title = S.shop + ' · Pedidos';
    $('price').textContent = eur(S.price) + ' c/u';
    $('igText').innerHTML = accounts().map(u => `<a href="https://www.instagram.com/${esc(u)}/" target="_blank" rel="noopener">@${esc(u)}</a>`).join(' · ');
    const list = [...S.flavors.filter(avail), ...S.flavors.filter(f => !avail(f))];
    const left = S.flavors.filter(avail).length;
    $('count').textContent = left ? `Quedan ${left} de ${S.flavors.length} sabores · ${eur(S.price)} cada uno` : 'Ahora mismo no quedan sabores. ¡Vuelve pronto!';
    $('grid').innerHTML = list.map(f => `
      <article class="card${avail(f) ? '' : ' out'}" style="--c:${esc(f.color)}">
        ${avail(f) ? (units(f) !== null && units(f) <= 3 ? '<span class="last">¡Últimas unidades!</span>' : '') : '<span class="tag">Agotado</span>'}
        <div class="pic"><img src="img/${esc(f.id)}.jpg" alt="Razz Bar 60K ${esc(f.name)}" loading="lazy"></div>
        <div class="name">${esc(f.name)}</div>
        ${avail(f) ? `<div class="row">
          <div class="qty"><button data-id="${esc(f.id)}" data-d="-1" aria-label="Uno menos de ${esc(f.name)}">−</button><output>${qty[f.id] || 1}</output><button data-id="${esc(f.id)}" data-d="1" aria-label="Uno más de ${esc(f.name)}">+</button></div>
          <button class="buy" data-order="${esc(f.id)}">${IG}Pedir</button>
        </div>` : '<div class="row">Agotado</div>'}
      </article>`).join('');
  }

  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; }
    catch (e) {
      try { const ta = document.createElement('textarea'); ta.value = t; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e2) { return false; }
    }
  }
  function openOrder(f) {
    current = orderText(f);
    $('oTitle').textContent = `${qty[f.id] || 1} × ${f.name}`;
    $('oText').textContent = current;
    $('oCopied').textContent = '';
    const acc = accounts();
    $('oLinks').innerHTML = acc.length ? acc.map(u => `<a class="buy" href="${esc(dmUrl(u))}" target="_blank" rel="noopener">${IG}Pedir a @${esc(u)}</a>`).join('') : '<p>Todavía no hay cuentas de Instagram configuradas.</p>';
    $('oStep2').textContent = mobile ? 'Se abre el chat de Instagram.' : 'Se abre su perfil de Instagram: pulsa «Enviar mensaje».';
    $('orderModal').hidden = false;
    $('oLinks').querySelector('a')?.focus();
  }

  $('oLinks').addEventListener('click', e => {
    if (!e.target.closest('a')) return;
    copy(current).then(ok => { $('oCopied').textContent = ok ? 'Pedido copiado ✓ Pégalo en el chat.' : 'Copia el texto de arriba y pégalo en el chat.'; });
  });
  $('oCopy').onclick = async () => { $('oCopied').textContent = (await copy(current)) ? 'Pedido copiado ✓' : 'Mantén pulsado el texto para copiarlo.'; };
  $('oClose').onclick = () => { $('orderModal').hidden = true; };
  $('orderModal').addEventListener('click', e => { if (e.target.id === 'orderModal') $('orderModal').hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') $('orderModal').hidden = true; });
  $('grid').addEventListener('click', e => {
    const b = e.target.closest('button[data-d]');
    if (b) {
      const id = b.dataset.id;
      qty[id] = Math.min(maxQ(S.flavors.find(f => f.id === id)), Math.max(1, (qty[id] || 1) + +b.dataset.d));
      render();
      return;
    }
    const o = e.target.closest('button[data-order]');
    if (o) openOrder(S.flavors.find(f => f.id === o.dataset.order));
  });

  $('gate').hidden = store.get('rb18') === '1';
  $('yes').onclick = () => { store.set('rb18', '1'); $('gate').hidden = true; };
  $('no').onclick = () => { $('gate').querySelector('.box').innerHTML = '<h3>Lo sentimos</h3><p>Esta página es solo para mayores de 18 años.</p>'; };

  loadStock().then(d => { S = d; render(); }).catch(() => { $('count').textContent = 'No se pudieron cargar los sabores. Recarga la página.'; });
  // Si la página se queda abierta, refresca el stock al volver a ella.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S) loadStock().then(d => { S = d; render(); }).catch(() => {}); });
}

/* ---------------- Vendedor ---------------- */
function seller() {
  let draft = null, sale = null;
  const token = () => store.get('rbToken') || '';

  function keyBox() {
    const k = $('keyBox');
    k.hidden = false;
    k.innerHTML = token() ? `
      <h3>Clave de GitHub guardada en este dispositivo ✓</h3>
      <div class="actions"><button class="btn sec" id="kForget">Quitar la clave de este dispositivo</button></div>` : `
      <h3>Clave para guardar</h3>
      <p>Para guardar el stock hace falta una clave de tu cuenta de GitHub. Solo se pide una vez por dispositivo y se queda guardada aquí.</p>
      <ol class="steps">
        <li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a>.</li>
        <li>Nombre: «vapershop». En «Resource owner» elige <b>vapershopes</b>. Caducidad: la que quieras (por ejemplo, 1 año).</li>
        <li>En «Repository access» elige «Only select repositories» y marca <b>vapershopes.github.io</b>.</li>
        <li>En «Permissions» → «Contents» elige <b>Read and write</b>.</li>
        <li>Pulsa «Generate token», cópialo y pégalo aquí.</li>
      </ol>
      <div class="fields"><label>Clave (empieza por github_pat_)<input type="password" id="kTok" autocomplete="off" placeholder="github_pat_…"></label></div>
      <div class="actions"><button class="btn" id="kSave">Guardar clave</button><span class="msg" id="kMsg" role="status"></span></div>`;
    $('kForget')?.addEventListener('click', () => { store.set('rbToken', null); keyBox(); });
    $('kSave')?.addEventListener('click', async () => {
      const v = $('kTok').value.trim();
      if (!v) return;
      $('kMsg').textContent = 'Comprobando…';
      try {
        const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, {headers: {Authorization: 'Bearer ' + v, Accept: 'application/vnd.github+json'}});
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || r.status);
        if (!j.permissions?.push) throw new Error('la clave no tiene permiso de escritura en el repositorio');
        store.set('rbToken', v);
        keyBox();
      } catch (e) { $('kMsg').textContent = 'No vale: ' + e.message; }
    });
  }

  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function lev(a, b) {
    const d = Array.from({length: a.length + 1}, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function parseOrder(text, flavors) {
    const clean = norm(text).replace(/60\s*k/g, ' ').replace(/\([^)]*\)/g, ' ');
    const words = clean.split(/[^a-z0-9]+/).filter(Boolean);
    const near = (w, x) => w === x || (w.length >= 4 && x.length >= 4 && lev(w, x) <= (w.length >= 6 ? 2 : 1));
    let best = null;
    for (const f of flavors) {
      const nw = norm(f.name).split(/[^a-z0-9]+/).filter(Boolean);
      const pos = nw.map(w => words.findIndex(x => near(w, x)));
      if (pos.some(i => i < 0)) continue;
      if (!best || nw.length > best.n) best = {f, n: nw.length, at: Math.min(...pos)};
    }
    if (!best) return null;
    const NUM = {un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10};
    const before = words.slice(0, best.at).filter(w => /^\d{1,2}$/.test(w) || w in NUM);
    const last = before[before.length - 1];
    return {f: best.f, q: Math.max(1, last ? (NUM[last] || parseInt(last, 10)) : 1)};
  }

  function panel() {
    const p = $('panel');
    const ig = draft.igs || [];
    p.innerHTML = `
      <h3>Stock</h3>
      <p>Pon cuántas unidades tienes de cada sabor. Cuando vendas uno, pulsa <b>Vendido</b> (resta 1). Al llegar a 0 sale «Agotado» solo. Luego pulsa <b>Guardar</b>: los clientes lo verán en menos de un minuto.</p>
      <div class="sale">
        <label>Registrar venta: pega aquí el mensaje del cliente<textarea id="fSale" rows="3" placeholder="¡Hola! Quiero 2 Razz Bar 60K sabor Pink Lemonade (26 €)…"></textarea></label>
        <div class="salePrev" id="salePrev" role="status">Copia el mensaje de Instagram, pégalo aquí y confirma: se resta solo.</div>
        <div class="actions"><button class="btn" id="saleOk" disabled>Confirmar venta y guardar</button><button class="btn sec" id="saleClear">Borrar</button></div>
      </div>
      <p class="total" id="total"></p>
      <div class="stock">${draft.flavors.map((f, i) => `<div class="srow${units(f) === 0 ? ' zero' : ''}" data-i="${i}">
        <span class="sname">${esc(f.name)}</span>
        <span class="sctl"><button data-s="-1" aria-label="Quitar una unidad de ${esc(f.name)}">−</button><input type="number" min="0" max="999" inputmode="numeric" id="st-${esc(f.id)}" aria-label="Unidades de ${esc(f.name)}" value="${units(f) ?? ''}" placeholder="—"><button data-s="1" aria-label="Añadir una unidad de ${esc(f.name)}">+</button></span>
        <button class="sold" data-s="-1">Vendido</button></div>`).join('')}</div>
      <div class="fields">
        <label>Instagram 1<input type="text" id="fIg0" value="${esc(ig[0] || '')}" placeholder="usuario" autocapitalize="off"></label>
        <label>Instagram 2<input type="text" id="fIg1" value="${esc(ig[1] || '')}" placeholder="usuario" autocapitalize="off"></label>
        <label>Nombre de la tienda<input type="text" id="fShop" value="${esc(draft.shop)}"></label>
        <label>Precio por unidad (€)<input type="number" id="fPrice" min="0" step="0.5" value="${esc(draft.price)}"></label>
      </div>
      <div class="actions"><button class="btn" id="save">Guardar cambios</button><button class="btn sec" id="reload">Descartar y recargar</button><span class="msg" id="msg" role="status"></span></div>`;

    const tot = () => {
      const n = draft.flavors.reduce((a, f) => a + (units(f) || 0), 0);
      const z = draft.flavors.filter(f => units(f) === 0).length;
      $('total').textContent = `Total en stock: ${n} unidades · ${z === 1 ? '1 sabor agotado' : z + ' sabores agotados'}`;
    };
    const setU = (row, v) => { const f = draft.flavors[+row.dataset.i]; f.stock = Math.max(0, v); delete f.on; row.querySelector('input').value = f.stock; row.classList.toggle('zero', f.stock === 0); tot(); };
    p.querySelectorAll('.srow').forEach(row => {
      row.addEventListener('click', e => {
        const b = e.target.closest('button[data-s]');
        if (!b) return;
        const cur = units(draft.flavors[+row.dataset.i]);
        if (cur === null && +b.dataset.s < 0) return;
        setU(row, (cur || 0) + +b.dataset.s);
      });
      row.querySelector('input').addEventListener('input', e => {
        const v = parseInt(e.target.value, 10), f = draft.flavors[+row.dataset.i];
        if (Number.isFinite(v)) { f.stock = Math.max(0, v); delete f.on; }
        row.classList.toggle('zero', units(f) === 0); tot();
      });
    });
    tot();

    const showSale = () => {
      const txt = $('fSale').value.trim();
      sale = null; $('saleOk').disabled = true;
      if (!txt) { $('salePrev').textContent = 'Copia el mensaje de Instagram, pégalo aquí y confirma: se resta solo.'; return; }
      const r = parseOrder(txt, draft.flavors);
      if (!r) { $('salePrev').textContent = 'No encuentro el sabor en ese mensaje. Revisa que ponga el nombre del sabor.'; return; }
      const u = units(r.f);
      if (u === null) { $('salePrev').textContent = `${r.q} × ${r.f.name}: ese sabor todavía no tiene unidades puestas abajo.`; return; }
      if (r.q > u) { $('salePrev').textContent = `${r.q} × ${r.f.name}: solo te quedan ${u}.`; return; }
      sale = r; $('saleOk').disabled = false;
      $('salePrev').textContent = `${r.q} × ${r.f.name}: ${u} → ${u - r.q}${u - r.q === 0 ? ' (agotado)' : u - r.q <= 3 ? ' (últimas unidades)' : ''}`;
    };
    $('fSale').oninput = showSale;
    $('saleClear').onclick = () => { $('fSale').value = ''; showSale(); };
    $('saleOk').onclick = async () => {
      if (!sale) return;
      const s = sale;
      s.f.stock = units(s.f) - s.q; delete s.f.on;
      $('saleOk').disabled = true;
      if (await save(`Venta: ${s.q} × ${s.f.name}`)) { $('fSale').value = ''; panel(); $('salePrev').textContent = `Venta registrada ✓ ${s.q} × ${s.f.name}. Quedan ${units(s.f)}.`; }
    };
    $('fIg0').oninput = e => { draft.igs = [e.target.value, (draft.igs || [])[1] || '']; };
    $('fIg1').oninput = e => { draft.igs = [(draft.igs || [])[0] || '', e.target.value]; };
    $('fShop').oninput = e => draft.shop = e.target.value;
    $('fPrice').oninput = e => draft.price = parseFloat(e.target.value) || 0;
    $('save').onclick = async () => {
      if (await save('Actualizar stock')) { panel(); $('msg').textContent = 'Guardado ✓ Los clientes lo verán en menos de un minuto.'; }
    };
    $('reload').onclick = start;
  }

  const b64 = s => { const bytes = new TextEncoder().encode(s); let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };

  async function save(message) {
    const msg = () => $('msg') || $('salePrev');
    if (!token()) { msg().textContent = 'Primero guarda la clave de GitHub (arriba).'; $('keyBox').scrollIntoView({behavior: 'smooth'}); return false; }
    msg().textContent = 'Guardando…';
    draft.shop = (draft.shop || '').trim() || 'Razz Bar 60K';
    draft.igs = (draft.igs || []).map(user);
    const h = {Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json'};
    try {
      const cur = await fetch(API + `?ref=${BRANCH}&t=${Date.now()}`, {headers: h, cache: 'no-store'});
      const cj = await cur.json();
      if (!cur.ok) throw new Error(cj.message || cur.status);
      const r = await fetch(API, {method: 'PUT', headers: h, body: JSON.stringify({
        message, branch: BRANCH, sha: cj.sha, content: b64(JSON.stringify(draft, null, 1) + '\n')
      })});
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || r.status);
      S = JSON.parse(JSON.stringify(draft));
      msg().textContent = 'Guardado ✓ Los clientes lo verán en menos de un minuto.';
      return true;
    } catch (e) {
      const m = String(e.message);
      msg().textContent = /Bad credentials|401/.test(m) ? 'La clave no vale o ha caducado. Quítala y pon una nueva.' : 'No se pudo guardar: ' + m;
      return false;
    }
  }

  async function start() {
    keyBox();
    try {
      // Con clave se lee del repositorio sin esperar a la caché.
      if (token()) {
        const r = await fetch(API + `?ref=${BRANCH}&t=${Date.now()}`, {headers: {Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github.raw+json'}, cache: 'no-store'});
        S = r.ok ? await r.json() : await loadStock();
      } else S = await loadStock();
      draft = JSON.parse(JSON.stringify(S));
      panel();
    } catch (e) { $('panel').innerHTML = '<p>No se pudo cargar el stock. Recarga la página.</p>'; }
  }
  start();
}

if (MODE === 'seller') seller(); else client();
}
