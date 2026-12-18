const STATUS = {
  proposal:   { label: 'Предложение', cls: 'status--proposal' },
  discussion: { label: 'Обсуждение',  cls: 'status--discussion' }
};

// читаем ?id=... из адреса
const params = new URLSearchParams(location.search);
const id = Number(params.get('id'));

const item = initiatives.find(i => i.id === id);

const titleEl  = document.getElementById('init_title');
const descEl   = document.getElementById('init_description');
const statusEl = document.getElementById('init_status');

if (!item) {
  titleEl.textContent = 'Инициатива не найдена';
  descEl.textContent  = '';
  statusEl.hidden = true;
} else {
  document.title = item.title;
  titleEl.textContent = item.title;
  descEl.textContent  = item.description;

  const st = STATUS[item.status];
  statusEl.textContent = '● ' + st.label;
  statusEl.classList.add(st.cls);
}
document.getElementById('author').textContent = item.author