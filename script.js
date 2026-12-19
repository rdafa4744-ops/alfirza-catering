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
const transactionsRef = db.ref('alfirza_transactions');
const brandRef = db.ref('alfirza_brand');

const CATEGORIES = {
  income: [
    'Pesanan Catering / Prasmanan',
    'Pesanan Nasi Box / Snack',
    'DP / Uang Muka Pesanan',
    'Pelunasan Pesanan',
    'Sewa Alat Catering',
    'Modal Masuk',
    'Lainnya'
  ],
  expense: [
    'Bahan Baku Masakan',
    'Kemasan / Box / Plastik',
    'Gas, Listrik & Air',
    'Gaji / Upah Tim Dapur',
    'Transportasi & Pengiriman',
    'Peralatan Dapur',
    'Operasional & Promosi',
    'Lainnya'
  ],
  receivable: [
    'Tagihan Pesanan Prasmanan',
    'Tagihan Pesanan Nasi Box',
    'Sisa Pelunasan Acara',
    'Piutang Sewa Alat',
    'Piutang Lainnya'
  ],
  receivable_payment: [
    'Pelunasan Tagihan Prasmanan',
    'Pelunasan Tagihan Nasi Box',
    'Cicilan Piutang Pelanggan',
    'Pelunasan Piutang Lainnya'
  ],
  debt: [
    'Hutang Belanja Bahan (Tempo)',
    'Hutang Supplier Kemasan',
    'Pinjaman Modal Usaha',
    'Cicilan Peralatan Dapur',
    'Hutang Lainnya'
  ],
  debt_payment: [
    'Bayar Hutang Bahan (Tempo)',
    'Bayar Supplier Kemasan',
    'Cicilan Pinjaman Modal',
    'Cicilan Peralatan Dapur',
    'Pelunasan Hutang Lainnya'
  ]
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

let transactions = [];
let editingId = null;
let pendingReceiptBase64 = '';
let financeChart = null;
let expensePieChart = null;
let activeTab = 'monthly';

// Elemen Pop-Up Sidebar Kiri
const leftDrawer = document.getElementById('leftDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const btnOpenDrawer = document.getElementById('btnOpenDrawer');
const btnCloseDrawer = document.getElementById('btnCloseDrawer');
const activePageLabel = document.getElementById('activePageLabel');

// Navigasi View
const navButtons = document.querySelectorAll('.drawer-nav .nav-btn');
const viewDashboard = document.getElementById('viewDashboard');
const viewTransactions = document.getElementById('viewTransactions');
const viewHpp = document.getElementById('viewHpp');
const viewReports = document.getElementById('viewReports');
const viewRecap = document.getElementById('viewRecap');

window.openDrawer = function () {
  leftDrawer.classList.add('open');
  drawerOverlay.classList.add('active');
  leftDrawer.setAttribute('aria-hidden', 'false');
};

window.closeDrawer = function () {
  leftDrawer.classList.remove('open');
  drawerOverlay.classList.remove('active');
  leftDrawer.setAttribute('aria-hidden', 'true');
};

window.switchView = function (viewName) {
  navButtons.forEach(btn => {
    const isActive = btn.dataset.view === viewName;
    btn.classList.toggle('active', isActive);
    if (isActive && activePageLabel) {
      activePageLabel.textContent = btn.dataset.label || viewName;
    }
  });
  viewDashboard.classList.toggle('hidden', viewName !== 'dashboard');
  viewTransactions.classList.toggle('hidden', viewName !== 'transactions');
  viewHpp.classList.toggle('hidden', viewName !== 'hpp');
  viewReports.classList.toggle('hidden', viewName !== 'reports');
  viewRecap.classList.toggle('hidden', viewName !== 'recap');

  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'reports') renderFinancialReports();
  closeDrawer();
};

btnOpenDrawer.addEventListener('click', openDrawer);
btnCloseDrawer.addEventListener('click', closeDrawer);
drawerOverlay.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (leftDrawer.classList.contains('open')) closeDrawer();
    closeReceiptModal();
  }
});

navButtons.forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

// Tab Laporan Keuangan
const reportTabButtons = document.querySelectorAll('.report-tab-btn');
const reportViews = {
  pnl: document.getElementById('reportPnl'),
  balance: document.getElementById('reportBalance'),
  ledger: document.getElementById('reportLedger'),
  cashflow: document.getElementById('reportCashflow')
};

reportTabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    reportTabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.report;
    Object.keys(reportViews).forEach(key => {
      reportViews[key].classList.toggle('hidden', key !== target);
    });
  });
});

// Elemen DOM Brand / Header
const syncStatusEl = document.getElementById('syncStatus');
const brandLogoEl = document.getElementById('brandLogo');
const drawerLogoEl = document.getElementById('drawerLogo');
const logoUploadInput = document.getElementById('logoUpload');
const brandTitleEl = document.getElementById('brandTitle');
const brandSubtitleEl = document.getElementById('brandSubtitle');

// Elemen DOM Form Transaksi
const form = document.getElementById('transactionForm');
const formTitleEl = document.getElementById('formTitle');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const btnSubmitTx = document.getElementById('btnSubmitTx');
const typeSelect = document.getElementById('type');
const dateInput = document.getElementById('date');
const methodSelect = document.getElementById('method');
const categorySelect = document.getElementById('category');
const amountInput = document.getElementById('amount');
const dueDateGroup = document.getElementById('dueDateGroup');
const dueDateInput = document.getElementById('dueDate');
const receiptInput = document.getElementById('receiptInput');
const receiptStatusEl = document.getElementById('receiptStatus');
const descriptionInput = document.getElementById('description');

// Elemen DOM Dashboard
const dashIncomeEl = document.getElementById('dashIncome');
const dashExpenseEl = document.getElementById('dashExpense');
const dashReceivableEl = document.getElementById('dashReceivable');
const dashReceivableStatusEl = document.getElementById('dashReceivableStatus');
const dashDebtEl = document.getElementById('dashDebt');
const dashDebtStatusEl = document.getElementById('dashDebtStatus');
const dashIncomeCountEl = document.getElementById('dashIncomeCount');
const dashExpenseCountEl = document.getElementById('dashExpenseCount');
const dashProfitEl = document.getElementById('dashProfit');
const dashProfitCardEl = document.getElementById('dashProfitCard');
const dashProfitStatusEl = document.getElementById('dashProfitStatus');
const dashMarginEl = document.getElementById('dashMargin');
const dashMarginHealthEl = document.getElementById('dashMarginHealth');

const dashTotalAktivaEl = document.getElementById('dashTotalAktiva');
const dashTotalKewajibanEl = document.getElementById('dashTotalKewajiban');
const dashTotalEkuitasEl = document.getElementById('dashTotalEkuitas');
const dashNetCashFlowEl = document.getElementById('dashNetCashFlow');

const walletCashEl = document.getElementById('walletCash');
const walletBankEl = document.getElementById('walletBank');
const walletEwalletEl = document.getElementById('walletEwallet');

const ratioPercentEl = document.getElementById('ratioPercent');
const ratioBarEl = document.getElementById('ratioBar');

const recentTableBody = document.getElementById('recentTableBody');
const recentEmptyMsg = document.getElementById('recentEmptyMsg');

// Elemen DOM Rekapan & Riwayat
const recapYearSelect = document.getElementById('recapYearSelect');
const chartTitleEl = document.getElementById('chartTitle');
const recapSubtitleEl = document.getElementById('recapSubtitle');
const monthlyRecapView = document.getElementById('monthlyRecapView');
const yearlyRecapView = document.getElementById('yearlyRecapView');
const monthlyTableBody = document.getElementById('monthlyTableBody');
const yearlyTableBody = document.getElementById('yearlyTableBody');
const tabButtons = document.querySelectorAll('.tab-btn');

const tableBody = document.getElementById('transactionTableBody');
const emptyMessage = document.getElementById('emptyMessage');
const searchInput = document.getElementById('searchInput');
const filterType = document.getElementById('filterType');
const filterMonth = document.getElementById('filterMonth');
const btnExport = document.getElementById('btnExport');
const btnExportPDF = document.getElementById('btnExportPDF');
const btnReset = document.getElementById('btnReset');

// Status Koneksi Firebase
db.ref('.info/connected').on('value', (snap) => {
  syncStatusEl.textContent = snap.val() === true ? '● Terhubung' : '○ Menghubungkan...';
});

transactionsRef.on('value', (snapshot) => {
  const data = snapshot.val();
  transactions = data
    ? Object.keys(data).map((key) => ({ id: key, ...data[key] }))
    : [];
  renderAll();
}, () => {
  syncStatusEl.textContent = '⚠ Gagal terhubung';
});

brandRef.on('value', (snapshot) => {
  const savedBrand = snapshot.val();
  if (!savedBrand) return;
  if (savedBrand.logo) {
    brandLogoEl.src = savedBrand.logo;
    if (drawerLogoEl) drawerLogoEl.src = savedBrand.logo;
  }
  if (savedBrand.title && document.activeElement !== brandTitleEl) {
    brandTitleEl.textContent = savedBrand.title;
  }
  if (savedBrand.subtitle && document.activeElement !== brandSubtitleEl) {
    brandSubtitleEl.textContent = savedBrand.subtitle;
  }
});

function saveBrandSettings() {
  brandRef.set({
    logo: brandLogoEl.src,
    title: brandTitleEl.textContent.trim(),
    subtitle: brandSubtitleEl.textContent.trim()
  });
}

function compressImageFile(file, maxSize, callback) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      if (width > height && width > maxSize) {
        height = Math.round((height * maxSize) / width);
        width = maxSize;
      } else if (height > maxSize) {
        width = Math.round((width * maxSize) / height);
        height = maxSize;
      }
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      callback(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

logoUploadInput.addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;
  compressImageFile(file, 250, (dataUrl) => {
    brandLogoEl.src = dataUrl;
    if (drawerLogoEl) drawerLogoEl.src = dataUrl;
    saveBrandSettings();
  });
});

receiptInput.addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;
  receiptStatusEl.textContent = 'Memproses gambar nota...';
  compressImageFile(file, 650, (dataUrl) => {
    pendingReceiptBase64 = dataUrl;
    receiptStatusEl.textContent = '✓ Foto nota siap disimpan';
  });
});

brandTitleEl.addEventListener('blur', saveBrandSettings);
brandSubtitleEl.addEventListener('blur', saveBrandSettings);

function getTodayLocalDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatRupiah(num) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(num);
}

function formatRibuan(angkaString) {
  const cleanNumber = angkaString.replace(/\D/g, '');
  return cleanNumber ? cleanNumber.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
}

amountInput.addEventListener('input', function () {
  this.value = formatRibuan(this.value);
});

function updateCategories() {
  categorySelect.innerHTML = '';
  const list = CATEGORIES[typeSelect.value] || CATEGORIES.income;
  list.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });

  // Tampilkan kolom Jatuh Tempo hanya untuk Hutang atau Piutang
  const showDue = typeSelect.value === 'debt' || typeSelect.value === 'receivable';
  dueDateGroup.style.opacity = showDue ? '1' : '0.55';
  if (!showDue && !editingId) dueDateInput.value = '';
}

function getTypeMeta(type) {
  switch (type) {
    case 'income':
      return { label: 'Pemasukan', short: 'Masuk', badge: 'badge-income', color: '#059669', sign: '+' };
    case 'expense':
      return { label: 'Pengeluaran', short: 'Keluar', badge: 'badge-expense', color: '#dc2626', sign: '-' };
    case 'receivable':
      return { label: 'Piutang Pelanggan', short: 'Piutang', badge: 'badge-receivable', color: '#0284c7', sign: '+' };
    case 'receivable_payment':
      return { label: 'Pelunasan Piutang', short: 'Lunas Piutang', badge: 'badge-income', color: '#059669', sign: '+' };
    case 'debt':
      return { label: 'Tambah Hutang', short: 'Hutang', badge: 'badge-debt', color: '#d97706', sign: '+' };
    case 'debt_payment':
      return { label: 'Bayar Hutang', short: 'Bayar Hutang', badge: 'badge-debt', color: '#d97706', sign: '-' };
    default:
      return { label: type, short: type, badge: 'badge-neutral', color: '#334155', sign: '' };
  }
}

function calculateSummary() {
  const incomeList = transactions.filter(t => t.type === 'income');
  const expenseList = transactions.filter(t => t.type === 'expense');
  const receivableList = transactions.filter(t => t.type === 'receivable');
  const receivablePaidList = transactions.filter(t => t.type === 'receivable_payment');
  const debtList = transactions.filter(t => t.type === 'debt');
  const debtPaymentList = transactions.filter(t => t.type === 'debt_payment');

  const totalDirectIncome = incomeList.reduce((s, t) => s + t.amount, 0);
  const totalReceivablePaid = receivablePaidList.reduce((s, t) => s + t.amount, 0);
  const totalIncome = totalDirectIncome + totalReceivablePaid;

  const totalExpense = expenseList.reduce((s, t) => s + t.amount, 0);
  const totalReceivableAdded = receivableList.reduce((s, t) => s + t.amount, 0);
  const remainingReceivable = Math.max(0, totalReceivableAdded - totalReceivablePaid);

  const totalDebtAdded = debtList.reduce((s, t) => s + t.amount, 0);
  const totalDebtPaid = debtPaymentList.reduce((s, t) => s + t.amount, 0);
  const remainingDebt = Math.max(0, totalDebtAdded - totalDebtPaid);

  const profit = totalIncome - totalExpense;

  const wallets = { 'Tunai': 0, 'Transfer Bank': 0, 'QRIS / E-Wallet': 0 };
  transactions.forEach(t => {
    const m = t.method || 'Tunai';
    if (wallets[m] === undefined) wallets[m] = 0;
    if (t.type === 'income' || t.type === 'receivable_payment') wallets[m] += t.amount;
    else if (t.type === 'expense' || t.type === 'debt_payment') wallets[m] -= t.amount;
  });

  const totalCash = Object.values(wallets).reduce((s, v) => s + v, 0);
  const totalAktiva = totalCash + remainingReceivable;
  const totalEkuitas = totalAktiva - remainingDebt;
  const netCashFlow = totalIncome - totalExpense - totalDebtPaid;

  return {
    incomeList, expenseList, receivableList, receivablePaidList, debtList, debtPaymentList,
    totalIncome, totalExpense, remainingReceivable, totalReceivablePaid,
    remainingDebt, totalDebtPaid, profit, wallets, totalCash, totalAktiva, totalEkuitas, netCashFlow
  };
}

function populateYearSelect() {
  const currentYear = new Date().getFullYear().toString();
  const yearsSet = new Set([currentYear]);
  transactions.forEach(t => {
    if (t.date && t.date.length >= 4) yearsSet.add(t.date.slice(0, 4));
  });
  const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);
  const prev = recapYearSelect.value || currentYear;
  recapYearSelect.innerHTML = '';
  sortedYears.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = `Tahun ${y}`;
    recapYearSelect.appendChild(opt);
  });
  if (sortedYears.includes(prev)) recapYearSelect.value = prev;
}

// =========================================================
// RENDER DASHBOARD
// =========================================================
function renderDashboard() {
  const s = calculateSummary();

  dashIncomeEl.textContent = formatRupiah(s.totalIncome);
  dashExpenseEl.textContent = formatRupiah(s.totalExpense);
  dashReceivableEl.textContent = formatRupiah(s.remainingReceivable);
  dashDebtEl.textContent = formatRupiah(s.remainingDebt);

  dashIncomeCountEl.textContent = `${s.incomeList.length + s.receivablePaidList.length} transaksi masuk`;
  dashExpenseCountEl.textContent = `${s.expenseList.length} transaksi keluar`;
  dashReceivableStatusEl.textContent = s.remainingReceivable > 0
    ? `${s.receivableList.length} tagihan · ${s.receivablePaidList.length} lunas`
    : 'Semua tagihan lunas';
  dashDebtStatusEl.textContent = s.remainingDebt > 0
    ? `${s.debtList.length} hutang · ${s.debtPaymentList.length} bayar`
    : 'Lunas / Tidak ada hutang';

  dashProfitEl.textContent = formatRupiah(Math.abs(s.profit));
  dashProfitCardEl.classList.remove('profit', 'loss');
  if (s.profit > 0) {
    dashProfitCardEl.classList.add('profit');
    dashProfitStatusEl.textContent = 'Status: UNTUNG';
  } else if (s.profit < 0) {
    dashProfitCardEl.classList.add('loss');
    dashProfitStatusEl.textContent = 'Status: RUGI';
  } else {
    dashProfitStatusEl.textContent = 'Status: IMPAS (BEP)';
  }

  if (s.totalIncome > 0) {
    const margin = (s.profit / s.totalIncome) * 100;
    dashMarginEl.textContent = `${margin.toFixed(1)}%`;
    dashMarginHealthEl.textContent = margin >= 0 ? 'Profitabilitas positif' : 'Perlu evaluasi biaya';
  } else {
    dashMarginEl.textContent = '0%';
    dashMarginHealthEl.textContent = 'Belum ada pemasukan';
  }

  walletCashEl.textContent = formatRupiah(s.wallets['Tunai']);
  walletBankEl.textContent = formatRupiah(s.wallets['Transfer Bank']);
  walletEwalletEl.textContent = formatRupiah(s.wallets['QRIS / E-Wallet']);

  dashTotalAktivaEl.textContent = formatRupiah(s.totalAktiva);
  dashTotalKewajibanEl.textContent = formatRupiah(s.remainingDebt);
  dashTotalEkuitasEl.textContent = formatRupiah(s.totalEkuitas);
  dashNetCashFlowEl.textContent = formatRupiah(s.netCashFlow);

  if (s.totalIncome > 0) {
    const ratio = (s.totalExpense / s.totalIncome) * 100;
    ratioPercentEl.textContent = `${ratio.toFixed(1)}%`;
    ratioBarEl.style.width = `${Math.min(ratio, 100)}%`;
    ratioBarEl.style.background = ratio <= 60 ? '#059669' : ratio <= 85 ? '#d97706' : '#dc2626';
  } else {
    ratioPercentEl.textContent = '0%';
    ratioBarEl.style.width = '0%';
  }

  const recent = [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date) || (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 5);

  recentTableBody.innerHTML = '';
  if (recent.length === 0) {
    recentEmptyMsg.style.display = 'block';
  } else {
    recentEmptyMsg.style.display = 'none';
    recent.forEach(t => {
      const meta = getTypeMeta(t.type);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="Tanggal">${t.date}</td>
        <td data-label="Jenis"><span class="badge ${meta.badge}">${meta.short}</span></td>
        <td data-label="Kategori">${t.category}</td>
        <td data-label="Metode">${t.method || 'Tunai'}</td>
        <td data-label="Keterangan">${t.description}</td>
        <td data-label="Nominal" class="text-right" style="font-weight:700; color:${meta.color}">${meta.sign} ${formatRupiah(t.amount)}</td>
      `;
      recentTableBody.appendChild(tr);
    });
  }

  renderCharts();
}

// =========================================================
// RENDER LAPORAN KEUANGAN
// =========================================================
function renderFinancialReports() {
  const s = calculateSummary();

  document.getElementById('pnlTableBody').innerHTML = `
    <tr><td>Total Pendapatan / Pemasukan</td><td class="text-right" style="color:#059669; font-weight:700">${formatRupiah(s.totalIncome)}</td></tr>
    <tr><td>Total Beban / Pengeluaran Operasional</td><td class="text-right" style="color:#dc2626; font-weight:700">(${formatRupiah(s.totalExpense)})</td></tr>
    <tr class="row-highlight">
      <td>Laba / (Rugi) Bersih</td>
      <td class="text-right" style="color:${s.profit >= 0 ? '#059669' : '#dc2626'}">${s.profit < 0 ? '-' : ''}${formatRupiah(Math.abs(s.profit))}</td>
    </tr>
    <tr><td>Margin Keuntungan</td><td class="text-right">${s.totalIncome > 0 ? ((s.profit / s.totalIncome) * 100).toFixed(1) + '%' : '0%'}</td></tr>
  `;

  document.getElementById('balanceAktivaBody').innerHTML = `
    <tr><td>Kas Tunai</td><td class="text-right">${formatRupiah(s.wallets['Tunai'])}</td></tr>
    <tr><td>Transfer Bank</td><td class="text-right">${formatRupiah(s.wallets['Transfer Bank'])}</td></tr>
    <tr><td>QRIS / E-Wallet</td><td class="text-right">${formatRupiah(s.wallets['QRIS / E-Wallet'])}</td></tr>
    <tr><td>Piutang Pelanggan (Belum Lunas)</td><td class="text-right" style="color:#0284c7">${formatRupiah(s.remainingReceivable)}</td></tr>
    <tr class="row-highlight"><td>Total Aktiva</td><td class="text-right">${formatRupiah(s.totalAktiva)}</td></tr>
  `;

  document.getElementById('balancePasivaBody').innerHTML = `
    <tr><td>Kewajiban / Sisa Hutang</td><td class="text-right" style="color:#d97706">${formatRupiah(s.remainingDebt)}</td></tr>
    <tr><td>Ekuitas / Modal Bersih</td><td class="text-right" style="color:#059669">${formatRupiah(s.totalEkuitas)}</td></tr>
    <tr class="row-highlight"><td>Total Kewajiban & Ekuitas</td><td class="text-right">${formatRupiah(s.remainingDebt + s.totalEkuitas)}</td></tr>
  `;

  const ledgerBody = document.getElementById('ledgerTableBody');
  const ledgerEmptyMsg = document.getElementById('ledgerEmptyMsg');
  const chronological = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date) || (a.createdAt || 0) - (b.createdAt || 0));

  ledgerBody.innerHTML = '';
  if (chronological.length === 0) {
    ledgerEmptyMsg.style.display = 'block';
  } else {
    ledgerEmptyMsg.style.display = 'none';
    let runningBalance = 0;
    chronological.forEach(t => {
      let debit = 0, kredit = 0;
      if (t.type === 'income' || t.type === 'receivable_payment') {
        debit = t.amount;
        runningBalance += t.amount;
      } else if (t.type === 'expense' || t.type === 'debt_payment') {
        kredit = t.amount;
        runningBalance -= t.amount;
      }
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="Tanggal">${t.date}</td>
        <td data-label="Keterangan">${t.description}</td>
        <td data-label="Kategori">${t.category}</td>
        <td data-label="Debit" class="text-right" style="color:#059669">${debit ? formatRupiah(debit) : '-'}</td>
        <td data-label="Kredit" class="text-right" style="color:#dc2626">${kredit ? formatRupiah(kredit) : '-'}</td>
        <td data-label="Saldo Kas" class="text-right" style="font-weight:700">${formatRupiah(runningBalance)}</td>
      `;
      ledgerBody.appendChild(tr);
    });
  }

  document.getElementById('cashflowTableBody').innerHTML = `
    <tr><td>Kas Masuk dari Pemasukan & Pelunasan Piutang</td><td class="text-right" style="color:#059669">${formatRupiah(s.totalIncome)}</td></tr>
    <tr><td>Kas Keluar untuk Operasional</td><td class="text-right" style="color:#dc2626">(${formatRupiah(s.totalExpense)})</td></tr>
    <tr><td>Kas Keluar untuk Bayar Hutang</td><td class="text-right" style="color:#d97706">(${formatRupiah(s.totalDebtPaid)})</td></tr>
    <tr class="row-highlight"><td>Arus Kas Bersih (Net Cash Flow)</td><td class="text-right">${formatRupiah(s.netCashFlow)}</td></tr>
  `;
}

// =========================================================
// KALKULATOR HPP PER PORSI / BOX CATERING
// =========================================================
const hppInputs = ['hppPortions', 'hppSellingPrice', 'hppIngredientCost', 'hppPackagingCost', 'hppEnergyCost', 'hppLaborCost'];
const hppMoneyFields = ['hppSellingPrice', 'hppIngredientCost', 'hppPackagingCost', 'hppEnergyCost', 'hppLaborCost'];

hppMoneyFields.forEach(id => {
  const el = document.getElementById(id);
  el.addEventListener('input', function () {
    this.value = formatRibuan(this.value);
    calculateHPP();
  });
});
document.getElementById('hppPortions').addEventListener('input', calculateHPP);

function parseRupiahInput(id) {
  const raw = document.getElementById(id).value.replace(/\./g, '');
  return parseInt(raw, 10) || 0;
}

function calculateHPP() {
  const portions = Math.max(1, parseInt(document.getElementById('hppPortions').value, 10) || 1);
  const sellingPrice = parseRupiahInput('hppSellingPrice');
  const ingredient = parseRupiahInput('hppIngredientCost');
  const packaging = parseRupiahInput('hppPackagingCost');
  const energy = parseRupiahInput('hppEnergyCost');
  const labor = parseRupiahInput('hppLaborCost');

  const totalCost = ingredient + packaging + energy + labor;
  const perPortion = Math.round(totalCost / portions);
  const totalRevenue = sellingPrice * portions;
  const estProfit = totalRevenue - totalCost;
  const margin = totalRevenue > 0 ? (estProfit / totalRevenue) * 100 : 0;

  document.getElementById('hppTotalCost').textContent = formatRupiah(totalCost);
  document.getElementById('hppPerPortion').textContent = formatRupiah(perPortion);
  const profitEl = document.getElementById('hppEstimatedProfit');
  profitEl.textContent = `${estProfit < 0 ? '-' : ''}${formatRupiah(Math.abs(estProfit))}`;
  profitEl.style.color = estProfit >= 0 ? '#059669' : '#dc2626';
  document.getElementById('hppMarginPercent').textContent = `${margin.toFixed(1)}%`;
}

window.resetHppForm = function () {
  document.getElementById('hppMenuName').value = '';
  document.getElementById('hppPortions').value = '50';
  hppMoneyFields.forEach(id => { document.getElementById(id).value = ''; });
  calculateHPP();
};

// =========================================================
// EXPORT MUTASI PDF
// =========================================================
window.exportMutasiPDF = function () {
  if (transactions.length === 0) {
    alert('Belum ada data transaksi untuk dibuat PDF.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const s = calculateSummary();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('ALFIRZA CATERING', 14, 14);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Laporan Mutasi & Ringkasan Keuangan', 14, 21);
  doc.text(`Dicetak: ${getTodayLocalDate()}`, 14, 27);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Pemasukan: ${formatRupiah(s.totalIncome)}`, 14, 41);
  doc.text(`Total Pengeluaran: ${formatRupiah(s.totalExpense)}`, 14, 47);
  doc.text(`Piutang Pelanggan: ${formatRupiah(s.remainingReceivable)}`, 14, 53);
  doc.text(`Total Hutang Aktif: ${formatRupiah(s.remainingDebt)}`, 112, 41);
  doc.text(`Laba Bersih: ${formatRupiah(s.profit)}`, 112, 47);
  doc.text(`Saldo Kas Total: ${formatRupiah(s.totalCash)}`, 112, 53);

  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
  const tableRows = sorted.map(t => {
    const meta = getTypeMeta(t.type);
    const descWithDue = t.dueDate ? `${t.description} (Tempo: ${t.dueDate})` : t.description;
    return [
      t.date,
      meta.label,
      t.category,
      t.method || 'Tunai',
      descWithDue,
      `${meta.sign} ${formatRupiah(t.amount)}`
    ];
  });

  doc.autoTable({
    startY: 60,
    head: [['Tanggal', 'Jenis', 'Kategori', 'Metode', 'Keterangan', 'Nominal']],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    columnStyles: {
      5: { halign: 'right', fontStyle: 'bold' }
    }
  });

  doc.save(`mutasi-alfirza-catering-${getTodayLocalDate()}.pdf`);
};

btnExportPDF.addEventListener('click', exportMutasiPDF);

// =========================================================
// GRAFIK & REKAPAN
// =========================================================
function renderCharts() {
  const selectedYear = recapYearSelect.value;
  const monthlyData = getMonthlyRecapData(selectedYear);

  const ctxBar = document.getElementById('financeChart').getContext('2d');
  if (financeChart) financeChart.destroy();
  chartTitleEl.textContent = `Tren Arus Kas (${selectedYear})`;

  financeChart = new Chart(ctxBar, {
    type: 'bar',
    data: {
      labels: monthlyData.map(m => m.monthName.slice(0, 3)),
      datasets: [
        { label: 'Pemasukan', data: monthlyData.map(m => m.income), backgroundColor: '#059669', borderRadius: 6 },
        { label: 'Pengeluaran', data: monthlyData.map(m => m.expense), backgroundColor: '#0f172a', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${formatRupiah(c.raw)}` } } },
      scales: { y: { beginAtZero: true, ticks: { callback: (v) => 'Rp ' + v.toLocaleString('id-ID') } } }
    }
  });

  const expenseMap = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    expenseMap[t.category] = (expenseMap[t.category] || 0) + t.amount;
  });

  const pieLabels = Object.keys(expenseMap);
  const pieValues = Object.values(expenseMap);
  const ctxPie = document.getElementById('expensePieChart').getContext('2d');
  if (expensePieChart) expensePieChart.destroy();

  expensePieChart = new Chart(ctxPie, {
    type: 'doughnut',
    data: {
      labels: pieLabels.length ? pieLabels : ['Belum ada pengeluaran'],
      datasets: [{
        data: pieValues.length ? pieValues : [1],
        backgroundColor: pieValues.length
          ? ['#0f172a', '#059669', '#0284c7', '#dc2626', '#d97706', '#64748b', '#10b981', '#334155']
          : ['#e2e8f0'],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
        tooltip: { callbacks: { label: (c) => pieValues.length ? `${c.label}: ${formatRupiah(c.raw)}` : 'Belum ada data' } }
      }
    }
  });
}

function getMonthlyRecapData(year) {
  const data = MONTH_NAMES.map((name) => ({ monthName: name, income: 0, expense: 0, profit: 0 }));
  transactions.forEach(t => {
    if (t.date.startsWith(year)) {
      const idx = parseInt(t.date.slice(5, 7), 10) - 1;
      if (idx >= 0 && idx < 12) {
        if (t.type === 'income' || t.type === 'receivable_payment') data[idx].income += t.amount;
        else if (t.type === 'expense') data[idx].expense += t.amount;
      }
    }
  });
  data.forEach(m => { m.profit = m.income - m.expense; });
  return data;
}

function getYearlyRecapData() {
  const map = {};
  transactions.forEach(t => {
    if (t.type !== 'income' && t.type !== 'receivable_payment' && t.type !== 'expense') return;
    const y = t.date.slice(0, 4);
    if (!map[y]) map[y] = { year: y, income: 0, expense: 0, profit: 0 };
    if (t.type === 'income' || t.type === 'receivable_payment') map[y].income += t.amount;
    else map[y].expense += t.amount;
  });
  return Object.values(map).map(y => ({ ...y, profit: y.income - y.expense })).sort((a, b) => b.year - a.year);
}

function getProfitBadge(p) {
  if (p > 0) return '<span class="badge badge-income">Untung</span>';
  if (p < 0) return '<span class="badge badge-expense">Rugi</span>';
  return '<span class="badge badge-neutral">Impas</span>';
}

function renderRecapTables() {
  const selectedYear = recapYearSelect.value;
  const monthlyData = getMonthlyRecapData(selectedYear);

  monthlyTableBody.innerHTML = '';
  let sumIn = 0, sumOut = 0;
  monthlyData.forEach(m => {
    sumIn += m.income;
    sumOut += m.expense;
    const color = m.profit > 0 ? '#059669' : m.profit < 0 ? '#dc2626' : '#334155';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${m.monthName}</strong></td>
      <td class="text-right" style="color:#059669">${formatRupiah(m.income)}</td>
      <td class="text-right" style="color:#dc2626">${formatRupiah(m.expense)}</td>
      <td class="text-right" style="font-weight:700; color:${color}">${m.profit < 0 ? '-' : ''}${formatRupiah(Math.abs(m.profit))}</td>
      <td class="text-center">${getProfitBadge(m.profit)}</td>
    `;
    monthlyTableBody.appendChild(tr);
  });

  const net = sumIn - sumOut;
  const totalTr = document.createElement('tr');
  totalTr.className = 'row-highlight';
  totalTr.innerHTML = `
    <td>Total ${selectedYear}</td>
    <td class="text-right" style="color:#059669">${formatRupiah(sumIn)}</td>
    <td class="text-right" style="color:#dc2626">${formatRupiah(sumOut)}</td>
    <td class="text-right" style="color:${net >= 0 ? '#059669' : '#dc2626'}">${net < 0 ? '-' : ''}${formatRupiah(Math.abs(net))}</td>
    <td class="text-center">${getProfitBadge(net)}</td>
  `;
  monthlyTableBody.appendChild(totalTr);

  const yearlyData = getYearlyRecapData();
  yearlyTableBody.innerHTML = yearlyData.length === 0
    ? '<tr><td colspan="5" class="text-center muted-text">Belum ada data transaksi tahunan.</td></tr>'
    : yearlyData.map(y => {
        const color = y.profit > 0 ? '#059669' : y.profit < 0 ? '#dc2626' : '#334155';
        return `
          <tr>
            <td><strong>Tahun ${y.year}</strong></td>
            <td class="text-right" style="color:#059669">${formatRupiah(y.income)}</td>
            <td class="text-right" style="color:#dc2626">${formatRupiah(y.expense)}</td>
            <td class="text-right" style="font-weight:700; color:${color}">${y.profit < 0 ? '-' : ''}${formatRupiah(Math.abs(y.profit))}</td>
            <td class="text-center">${getProfitBadge(y.profit)}</td>
          </tr>`;
      }).join('');
}

// =========================================================
// RIWAYAT, EDIT TRANSAKSI & PRATINJAU NOTA
// =========================================================
function getFilteredTransactions() {
  const kw = searchInput.value.toLowerCase().trim();
  const tv = filterType.value;
  const mv = filterMonth.value;
  return transactions
    .filter(t => {
      const matchKw = t.description.toLowerCase().includes(kw) || t.category.toLowerCase().includes(kw);
      const matchT = tv === 'all' || t.type === tv;
      const matchM = !mv || t.date.startsWith(mv);
      return matchKw && matchT && matchM;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderTransactionsTable() {
  const filtered = getFilteredTransactions();
  const today = getTodayLocalDate();
  tableBody.innerHTML = '';
  if (filtered.length === 0) {
    emptyMessage.style.display = 'block';
    return;
  }
  emptyMessage.style.display = 'none';
  filtered.forEach(t => {
    const meta = getTypeMeta(t.type);
    let dueHtml = '';
    if (t.dueDate) {
      const isOverdue = t.dueDate < today;
      dueHtml = `<br><span class="due-tag ${isOverdue ? 'overdue' : ''}">${isOverdue ? 'Lewat Tempo' : 'Jatuh Tempo'}: ${t.dueDate}</span>`;
    }

    const notaBtn = t.receipt
      ? `<button type="button" class="btn-sm btn-nota" onclick="openReceiptModal('${t.id}')">Nota</button>`
      : '';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="Tanggal">${t.date}</td>
      <td data-label="Jenis"><span class="badge ${meta.badge}">${meta.label}</span></td>
      <td data-label="Kategori">${t.category}</td>
      <td data-label="Metode">${t.method || 'Tunai'}</td>
      <td data-label="Keterangan">${t.description}${dueHtml}</td>
      <td data-label="Nominal" class="text-right" style="font-weight:700; color:${meta.color}">${meta.sign} ${formatRupiah(t.amount)}</td>
      <td data-label="Aksi" class="text-center">
        <div class="action-btn-group">
          ${notaBtn}
          <button type="button" class="btn-sm btn-edit" onclick="startEditTransaction('${t.id}')">Edit</button>
          <button type="button" class="btn-sm btn-delete" onclick="deleteTransaction('${t.id}')">Hapus</button>
        </div>
      </td>
    `;
    tableBody.appendChild(tr);
  });
}

window.startEditTransaction = function (id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  editingId = id;
  typeSelect.value = tx.type;
  updateCategories();
  dateInput.value = tx.date;
  methodSelect.value = tx.method || 'Tunai';
  categorySelect.value = tx.category;
  amountInput.value = formatRibuan(String(tx.amount));
  dueDateInput.value = tx.dueDate || '';
  descriptionInput.value = tx.description;
  pendingReceiptBase64 = tx.receipt || '';
  receiptStatusEl.textContent = tx.receipt ? '✓ Transaksi memiliki foto nota (pilih file baru untuk mengganti)' : '';

  formTitleEl.textContent = 'Edit Transaksi';
  btnSubmitTx.textContent = 'Simpan Perubahan';
  btnCancelEdit.classList.remove('hidden');

  switchView('transactions');
  form.scrollIntoView({ behavior: 'smooth' });
};

window.cancelEditTransaction = function () {
  editingId = null;
  pendingReceiptBase64 = '';
  form.reset();
  dateInput.value = getTodayLocalDate();
  updateCategories();
  receiptStatusEl.textContent = '';
  formTitleEl.textContent = 'Tambah Transaksi Baru';
  btnSubmitTx.textContent = 'Simpan Transaksi';
  btnCancelEdit.classList.add('hidden');
};

window.openReceiptModal = function (id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx || !tx.receipt) return;
  document.getElementById('receiptModalTitle').textContent = `Nota: ${tx.description} (${tx.date})`;
  document.getElementById('receiptModalImg').src = tx.receipt;
  document.getElementById('receiptModal').classList.remove('hidden');
};

window.closeReceiptModal = function (e) {
  if (!e || e.target.id === 'receiptModal') {
    document.getElementById('receiptModal').classList.add('hidden');
  }
};

function renderAll() {
  populateYearSelect();
  renderDashboard();
  renderTransactionsTable();
  renderFinancialReports();
  renderRecapTables();
}

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    monthlyRecapView.classList.toggle('hidden', activeTab !== 'monthly');
    yearlyRecapView.classList.toggle('hidden', activeTab !== 'yearly');
    recapSubtitleEl.textContent = activeTab === 'monthly'
      ? `Menampilkan rincian per bulan (${recapYearSelect.value})`
      : 'Menampilkan perbandingan antar tahun';
  });
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const numericAmount = parseInt(amountInput.value.replace(/\./g, ''), 10);
  if (!numericAmount || numericAmount <= 0) {
    alert('Masukkan nominal yang valid.');
    return;
  }

  const payload = {
    type: typeSelect.value,
    date: dateInput.value,
    method: methodSelect.value,
    category: categorySelect.value,
    description: descriptionInput.value.trim(),
    amount: numericAmount,
    dueDate: dueDateInput.value || '',
    receipt: pendingReceiptBase64 || ''
  };

  if (editingId) {
    transactionsRef.child(editingId).update(payload)
      .then(() => {
        cancelEditTransaction();
        alert('Perubahan transaksi berhasil disimpan!');
      })
      .catch((err) => alert('Gagal memperbarui: ' + err.message));
  } else {
    payload.createdAt = Date.now();
    transactionsRef.push(payload)
      .then(() => {
        cancelEditTransaction();
        alert('Transaksi berhasil disimpan!');
      })
      .catch((err) => alert('Gagal menyimpan: ' + err.message));
  }
});

window.deleteTransaction = function (id) {
  if (confirm('Hapus transaksi ini?')) {
    if (editingId === id) cancelEditTransaction();
    transactionsRef.child(id).remove().catch(err => alert('Gagal menghapus: ' + err.message));
  }
};

btnExport.addEventListener('click', () => {
  if (transactions.length === 0) return alert('Tidak ada data untuk diekspor.');
  const headers = ['Tanggal', 'Jenis', 'Kategori', 'Metode', 'Jatuh Tempo', 'Keterangan', 'Nominal'];
  const rows = transactions.map(t => {
    const meta = getTypeMeta(t.type);
    return [
      t.date,
      `"${meta.label}"`,
      `"${t.category}"`,
      `"${t.method || 'Tunai'}"`,
      `"${t.dueDate || '-'}"`,
      `"${t.description.replace(/"/g, '""')}"`,
      t.amount
    ];
  });
  const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dashboard-alfirza-catering-${getTodayLocalDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

btnReset.addEventListener('click', () => {
  if (confirm('Yakin ingin menghapus SEMUA data transaksi?')) {
    transactionsRef.remove().catch(err => alert('Gagal menghapus: ' + err.message));
  }
});

typeSelect.addEventListener('change', updateCategories);
recapYearSelect.addEventListener('change', () => {
  recapSubtitleEl.textContent = `Menampilkan rincian per bulan (${recapYearSelect.value})`;
  renderAll();
});
searchInput.addEventListener('input', renderTransactionsTable);
filterType.addEventListener('change', renderTransactionsTable);
filterMonth.addEventListener('change', renderTransactionsTable);

dateInput.value = getTodayLocalDate();
updateCategories();
calculateHPP();
renderAll();