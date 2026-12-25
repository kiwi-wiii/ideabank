const form      = document.getElementById('create_form');
const authorEl  = document.getElementById('create_author');
const filterBtn = document.getElementById('create_filter_btn');
const filterMenu    = document.getElementById('create_filter_menu');
const filterOptions = document.querySelectorAll('.create_filter_option');
const statusInput   = document.getElementById('create_status');

const titleInput = document.getElementById('create_title');
const descInput  = document.getElementById('create_description');
const editBtn    = document.getElementById('create_edit');
const deleteBtn  = document.getElementById('create_delete');

const STATUS_LABELS = {
  proposal: 'Предложение',
  discussion: 'Обсуждение'
};

let editingItem = null;
let isLocked = false;

function setFilterMenu(open) {
  filterMenu.hidden = !open;
  filterBtn.setAttribute('aria-expanded', String(open));
}

function selectStatus(status) {
  const validStatus = STATUS_LABELS[status] ? status : 'proposal';
  statusInput.value = validStatus;
  filterBtn.textContent = STATUS_LABELS[validStatus];
  filterOptions.forEach(btn => {
    btn.classList.toggle('is-selected', btn.dataset.status === validStatus);
  });
}

function setFieldsLocked(locked) {
  isLocked = locked;
  titleInput.disabled = locked;
  descInput.disabled = locked;
  filterBtn.disabled = locked;
  editBtn.classList.toggle('is-active', locked);
}

filterBtn.addEventListener('click', () => setFilterMenu(filterMenu.hidden));

filterOptions.forEach(btn => {
  btn.addEventListener('click', () => {
    selectStatus(btn.dataset.status);
    setFilterMenu(false);
  });
});

document.addEventListener('click', e => {
  if (!e.target.closest('.create_filter_wrap')) setFilterMenu(false);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') setFilterMenu(false);
});

editBtn.addEventListener('click', () => {
  setFieldsLocked(!isLocked);
  if (!isLocked) titleInput.focus();
});

deleteBtn.addEventListener('click', async () => {
  if (editingItem) {
    if (!confirm('Удалить инициативу? Это действие нельзя отменить.')) return;
    try {
      await api('/initiatives/' + editingItem.id, { method: 'DELETE' });
    } catch (err) {
      alert(err.message);
      return;
    }
  }
  location.href = 'index.html';
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  const title       = titleInput.value.trim();
  const description = descInput.value.trim();
  if (!title || !description) return;

  const body = { title, description, status: statusInput.value || 'proposal' };

  try {
    if (editingItem) {
      await api('/initiatives/' + editingItem.id, { method: 'PUT', body });
    } else {
      await api('/initiatives', { method: 'POST', body });
    }
    location.href = 'index.html';
  } catch (err) {
    alert(err.message);
  }
});

async function init() {
  if (!CURRENT_USER) {
    alert('Чтобы создавать инициативы, войдите в аккаунт на главной странице.');
    location.href = 'index.html';
    return;
  }

  const idRaw = new URLSearchParams(location.search).get('id');
  const editId = idRaw !== null ? Number(idRaw) : null;

  if (editId === null || Number.isNaN(editId)) {
    // создание новой инициативы
    authorEl.textContent = CURRENT_USER;
    selectStatus('proposal');
    setFieldsLocked(false);
    return;
  }

  // редактирование существующей
  try {
    editingItem = await api('/initiatives/' + editId);
  } catch (err) {
    location.href = 'index.html';
    return;
  }

  if (editingItem.author !== CURRENT_USER && CURRENT_ROLE !== 'moderator') {
    location.href = 'iniciativi.html?id=' + editId;   // чужую менять нельзя, только смотреть
    return;
  }

  authorEl.textContent = editingItem.author;
  titleInput.value = editingItem.title;
  descInput.value  = editingItem.description;
  selectStatus(editingItem.status);
  setFieldsLocked(true);
}

init();
