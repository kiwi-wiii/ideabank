const CURRENT_USER = 'Иван Петров';   // позже подставите вошедшего пользователя

const cOverlay = document.getElementById('comments_overlay');
const cList    = document.getElementById('comments_list');
const cForm    = document.getElementById('comments_form');
const cInput   = document.getElementById('comments_input');
const cTpl     = document.getElementById('comment-template');

const initiativeId = Number(new URLSearchParams(location.search).get('id'));

function renderComments() {
  cList.replaceChildren();

  const items = comments.filter(c => c.initiativeId === initiativeId);

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'comments_empty';
    empty.textContent = 'Комментариев пока нет';
    cList.append(empty);
    return;
  }

  for (const c of items) {
    const node = cTpl.content.cloneNode(true);
    const article = node.querySelector('.comment');
    article.dataset.id = c.id;

    node.querySelector('.comment_author').textContent = c.author;
    node.querySelector('.comment_text').textContent   = c.text;

    // кнопки только у своих комментариев
    if (c.author === CURRENT_USER) {
      node.querySelector('.comment_actions').hidden = false;
    }

    cList.append(node);
  }

  cList.scrollTop = cList.scrollHeight;   // прокрутить к последнему
}

// открыть и закрыть
function setComments(open) {
  cOverlay.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) {
    renderComments();
    cInput.focus();
  }
}

document.getElementById('comments_open').addEventListener('click', () => setComments(true));
document.getElementById('comments_close').addEventListener('click', () => setComments(false));

cOverlay.addEventListener('click', e => {
  if (e.target === cOverlay) setComments(false);   // клик по тёмному фону
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') setComments(false);
});

// отправка нового комментария
cForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = cInput.value.trim();
  if (!text) return;

  const nextId = comments.reduce((max, c) => Math.max(max, c.id), 0) + 1;
  comments.push({ id: nextId, initiativeId, author: CURRENT_USER, text });

  cInput.value = '';
  renderComments();
});

// изменить и удалить (делегирование: один обработчик на весь список)
cList.addEventListener('click', e => {
  const btn = e.target.closest('.comment_btn');
  if (!btn) return;

  const article = btn.closest('.comment');
  const comment = comments.find(c => c.id === Number(article.dataset.id));
  if (!comment) return;

  const action = btn.dataset.action;

  if (action === 'delete') {
    comments.splice(comments.indexOf(comment), 1);
    renderComments();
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
    if (value) comment.text = value;
    renderComments();
}
});