const API = 'http://127.0.0.1:8000/api';

// кто вошёл (токен, логин и роль лежат в браузере, пароль нигде не хранится)
let CURRENT_USER = localStorage.getItem('currentUserLogin') || null;
let CURRENT_ROLE = localStorage.getItem('currentUserRole') || 'employee';

function setSession({ token, login, role }) {
  CURRENT_USER = login;
  CURRENT_ROLE = role || 'employee';
  localStorage.setItem('token', token);
  localStorage.setItem('currentUserLogin', login);
  localStorage.setItem('currentUserRole', CURRENT_ROLE);
}

function clearSession() {
  CURRENT_USER = null;
  CURRENT_ROLE = 'employee';
  localStorage.removeItem('token');
  localStorage.removeItem('currentUserLogin');
  localStorage.removeItem('currentUserRole');
}

// единая функция для запросов к серверу
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch(API + path, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!res.ok) {
    let message = 'Ошибка сервера: ' + res.status;
    try {
      const data = await res.json();
      message = typeof data.detail === 'string'
        ? data.detail
        : 'Проверьте введённые данные (пароль не короче 6 символов)';
    } catch (_) { /* тело ответа не JSON */ }

    if (res.status === 401 && token) clearSession();   // токен устарел
    throw new Error(message);
  }

  return res.status === 204 ? null : res.json();
}

// сервер не запущен: fetch падает с TypeError
window.addEventListener('unhandledrejection', e => {
  if (e.reason instanceof TypeError) {
    alert('Не удалось связаться с сервером. Проверьте, что бэкенд запущен.');
  }
});
