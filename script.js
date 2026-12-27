// =========================================================================
// KONFIGURASI FIREBASE ALFIRZA CATERING
// =========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyDQ-Awuq7-f4U3auqpMvzL6uFKlkpNdZPA",
  authDomain: "alfirza-catering.firebaseapp.com",
  databaseURL: "https://alfirza-catering-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "alfirza-catering",
  storageBucket: "alfirza-catering.firebasestorage.app",
  messagingSenderId: "1084720163665",
  appId: "1:1084720163665:web:5d34bc2c3db195d1b9c170"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const txRef = db.ref('alfirza_transactions');
const remRef = db.ref('alfirza_reminders');
const bizRef = db.ref('alfirza_businesses');
const legacyUnitsRef = db.ref('alfirza_settings/units');

const COLOR_PALETTE = ['#0f7b4f', '#7e22ce', '#1d4ed8', '#c2410c', '#be185d', '#0f766e'];
const METHODS = ['Tunai', 'Transfer Bank', 'QRIS / E-Wallet'];
const LS_ACTIVE_BIZ = 'alfirza_active_biz';
const LS_REMEMBER_BIZ = 'alfirza_remember_biz';

// =========================================================================
// DAFTAR KATEGORI PENGELUARAN & PEMASUKAN + WARNA GRAFIK BULAT
// =========================================================================
const CATEGORY_PRESETS = {
  expense: [
    'Bahan Baku',
    'Gas',
    'Gaji Karyawan',
    'Bensin / Transport',
    'Kemasan / Box',
    'Listrik & Air',
    'Peralatan / Perbaikan',
    'Sewa Tempat',
    'Promosi / Iklan',
    'Operasional Lain'
  ],
  income: [
    'Pesanan Catering',
    'Snack / Kue',
    'Prasmanan / Event',
    'DP / Uang Muka',
    'Pesanan Harian',
    'Pelunasan Kasbon',
    'Tips / Bonus',
    'Pemasukan Lain'
  ],
  receivable: [
    'Pesanan Catering',
    'Snack / Kue',
    'Prasmanan / Event',
    'Pesanan Harian',
    'Kasbon'
  ],
  receivable_payment: [
    'Pelunasan Kasbon',
    'Pesanan Catering',
    'Snack / Kue',
    'Prasmanan / Event'
  ],
  debt: [
    'Bahan Baku',
    'Gas',
    'Kemasan / Box',
    'Gaji Karyawan',
    'Bensin / Transport',
    'Peralatan / Perbaikan',
    'Hutang Usaha'
  ],
  debt_payment: [
    'Bayar Hutang',
    'Bahan Baku',
    'Gas',
    'Kemasan / Box'
  ]
};

const QUICK_CHIPS = {
  expense: ['Bahan Baku', 'Gas', 'Gaji Karyawan', 'Bensin / Transport', 'Kemasan / Box', 'Listrik & Air'],
  income: ['Pesanan Catering', 'Snack / Kue', 'Prasmanan / Event', 'DP / Uang Muka', 'Pesanan Harian'],
  receivable: ['Pesanan Catering', 'Snack / Kue', 'Prasmanan / Event'],
  receivable_payment: ['Pelunasan Kasbon'],
  debt: ['Bahan Baku', 'Gas', 'Kemasan / Box'],
  debt_payment: ['Bayar Hutang']
};

const EXPENSE_CHART_COLORS = [
  '#dc2626', '#f97316', '#eab308', '#8b5cf6', '#ec4899',
  '#06b6d4', '#6366f1', '#b45309', '#64748b', '#991b1b',
  '#f43f5e', '#d97706'
];

const INCOME_CHART_COLORS = [
  '#0f7b4f', '#16a34a', '#10b981', '#0ea5e9', '#14b8a6',
  '#2563eb', '#84cc16', '#059669', '#0284c7', '#65a30d',
  '#0d9488', '#15803d'
];

function categoryIcon(name) {
  const k = String(name || '').toLowerCase();
  if (k.includes('gas') || k.includes('lpg')) return '🔥';
  if (k.includes('gaji') || k.includes('upah') || k.includes('karyawan')) return '👷';
  if (k.includes('bensin') || k.includes('transport') || k.includes('bbm') || k.includes('ongkir')) return '⛽';
  if (k.includes('bahan') || k.includes('beras') || k.includes('ayam') || k.includes('sayur')) return '🥬';
  if (k.includes('kemasan') || k.includes('box') || k.includes('plastik')) return '📦';
  if (k.includes('listrik') || k.includes('air') || k.includes('token') || k.includes('wifi')) return '💡';
  if (k.includes('alat') || k.includes('perbaikan') || k.includes('servis')) return '🔧';
  if (k.includes('sewa')) return '🏠';
  if (k.includes('promosi') || k.includes('iklan')) return '📣';
  if (k.includes('snack') || k.includes('kue')) return '🧁';
  if (k.includes('prasmanan') || k.includes('event')) return '🍽️';
  if (k.includes('dp') || k.includes('muka')) return '💰';
  if (k.includes('kasbon') || k.includes('pelunasan')) return '🤝';
  if (k.includes('tip') || k.includes('bonus')) return '🎁';
  if (k.includes('catering') || k.includes('pesanan') || k.includes('nasi')) return '🍱';
  return '🏷️';
}

// =========================================================================
// STATE APLIKASI
// =========================================================================
let businesses = {
  unit1: { id: 'unit1', name: 'Usaha 1', subtitle: 'Unit Catering Utama', color: '#0f7b4f', createdAt: 1 },
  unit2: { id: 'unit2', name: 'Usaha 2', subtitle: 'Unit Catering Tambahan', color: '#7e22ce', createdAt: 2 }
};
let bizLoadedFromServer = false;
let transactions = [];
let reminders = [];
let activeUnit = 'all';
let hasEnteredApp = false;
let activeView = 'home';
let kasbonTab = 'all';
let kasbonStatus = 'unpaid';
let editingTxId = null;
let editingRemId = null;
let editingBizId = null;
let bizModalSource = 'login';
let selectedBizColor = COLOR_PALETTE[0];
let payingTxId = null;
let pendingReceipt = '';
let expChartInstance = null;
let incChartInstance = null;
let notifiedKeys = new Set();

const VIEW_TITLES = {
  home: 'Beranda',
  kasbon: 'Kasbon & Tagihan',
  laporan: 'Ringkasan Laporan',
  saldo: 'Saldo Metode Bayar',
  neraca: 'Neraca & Arus Kas',
  riwayat: 'Buku Besar & Catatan',
  pengingat: 'Pengingat',
  hpp: 'Kalkulator HPP',
  pengaturan: 'Kelola Usaha & Export'
};

const TYPE_LABEL = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  receivable: 'Kasbon',
  receivable_payment: 'Pelunasan Kasbon',
  debt: 'Hutang Usaha',
  debt_payment: 'Bayar Hutang'
};

// =========================================================================
// UTILITAS
// =========================================================================
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function parseLocalDate(str) {
  if (!str) return null;
  const parts = String(str).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function daysFromToday(dateStr) {
  const target = parseLocalDate(dateStr);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

function formatDateID(str) {
  const d = parseLocalDate(str);
  if (!d) return str || '-';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatRp(n) {
  const num = Number(n) || 0;
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
}

function formatRibuan(str) {
  const clean = String(str || '').replace(/\D/g, '');
  return clean ? clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
}

function parseRp(str) {
  return parseInt(String(str || '').replace(/\D/g, ''), 10) || 0;
}

function formatWaPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

function getBizList() {
  return Object.keys(businesses)
    .map(id => ({ id, ...businesses[id] }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

function getFirstBizId() {
  const list = getBizList();
  return list.length > 0 ? list[0].id : 'unit1';
}

function getUnit(t) { return t.unit ? String(t.unit) : 'unit1'; }

function getBizObj(id) {
  if (id === 'all') return { id: 'all', name: 'Semua Usaha', subtitle: 'Gabungan seluruh usaha', color: '#0f7b4f' };
  return businesses[id] || { id, name: id, subtitle: 'Usaha', color: '#6b7280' };
}

function unitLabel(id) { return getBizObj(id).name; }
function unitColor(id) { return getBizObj(id).color || '#0f7b4f'; }

function initials(name) {
  const parts = String(name || 'U').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || 'U').slice(0, 2).toUpperCase();
}

function getAllReportUnitIds() {
  const ids = getBizList().map(b => b.id);
  transactions.forEach(t => {
    const u = getUnit(t);
    if (!ids.includes(u)) ids.push(u);
  });
  return ids;
}

function getPaidAmt(t) {
  if (t.paid === true && (t.paidAmount === undefined || t.paidAmount === null)) return Number(t.amount) || 0;
  return Math.min(Number(t.amount) || 0, Number(t.paidAmount) || 0);
}

function getRemaining(t) { return Math.max(0, (Number(t.amount) || 0) - getPaidAmt(t)); }

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function isDesktop() { return window.innerWidth >= 900; }

// Ambil daftar kategori unik yang pernah dipakai user untuk tipe tertentu
function getExistingCategoriesForType(type) {
  const seen = new Map();
  transactions.forEach(t => {
    if (type && t.type !== type) return;
    const c = String(t.category || '').trim();
    if (!c) return;
    const key = c.toLowerCase();
    if (!seen.has(key)) seen.set(key, c);
  });
  return [...seen.values()];
}

function detectQuickCategory(lower, type) {
  if (type === 'expense' || type === 'debt') {
    if (/\b(gas|lpg|elpiji)\b/.test(lower)) return 'Gas';
    if (/\b(gaji|upah|honor|karyawan|pegawai)\b/.test(lower)) return 'Gaji Karyawan';
    if (/\b(bensin|pertalite|pertamax|solar|bbm|ongkir|ojek|parkir|transport|tol)\b/.test(lower)) return 'Bensin / Transport';
    if (/\b(box|kotak|kemasan|plastik|mika|dus|packaging|sedotan|sendok)\b/.test(lower)) return 'Kemasan / Box';
    if (/\b(listrik|token|pln|air|pdam|wifi|internet|kuota)\b/.test(lower)) return 'Listrik & Air';
    if (/\b(sewa|kontrak|lapak|ruko)\b/.test(lower)) return 'Sewa Tempat';
    if (/\b(iklan|promosi|brosur|spanduk|stiker)\b/.test(lower)) return 'Promosi / Iklan';
    if (/\b(alat|kompor|wajan|panci|servis|perbaikan|lampu|galon)\b/.test(lower)) return 'Peralatan / Perbaikan';
    if (/\b(beras|ayam|daging|telur|sayur|bumbu|minyak|gula|tepung|bahan|pasar|cabe|bawang|ikan|tahu|tempe)\b/.test(lower)) return 'Bahan Baku';
    return type === 'debt' ? 'Hutang Usaha' : 'Operasional Lain';
  }
  if (/\b(snack|kue|risol|pastel|roti|bolu|jajan)\b/.test(lower)) return 'Snack / Kue';
  if (/\b(prasmanan|buffet|tumpeng|nikah|hajatan|acara|event|syukuran)\b/.test(lower)) return 'Prasmanan / Event';
  if (/\b(dp|uang muka|panjar)\b/.test(lower)) return 'DP / Uang Muka';
  if (/\b(lunas|pelunasan|bayar bon|bayar kasbon)\b/.test(lower)) return 'Pelunasan Kasbon';
  if (/\b(harian|langganan|kantor|mingguan|bulanan)\b/.test(lower)) return 'Pesanan Harian';
  if (/\b(tip|tips|bonus)\b/.test(lower)) return 'Tips / Bonus';
  if (/\b(nasi|box|catering|pesanan|order|porsi)\b/.test(lower)) return 'Pesanan Catering';
  return type === 'receivable' ? 'Kasbon' : 'Pemasukan Lain';
}

// =========================================================================
// PILIH KATEGORI DI MODAL TRANSAKSI
// =========================================================================
function populateCategorySelect(type, currentVal = '') {
  const select = document.getElementById('txCategorySelect');
  const chipsWrap = document.getElementById('txCategoryChips');
  const customWrap = document.getElementById('txCategoryCustomWrap');
  const customInput = document.getElementById('txCategoryCustom');
  const labelEl = document.getElementById('txCatLabel');

  labelEl.textContent = type === 'expense'
    ? 'Kategori Pengeluaran'
    : (type === 'income' ? 'Kategori Pemasukan' : 'Kategori');

  const presets = CATEGORY_PRESETS[type] || ['Umum'];
  const existing = getExistingCategoriesForType(type);
  const merged = [];
  const lowerSet = new Set();
  [...presets, ...existing].forEach(name => {
    const k = name.toLowerCase();
    if (!lowerSet.has(k)) {
      lowerSet.add(k);
      merged.push(name);
    }
  });

  select.innerHTML = merged
    .map(cat => `<option value="${escapeHtml(cat)}">${categoryIcon(cat)} ${escapeHtml(cat)}</option>`)
    .join('') + `<option value="__custom__">✏️ Lainnya (tulis sendiri)</option>`;

  // Tentukan nilai terpilih
  const wanted = String(currentVal || '').trim();
  const matched = wanted ? merged.find(c => c.toLowerCase() === wanted.toLowerCase()) : merged[0];

  if (matched) {
    select.value = matched;
    customWrap.classList.add('hidden');
    customInput.value = '';
  } else if (wanted) {
    select.value = '__custom__';
    customWrap.classList.remove('hidden');
    customInput.value = wanted;
  } else {
    select.value = merged[0] || '__custom__';
    customWrap.classList.toggle('hidden', select.value !== '__custom__');
    customInput.value = '';
  }

  // Render chip cepat
  const chips = QUICK_CHIPS[type] || [];
  chipsWrap.innerHTML = chips.map(cat => `
    <button type="button" class="cat-chip ${select.value === cat ? 'active' : ''}"
      onclick="pickCategoryChip('${escapeHtml(cat.replace(/'/g, "\\'"))}')">${categoryIcon(cat)} ${escapeHtml(cat)}</button>
  `).join('');
}

window.pickCategoryChip = function (cat) {
  const select = document.getElementById('txCategorySelect');
  select.value = cat;
  document.getElementById('txCategoryCustomWrap').classList.add('hidden');
  document.querySelectorAll('#txCategoryChips .cat-chip').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.includes(cat));
  });
};

function getSelectedCategoryValue() {
  const select = document.getElementById('txCategorySelect');
  if (select.value === '__custom__') {
    const custom = document.getElementById('txCategoryCustom').value.trim();
    return custom || 'Lainnya';
  }
  return select.value || 'Umum';
}

document.getElementById('txCategorySelect').addEventListener('change', function () {
  const isCustom = this.value === '__custom__';
  document.getElementById('txCategoryCustomWrap').classList.toggle('hidden', !isCustom);
  if (isCustom) document.getElementById('txCategoryCustom').focus();
  document.querySelectorAll('#txCategoryChips .cat-chip').forEach(btn => {
    btn.classList.toggle('active', !isCustom && btn.textContent.includes(this.value));
  });
});

// =========================================================================
// LAYAR PILIH USAHA (LOGIN TANPA PASSWORD)
// =========================================================================
const rememberChk = document.getElementById('chkRememberBiz');
rememberChk.checked = localStorage.getItem(LS_REMEMBER_BIZ) === '1';
rememberChk.addEventListener('change', () => {
  localStorage.setItem(LS_REMEMBER_BIZ, rememberChk.checked ? '1' : '0');
  if (rememberChk.checked && hasEnteredApp) localStorage.setItem(LS_ACTIVE_BIZ, activeUnit);
});

window.openBizLogin = function () {
  if (!isDesktop()) toggleDrawer(false);
  renderBizLoginScreen();
  document.getElementById('btnLoginClose').classList.toggle('hidden', !hasEnteredApp);
  document.getElementById('bizLoginScreen').classList.remove('hidden');
  document.body.classList.add('login-open');
};

window.closeBizLogin = function () {
  document.getElementById('bizLoginScreen').classList.add('hidden');
  document.body.classList.remove('login-open');
};

window.selectBusiness = function (id) {
  if (id !== 'all' && !businesses[id]) id = getFirstBizId();
  activeUnit = id;
  hasEnteredApp = true;
  localStorage.setItem(LS_ACTIVE_BIZ, id);
  closeBizLogin();
  renderAll();
  toast(`Masuk ke ${unitLabel(id)}`);
};

function renderBizLoginScreen() {
  const list = getBizList();
  document.getElementById('bizCountLabel').textContent = `${list.length} usaha terdaftar`;
  const allToday = computeStats('all', 'today');
  const allDue = getDueStats('all').dueKasbon;

  const cardsHtml = list.map(b => {
    const stToday = computeStats(b.id, 'today');
    const stDue = getDueStats(b.id).dueKasbon;
    const isAct = hasEnteredApp && activeUnit === b.id;
    return `
      <button type="button" class="account-card" onclick="selectBusiness('${escapeHtml(b.id)}')" style="${isAct ? `border-color:${escapeHtml(b.color)};` : ''}">
        <div class="account-avatar" style="background:${escapeHtml(b.color || '#0f7b4f')}">${escapeHtml(initials(b.name))}</div>
        <div class="account-info">
          <strong>${escapeHtml(b.name)}</strong>
          <small>${escapeHtml(b.subtitle || 'Unit usaha catering')}</small>
          <div class="account-meta">Hari ini: ${formatRp(stToday.profit)}${stDue > 0 ? ` · ${stDue} tempo` : ''}</div>
        </div>
        <span class="account-arrow">›</span>
      </button>
    `;
  }).join('');

  const combinedCard = `
    <button type="button" class="account-card combined" onclick="selectBusiness('all')">
      <div class="account-avatar" style="background:#111827">∑</div>
      <div class="account-info">
        <strong>Semua Usaha (Gabungan)</strong>
        <small>Pantau total untung/rugi ${list.length} usaha</small>
        <div class="account-meta">Hari ini: ${formatRp(allToday.profit)}${allDue > 0 ? ` · ${allDue} tempo` : ''}</div>
      </div>
      <span class="account-arrow">›</span>
    </button>
  `;
  document.getElementById('bizAccountList').innerHTML = cardsHtml + combinedCard;
}

// =========================================================================
// DAFTAR / EDIT / HAPUS USAHA DINAMIS
// =========================================================================
function renderColorSwatches() {
  document.getElementById('bizColorGroup').innerHTML = COLOR_PALETTE.map(hex => `
    <button type="button" class="color-swatch ${selectedBizColor === hex ? 'selected' : ''}"
      style="background:${hex};" aria-label="Pilih warna ${hex}" onclick="pickBizColor('${hex}')"></button>
  `).join('');
}

window.pickBizColor = function (hex) { selectedBizColor = hex; renderColorSwatches(); };

window.openBizModal = function (id, source = 'settings') {
  editingBizId = id || null;
  bizModalSource = source;
  document.getElementById('bizForm').reset();

  if (editingBizId && businesses[editingBizId]) {
    const b = businesses[editingBizId];
    document.getElementById('bizModalTitle').textContent = 'Edit Usaha';
    document.getElementById('btnBizSubmit').textContent = 'Simpan Perubahan';
    document.getElementById('bizNameInput').value = b.name || '';
    document.getElementById('bizSubInput').value = b.subtitle || '';
    selectedBizColor = b.color || COLOR_PALETTE[0];
  } else {
    document.getElementById('bizModalTitle').textContent = 'Daftar Usaha Baru';
    document.getElementById('btnBizSubmit').textContent = 'Daftar & Simpan';
    selectedBizColor = COLOR_PALETTE[getBizList().length % COLOR_PALETTE.length];
  }
  renderColorSwatches();
  document.getElementById('bizModal').classList.remove('hidden');
};

document.getElementById('bizForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('bizNameInput').value.trim();
  const subtitle = document.getElementById('bizSubInput').value.trim() || 'Unit usaha catering';
  if (!name) return toast('Masukkan nama usaha', 'warn');

  (async () => {
    if (!bizLoadedFromServer) await bizRef.set(businesses);
    if (editingBizId) {
      await bizRef.child(editingBizId).update({ name, subtitle, color: selectedBizColor });
      closeModal('bizModal');
      toast('Info usaha diperbarui');
    } else {
      const newId = `biz_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
      await bizRef.child(newId).set({ name, subtitle, color: selectedBizColor, createdAt: Date.now() });
      closeModal('bizModal');
      if (bizModalSource === 'login') {
        selectBusiness(newId);
        toast(`Usaha "${name}" terdaftar & aktif!`);
      } else {
        toast(`Usaha "${name}" berhasil didaftarkan!`);
      }
    }
  })().catch(() => toast('Gagal menyimpan ke Firebase', 'warn'));
});

window.deleteBusiness = function (id) {
  const b = businesses[id];
  if (!b) return;
  if (getBizList().length <= 1) return toast('Minimal harus ada 1 usaha aktif', 'warn');

  const txCount = transactions.filter(t => getUnit(t) === id).length;
  if (txCount > 0) {
    toast(`Tidak bisa dihapus: masih ada ${txCount} transaksi di "${b.name}". Ubah namanya saja agar data aman.`, 'warn');
    return;
  }
  if (!confirm(`Hapus usaha "${b.name}"?`)) return;

  bizRef.child(id).remove().then(() => {
    if (activeUnit === id) activeUnit = 'all';
    localStorage.setItem(LS_ACTIVE_BIZ, activeUnit);
    toast(`Usaha "${b.name}" dihapus`);
  }).catch(() => toast('Gagal menghapus usaha', 'warn'));
};

// =========================================================================
// NAVIGASI DRAWER & TOPBAR
// =========================================================================
window.toggleDrawer = function (forceState) {
  const drawer = document.getElementById('sideDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  if (isDesktop()) {
    const shouldOpen = typeof forceState === 'boolean' ? forceState : !document.body.classList.contains('sidebar-open');
    document.body.classList.toggle('sidebar-open', shouldOpen);
    backdrop.classList.add('hidden');
  } else {
    const shouldOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
    drawer.classList.toggle('open', shouldOpen);
    backdrop.classList.toggle('hidden', !shouldOpen);
  }
};

document.getElementById('btnDashboardToggle').addEventListener('click', () => toggleDrawer());

window.addEventListener('resize', () => {
  if (isDesktop()) document.getElementById('drawerBackdrop').classList.add('hidden');
  else document.getElementById('sideDrawer').classList.remove('open');
});

window.navigate = function (view) {
  if (!VIEW_TITLES[view]) view = 'home';
  activeView = view;
  document.querySelectorAll('.page-view').forEach(v => v.classList.toggle('hidden', v.id !== `view-${view}`));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.bnav').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.getElementById('headerTitle').textContent = VIEW_TITLES[view];
  document.getElementById('activeUnitStrip').classList.toggle('hidden', view === 'pengaturan' || view === 'hpp');
  if (!isDesktop()) toggleDrawer(false);
  renderActiveView();
  window.scrollTo({ top: 0 });
};

document.querySelectorAll('.nav-item, .bnav').forEach(btn => {
  btn.addEventListener('click', () => navigate(btn.dataset.view));
});

function populateBusinessSelects() {
  const list = getBizList();
  const txSelect = document.getElementById('txUnit');
  const prevTx = txSelect.value;
  txSelect.innerHTML = list.map(b => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('');
  if (businesses[prevTx]) txSelect.value = prevTx;

  const remSelect = document.getElementById('remUnit');
  const prevRem = remSelect.value;
  remSelect.innerHTML = `<option value="all">Semua Usaha</option>` + list.map(b => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('');
  if (prevRem === 'all' || businesses[prevRem]) remSelect.value = prevRem;

  const expSelect = document.getElementById('exportUnitSelect');
  const prevExp = expSelect.value;
  expSelect.innerHTML = `<option value="all">Semua Usaha (Gabungan)</option>` + list.map(b => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('');
  if (prevExp === 'all' || businesses[prevExp]) expSelect.value = prevExp;
}

function syncUnitLabelsUI() {
  const obj = getBizObj(activeUnit);
  const col = obj.color || '#0f7b4f';

  document.getElementById('topBizDot').style.background = col;
  document.getElementById('topBizName').textContent = activeUnit === 'all' ? 'Semua' : obj.name;

  document.getElementById('stripBizDot').style.background = col;
  document.getElementById('stripBizName').textContent = obj.name;
  document.getElementById('stripBizSub').textContent = activeUnit === 'all'
    ? `Gabungan ${getBizList().length} usaha`
    : (obj.subtitle || 'Unit usaha aktif');

  const dAv = document.getElementById('drawerBizAvatar');
  dAv.style.background = col;
  dAv.textContent = activeUnit === 'all' ? '∑' : initials(obj.name);
  document.getElementById('drawerBizName').textContent = obj.name;
  document.getElementById('drawerBizSub').textContent = `${getBizList().length} usaha · ketuk ganti`;
  document.getElementById('drawerSubName').textContent = `${getBizList().length} Usaha Terdaftar`;

  const qBiz = getBizObj(activeUnit === 'all' ? getFirstBizId() : activeUnit);
  const qTag = document.getElementById('quickUnitTag');
  qTag.textContent = initials(qBiz.name);
  qTag.style.background = qBiz.color || '#0f7b4f';
  qTag.title = `Simpan cepat ke ${qBiz.name}`;

  populateBusinessSelects();
}

// =========================================================================
// FIREBASE SYNC
// =========================================================================
db.ref('.info/connected').on('value', (snap) => {
  const ok = snap.val() === true;
  const dot = document.getElementById('syncBadge');
  dot.className = `sync-dot ${ok ? 'online' : 'offline'}`;
  dot.title = ok ? 'Tersambung ke Firebase' : 'Menghubungkan...';
});

bizRef.on('value', (snap) => {
  const data = snap.val();
  if (data && Object.keys(data).length > 0) {
    businesses = data;
    bizLoadedFromServer = true;
    if (activeUnit !== 'all' && !businesses[activeUnit]) activeUnit = 'all';
    renderAll();
  } else {
    legacyUnitsRef.once('value').then((lsnap) => {
      const legacy = lsnap.val() || {};
      const seeded = {
        unit1: { id: 'unit1', name: legacy.unit1 || 'Usaha 1', subtitle: 'Unit Catering Utama', color: '#0f7b4f', createdAt: 1 },
        unit2: { id: 'unit2', name: legacy.unit2 || 'Usaha 2', subtitle: 'Unit Catering Tambahan', color: '#7e22ce', createdAt: 2 }
      };
      businesses = seeded;
      bizRef.set(seeded).catch(() => {});
      renderAll();
    });
  }
});

txRef.on('value', (snap) => {
  const data = snap.val();
  transactions = data ? Object.keys(data).map(k => ({ id: k, ...data[k], amount: Number(data[k].amount) || 0 })) : [];
  renderAll();
});

remRef.on('value', (snap) => {
  const data = snap.val();
  reminders = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
  renderBadges();
  renderHome();
  if (activeView === 'pengingat') renderPengingat();
});

function renderAll() {
  syncUnitLabelsUI();
  renderBadges();
  if (!document.getElementById('bizLoginScreen').classList.contains('hidden')) renderBizLoginScreen();
  renderActiveView();
}

function renderActiveView() {
  if (activeView === 'home') renderHome();
  else if (activeView === 'kasbon') renderKasbon();
  else if (activeView === 'laporan') renderLaporan();
  else if (activeView === 'saldo') renderSaldo();
  else if (activeView === 'neraca') renderNeraca();
  else if (activeView === 'riwayat') renderRiwayat();
  else if (activeView === 'pengingat') renderPengingat();
  else if (activeView === 'hpp') calcHPP();
  else if (activeView === 'pengaturan') renderBizManageList();
}

// =========================================================================
// KALKULASI KEUANGAN & KATEGORI
// =========================================================================
function inPeriod(dateStr, period) {
  if (period === 'all') return true;
  const d = parseLocalDate(dateStr);
  if (!d) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'today') return dateStr === todayStr();
  if (period === '7d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return d >= start && d <= today;
  }
  if (period === 'thisMonth') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  if (period === 'lastMonth') {
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return d.getFullYear() === lm.getFullYear() && d.getMonth() === lm.getMonth();
  }
  return true;
}

function computeStats(unitFilter = 'all', period = 'all') {
  let totalIn = 0, totalOut = 0, debtPaid = 0;
  let remRec = 0, remDebt = 0;
  const wallets = { 'Tunai': 0, 'Transfer Bank': 0, 'QRIS / E-Wallet': 0 };

  transactions.forEach(t => {
    const u = getUnit(t);
    if (unitFilter !== 'all' && u !== unitFilter) return;
    const m = METHODS.includes(t.method) ? t.method : 'Tunai';
    if (t.type === 'receivable') remRec += getRemaining(t);
    if (t.type === 'debt') remDebt += getRemaining(t);
    if (!inPeriod(t.date, period)) return;

    if (t.type === 'income' || t.type === 'receivable_payment') {
      totalIn += t.amount;
      wallets[m] += t.amount;
    } else if (t.type === 'expense') {
      totalOut += t.amount;
      wallets[m] -= t.amount;
    } else if (t.type === 'debt_payment') {
      debtPaid += t.amount;
      wallets[m] -= t.amount;
    }
  });

  const profit = totalIn - totalOut;
  const margin = totalIn > 0 ? (profit / totalIn) * 100 : 0;
  const totalCash = wallets['Tunai'] + wallets['Transfer Bank'] + wallets['QRIS / E-Wallet'];
  const aktiva = totalCash + remRec;
  const ekuitas = aktiva - remDebt;
  const netCashflow = totalIn - totalOut - debtPaid;

  return { totalIn, totalOut, profit, margin, debtPaid, remRec, remDebt, wallets, totalCash, aktiva, ekuitas, netCashflow };
}

function computeCategoryBreakdown(unitFilter, period, mode) {
  const buckets = new Map();
  transactions.forEach(t => {
    if (unitFilter !== 'all' && getUnit(t) !== unitFilter) return;
    if (!inPeriod(t.date, period)) return;

    if (mode === 'expense' && t.type !== 'expense') return;
    if (mode === 'income' && t.type !== 'income' && t.type !== 'receivable_payment') return;

    const rawCat = String(t.category || '').trim();
    const label = rawCat || (t.type === 'receivable_payment' ? 'Pelunasan Kasbon' : (mode === 'expense' ? 'Operasional Lain' : 'Pemasukan Lain'));
    const key = label.toLowerCase();

    if (!buckets.has(key)) buckets.set(key, { label, total: 0 });
    buckets.get(key).total += Number(t.amount) || 0;
  });

  return [...buckets.values()].filter(x => x.total > 0).sort((a, b) => b.total - a.total);
}

function getDueStats(unitFilter = 'all') {
  let dueKasbon = 0;
  let activeReminders = 0;
  const today = todayStr();

  transactions.forEach(t => {
    if (t.type !== 'receivable' && t.type !== 'debt') return;
    if (unitFilter !== 'all' && getUnit(t) !== unitFilter) return;
    if (getRemaining(t) <= 0) return;
    if (t.dueDate && t.dueDate <= today) dueKasbon++;
  });

  reminders.forEach(r => {
    if (r.done && r.repeat !== 'daily') return;
    if (r.repeat === 'daily' && r.doneDate === today) return;
    if (unitFilter !== 'all' && r.unit && r.unit !== 'all' && r.unit !== unitFilter) return;
    if (r.date <= today || r.repeat === 'daily') activeReminders++;
  });

  return { dueKasbon, activeReminders };
}

function renderBadges() {
  const { dueKasbon, activeReminders } = getDueStats(activeUnit);
  const totalAlert = dueKasbon + activeReminders;

  const kb = document.getElementById('navKasbonBadge');
  kb.textContent = dueKasbon;
  kb.classList.toggle('hidden', dueKasbon === 0);

  const rb = document.getElementById('navRemBadge');
  rb.textContent = totalAlert;
  rb.classList.toggle('hidden', totalAlert === 0);

  const bb = document.getElementById('bellBadge');
  bb.textContent = totalAlert;
  bb.classList.toggle('hidden', totalAlert === 0);
}

// =========================================================================
// 1. RENDER BERANDA
// =========================================================================
function renderHome() {
  const s = computeStats(activeUnit, 'today');
  const allS = computeStats(activeUnit, 'all');
  const { dueKasbon, activeReminders } = getDueStats(activeUnit);

  document.getElementById('homePeriodLabel').textContent = `Untung hari ini · ${unitLabel(activeUnit)}`;
  document.getElementById('homeProfit').textContent = formatRp(s.profit);
  document.getElementById('homeIncome').textContent = formatRp(s.totalIn);
  document.getElementById('homeExpense').textContent = formatRp(s.totalOut);
  document.getElementById('homePendingBadge').textContent = `Kasbon: ${formatRp(allS.remRec)}`;

  const strip = document.getElementById('homeReminderStrip');
  const msgs = [];
  if (dueKasbon > 0) msgs.push(`${dueKasbon} kasbon/tagihan jatuh tempo`);
  if (activeReminders > 0) msgs.push(`${activeReminders} pengingat hari ini`);
  if (msgs.length > 0) {
    strip.textContent = `🔔 ${msgs.join(' · ')} — ketuk untuk cek`;
    strip.classList.remove('hidden');
  } else {
    strip.classList.add('hidden');
  }
}

document.getElementById('quickNoteForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = document.getElementById('quickNoteInput').value.trim();
  if (!raw) return;

  const lower = raw.toLowerCase();
  let type = 'income';
  if (/^(keluar|beli|belanja|bayar)/.test(lower)) type = 'expense';
  else if (/^(kasbon|bon|piutang)/.test(lower)) type = 'receivable';
  else if (/^hutang/.test(lower)) type = 'debt';

  const rbMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*rb/);
  let amount = 0;
  if (rbMatch) {
    amount = Math.round(parseFloat(rbMatch[1].replace(',', '.')) * 1000);
  } else {
    const jtMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*jt/);
    if (jtMatch) amount = Math.round(parseFloat(jtMatch[1].replace(',', '.')) * 1000000);
    else {
      const numMatch = lower.match(/\d[\d.]*/);
      if (numMatch) amount = parseRp(numMatch[0]);
    }
  }

  if (!amount) {
    toast('Contoh: keluar 35rb gas / masuk 150rb nasi', 'warn');
    return;
  }

  const autoCat = detectQuickCategory(lower, type);
  const targetUnit = activeUnit === 'all' ? getFirstBizId() : activeUnit;
  txRef.push({
    type,
    unit: targetUnit,
    amount,
    description: raw,
    date: todayStr(),
    method: 'Tunai',
    category: autoCat,
    dueDate: '',
    phone: '',
    paidAmount: 0,
    paid: false,
    createdAt: Date.now()
  }).then(() => {
    document.getElementById('quickNoteInput').value = '';
    toast(`Tersimpan di ${unitLabel(targetUnit)} (${autoCat})`);
  }).catch(() => toast('Gagal menyimpan ke server', 'warn'));
});

// =========================================================================
// 2. RENDER KASBON & TAGIHAN USAHA
// =========================================================================
window.setKasbonTab = function (tab) {
  kasbonTab = tab;
  document.querySelectorAll('#kasbonSubTabs .chip').forEach(b => b.classList.toggle('active', b.dataset.ktab === tab));
  renderKasbon();
};

window.setKasbonStatus = function (st) {
  kasbonStatus = st;
  document.querySelectorAll('#kasbonStatusTabs .chip-sm').forEach(b => b.classList.toggle('active', b.dataset.kstatus === st));
  renderKasbon();
};

document.querySelectorAll('#kasbonSubTabs .chip').forEach(b => b.addEventListener('click', () => setKasbonTab(b.dataset.ktab)));
document.querySelectorAll('#kasbonStatusTabs .chip-sm').forEach(b => b.addEventListener('click', () => setKasbonStatus(b.dataset.kstatus)));
document.getElementById('kasbonSearch').addEventListener('input', renderKasbon);

function renderDueBadge(dueDate, isPaid) {
  if (isPaid) return { text: 'Lunas', cls: 'paid', border: '' };
  if (!dueDate) return { text: 'Tanpa jatuh tempo', cls: 'upcoming', border: '' };
  const diff = daysFromToday(dueDate);
  if (diff < 0) return { text: `Lewat ${Math.abs(diff)} hr (${formatDateID(dueDate)})`, cls: 'overdue', border: 'overdue-border' };
  if (diff === 0) return { text: `Jatuh tempo hari ini`, cls: 'today', border: 'today-border' };
  return { text: `Tempo ${formatDateID(dueDate)} (${diff} hr lagi)`, cls: 'upcoming', border: '' };
}

function renderKasbon() {
  const kw = (document.getElementById('kasbonSearch').value || '').toLowerCase();
  const base = transactions.filter(t => {
    if (t.type !== 'receivable' && t.type !== 'debt') return false;
    if (activeUnit !== 'all' && getUnit(t) !== activeUnit) return false;
    return true;
  });

  let sumRec = 0, cntRec = 0, sumDebt = 0, cntDebt = 0, cntDue = 0;
  base.forEach(t => {
    const rem = getRemaining(t);
    if (rem > 0) {
      if (t.type === 'receivable') { sumRec += rem; cntRec++; }
      else { sumDebt += rem; cntDebt++; }
      if (t.dueDate && daysFromToday(t.dueDate) <= 0) cntDue++;
    }
  });

  document.getElementById('kasbonSumRec').textContent = formatRp(sumRec);
  document.getElementById('kasbonCountRec').textContent = `${cntRec} aktif`;
  document.getElementById('kasbonSumDebt').textContent = formatRp(sumDebt);
  document.getElementById('kasbonCountDebt').textContent = `${cntDebt} aktif`;
  document.getElementById('kasbonDueCount').textContent = String(cntDue);

  const filtered = base.filter(t => {
    if (kasbonTab !== 'all' && t.type !== kasbonTab) return false;
    const rem = getRemaining(t);
    if (kasbonStatus === 'unpaid' && rem <= 0) return false;
    if (kasbonStatus === 'paid' && rem > 0) return false;
    if (kasbonStatus === 'due' && (rem <= 0 || !t.dueDate || daysFromToday(t.dueDate) > 0)) return false;
    if (kw) {
      const hay = `${t.description || ''} ${t.category || ''} ${t.phone || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  }).sort((a, b) => (a.dueDate ? daysFromToday(a.dueDate) : 9999) - (b.dueDate ? daysFromToday(b.dueDate) : 9999));

  const el = document.getElementById('kasbonListContainer');
  if (filtered.length === 0) {
    el.innerHTML = `<div class="empty-state">Tidak ada data kasbon/tagihan pada filter ini.</div>`;
    return;
  }

  el.innerHTML = filtered.map(t => {
    const rem = getRemaining(t);
    const paidAmt = getPaidAmt(t);
    const isPaid = rem <= 0;
    const u = getUnit(t);
    const due = renderDueBadge(t.dueDate, isPaid);
    const pct = t.amount > 0 ? Math.min(100, Math.round((paidAmt / t.amount) * 100)) : 0;
    const isDebt = t.type === 'debt';
    const waLabel = isDebt ? 'Konfirmasi WA' : 'Tagih WA';

    return `
      <div class="item-card ${due.border}">
        <div class="item-top">
          <div class="item-info">
            <strong>${escapeHtml(t.description)}</strong>
            <div class="item-meta">
              <span class="badge biz" style="background:${escapeHtml(unitColor(u))}">${escapeHtml(unitLabel(u))}</span>
              ${isDebt ? '<span class="badge debt">Hutang Usaha</span>' : ''}
              <span class="badge cat">${categoryIcon(t.category)} ${escapeHtml(t.category || 'Umum')}</span>
              <span class="badge ${due.cls}">${escapeHtml(due.text)}</span>
            </div>
            ${t.phone ? `<div class="tiny" style="margin-top:3px;">📱 ${escapeHtml(t.phone)}</div>` : ''}
          </div>
          <div class="item-amt">
            <strong class="${isPaid ? 'text-green' : (isDebt ? 'text-amber' : 'text-red')}">${formatRp(isPaid ? t.amount : rem)}</strong>
            <small>${isPaid ? 'Total lunas' : `dari ${formatRp(t.amount)}`}</small>
          </div>
        </div>
        ${!isPaid && paidAmt > 0 ? `<div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div><div class="tiny">Sudah dibayar ${formatRp(paidAmt)} (${pct}%)</div>` : ''}
        <div class="item-actions">
          ${!isPaid ? `<button type="button" class="btn-wa" onclick="tagihWA('${escapeHtml(t.id)}')">💬 ${waLabel}</button>` : ''}
          ${!isPaid ? `<button type="button" class="btn-xs green" onclick="openPayModal('${escapeHtml(t.id)}')">💵 Bayar / Cicil</button>` : ''}
          <button type="button" class="btn-xs" onclick="openEditTx('${escapeHtml(t.id)}')">Edit</button>
          <button type="button" class="btn-xs danger" onclick="deleteTx('${escapeHtml(t.id)}')">Hapus</button>
        </div>
      </div>
    `;
  }).join('');
}

window.tagihWA = function (id) {
  const t = transactions.find(x => x.id === id);
  if (!t) return;
  const rem = getRemaining(t);
  const uName = unitLabel(getUnit(t));
  const dueText = t.dueDate ? ` dengan jatuh tempo ${formatDateID(t.dueDate)}` : '';
  const msg = t.type === 'debt'
    ? `Halo ${t.description}, kami dari ${uName} ingin mengonfirmasi tagihan usaha sebesar ${formatRp(rem)}${dueText}. Terima kasih.`
    : `Halo ${t.description}, kami dari ${uName} mengingatkan tagihan/kasbon sebesar ${formatRp(rem)}${dueText} (${t.category || 'Pesanan'}). Mohon konfirmasi jika sudah melakukan pembayaran. Terima kasih.`;

  window.open(`https://wa.me/${formatWaPhone(t.phone)}?text=${encodeURIComponent(msg)}`, '_blank');
};

// =========================================================================
// 3. RENDER RINGKASAN LAPORAN (GRAFIK BULAT PENGELUARAN & PEMASUKAN)
// =========================================================================
document.getElementById('reportPeriodSelect').addEventListener('change', renderLaporan);

function renderPieSection({ canvasId, wrapId, emptyId, legendId, totalId, data, palette, oldInstance }) {
  if (oldInstance) oldInstance.destroy();
  const total = data.reduce((sum, x) => sum + x.total, 0);
  document.getElementById(totalId).textContent = formatRp(total);

  const wrap = document.getElementById(wrapId);
  const empty = document.getElementById(emptyId);
  const legend = document.getElementById(legendId);

  if (data.length === 0 || total <= 0) {
    wrap.classList.add('hidden');
    empty.classList.remove('hidden');
    legend.innerHTML = '';
    return null;
  }

  wrap.classList.remove('hidden');
  empty.classList.add('hidden');

  const colors = data.map((_, i) => palette[i % palette.length]);

  legend.innerHTML = data.map((item, i) => {
    const pct = ((item.total / total) * 100).toFixed(1);
    return `
      <div class="pie-legend-row">
        <div class="pie-leg-left">
          <span class="pie-dot" style="background:${colors[i]}"></span>
          <span class="pie-leg-name">${categoryIcon(item.label)} ${escapeHtml(item.label)}</span>
        </div>
        <div class="pie-leg-right">
          <strong>${formatRp(item.total)}</strong>
          <span class="pie-pct">${pct}%</span>
        </div>
      </div>
    `;
  }).join('');

  if (typeof Chart === 'undefined') return null;

  const ctx = document.getElementById(canvasId).getContext('2d');
  return new Chart(ctx, {
    type: 'pie',
    data: {
      labels: data.map(d => d.label),
      datasets: [{
        data: data.map(d => d.total),
        backgroundColor: colors,
        borderColor: '#ffffff',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              const val = Number(context.parsed) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
              return ` ${context.label}: ${formatRp(val)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

function renderLaporan() {
  const period = document.getElementById('reportPeriodSelect').value;
  const sAll = computeStats('all', period);
  const sActive = computeStats(activeUnit, period);

  document.getElementById('repTotalIn').textContent = formatRp(sActive.totalIn);
  document.getElementById('repTotalOut').textContent = formatRp(sActive.totalOut);
  const profEl = document.getElementById('repTotalProfit');
  profEl.textContent = formatRp(sActive.profit);
  profEl.className = sActive.profit >= 0 ? 'text-green' : 'text-red';
  document.getElementById('repTotalMargin').textContent = `${sActive.margin.toFixed(1)}%`;

  // Grafik Bulat Pengeluaran per Kategori (Gas, Gaji, Bensin, Bahan Baku, dll)
  const expData = computeCategoryBreakdown(activeUnit, period, 'expense');
  expChartInstance = renderPieSection({
    canvasId: 'expensePieChart',
    wrapId: 'expPieWrap',
    emptyId: 'expPieEmpty',
    legendId: 'expPieLegend',
    totalId: 'expChartTotal',
    data: expData,
    palette: EXPENSE_CHART_COLORS,
    oldInstance: expChartInstance
  });

  // Grafik Bulat Pemasukan per Kategori
  const incData = computeCategoryBreakdown(activeUnit, period, 'income');
  incChartInstance = renderPieSection({
    canvasId: 'incomePieChart',
    wrapId: 'incPieWrap',
    emptyId: 'incPieEmpty',
    legendId: 'incPieLegend',
    totalId: 'incChartTotal',
    data: incData,
    palette: INCOME_CHART_COLORS,
    oldInstance: incChartInstance
  });

  // Tabel Perbandingan Semua Usaha
  const unitIds = getAllReportUnitIds();
  const unitStats = unitIds.map(id => ({ id, name: unitLabel(id), color: unitColor(id), st: computeStats(id, period) }));

  document.getElementById('reportCompareBody').innerHTML = unitStats.map(({ id, name, color, st }) => `
    <tr style="${activeUnit === id ? 'background:#ecfdf5;' : ''}">
      <td><span class="biz-dot" style="display:inline-block;background:${escapeHtml(color)};margin-right:5px;"></span>${escapeHtml(name)}</td>
      <td class="text-green">${formatRp(st.totalIn)}</td>
      <td class="text-red">${formatRp(st.totalOut)}</td>
      <td class="${st.profit >= 0 ? 'text-green' : 'text-red'}">${formatRp(st.profit)}</td>
      <td>${st.margin.toFixed(1)}%</td>
      <td>${formatRp(st.remRec)}</td>
      <td>${formatRp(st.remDebt)}</td>
    </tr>
  `).join('') + `
    <tr class="row-total">
      <td>TOTAL (${unitIds.length} Usaha)</td>
      <td class="text-green">${formatRp(sAll.totalIn)}</td>
      <td class="text-red">${formatRp(sAll.totalOut)}</td>
      <td class="${sAll.profit >= 0 ? 'text-green' : 'text-red'}">${formatRp(sAll.profit)}</td>
      <td>${sAll.margin.toFixed(1)}%</td>
      <td>${formatRp(sAll.remRec)}</td>
      <td>${formatRp(sAll.remDebt)}</td>
    </tr>
  `;
}

// =========================================================================
// 4. RENDER SALDO PER METODE PEMBAYARAN
// =========================================================================
function renderSaldo() {
  const s = computeStats(activeUnit, 'all');
  const sAll = computeStats('all', 'all');

  document.getElementById('saldoUnitLabel').textContent = `Total Uang Kas · ${unitLabel(activeUnit)}`;
  document.getElementById('saldoGrandTotal').textContent = formatRp(s.totalCash);

  const icons = { 'Tunai': '💵', 'Transfer Bank': '🏦', 'QRIS / E-Wallet': '📱' };
  document.getElementById('saldoGridContainer').innerHTML = METHODS.map(m => `
    <div class="item-card">
      <div class="item-top" style="align-items:center;">
        <div class="item-info">
          <strong>${icons[m]} ${m}</strong>
          <div class="tiny">${escapeHtml(unitLabel(activeUnit))}</div>
        </div>
        <div class="item-amt">
          <strong class="${s.wallets[m] >= 0 ? 'text-green' : 'text-red'}">${formatRp(s.wallets[m])}</strong>
        </div>
      </div>
    </div>
  `).join('');

  const unitIds = getAllReportUnitIds();
  document.getElementById('saldoCompareBody').innerHTML = unitIds.map(id => {
    const su = computeStats(id, 'all');
    return `
      <tr style="${activeUnit === id ? 'background:#ecfdf5;' : ''}">
        <td><span class="biz-dot" style="display:inline-block;background:${escapeHtml(unitColor(id))};margin-right:5px;"></span>${escapeHtml(unitLabel(id))}</td>
        <td>${formatRp(su.wallets['Tunai'])}</td>
        <td>${formatRp(su.wallets['Transfer Bank'])}</td>
        <td>${formatRp(su.wallets['QRIS / E-Wallet'])}</td>
        <td><strong>${formatRp(su.totalCash)}</strong></td>
      </tr>
    `;
  }).join('') + `
    <tr class="row-total">
      <td>TOTAL</td>
      <td>${formatRp(sAll.wallets['Tunai'])}</td>
      <td>${formatRp(sAll.wallets['Transfer Bank'])}</td>
      <td>${formatRp(sAll.wallets['QRIS / E-Wallet'])}</td>
      <td class="text-green">${formatRp(sAll.totalCash)}</td>
    </tr>
  `;
}

// =========================================================================
// 5. RENDER NERACA & ARUS KAS
// =========================================================================
function renderNeraca() {
  const s = computeStats(activeUnit, 'all');
  document.getElementById('neracaUnitSub').textContent = `Data kumulatif · ${unitLabel(activeUnit)}`;

  document.getElementById('neracaBody').innerHTML = `
    <div class="kv-row"><span>Kas Tunai</span><strong>${formatRp(s.wallets['Tunai'])}</strong></div>
    <div class="kv-row"><span>Transfer Bank</span><strong>${formatRp(s.wallets['Transfer Bank'])}</strong></div>
    <div class="kv-row"><span>QRIS / E-Wallet</span><strong>${formatRp(s.wallets['QRIS / E-Wallet'])}</strong></div>
    <div class="kv-row"><span>Piutang / Kasbon Aktif</span><strong class="text-green">${formatRp(s.remRec)}</strong></div>
    <div class="kv-row total"><span>Total Aktiva</span><strong>${formatRp(s.aktiva)}</strong></div>
    <hr class="dashed" />
    <div class="kv-row"><span>Hutang Usaha Aktif</span><strong class="text-red">${formatRp(s.remDebt)}</strong></div>
    <div class="kv-row total"><span>Ekuitas / Modal Bersih</span><strong class="${s.ekuitas >= 0 ? 'text-green' : 'text-red'}">${formatRp(s.ekuitas)}</strong></div>
  `;

  document.getElementById('cashflowBody').innerHTML = `
    <div class="kv-row"><span>Kas Masuk (Penjualan & Lunas)</span><strong class="text-green">${formatRp(s.totalIn)}</strong></div>
    <div class="kv-row"><span>Kas Keluar (Operasional)</span><strong class="text-red">(${formatRp(s.totalOut)})</strong></div>
    <div class="kv-row"><span>Pembayaran Hutang Usaha</span><strong class="text-amber">(${formatRp(s.debtPaid)})</strong></div>
    <div class="kv-row total"><span>Arus Kas Bersih</span><strong class="${s.netCashflow >= 0 ? 'text-green' : 'text-red'}">${formatRp(s.netCashflow)}</strong></div>
  `;
}

// =========================================================================
// 6. RENDER BUKU BESAR & RIWAYAT CATATAN
// =========================================================================
document.getElementById('riwayatSearch').addEventListener('input', renderRiwayat);
document.getElementById('riwayatTypeFilter').addEventListener('change', renderRiwayat);
document.getElementById('riwayatCatFilter').addEventListener('change', renderRiwayat);

function syncRiwayatCatOptions() {
  const select = document.getElementById('riwayatCatFilter');
  const prev = select.value;
  const cats = getExistingCategoriesForType(null).sort((a, b) => a.localeCompare(b));
  select.innerHTML = `<option value="all">Semua Kategori</option>` +
    cats.map(c => `<option value="${escapeHtml(c.toLowerCase())}">${categoryIcon(c)} ${escapeHtml(c)}</option>`).join('');
  if (prev === 'all' || cats.some(c => c.toLowerCase() === prev)) select.value = prev;
  else select.value = 'all';
}

function renderRiwayat() {
  syncRiwayatCatOptions();
  const kw = (document.getElementById('riwayatSearch').value || '').toLowerCase();
  const tf = document.getElementById('riwayatTypeFilter').value;
  const cf = document.getElementById('riwayatCatFilter').value;

  const list = transactions
    .filter(t => activeUnit === 'all' || getUnit(t) === activeUnit)
    .filter(t => tf === 'all' || t.type === tf)
    .filter(t => cf === 'all' || String(t.category || '').trim().toLowerCase() === cf)
    .filter(t => !kw || `${t.description || ''} ${t.category || ''} ${t.method || ''}`.toLowerCase().includes(kw))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));

  document.getElementById('riwayatCount').textContent = `${list.length} transaksi · ${unitLabel(activeUnit)}`;
  const el = document.getElementById('riwayatList');
  if (list.length === 0) {
    el.innerHTML = `<div class="empty-state">Tidak ada catatan yang cocok.</div>`;
    return;
  }

  el.innerHTML = list.map(t => {
    const isIn = t.type === 'income' || t.type === 'receivable_payment';
    const isOut = t.type === 'expense' || t.type === 'debt_payment';
    const u = getUnit(t);
    const sign = isIn ? '+' : (isOut ? '−' : '');
    const cls = isIn ? 'text-green' : (isOut ? 'text-red' : 'text-amber');
    return `
      <div class="item-card">
        <div class="item-top">
          <div class="item-info">
            <strong>${escapeHtml(t.description)}</strong>
            <div class="item-meta">
              <span class="badge biz" style="background:${escapeHtml(unitColor(u))}">${escapeHtml(unitLabel(u))}</span>
              <span class="badge cat">${categoryIcon(t.category)} ${escapeHtml(t.category || 'Umum')}</span>
              <span>${formatDateID(t.date)}</span>
              <span>· ${escapeHtml(t.method || 'Tunai')}</span>
            </div>
          </div>
          <div class="item-amt">
            <strong class="${cls}">${sign}${formatRp(t.amount)}</strong>
            <small>${escapeHtml(TYPE_LABEL[t.type] || t.type)}</small>
          </div>
        </div>
        <div class="item-actions">
          ${t.receipt ? `<button type="button" class="btn-xs" onclick="viewReceipt('${escapeHtml(t.id)}')">🖼 Nota</button>` : ''}
          <button type="button" class="btn-xs" onclick="openEditTx('${escapeHtml(t.id)}')">Edit</button>
          <button type="button" class="btn-xs danger" onclick="deleteTx('${escapeHtml(t.id)}')">Hapus</button>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// 7. PENGINGAT
// =========================================================================
const REM_ICONS = { pesanan: '🍱', tutup_kas: '💵', tagih: '💬', belanja: '🛒', lainnya: '📌' };
const REM_LABELS = { pesanan: 'Pesanan', tutup_kas: 'Tutup Kas', tagih: 'Tagih Kasbon', belanja: 'Belanja', lainnya: 'Lainnya' };

function updateNotifUI() {
  const txt = document.getElementById('notifStatusText');
  const btn = document.getElementById('btnEnableNotif');
  if (!('Notification' in window)) {
    txt.textContent = 'Browser tidak mendukung notifikasi. Pakai tombol Kalender (.ics).';
    btn.classList.add('hidden');
  } else if (Notification.permission === 'granted') {
    txt.textContent = '✓ Aktif (berbunyi saat halaman web terbuka).';
    btn.textContent = 'Aktif';
    btn.disabled = true;
  } else if (Notification.permission === 'denied') {
    txt.textContent = 'Diblokir browser. Izinkan lewat setelan situs.';
    btn.classList.add('hidden');
  } else {
    txt.textContent = 'Belum aktif — ketuk Aktifkan untuk peringatan di browser.';
    btn.classList.remove('hidden');
  }
}

window.requestBrowserNotif = function () {
  if (!('Notification' in window)) return toast('Gunakan tombol Kalender HP (.ics)', 'warn');
  Notification.requestPermission().then(perm => {
    updateNotifUI();
    if (perm === 'granted') toast('Notifikasi browser diaktifkan!');
  });
};

function renderPengingat() {
  updateNotifUI();
  const today = todayStr();

  const dueList = transactions.filter(t => {
    if (t.type !== 'receivable' && t.type !== 'debt') return false;
    if (activeUnit !== 'all' && getUnit(t) !== activeUnit) return false;
    if (getRemaining(t) <= 0) return false;
    return t.dueDate && t.dueDate <= today;
  }).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  const autoEl = document.getElementById('reminderAutoDueList');
  autoEl.innerHTML = dueList.length === 0
    ? `<div class="empty-state">Tidak ada kasbon atau tagihan yang jatuh tempo hari ini.</div>`
    : dueList.map(t => {
        const diff = daysFromToday(t.dueDate);
        const rem = getRemaining(t);
        const u = getUnit(t);
        return `
          <div class="item-card ${diff < 0 ? 'overdue-border' : 'today-border'}">
            <div class="item-top">
              <div class="item-info">
                <strong>${escapeHtml(t.description)}</strong>
                <div class="item-meta">
                  <span class="badge biz" style="background:${escapeHtml(unitColor(u))}">${escapeHtml(unitLabel(u))}</span>
                  <span class="badge ${diff < 0 ? 'overdue' : 'today'}">${diff < 0 ? `Lewat ${Math.abs(diff)} hr` : 'Hari ini'}</span>
                </div>
              </div>
              <div class="item-amt"><strong class="text-red">${formatRp(rem)}</strong></div>
            </div>
            <div class="item-actions">
              <button type="button" class="btn-wa" onclick="tagihWA('${escapeHtml(t.id)}')">💬 Tagih WA</button>
              <button type="button" class="btn-xs green" onclick="openPayModal('${escapeHtml(t.id)}')">Bayar</button>
            </div>
          </div>
        `;
      }).join('');

  const custom = reminders
    .filter(r => activeUnit === 'all' || !r.unit || r.unit === 'all' || r.unit === activeUnit)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const activeCount = custom.filter(r => (r.repeat === 'daily' ? r.doneDate !== today : !r.done)).length;
  document.getElementById('reminderActiveCount').textContent = String(activeCount);

  const customEl = document.getElementById('reminderCustomList');
  customEl.innerHTML = custom.length === 0
    ? `<div class="empty-state">Belum ada jadwal. Tekan <b>+ Pengingat Pesanan</b> atau <b>+ Pengingat Tutup Kas</b>.</div>`
    : custom.map(r => {
        const isDone = r.repeat === 'daily' ? r.doneDate === today : !!r.done;
        const badgeCls = isDone ? 'paid' : (r.date < today && r.repeat !== 'daily' ? 'overdue' : (r.date === today || r.repeat === 'daily' ? 'today' : 'upcoming'));
        const badgeTxt = isDone ? 'Selesai' : (r.repeat === 'daily' ? `Harian · ${r.time}` : `${formatDateID(r.date)} · ${r.time}`);
        return `
          <div class="item-card" style="${isDone ? 'opacity:0.62;' : ''}">
            <div class="item-top">
              <div class="item-info">
                <strong>${REM_ICONS[r.type] || '📌'} ${escapeHtml(r.title)}</strong>
                <div class="item-meta">
                  <span class="badge ${badgeCls}">${escapeHtml(badgeTxt)}</span>
                  <span class="badge paid">${escapeHtml(REM_LABELS[r.type] || 'Pengingat')}</span>
                  ${r.unit && r.unit !== 'all' ? `<span class="badge biz" style="background:${escapeHtml(unitColor(r.unit))}">${escapeHtml(unitLabel(r.unit))}</span>` : ''}
                </div>
                ${r.note ? `<div class="tiny" style="margin-top:3px;">${escapeHtml(r.note)}</div>` : ''}
              </div>
            </div>
            <div class="item-actions">
              <button type="button" class="btn-xs ${isDone ? '' : 'green'}" onclick="toggleReminderDone('${escapeHtml(r.id)}')">${isDone ? 'Batal' : '✓ Selesai'}</button>
              <button type="button" class="btn-xs" onclick="downloadICS('${escapeHtml(r.id)}')">📅 Kalender HP</button>
              <button type="button" class="btn-xs" onclick="openEditRem('${escapeHtml(r.id)}')">Edit</button>
              <button type="button" class="btn-xs danger" onclick="deleteRem('${escapeHtml(r.id)}')">Hapus</button>
            </div>
          </div>
        `;
      }).join('');
}

window.openRemModal = function (presetType) {
  editingRemId = null;
  document.getElementById('remForm').reset();
  populateBusinessSelects();
  document.getElementById('remModalTitle').textContent = presetType === 'tutup_kas' ? 'Pengingat Tutup Kas' : 'Tambah Pengingat';
  document.getElementById('remType').value = presetType || 'pesanan';
  document.getElementById('remUnit').value = activeUnit;
  document.getElementById('remDate').value = todayStr();
  document.getElementById('remTime').value = presetType === 'tutup_kas' ? '20:00' : '08:00';
  document.getElementById('remRepeat').value = presetType === 'tutup_kas' ? 'daily' : 'once';
  if (presetType === 'tutup_kas') document.getElementById('remTitle').value = 'Tutup kas & cek saldo harian';
  document.getElementById('remModal').classList.remove('hidden');
};

window.openEditRem = function (id) {
  const r = reminders.find(x => x.id === id);
  if (!r) return;
  editingRemId = id;
  populateBusinessSelects();
  document.getElementById('remModalTitle').textContent = 'Edit Pengingat';
  document.getElementById('remType').value = r.type || 'lainnya';
  document.getElementById('remUnit').value = r.unit || 'all';
  document.getElementById('remTitle').value = r.title || '';
  document.getElementById('remDate').value = r.date || todayStr();
  document.getElementById('remTime').value = r.time || '08:00';
  document.getElementById('remRepeat').value = r.repeat || 'once';
  document.getElementById('remNote').value = r.note || '';
  document.getElementById('remModal').classList.remove('hidden');
};

document.getElementById('remForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    type: document.getElementById('remType').value,
    unit: document.getElementById('remUnit').value,
    title: document.getElementById('remTitle').value.trim(),
    date: document.getElementById('remDate').value,
    time: document.getElementById('remTime').value,
    repeat: document.getElementById('remRepeat').value,
    note: document.getElementById('remNote').value.trim()
  };

  if (editingRemId) {
    remRef.child(editingRemId).update(payload).then(() => { closeModal('remModal'); toast('Pengingat diperbarui'); });
  } else {
    payload.done = false;
    payload.doneDate = '';
    payload.createdAt = Date.now();
    remRef.push(payload).then(() => { closeModal('remModal'); toast('Pengingat ditambahkan'); });
  }
});

window.toggleReminderDone = function (id) {
  const r = reminders.find(x => x.id === id);
  if (!r) return;
  const today = todayStr();
  if (r.repeat === 'daily') remRef.child(id).update({ doneDate: r.doneDate === today ? '' : today });
  else remRef.child(id).update({ done: !r.done });
};

window.deleteRem = function (id) {
  if (confirm('Hapus pengingat ini?')) remRef.child(id).remove();
};

window.downloadICS = function (id) {
  const r = reminders.find(x => x.id === id);
  if (!r) return;
  const dateCompact = (r.date || todayStr()).replace(/-/g, '');
  const timeCompact = ((r.time || '08:00').replace(':', '')) + '00';
  const startDt = `${dateCompact}T${timeCompact}`;
  const endHour = String((parseInt((r.time || '08:00').split(':')[0], 10) + 1) % 24).padStart(2, '0');
  const endMin = (r.time || '08:00').split(':')[1] || '00';
  const endDt = `${dateCompact}T${endHour}${endMin}00`;
  const rrule = r.repeat === 'daily' ? '\r\nRRULE:FREQ=DAILY' : '';
  const desc = `${r.note || ''} (${unitLabel(r.unit || 'all')})`.replace(/\n/g, '\\n');

  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ALFIRZA Catering//ID',
    'BEGIN:VEVENT', `UID:alfirza-${r.id}@catering`,
    `DTSTART:${startDt}`, `DTEND:${endDt}${rrule}`,
    `SUMMARY:${r.title}`, `DESCRIPTION:${desc}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${r.title}`, 'TRIGGER:-PT10M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pengingat-alfirza-${dateCompact}.ics`;
  a.click();
  toast('File kalender (.ics) diunduh — buka untuk pasang alarm HP');
};

setInterval(() => {
  const today = todayStr();
  const nowTime = nowTimeStr();
  reminders.forEach(r => {
    const active = r.repeat === 'daily' ? (r.doneDate !== today) : (!r.done && r.date === today);
    if (!active || r.time !== nowTime) return;
    const key = `${r.id}-${today}-${nowTime}`;
    if (notifiedKeys.has(key)) return;
    notifiedKeys.add(key);

    toast(`⏰ Pengingat: ${r.title}`, 'warn');
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`ALFIRZA — ${REM_LABELS[r.type] || 'Pengingat'}`, { body: r.title });
    }
  });
}, 30000);

// =========================================================================
// 8. KALKULATOR HPP
// =========================================================================
['hppPortions', 'hppSell', 'hppIng', 'hppPack', 'hppOther'].forEach(id => {
  document.getElementById(id).addEventListener('input', (e) => {
    if (id !== 'hppPortions') e.target.value = formatRibuan(e.target.value);
    calcHPP();
  });
});

function calcHPP() {
  const p = Math.max(1, parseInt(document.getElementById('hppPortions').value, 10) || 1);
  const sell = parseRp(document.getElementById('hppSell').value);
  const totalCost = parseRp(document.getElementById('hppIng').value)
    + parseRp(document.getElementById('hppPack').value)
    + parseRp(document.getElementById('hppOther').value);
  const hpp = Math.round(totalCost / p);
  const profit = sell * p - totalCost;
  const margin = sell * p > 0 ? (profit / (sell * p)) * 100 : 0;

  document.getElementById('hppTotalCost').textContent = formatRp(totalCost);
  document.getElementById('hppPerUnit').textContent = formatRp(hpp);
  document.getElementById('hppProfitTotal').textContent = formatRp(profit);
  document.getElementById('hppMargin').textContent = `${margin.toFixed(1)}%`;
}

// =========================================================================
// 9. KELOLA USAHA & EXPORT
// =========================================================================
function renderBizManageList() {
  const list = getBizList();
  document.getElementById('bizManageList').innerHTML = list.map(b => {
    const txCount = transactions.filter(t => getUnit(t) === b.id).length;
    const stAll = computeStats(b.id, 'all');
    return `
      <div class="item-card">
        <div class="item-top" style="align-items:center;">
          <div class="account-avatar" style="background:${escapeHtml(b.color || '#0f7b4f')};width:38px;height:38px;border-radius:10px;font-size:0.86rem;">${escapeHtml(initials(b.name))}</div>
          <div class="item-info">
            <strong>${escapeHtml(b.name)}</strong>
            <div class="tiny">${escapeHtml(b.subtitle || '')} · ${txCount} transaksi</div>
          </div>
          <div class="item-amt">
            <strong class="${stAll.profit >= 0 ? 'text-green' : 'text-red'}">${formatRp(stAll.profit)}</strong>
            <small>Total laba</small>
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="btn-xs green" onclick="selectBusiness('${escapeHtml(b.id)}');navigate('home');">Masuk</button>
          <button type="button" class="btn-xs" onclick="openBizModal('${escapeHtml(b.id)}', 'settings')">Edit</button>
          <button type="button" class="btn-xs danger" onclick="deleteBusiness('${escapeHtml(b.id)}')">Hapus</button>
        </div>
      </div>
    `;
  }).join('');
}

window.exportMutasiPDF = function () {
  if (!window.jspdf) return toast('Modul PDF belum siap, cek koneksi', 'warn');
  const scope = activeView === 'pengaturan' ? document.getElementById('exportUnitSelect').value : activeUnit;
  const rowsData = transactions.filter(t => scope === 'all' || getUnit(t) === scope);
  if (rowsData.length === 0) return toast('Belum ada data untuk diexport', 'warn');

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const s = computeStats(scope, 'all');

  doc.setFillColor(15, 123, 79);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(`ALFIRZA CATERING — ${unitLabel(scope)}`, 14, 15);

  doc.setTextColor(17, 24, 39);
  doc.setFontSize(9);
  doc.text(`Masuk: ${formatRp(s.totalIn)} | Keluar: ${formatRp(s.totalOut)} | Untung: ${formatRp(s.profit)} | Kasbon: ${formatRp(s.remRec)}`, 14, 32);

  const body = [...rowsData]
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .map(t => [t.date || '-', unitLabel(getUnit(t)), TYPE_LABEL[t.type] || t.type, t.category || '-', t.description || '-', t.method || 'Tunai', formatRp(t.amount)]);

  doc.autoTable({ startY: 38, head: [['Tanggal', 'Usaha', 'Jenis', 'Kategori', 'Keterangan', 'Metode', 'Nominal']], body, styles: { fontSize: 7.5 } });
  doc.save(`laporan-alfirza-${scope}-${todayStr()}.pdf`);
};

window.exportCSV = function () {
  const scope = document.getElementById('exportUnitSelect').value;
  const rowsData = transactions.filter(t => scope === 'all' || getUnit(t) === scope);
  if (rowsData.length === 0) return toast('Belum ada data', 'warn');
  const rows = rowsData.map(t => [
    t.date, `"${unitLabel(getUnit(t)).replace(/"/g, '""')}"`, t.type,
    `"${(t.category || '').replace(/"/g, '""')}"`,
    `"${(t.description || '').replace(/"/g, '""')}"`, t.method || 'Tunai', t.amount, t.dueDate || '', t.phone || ''
  ].join(','));
  const blob = new Blob([['Tanggal,Usaha,Jenis,Kategori,Keterangan,Metode,Nominal,JatuhTempo,WA', ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `alfirza-${scope}-${todayStr()}.csv`;
  a.click();
};

window.resetAllData = function () {
  if (!confirm('Hapus SEMUA data transaksi? Tindakan ini tidak bisa dibatalkan.')) return;
  if (!confirm('Yakin hapus permanen?')) return;
  txRef.remove().then(() => toast('Semua transaksi dihapus'));
};

// =========================================================================
// MODAL TRANSAKSI, BAYAR/CICIL & KOMPRES NOTA
// =========================================================================
function updateTxFormFields(keepCategory = false) {
  const t = document.getElementById('txType').value;
  const isCredit = t === 'receivable' || t === 'debt';
  document.getElementById('txDueGroup').style.display = isCredit ? 'block' : 'none';
  document.getElementById('txPhoneGroup').style.display = isCredit ? 'block' : 'none';
  document.getElementById('txDescLabel').textContent = t === 'receivable'
    ? 'Nama Pelanggan / Instansi'
    : (t === 'debt' ? 'Nama Supplier / Usaha' : 'Nama / Keterangan');
  const descEl = document.getElementById('txDesc');
  descEl.placeholder = t === 'expense'
    ? 'Contoh: Beli gas 3kg / Gaji karyawan / Bensin'
    : (t === 'income' ? 'Contoh: Pesanan 40 box Bu Sari' : 'Contoh: Bu Siti / Supplier Ayam');
  populateCategorySelect(t, keepCategory ? getSelectedCategoryValue() : '');
}

document.getElementById('txType').addEventListener('change', () => updateTxFormFields(false));
document.getElementById('txAmount').addEventListener('input', function () { this.value = formatRibuan(this.value); });
document.getElementById('payAmount').addEventListener('input', function () { this.value = formatRibuan(this.value); });

document.getElementById('txReceipt').addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 800;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      pendingReceipt = canvas.toDataURL('image/jpeg', 0.65);
      document.getElementById('txReceiptInfo').textContent = '✓ Foto nota siap disimpan';
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

window.openTxModal = function (type) {
  editingTxId = null;
  pendingReceipt = '';
  document.getElementById('txForm').reset();
  populateBusinessSelects();
  document.getElementById('txModalTitle').textContent = 'Catat Transaksi';
  document.getElementById('txType').value = type || 'income';
  document.getElementById('txUnit').value = activeUnit === 'all' ? getFirstBizId() : activeUnit;
  document.getElementById('txDate').value = todayStr();
  document.getElementById('txReceiptInfo').textContent = '';
  updateTxFormFields(false);
  document.getElementById('txModal').classList.remove('hidden');
};

window.openEditTx = function (id) {
  const t = transactions.find(x => x.id === id);
  if (!t) return;
  editingTxId = id;
  pendingReceipt = t.receipt || '';
  populateBusinessSelects();
  document.getElementById('txModalTitle').textContent = 'Edit Transaksi';
  document.getElementById('txType').value = t.type;
  const u = getUnit(t);
  if (businesses[u]) document.getElementById('txUnit').value = u;
  document.getElementById('txAmount').value = formatRibuan(String(t.amount));
  document.getElementById('txDesc').value = t.description || '';
  document.getElementById('txDate').value = t.date || todayStr();
  document.getElementById('txMethod').value = t.method || 'Tunai';
  document.getElementById('txDueDate').value = t.dueDate || '';
  document.getElementById('txPhone').value = t.phone || '';
  document.getElementById('txReceiptInfo').textContent = t.receipt ? '✓ Sudah ada foto nota' : '';
  updateTxFormFields(false);
  populateCategorySelect(t.type, t.category || '');
  document.getElementById('txModal').classList.remove('hidden');
};

document.getElementById('txForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const amount = parseRp(document.getElementById('txAmount').value);
  if (!amount) return toast('Masukkan nominal yang valid', 'warn');

  const payload = {
    type: document.getElementById('txType').value,
    unit: document.getElementById('txUnit').value || getFirstBizId(),
    amount,
    description: document.getElementById('txDesc').value.trim(),
    date: document.getElementById('txDate').value,
    method: document.getElementById('txMethod').value,
    category: getSelectedCategoryValue(),
    dueDate: document.getElementById('txDueDate').value || '',
    phone: document.getElementById('txPhone').value.trim(),
    receipt: pendingReceipt
  };

  if (editingTxId) {
    const existing = transactions.find(x => x.id === editingTxId);
    const paidAmt = existing ? getPaidAmt(existing) : 0;
    payload.paidAmount = Math.min(amount, paidAmt);
    payload.paid = (payload.type === 'receivable' || payload.type === 'debt') ? payload.paidAmount >= amount : false;
    txRef.child(editingTxId).update(payload).then(() => { closeModal('txModal'); toast('Catatan diperbarui'); });
  } else {
    payload.paidAmount = 0;
    payload.paid = false;
    payload.createdAt = Date.now();
    txRef.push(payload).then(() => { closeModal('txModal'); toast('Catatan tersimpan'); });
  }
});

window.openPayModal = function (id) {
  const t = transactions.find(x => x.id === id);
  if (!t) return;
  const rem = getRemaining(t);
  payingTxId = id;
  document.getElementById('payTxLabel').textContent = `${t.description} (${unitLabel(getUnit(t))})`;
  document.getElementById('payTxRemaining').textContent = formatRp(rem);
  document.getElementById('payAmount').value = formatRibuan(String(rem));
  document.getElementById('payDate').value = todayStr();
  document.getElementById('payMethod').value = t.method || 'Tunai';
  document.getElementById('payNote').value = '';
  document.getElementById('payModal').classList.remove('hidden');
};

document.getElementById('payForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = transactions.find(x => x.id === payingTxId);
  if (!t) return;
  const rem = getRemaining(t);
  const payAmt = parseRp(document.getElementById('payAmount').value);
  if (!payAmt || payAmt > rem) return toast(`Nominal harus antara Rp 1 dan ${formatRp(rem)}`, 'warn');

  const newPaid = getPaidAmt(t) + payAmt;
  const isNowPaid = newPaid >= t.amount;
  const note = document.getElementById('payNote').value.trim();

  txRef.child(t.id).update({ paidAmount: newPaid, paid: isNowPaid });
  txRef.push({
    type: t.type === 'debt' ? 'debt_payment' : 'receivable_payment',
    refId: t.id,
    unit: getUnit(t),
    amount: payAmt,
    description: `${isNowPaid ? 'Pelunasan' : 'Cicilan'}: ${t.description}${note ? ' (' + note + ')' : ''}`,
    date: document.getElementById('payDate').value,
    method: document.getElementById('payMethod').value,
    category: t.type === 'debt' ? 'Bayar Hutang' : 'Pelunasan Kasbon',
    createdAt: Date.now()
  }).then(() => {
    closeModal('payModal');
    toast(isNowPaid ? 'Tagihan lunas!' : 'Cicilan tercatat');
  });
});

window.deleteTx = function (id) {
  const t = transactions.find(x => x.id === id);
  if (!t || !confirm(`Hapus "${t.description}"?`)) return;

  if ((t.type === 'receivable_payment' || t.type === 'debt_payment') && t.refId) {
    const parent = transactions.find(x => x.id === t.refId);
    if (parent) {
      const updatedPaid = Math.max(0, getPaidAmt(parent) - t.amount);
      txRef.child(parent.id).update({ paidAmount: updatedPaid, paid: updatedPaid >= parent.amount });
    }
  }
  txRef.child(id).remove().then(() => toast('Catatan dihapus'));
};

window.viewReceipt = function (id) {
  const t = transactions.find(x => x.id === id);
  if (!t || !t.receipt) return;
  document.getElementById('receiptTitle').textContent = t.description;
  document.getElementById('receiptImg').src = t.receipt;
  document.getElementById('receiptModal').classList.remove('hidden');
};

window.closeModal = function (id) { document.getElementById(id).classList.add('hidden'); };
window.closeModalOnBg = function (e, id) { if (e.target.id === id) closeModal(id); };

// =========================================================================
// INISIALISASI AWAL
// =========================================================================
if (isDesktop()) document.body.classList.add('sidebar-open');

const savedRemember = localStorage.getItem(LS_REMEMBER_BIZ) === '1';
const savedBiz = localStorage.getItem(LS_ACTIVE_BIZ);
if (savedRemember && savedBiz) {
  activeUnit = savedBiz;
  hasEnteredApp = true;
  closeBizLogin();
} else {
  openBizLogin();
}
renderAll();