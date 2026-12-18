const STORAGE_KEY = 'ideabank_initiatives_v1';

const form = document.getElementById('create_form');
const authorEl = document.getElementById('create_author');
const filterBtn = document.getElementById('create_filter_btn');
const filterMenu = document.getElementById('create_filter_menu');
const filterOptions = document.querySelectorAll('.create_filter_option');
const statusInput = document.getElementById('create_status');

const titleInput = document.getElementById('create_title');
const descInput = document.getElementById('create_description');
const editBtn = document.getElementById('create_edit');
const deleteBtn = document.getElementById('create_delete');

const currentUser = localStorage.getItem('currentUserLogin') || 'nickname';

const STATUS_LABELS = {
  proposal: 'Предложение',
  discussion: 'Обсуждение'
};

function setFilterMenu(open) {
  filterMenu.hidden = !open;
  filterBtn.setAttribute('aria-expanded', String(open));
}

function selectStatus(status) {
  const validStatus = STATUS_LABELS[status] ? status : 'proposal';
  statusInput.value = validStatus;
  filterBtn.textContent = STATUS_LABELS[validStatus];
  filterOptions.forEach((btn) => {
    btn.classList.toggle('is-selected', btn.dataset.status === validStatus);
  });
}

function loadInitiatives() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    } catch (_) {
      // падаем на сид из app.js
    }
  }
  const seed = typeof initiatives !== 'undefined' ? initiatives : [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return [...seed];
}

filterBtn.addEventListener('click', () => {
  setFilterMenu(filterMenu.hidden);
});

filterOptions.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectStatus(btn.dataset.status);
    setFilterMenu(false);
  });
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.create_filter_wrap')) {
    setFilterMenu(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setFilterMenu(false);
  }
});

const params = new URLSearchParams(window.location.search);
const editIdRaw = params.get('id');
const editId = editIdRaw !== null ? Number(editIdRaw) : null;

const list = loadInitiatives();
const seedList = typeof initiatives !== 'undefined' ? initiatives : [];

const editingItem = editId !== null && !Number.isNaN(editId)
  ? (list.find((i) => Number(i.id) === editId) || seedList.find((i) => Number(i.id) === editId) || null)
  : null;

let isLocked = false;

function setFieldsLocked(locked) {
  isLocked = locked;
  titleInput.disabled = locked;
  descInput.disabled = locked;
  filterBtn.disabled = locked;
  editBtn.classList.toggle('is-active', locked);
}

if (editingItem) {
  authorEl.textContent = editingItem.author || currentUser;
  titleInput.value = editingItem.title || '';
  descInput.value = editingItem.description || '';
  selectStatus(editingItem.status || 'proposal');
  setFieldsLocked(true);
} else {
  authorEl.textContent = currentUser;
  selectStatus('proposal');
  setFieldsLocked(false);
}

editBtn.addEventListener('click', () => {
  setFieldsLocked(!isLocked);
  if (!isLocked) titleInput.focus();
});

deleteBtn.addEventListener('click', () => {
  if (editingItem) {
    const updated = loadInitiatives().filter((i) => Number(i.id) !== Number(editingItem.id));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }
  window.location.href = 'index.html';
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  if (!title || !description) return;

  const currentList = loadInitiatives();

  if (editingItem) {
    const idx = currentList.findIndex((i) => Number(i.id) === Number(editingItem.id));
    const updatedItem = {
      ...(idx !== -1 ? currentList[idx] : editingItem),
      title,
      description,
      status: statusInput.value || 'proposal',
      author: editingItem.author || currentUser
    };

    if (idx !== -1) {
      currentList[idx] = updatedItem;
    } else {
      currentList.unshift(updatedItem);
    }
  } else {
    const nextId = currentList.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    currentList.unshift({
      id: nextId,
      title,
      description,
      status: statusInput.value || 'proposal',
      author: currentUser
    });
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(currentList));
  window.location.href = 'index.html';
});