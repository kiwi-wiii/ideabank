const STATUS = {
  proposal:   { label: 'Предложение', cls: 'status--proposal' },
  discussion: { label: 'Обсуждение',  cls: 'status--discussion' }
};

const pageId = Number(new URLSearchParams(location.search).get('id'));

const titleEl  = document.getElementById('init_title');
const descEl   = document.getElementById('init_description');
const statusEl = document.getElementById('init_status');
const authorEl = document.getElementById('author');

const reviewStatusEl = document.getElementById('init_review_status');
const statusSelect   = document.getElementById('status_select');
const saveStatusBtn  = document.getElementById('save_status_btn');
const historyList    = document.getElementById('history_list');

async function loadStatusAndHistory(item) {
  if (reviewStatusEl) {
    reviewStatusEl.textContent = item.status_name || 'На рассмотрении';
  }

  if (CURRENT_USER && CURRENT_ROLE === 'moderator' && statusSelect && saveStatusBtn) {
    const statuses = await api('/statuses');
    statusSelect.replaceChildren();
    for (const s of statuses) {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name;
      if (s.id === item.status_id) opt.selected = true;
      statusSelect.append(opt);
    }
    statusSelect.hidden = false;
    saveStatusBtn.hidden = false;

    saveStatusBtn.onclick = async () => {
      try {
        const updated = await api('/initiatives/' + pageId, {
          method: 'PUT',
          body: { status_id: Number(statusSelect.value) }
        });
        await loadStatusAndHistory(updated);
      } catch (err) {
        alert(err.message);
      }
    };
  }

  if (historyList) {
    const history = await api(`/initiatives/${pageId}/history`);
    historyList.replaceChildren();
    if (history.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Изменений пока не было';
      historyList.append(li);
    } else {
      for (const h of history) {
        const li = document.createElement('li');
        const from = h.old_status ? `с «${h.old_status}» на ` : '';
        li.textContent = `${h.changed_at}: ${from}«${h.new_status}»`;
        historyList.append(li);
      }
    }
  }
}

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

  await loadStatusAndHistory(item);
}

loadInitiative();
