// --- PWA Registration ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(reg => {
            console.log('SW Registered', reg);
        }).catch(err => console.log('SW Reg failed', err));
    });
}

// --- Configuration & i18n ---
const API_URL = window.location.origin + '/api';
const i18n = {
    ar: {
        locked: "مقفل", unlock: "فتح", access: "الوصول", login: "دخول", signup: "حساب جديد",
        email: "البريد الإلكتروني", password: "كلمة المرور", welcome: "مرحباً بك في احسبها", onboarding_msg: "لنبدأ بتحديد ميزانيتك",
        salary_placeholder: "مثال: 5000", salary_period: "دورة الراتب", daily: "يومي", weekly: "أسـبوعي", 
        monthly: "شهري", yearly: "سنوي", start: "ابدأ الآن", close: "إغلاق", settings: "الإعدادات",
        edit_salary: "الراتب والدورة", save: "حفظ", language: "اللغة", security: "الرمز السري (PIN)",
        theme: "المظهر", clear_all: "مسح البيانات", manage_cats: "الأصناف", 
        cat_name: "اسم الصنف", add: "إضافة", logout: "خروج", remaining: "المتبقي حالياً",
        history: "السجل التاريخي", back: "رجوع", ledger: "السجل المالي", item: "ماذا اشتريت؟",
        price: "السعر", today_expenses: "مصاريف اليوم", setup: "إعداد الحساب",
        msg_saved: "تم الحفظ بنجاح", msg_deleted: "تم الحذف", msg_added: "تمت الإضافة", 
        msg_new_day: "يوم جديد! تم أرشفة بيانات أمس",
        msg_confirm_clear: "سيتم حذف كل شيء! هل أنت متأكد؟", msg_threshold: "تنبيه: لقد استهلكت {n} من راتبك!",
        remove_pin: "إلغاء الرمز", debts: "الديون", owed_to_me: "مستحقات لي", i_owe: "مديونيات علي",
        add_debt: "إضافة دين", name: "الاسم", amount: "المبلغ", details: "التفاصيل",
        msg_debt_reminder: "تنبيه: ميعاد سداد {name} غداً!", date: "التاريخ", category: "الصنف", 
        time: "الوقت", hassala: "الحصالة", total_savings: "إجمالي المدخرات", allowance: "المصروف المتاح",
        hassala_settings: "إعدادات الحصالة", record_spending: "تسجيل صرف", auto_savings: "الادخار التلقائي",
        login_success: "جارِ الدخول...", signup_success: "تم إنشاء الحساب",
        forgot_password: "نسيت كلمة السر؟", reset_title: "استعادة الحساب", send_code: "إرسال الكود",
        msg_code_sent: "تم إرسال الكود (تحقق من الكونسول)", msg_reset_success: "تم تغيير كلمة السر بنجاح"
    },
    en: {
        locked: "Locked", unlock: "Unlock", access: "Access", login: "Login", signup: "Sign Up",
        email: "Email", password: "Password", welcome: "Welcome to Ehsebha", onboarding_msg: "Let's set your budget",
        salary_placeholder: "Ex: 5000", salary_period: "Cycle", daily: "Daily", weekly: "Weekly",
        monthly: "Monthly", yearly: "Yearly", start: "Start", close: "Close", settings: "Settings",
        edit_salary: "Salary & Cycle", save: "Save", language: "Language", security: "Security PIN",
        theme: "Theme", clear_all: "Clear All", manage_cats: "Categories",
        cat_name: "Name", add: "Add", logout: "Logout", remaining: "Remaining",
        history: "History", back: "Back", ledger: "Ledger", item: "Item",
        price: "Price", today_expenses: "Today", setup: "Account Setup",
        msg_saved: "Saved", msg_deleted: "Deleted", msg_added: "Added",
        msg_new_day: "New day! Yesterday archived",
        msg_confirm_clear: "Are you sure?", msg_threshold: "Alert: {n} spent!",
        remove_pin: "Remove PIN", debts: "Debts", owed_to_me: "Receivables", i_owe: "Payables",
        add_debt: "Add Debt", name: "Name", amount: "Amount", details: "Details",
        msg_debt_reminder: "Reminder: {name} due tomorrow!", date: "Date", category: "Category",
        time: "Time", hassala: "Hassala", total_savings: "Total Savings", allowance: "Allowance",
        hassala_settings: "Hassala Settings", record_spending: "Record Spending", auto_savings: "Auto Savings",
        login_success: "Logging in...", signup_success: "Account created",
        forgot_password: "Forgot Password?", reset_title: "Account Recovery", send_code: "Send Code",
        msg_code_sent: "Code sent (check console)", msg_reset_success: "Password reset successfully"
    }
};

// --- Helper Functions ---
function bind(id, event, fn) { 
    const el = document.getElementById(id); 
    if (el) el.addEventListener(event.replace('on', ''), fn); 
}

function t(key, vars = {}) {
    let text = i18n[state.language][key] || key;
    for (const [v, val] of Object.entries(vars)) text = text.replace(`{${v}}`, val);
    return text;
}

function updateLanguage(lang) {
    state.language = lang; document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar' ? 'rtl' : 'ltr');
    document.querySelectorAll('[data-i18n]').forEach(el => { el.innerText = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    saveState(); renderAll();
}

function pack(data) {
    if (Array.isArray(data)) return data.map(item => [item.name, (item.price || item.amount), item.time || item.dueDate, item.category || item.type, item.rawDate || item.details]);
    return data;
}

function unpack(packedData, type='expense') {
    if (!packedData) return [];
    if (Array.isArray(packedData) && packedData.length > 0 && Array.isArray(packedData[0])) {
        if (type === 'debt') return packedData.map(p => ({ name: p[0], amount: p[1], dueDate: p[2], type: p[3], details: p[4] }));
        return packedData.map(p => ({ name: p[0], price: p[1], time: p[2], category: p[3] || 'أخرى', rawDate: p[4] || new Date().toDateString() }));
    }
    return packedData;
}

const state = {
    user: JSON.parse(localStorage.getItem('user')) || null,
    salary: parseFloat(localStorage.getItem('salary')) || 0,
    salaryPeriod: localStorage.getItem('salaryPeriod') || 'monthly',
    language: localStorage.getItem('language') || 'ar',
    categories: JSON.parse(localStorage.getItem('categories')) || ["غذاء", "مواصلات", "ترفيه", "بيت"],
    dailyExpenses: unpack(JSON.parse(localStorage.getItem('dailyExpenses'))) || [],
    archive: (JSON.parse(localStorage.getItem('archive')) || []).map(d => ({ date: d.date, expenses: unpack(d.expenses) })),
    debts: unpack(JSON.parse(localStorage.getItem('debts')), 'debt') || [],
    savingsBalance: parseFloat(localStorage.getItem('savingsBalance')) || 0,
    allowanceRemaining: parseFloat(localStorage.getItem('allowanceRemaining')) || 0,
    autoSavingsPercent: parseFloat(localStorage.getItem('autoSavingsPercent')) || 0,
    lastResetDate: localStorage.getItem('lastResetDate') || new Date().toDateString(),
    theme: localStorage.getItem('theme') || 'oled',
    triggeredThresholds: JSON.parse(localStorage.getItem('triggeredThresholds')) || [],
    notifiedDebts: JSON.parse(localStorage.getItem('notifiedDebts')) || [],
    password: localStorage.getItem('password') || null
};

// --- Initialization ---
async function init() {
    try {
        setupListeners(); 
        applyTheme(state.theme); updateLanguage(state.language);
        if (!state.user) { showView('auth-view'); }
        else { 
            checkOnboarding(); 
            syncWithCloud().then(() => renderAll()); 
        }
        renderCategories(); checkAutoReset(); checkDebtReminders();
        setInterval(checkAutoReset, 60000);
    } catch (e) { console.error('Init Error:', e); showView('auth-view'); }
}

function setupListeners() {
    bind('login-btn', 'onclick', () => handleAuth(true)); 
    bind('signup-btn', 'onclick', () => handleAuth(false));
    bind('finish-onboarding-btn', 'onclick', finishOnboarding);
    bind('add-expense-btn', 'onclick', () => addExpense());
    bind('add-debt-btn', 'onclick', () => addDebt());
    bind('save-salary-btn', 'onclick', saveSettingsSalary);
    bind('theme-toggle-settings', 'onclick', toggleTheme);
    bind('logout-btn', 'onclick', handleLogout);
    bind('add-category-btn', 'onclick', addCategory);
    bind('lang-ar-btn', 'onclick', () => updateLanguage('ar')); 
    bind('lang-en-btn', 'onclick', () => updateLanguage('en'));
    bind('clear-all-data-btn', 'onclick', () => { if(confirm(t('msg_confirm_clear'))) handleLogout(); });
    
    bind('set-allowance-btn', 'onclick', updateAllowance);
    bind('add-savings-spend-btn', 'onclick', addSavingsSpending);
    bind('auto-savings-percent', 'onchange', (e) => { state.autoSavingsPercent = parseFloat(e.target.value); saveState(); });

    ['home', 'archive', 'debts', 'savings', 'settings'].forEach(tab => {
        bind(`tab-${tab === 'archive' ? 'ledger' : tab}`, 'onclick', () => showView(`${tab}-view` === 'home-view' ? 'dashboard-view' : `${tab}-view`));
    });

    // Recovery Listeners
    bind('forgot-password-link', 'onclick', () => showView('reset-view'));
    bind('back-to-login', 'onclick', () => showView('auth-view'));
    bind('send-code-btn', 'onclick', handleForgotPassword);
    bind('confirm-reset-btn', 'onclick', handleResetPassword);

    // Event Delegation
    document.addEventListener('click', (e) => {
        const tBtn = e.target.closest('.btn-action');
        if (tBtn) {
            const idx = parseInt(tBtn.dataset.idx);
            if (tBtn.dataset.type === 'expense') deleteExpense(idx);
            if (tBtn.dataset.type === 'arch-expense') deleteExpense(idx, true, tBtn.dataset.date);
            if (tBtn.dataset.type === 'debt') deleteDebt(idx);
            if (tBtn.dataset.type === 'cat-remove') removeCategory(tBtn.dataset.val);
        }
        const tPrice = e.target.closest('.clickable-price');
        if (tPrice) editExpense(parseInt(tPrice.dataset.idx));
    });
}

function showView(viewId) {
    console.log('Switching to view:', viewId);
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    const tView = document.getElementById(viewId); 
    if (tView) {
        tView.classList.remove('hidden');
    } else {
        console.error('View not found:', viewId);
        // Fallback to avoid black screen
        document.getElementById('dashboard-view')?.classList.remove('hidden');
    }
    const bNav = document.getElementById('bottom-nav');
    const mainTabs = ['dashboard-view', 'archive-view', 'debts-view', 'savings-view', 'settings-view'];
    if (mainTabs.includes(viewId)) { bNav?.classList.remove('hidden'); updateActiveTab(viewId); } 
    else { bNav?.classList.add('hidden'); }
    if (viewId === 'dashboard-view') renderAll();
    if (viewId === 'archive-view') renderArchive();
    if (viewId === 'debts-view') renderDebts();
    if (viewId === 'savings-view') renderSavings();
}

function updateActiveTab(viewId) {
    document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
    const map = { 'dashboard-view': 'home', 'archive-view': 'ledger', 'debts-view': 'debts', 'savings-view': 'savings', 'settings-view': 'settings' };
    document.getElementById(`tab-${map[viewId]}`)?.classList.add('active');
}

// --- Savings Logic ---
function renderSavings() {
    const sB = document.getElementById('savings-balance'); if (sB) sB.innerText = state.savingsBalance.toFixed(0);
    const aR = document.getElementById('allowance-remaining'); if (aR) aR.innerText = state.allowanceRemaining.toFixed(0);
}

function updateAllowance() {
    const i = document.getElementById('allowance-input'); const val = parseFloat(i?.value);
    if (!isNaN(val)) { state.allowanceRemaining = val; i.value = ''; saveState(); renderSavings(); showToast(t('msg_saved')); }
}

function addSavingsSpending() {
    const i = document.getElementById('savings-spend-amount'); const val = parseFloat(i?.value);
    if (!isNaN(val)) { state.allowanceRemaining -= val; i.value = ''; saveState(); renderSavings(); showToast(t('msg_deleted')); }
}

function handleLogout() { localStorage.clear(); location.reload(); }

function calculateBalance() {
    const pStart = getPeriodStartDate(state.salaryPeriod);
    const allExp = [...state.dailyExpenses, ...state.archive.flatMap(d => d.expenses)];
    const pExp = allExp.filter(e => new Date(e.rawDate) >= pStart);
    const spent = pExp.reduce((s, i) => s + i.price, 0);
    const balance = state.salary - spent;
    const res = document.getElementById('current-balance'); if (res) res.innerText = balance.toFixed(1);
    const ratio = state.salary > 0 ? (spent / state.salary) : 0;
    const bar = document.getElementById('balance-progress');
    if (bar) { bar.style.width = Math.min(ratio * 100, 100) + '%'; bar.style.background = ratio >= 0.8 ? '#FF4D4D' : (ratio >= 0.5 ? '#FFAA00' : 'var(--accent-color)'); }
    const stat = document.getElementById('period-status'); if (stat) stat.innerText = `${t(state.salaryPeriod)}: ${spent.toFixed(0)} / ${state.salary.toFixed(0)}`;
    checkThresholds(ratio);
}

function getPeriodStartDate(p) {
    const n = new Date(); n.setHours(0,0,0,0);
    if (p === 'daily') return n;
    if (p === 'weekly') { n.setDate(n.getDate() - 7); return n; }
    if (p === 'monthly') return new Date(n.getFullYear(), n.getMonth(), 1);
    if (p === 'yearly') return new Date(n.getFullYear(), 0, 1);
    return new Date(0);
}

function addExpense() {
    const n = document.getElementById('expense-name'), p = document.getElementById('expense-price'), c = document.getElementById('expense-category');
    const val = parseFloat(p?.value);
    if (n?.value && !isNaN(val)) {
        if (state.autoSavingsPercent > 0) { state.savingsBalance += (val * state.autoSavingsPercent); }
        state.dailyExpenses.push({ name: n.value, price: val, category: c.value, rawDate: new Date().toDateString(), time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) });
        n.value = ''; p.value = ''; saveState(); renderAll(); showToast(t('msg_added'));
    }
}

function renderExpenses() {
    const l = document.getElementById('daily-expenses-list'); if (!l) return; l.innerHTML = '';
    const grouped = state.dailyExpenses.reduce((acc, item, index) => {
        if (!acc[item.category]) acc[item.category] = { items: [], total: 0 };
        acc[item.category].items.push({ ...item, index });
        acc[item.category].total += item.price;
        return acc;
    }, {});
    for (const [cat, data] of Object.entries(grouped)) {
        const d = document.createElement('div'); d.className = 'category-group';
        d.innerHTML = `<div class="category-header"><span>${cat}</span><span class="cat-total">${data.total.toFixed(0)}</span></div>`;
        data.items.forEach(i => {
            const r = document.createElement('div'); r.className = 'expense-item fade-in';
            r.innerHTML = `<div class="row"><span>${i.name} <small class="time-tag">${i.time}</small></span><div class="price-action"><span class="price clickable-price" data-idx="${i.index}">${i.price.toFixed(0)}</span><button class="delete-btn btn-action" data-idx="${i.index}" data-type="expense">×</button></div></div>`;
            d.appendChild(r);
        });
        l.appendChild(d);
    }
}

function renderArchive() {
    const l = document.getElementById('archived-data'); if (!l) return; l.innerHTML = '';
    [...state.archive].sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(day => {
        const daySection = document.createElement('div'); daySection.className = 'history-day';
        daySection.innerHTML = `<div class="history-header"><span>${day.date}</span><span>${day.expenses.reduce((s,i) => s+i.price, 0).toFixed(0)}</span></div>
            <table class="ledger-table"><thead><tr><th>${t('category')}</th><th>${t('item')}</th><th>${t('time')}</th><th>${t('price')}</th><th>×</th></tr></thead>
            <tbody>${day.expenses.map((i, idx) => `<tr><td>${i.category}</td><td>${i.name}</td><td>${i.time || '--:--'}</td><td>${i.price.toFixed(0)}</td><td><button class="delete-btn-ledger btn-action" data-idx="${idx}" data-type="arch-expense" data-date="${day.date}">×</button></td></tr>`).join('')}</tbody></table>`;
        l.appendChild(daySection);
    });
}

function showToast(m) {
    const tEl = document.createElement('div'); tEl.className = 'toast'; tEl.innerText = m; document.body.appendChild(tEl);
    setTimeout(() => tEl.classList.add('show'), 100); setTimeout(() => { tEl.classList.remove('show'); setTimeout(() => tEl.remove(), 400); }, 3000);
}

function checkDebtReminders() {
    const now = new Date();
    state.debts.forEach(d => {
        if (d.dueDate && !state.notifiedDebts.includes(d.name + d.dueDate)) {
            const due = new Date(d.dueDate);
            if (due - now < 86400000 && due - now > 0) {
                state.notifiedDebts.push(d.name + d.dueDate); playAlert(); showToast(t('msg_debt_reminder', {name: d.name}));
            }
        }
    });
}

function saveState(sync = true) {
    localStorage.setItem('salary', state.salary); localStorage.setItem('salaryPeriod', state.salaryPeriod);
    localStorage.setItem('language', state.language); localStorage.setItem('categories', JSON.stringify(state.categories));
    localStorage.setItem('dailyExpenses', JSON.stringify(pack(state.dailyExpenses)));
    localStorage.setItem('archive', JSON.stringify(state.archive.map(d => ({ date:d.date, expenses:pack(d.expenses)}))));
    localStorage.setItem('debts', JSON.stringify(pack(state.debts)));
    localStorage.setItem('savingsBalance', state.savingsBalance);
    localStorage.setItem('allowanceRemaining', state.allowanceRemaining);
    localStorage.setItem('autoSavingsPercent', state.autoSavingsPercent);
    localStorage.setItem('lastResetDate', state.lastResetDate); localStorage.setItem('theme', state.theme);
    if (sync && state.user) syncWithCloud({ salary: state.salary, salaryPeriod: state.salaryPeriod, language: state.language, categories: state.categories, dailyExpenses: pack(state.dailyExpenses), archive: state.archive.map(d => ({ date:d.date, expenses:pack(d.expenses)})), debts: pack(state.debts), savingsBalance: state.savingsBalance, allowanceRemaining: state.allowanceRemaining, autoSavingsPercent: state.autoSavingsPercent });
}

function finishOnboarding() {
    const i = document.getElementById('init-salary-input'), p = document.getElementById('init-salary-period');
    const val = parseFloat(i?.value);
    if (!isNaN(val) && val > 0) { state.salary = val; state.salaryPeriod = p.value; saveState(); showView('dashboard-view'); }
}
function saveSettingsSalary() {
    const i = document.getElementById('settings-salary-input'), p = document.getElementById('settings-salary-period');
    const val = parseFloat(i?.value);
    if (!isNaN(val)) { state.salary = val; state.salaryPeriod = p.value; saveState(); renderAll(); showToast(t('msg_saved')); }
}
function checkOnboarding() {
    if (!state.salary || state.salary <= 0) showView('onboarding-view');
    else showView('dashboard-view');
}

function editExpense(idx) { const i = state.dailyExpenses[idx]; const n = prompt(`${t('price')} (${i.name}):`, i.price); if (n && !isNaN(parseFloat(n))) { i.price = parseFloat(n); saveState(); renderAll(); } }
function deleteExpense(idx, isArch = false, archDate = null) { if (isArch) { let e = state.archive.find(d => d.date === archDate); if (e) { e.expenses.splice(idx, 1); if (e.expenses.length === 0) state.archive = state.archive.filter(d => d.date !== archDate); } } else state.dailyExpenses.splice(idx, 1); saveState(); if (isArch) renderArchive(); else renderAll(); }
function checkAutoReset() { const today = new Date().toDateString(); if (today !== state.lastResetDate) { if (state.dailyExpenses.length > 0) state.archive.push({ date: state.lastResetDate, expenses: [...state.dailyExpenses] }); state.dailyExpenses = []; state.lastResetDate = today; saveState(); renderAll(); showToast(t('msg_new_day')); } }
function addDebt() { const n = document.getElementById('debt-name'), a = document.getElementById('debt-amount'), d = document.getElementById('debt-date'), t = document.getElementById('debt-type'); const val = parseFloat(a?.value); if (n?.value && !isNaN(val)) { state.debts.push({ name:n.value, amount:val, dueDate:d.value, type:t.value }); n.value=''; a.value=''; saveState(); renderDebts(); } }
function renderDebts() { const l = document.getElementById('debts-list'); if(!l) return; l.innerHTML = ''; let o=0, i=0; state.debts.forEach((d,idx) => { if(d.type==='owed_to_me') o+=d.amount; else i+=d.amount; const c=document.createElement('div'); c.className='debt-item fade-in'; c.innerHTML=`<span class="debt-badge ${d.type==='owed_to_me'?'badge-owed':'badge-i-owe'}">${t(d.type)}</span><div class="row"><strong>${d.name}</strong><div class="price-action"><strong>${d.amount.toFixed(0)}</strong><button class="delete-btn btn-action" data-idx="${idx}" data-type="debt">×</button></div></div>${d.dueDate?`<span class="debt-date-tag">${d.dueDate}</span>`:''}`; l.appendChild(c); }); const om = document.getElementById('total-owed-to-me'); if (om) om.innerText = o.toFixed(0); const io = document.getElementById('total-i-owe'); if (io) io.innerText = i.toFixed(0); }
function deleteDebt(idx) { state.debts.splice(idx,1); saveState(); renderDebts(); }
function addCategory() { const n = document.getElementById('new-category-name')?.value.trim(); if (n && !state.categories.includes(n)) { state.categories.push(n); saveState(); renderCategories(); } }
function renderCategories() {
    const list = document.getElementById('category-mgmt-list'); if (!list) return; list.innerHTML = '';
    state.categories.forEach(c => { const div = document.createElement('div'); div.className = 'cat-mgmt-item'; div.innerHTML = `<span>${c}</span><button class="btn-action" data-type="cat-remove" data-val="${c}">×</button>`; list.appendChild(div); });
    const select = document.getElementById('expense-category'); if (select) { select.innerHTML = ''; state.categories.forEach(c => { const opt = document.createElement('option'); opt.value = c; opt.innerText = c; select.appendChild(opt); }); }
}
function removeCategory(n) { if (state.categories.length > 1) { state.categories = state.categories.filter(c => c !== n); saveState(); renderCategories(); } }
function toggleTheme() { const tT = ['oled', 'dark', 'light']; state.theme = tT[(tT.indexOf(state.theme) + 1) % tT.length]; applyTheme(state.theme); saveState(); }
function applyTheme(tV) { document.documentElement.className = `theme-${tV}`; const b = document.getElementById('theme-toggle-settings'); if (b) b.innerText = tV.toUpperCase(); }
function checkThresholds(r) { const steps = [0.25, 0.5, 0.8, 1.0]; const labels = ["25%", "50%", "80%", "100%"]; steps.forEach((s, i) => { if (r >= s && !state.triggeredThresholds.includes(labels[i])) { state.triggeredThresholds.push(labels[i]); localStorage.setItem('triggeredThresholds', JSON.stringify(state.triggeredThresholds)); playAlert(); showToast(t('msg_threshold', {n: labels[i]})); } }); }
function playAlert() { const a = document.getElementById('alert-sound'); if (a) { a.currentTime = 0; a.play().catch(e => {}); } }
function renderAll() { calculateBalance(); renderExpenses(); }
async function handleAuth(isLogin = true) { 
    const e = document.getElementById('email')?.value.trim(); 
    const p = document.getElementById('password')?.value; 
    if (e && p) { 
        state.user = { email:e }; 
        state.password = p;
        localStorage.setItem('user', JSON.stringify(state.user)); 
        localStorage.setItem('password', p);
        showToast(isLogin ? (t('login_success') || 'Logging in...') : (t('signup_success') || 'Account created')); 
        const success = await syncWithCloud(); 
        if (success) {
            checkOnboarding(); 
        } else {
            handleLogout(); // Reset if auth failed
        }
    } else {
        showToast(state.language === 'ar' ? 'من فضلك أدخل البريد والباسورد' : 'Please enter email and password');
    }
}
async function syncWithCloud(dataToUpload = null) { 
    if (!state.user || !state.password) return false; 
    try { 
        const res = await fetch(`${API_URL}/sync`, { 
            method:'POST', 
            headers:{'Content-Type':'application/json'}, 
            body:JSON.stringify({email:state.user.email, password: state.password, data:dataToUpload})
        }); 
        if (res.status === 401) {
            showToast(state.language === 'ar' ? 'كلمة المرور خاطئة!' : 'Incorrect Password!');
            return false;
        }
        if (res.ok) { 
            const r = await res.json(); 
            if (!dataToUpload) { 
                state.salary = r.salary || 0; 
                state.salaryPeriod = r.salaryPeriod || 'monthly'; 
                state.language = r.language || 'ar'; 
                state.categories = r.categories || state.categories; 
                state.dailyExpenses = unpack(r.dailyExpenses); 
                state.archive = (r.archive || []).map(d => ({ date:d.date, expenses:unpack(d.expenses)})); 
                state.debts = unpack(r.debts, 'debt'); 
                state.savingsBalance = r.savingsBalance || 0; 
                state.allowanceRemaining = r.allowanceRemaining || 0; 
                state.autoSavingsPercent = r.autoSavingsPercent || 0; 
                updateLanguage(state.language); 
                saveState(false); 
            } 
            return true;
        } 
    } catch (e) { console.warn('Sync failed/offline'); } 
    return false;
}

async function handleForgotPassword() {
    const e = document.getElementById('reset-email')?.value.trim();
    if (!e) return showToast(t('email') + ' ?');
    try {
        const res = await fetch(`${API_URL}/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: e })
        });
        if (res.ok) {
            const r = await res.json();
            showToast(`${t('msg_code_sent')} : ${r.code}`); // In dev we show it
            document.getElementById('step-1-forgot').classList.add('hidden');
            document.getElementById('step-2-reset').classList.remove('hidden');
        } else {
            showToast('User not found');
        }
    } catch (err) { console.error(err); }
}

async function handleResetPassword() {
    const e = document.getElementById('reset-email')?.value.trim();
    const c = document.getElementById('reset-code')?.value.trim();
    const p = document.getElementById('reset-new-password')?.value;
    if (!e || !c || !p) return showToast('Fill all fields');
    try {
        const res = await fetch(`${API_URL}/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: e, code: c, newPassword: p })
        });
        if (res.ok) {
            showToast(t('msg_reset_success'));
            showView('auth-view');
            // Reset fields
            document.getElementById('step-1-forgot').classList.remove('hidden');
            document.getElementById('step-2-reset').classList.add('hidden');
        } else {
            showToast('Invalid Code');
        }
    } catch (err) { console.error(err); }
}

init();
