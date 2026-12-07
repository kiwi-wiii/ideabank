const list = document.getElementById('initiatives_vse');
const tpl  = document.getElementById('initiative-template');

const searchInput = document.querySelector('.search');
const searchForm  = document.querySelector('.poisk');
const filterItems = document.querySelectorAll('.spiska li[data-status]');

// как статус из данных превращается в текст и CSS-класс
const STATUS = {
  proposal:   { label: 'Предложение', cls: 'status--proposal' },
  discussion: { label: 'Обсуждение',  cls: 'status--discussion' }
};

// выбранные статусы; пустое множество = показывать все
const activeStatuses = new Set();

function renderInitiatives(items) {
  list.replaceChildren(); // очищаем список перед отрисовкой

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
    link.href = 'iniciativi.html?id=' + item.id;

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

  const result = initiatives.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(query);
    const matchesStatus = activeStatuses.size === 0 || activeStatuses.has(item.status);
    return matchesSearch && matchesStatus;
  });

  renderInitiatives(result);
}

// клик по фильтру: включить или выключить
filterItems.forEach(li => {
  li.addEventListener('click', () => {
    const status = li.dataset.status;

    if (activeStatuses.has(status)) {
      activeStatuses.delete(status);
      li.classList.remove('is-active');
    } else {
      activeStatuses.add(status);
      li.classList.add('is-active');
    }

    applyFilters();
  });
});

searchInput.addEventListener('input', applyFilters);
searchForm.addEventListener('submit', event => event.preventDefault());

// первая отрисовка
applyFilters();