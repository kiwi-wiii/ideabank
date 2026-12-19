const STATUS = {
  proposal:   { label: 'Предложение', cls: 'status--proposal' },
  discussion: { label: 'Обсуждение',  cls: 'status--discussion' }
};

const pageId = Number(new URLSearchParams(location.search).get('id'));

const titleEl  = document.getElementById('init_title');
const descEl   = document.getElementById('init_description');
const statusEl = document.getElementById('init_status');
const authorEl = document.getElementById('author');

async function loadInitiative() {
  let item;
  try {
    item = await api('/initiatives/' + pageId);
  } catch (err) {
    titleEl.textContent = 'Инициатива не найдена';
    descEl.textContent  = '';
    statusEl.hidden = true;
    return;
  }

  document.title = item.title;
  titleEl.textContent = item.title;
  descEl.textContent  = item.description;
  authorEl.textContent = item.author;

  const st = STATUS[item.status];
  statusEl.textContent = '● ' + st.label;
  statusEl.classList.add(st.cls);
}

loadInitiative();