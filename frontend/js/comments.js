const cOverlay = document.getElementById('comments_overlay');
const cList    = document.getElementById('comments_list');
const cForm    = document.getElementById('comments_form');
const cInput   = document.getElementById('comments_input');
const cTpl     = document.getElementById('comment-template');

const initiativeId = Number(new URLSearchParams(location.search).get('id'));

let comments = [];

async function loadComments() {
  comments = await api(`/initiatives/${initiativeId}/comments`);
  renderComments();
}

function renderComments() {
  cList.replaceChildren();

  if (comments.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'comments_empty';
    empty.textContent = 'Комментариев пока нет';
    cList.append(empty);
    return;
  }

  for (const c of comments) {
    const node = cTpl.content.cloneNode(true);
    node.querySelector('.comment').dataset.id = c.id;
    node.querySelector('.comment_author').textContent = c.author;
    node.querySelector('.comment_text').textContent   = c.text;

    // кнопки у своих комментариев + удаление для модератора
    const isCommentAuthor = Boolean(CURRENT_USER) && c.author === CURRENT_USER;
    const isModerator = Boolean(CURRENT_USER) && CURRENT_ROLE === 'moderator';

    if (isCommentAuthor || isModerator) {
      const actions = node.querySelector('.comment_actions');
      actions.hidden = false;
      if (!isCommentAuthor) {
        const editBtn = actions.querySelector('[data-action="edit"]');
        if (editBtn) editBtn.hidden = true;
      }
    }
    cList.append(node);
  }
  cList.scrollTop = cList.scrollHeight;
}

async function setComments(open) {
  cOverlay.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) {
    await loadComments();
    cInput.focus();
  }
}

document.getElementById('comments_open').addEventListener('click', () => setComments(true));
document.getElementById('comments_close').addEventListener('click', () => setComments(false));

cOverlay.addEventListener('click', e => {
  if (e.target === cOverlay) setComments(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') setComments(false);
});

// добавить комментарий
cForm.addEventListener('submit', async e => {
  e.preventDefault();
  const text = cInput.value.trim();
  if (!text) return;

  if (!CURRENT_USER) {
    alert('Чтобы оставить комментарий, войдите в аккаунт на главной странице.');
    return;
  }

  try {
    await api(`/initiatives/${initiativeId}/comments`, { method: 'POST', body: { text } });
    cInput.value = '';
    await loadComments();
  } catch (err) {
    alert(err.message);
  }
});

// изменить, сохранить, удалить
cList.addEventListener('click', async e => {
  const btn = e.target.closest('.comment_btn');
  if (!btn) return;

  const article = btn.closest('.comment');
  const comment = comments.find(c => c.id === Number(article.dataset.id));
  if (!comment) return;

  const action = btn.dataset.action;

  try {
    if (action === 'delete') {
      await api('/comments/' + comment.id, { method: 'DELETE' });
      await loadComments();
      return;
    }

    if (action === 'edit') {
      const textEl = article.querySelector('.comment_text');
      const input  = document.createElement('input');
      input.className = 'comments_input comment_edit';
      input.value = comment.text;
      textEl.replaceWith(input);
      input.focus();

      btn.dataset.action = 'save';
      btn.textContent = 'Сохранить';

      input.addEventListener('keydown', ev => {
        if (ev.key === 'Enter') btn.click();
      });
      return;
    }

    if (action === 'save') {
      const value = article.querySelector('.comment_edit').value.trim();
      if (value) {
        await api('/comments/' + comment.id, { method: 'PUT', body: { text: value } });
      }
      await loadComments();
    }
  } catch (err) {
    alert(err.message);
  }
});
