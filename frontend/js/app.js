const list = document.getElementById('initiatives_vse');
const tpl  = document.getElementById('initiative-template');

const searchInput = document.querySelector('.search');
const searchForm  = document.querySelector('.poisk');
const filtriBtn   = document.getElementById('filtri_btn');
const filtriMenu  = document.getElementById('filtri_menu');
const filterItems = document.querySelectorAll('.filtri_menu [data-status]');
const mineTag     = document.querySelector('.filtri_menu [data-filter="mine"]');

const STATUS = {
  proposal:   { label: 'Предложение', cls: 'status--proposal' },
  discussion: { label: 'Обсуждение',  cls: 'status--discussion' }
};

const activeStatuses = new Set();
let onlyMine = false;
let initiatives = [];            // сюда приходят данные с сервера

async function loadInitiatives() {
  if (!CURRENT_USER) {
    initiatives = [];
    list.innerHTML = '<p class="empty" style="text-align:center; padding: 40px;">Войдите в аккаунт, чтобы видеть инициативы.</p>';
    return;
  }

  try {
    initiatives = await api('/initiatives');
    applyFilters();
  } catch (err) {
    list.innerHTML = `<p class="empty">Ошибка загрузки: ${err.message}</p>`;
  }
}

function renderInitiatives(items) {
  list.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Ничего не найдено';
    list.append(empty);
    return;
  }

  for (const item of items) {
    const card = tpl.content.cloneNode(true);

    const link = card.querySelector('.initiative');
    const isAuthor = Boolean(CURRENT_USER) && item.author === CURRENT_USER;
    link.href = isAuthor
      ? `create_iniciativa.html?id=${item.id}`
      : `iniciativi.html?id=${item.id}`;

    card.querySelector('.initiative_title').textContent = item.title;
    card.querySelector('.initiative_text').textContent  = item.description;

    const badge = card.querySelector('.status');
    badge.textContent = STATUS[item.status].label;
    badge.classList.add(STATUS[item.status].cls);

    list.append(card);
  }
}

function applyFilters() {
  if (!CURRENT_USER) return;

  const query = searchInput.value.trim().toLowerCase();

  const result = initiatives.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(query);
    const matchesStatus = activeStatuses.size === 0 || activeStatuses.has(item.status);
    const matchesMine   = !onlyMine || item.author === CURRENT_USER;
    return matchesSearch && matchesStatus && matchesMine;
  });

  renderInitiatives(result);
}

// статусы
filterItems.forEach(btn => {
  btn.addEventListener('click', () => {
    const status = btn.dataset.status;

    if (activeStatuses.has(status)) {
      activeStatuses.delete(status);
      btn.classList.remove('is-active');
    } else {
      activeStatuses.add(status);
      btn.classList.add('is-active');
    }

    applyFilters();
  });
});

// «Только свои»
mineTag.addEventListener('click', () => {
  onlyMine = !onlyMine;
  mineTag.classList.toggle('is-active', onlyMine);
  applyFilters();
});

searchInput.addEventListener('input', applyFilters);
searchForm.addEventListener('submit', event => event.preventDefault());

// открытие и закрытие окошка фильтров
function setMenu(open) {
  filtriMenu.hidden = !open;
  filtriBtn.setAttribute('aria-expanded', open);
}

filtriBtn.addEventListener('click', () => setMenu(filtriMenu.hidden));

document.addEventListener('click', e => {
  if (!e.target.closest('.filtri_wrap')) setMenu(false);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') setMenu(false);
});

// ---------- профиль и вход ----------
const personBtn    = document.querySelector('.person');
const nicknameEl   = document.querySelector('.person_nickname');
const profileModal = document.getElementById('profile-modal');

const authView    = document.getElementById('auth-view');
const profileView = document.getElementById('profile-view');

const authLoginInput    = document.getElementById('auth-login');
const authPassInput     = document.getElementById('auth-password');
const toggleAuthPassBtn = document.getElementById('toggle-auth-pass');
const authError         = document.getElementById('auth-error');
const loginBtn          = document.getElementById('login-btn');
const registerBtn       = document.getElementById('register-btn');

const profileLogin         = document.getElementById('profile-login');
const profilePassword      = document.getElementById('profile-password');
const toggleProfilePassBtn = document.getElementById('toggle-profile-pass');
const profileInitCount     = document.getElementById('profile-init-count');
const profileCommCount     = document.getElementById('profile-comm-count');
const profileRegDate       = document.getElementById('profile-reg-date');
const logoutBtn            = document.getElementById('logout-btn');

let isProfilePassShown = false;

function formatDate(isoDate) {            // 2026-12-19 → 19.12.2026
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

function showAuthView() {
  nicknameEl.textContent = 'nickname';
  authView.hidden = false;
  profileView.hidden = true;
}

async function updateProfileUI() {
  if (!CURRENT_USER) {
    showAuthView();
    return;
  }

  try {
    const me = await api('/me');
    CURRENT_ROLE = me.role || 'employee';
    localStorage.setItem('currentUserRole', CURRENT_ROLE);

    nicknameEl.textContent = me.login;
    authView.hidden = true;
    profileView.hidden = false;

    profileLogin.textContent     = me.login;
    profilePassword.textContent  = '••••••••';
    isProfilePassShown = false;
    if (toggleProfilePassBtn) toggleProfilePassBtn.classList.remove('is-shown');
    profileInitCount.textContent = me.initiatives_count;
    profileCommCount.textContent = me.comments_count;
    profileRegDate.textContent   = formatDate(me.reg_date);
  } catch (err) {
    showAuthView();                              // токен устарел
  }
}

function openProfileModal() {
  authError.hidden = true;
  updateProfileUI();
  profileModal.hidden = false;
}

function closeProfileModal() {
  profileModal.hidden = true;
}

function showAuthError(text) {
  authError.textContent = text;
  authError.hidden = false;
}

personBtn.addEventListener('click', openProfileModal);

profileModal.addEventListener('click', e => {
  if (e.target === profileModal) closeProfileModal();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !profileModal.hidden) closeProfileModal();
});

// показать / скрыть пароль при входе
toggleAuthPassBtn.addEventListener('click', () => {
  const show = authPassInput.type === 'password';
  authPassInput.type = show ? 'text' : 'password';
  toggleAuthPassBtn.classList.toggle('is-shown', show);
});

// показать / скрыть пароль в профиле
if (toggleProfilePassBtn) {
  toggleProfilePassBtn.addEventListener('click', () => {
    const savedPass = sessionStorage.getItem('currentUserPass');
    isProfilePassShown = !isProfilePassShown;
    profilePassword.textContent = isProfilePassShown
      ? (savedPass || 'Перезайдите в аккаунт')
      : '••••••••';
    toggleProfilePassBtn.classList.toggle('is-shown', isProfilePassShown);
  });
}

// регистрация и вход отличаются только адресом запроса
async function authenticate(kind) {
  const login    = authLoginInput.value.trim();
  const password = authPassInput.value;

  if (!login || !password) {
    showAuthError('Введите логин и пароль');
    return;
  }

  try {
    const data = await api('/' + kind, { method: 'POST', body: { login, password } });
    setSession(data);
    sessionStorage.setItem('currentUserPass', password);
    authError.hidden = true;
    authPassInput.value = '';
    await updateProfileUI();
    await loadInitiatives();
  } catch (err) {
    showAuthError(err.message);
  }
}

registerBtn.addEventListener('click', () => authenticate('register'));
loginBtn.addEventListener('click', () => authenticate('login'));

// выход
logoutBtn.addEventListener('click', async () => {
  try { await api('/logout', { method: 'POST' }); } catch (_) { /* всё равно выходим */ }
  clearSession();
  sessionStorage.removeItem('currentUserPass');
  authLoginInput.value = '';
  authPassInput.value = '';
  onlyMine = false;
  mineTag.classList.remove('is-active');
  await updateProfileUI();
  await loadInitiatives();
});

// ---------- запуск ----------
updateProfileUI();
loadInitiatives();
