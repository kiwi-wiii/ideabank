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
let CURRENT_USER = localStorage.getItem('currentUserLogin') || null;

const STORAGE_KEY = 'ideabank_initiatives_v1';

function getInitiativesData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  const seed = typeof initiatives !== 'undefined' ? initiatives : [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return [...seed];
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
  const query = searchInput.value.trim().toLowerCase();
  const sourceInitiatives = getInitiativesData();

  const result = sourceInitiatives.filter(item => {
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

// открытие и закрытие окошка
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

applyFilters();

const personBtn = document.querySelector('.person');
const nicknameEl = document.querySelector('.person_nickname');
const profileModal = document.getElementById('profile-modal');

const authView = document.getElementById('auth-view');
const profileView = document.getElementById('profile-view');

const authLoginInput = document.getElementById('auth-login');
const authPassInput = document.getElementById('auth-password');
const toggleAuthPassBtn = document.getElementById('toggle-auth-pass');
const authError = document.getElementById('auth-error');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');

const profileLogin = document.getElementById('profile-login');
const profilePassword = document.getElementById('profile-password');
const toggleProfilePassBtn = document.getElementById('toggle-profile-pass');
const profileInitCount = document.getElementById('profile-init-count');
const profileCommCount = document.getElementById('profile-comm-count');
const profileRegDate = document.getElementById('profile-reg-date');
const logoutBtn = document.getElementById('logout-btn');

let isProfilePassVisible = false;

function getUsers() {
  return JSON.parse(localStorage.getItem('users') || '[]');
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

function getCurrentUserObj() {
  if (!CURRENT_USER) return null;
  return getUsers().find(u => u.login === CURRENT_USER) || null;
}

function formatDate(date) {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}.${m}.${y}`;
}

function updateProfileUI() {
  const user = getCurrentUserObj();

  if (user) {
    nicknameEl.textContent = user.login;
    authView.hidden = true;
    profileView.hidden = false;

    profileLogin.textContent = user.login;
    profilePassword.textContent = isProfilePassVisible
      ? user.password
      : '*'.repeat(user.password.length || 8);

    const initCount = getInitiativesData().filter(item => item.author === user.login).length;
    const commCount = typeof comments !== 'undefined'
      ? comments.filter(c => c.author === user.login).length
      : 0;

    profileInitCount.textContent = initCount;
    profileCommCount.textContent = commCount;
    profileRegDate.textContent = user.regDate;
  } else {
    nicknameEl.textContent = 'nickname';
    authView.hidden = false;
    profileView.hidden = true;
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

// Открытие и закрытие модального окна
personBtn.addEventListener('click', openProfileModal);

profileModal.addEventListener('click', (e) => {
  if (e.target === profileModal) closeProfileModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !profileModal.hidden) closeProfileModal();
});

// Показать / скрыть пароль при входе
toggleAuthPassBtn.addEventListener('click', () => {
  const show = authPassInput.type === 'password';
  authPassInput.type = show ? 'text' : 'password';
  toggleAuthPassBtn.classList.toggle('is-shown', show);
});

// Показать / скрыть пароль в профиле
toggleProfilePassBtn.addEventListener('click', () => {
  isProfilePassVisible = !isProfilePassVisible;
  toggleProfilePassBtn.classList.toggle('is-shown', isProfilePassVisible);
  updateProfileUI();
});

// Регистрация
registerBtn.addEventListener('click', () => {
  const login = authLoginInput.value.trim();
  const password = authPassInput.value;

  if (!login || !password) {
    showAuthError('Введите логин и пароль');
    return;
  }

  const users = getUsers();
  if (users.some(u => u.login === login)) {
    showAuthError('Пользователь с таким логином уже существует');
    return;
  }

  const newUser = {
    login,
    password,
    regDate: formatDate(new Date())
  };

  users.push(newUser);
  saveUsers(users);

  CURRENT_USER = login;
  localStorage.setItem('currentUserLogin', login);
  authError.hidden = true;
  updateProfileUI();
  applyFilters();
});

// Вход
loginBtn.addEventListener('click', () => {
  const login = authLoginInput.value.trim();
  const password = authPassInput.value;

  const user = getUsers().find(u => u.login === login && u.password === password);
  if (!user) {
    showAuthError('Неверный логин или пароль');
    return;
  }

  CURRENT_USER = user.login;
  localStorage.setItem('currentUserLogin', user.login);
  authError.hidden = true;
  updateProfileUI();
  applyFilters();
});

// Выход
logoutBtn.addEventListener('click', () => {
  CURRENT_USER = null;
  localStorage.removeItem('currentUserLogin');
  isProfilePassVisible = false;
  toggleProfilePassBtn.classList.remove('is-shown');
  authLoginInput.value = '';
  authPassInput.value = '';
  updateProfileUI();
  applyFilters();
});

updateProfileUI();