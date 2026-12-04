var todos = [];
try {
  var saved = localStorage.getItem('myTodosV4');
  if (saved) todos = JSON.parse(saved);
} catch (e) {
  todos = [];
}

var currentStatus = 'all';
var currentCat = 'all';

function saveAndRender() {
  try {
    localStorage.setItem('myTodosV4', JSON.stringify(todos));
  } catch (e) {}
  render();
}

function addTodo() {
  var input = document.getElementById('task-input');
  var text = input.value.trim();
  if (!text) return;

  todos.unshift({
    id: Date.now(),
    text: text,
    category: document.getElementById('category-input').value,
    priority: document.getElementById('priority-input').value,
    dueDate: document.getElementById('date-input').value,
    done: false
  });

  input.value = '';
  document.getElementById('date-input').value = '';
  saveAndRender();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, function(m) {
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m];
  });
}

function render() {
  var listEl = document.getElementById('todo-list');
  var keyword = document.getElementById('search-input').value.trim().toLowerCase();
  var sortBy = document.getElementById('sort-select').value;

  var remaining = todos.filter(function(t) { return !t.done; }).length;
  document.getElementById('count-badge').textContent = '残り ' + remaining + ' 件';

  var filtered = todos.filter(function(t) {
    if (currentStatus === 'active' && t.done) return false;
    if (currentStatus === 'done' && !t.done) return false;
    if (currentCat !== 'all' && (t.category || 'その他') !== currentCat) return false;
    if (keyword && t.text.toLowerCase().indexOf(keyword) === -1) return false;
    return true;
  });

  var weight = { high: 3, mid: 2, low: 1 };
  filtered.sort(function(a, b) {
    if (sortBy === 'priority') return weight[b.priority] - weight[a.priority];
    if (sortBy === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    return b.id - a.id;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<li class="empty">条件に合うタスクはありません</li>';
    return;
  }

  var prioLabel = { high: '高', mid: '中', low: '低' };
  var todayStr = new Date().toISOString().split('T')[0];

  listEl.innerHTML = filtered.map(function(t) {
    var isOverdue = t.dueDate && !t.done && t.dueDate < todayStr;
    return '<li class="todo-item ' + (t.done ? 'done' : '') + '">' +
      '<div class="todo-left">' +
        '<input type="checkbox" data-id="' + t.id + '" ' + (t.done ? 'checked' : '') + '>' +
        '<div class="todo-info">' +
          '<span class="todo-text">' + escapeHtml(t.text) + '</span>' +
          '<div class="meta">' +
            '<span class="cat-tag">' + escapeHtml(t.category || 'その他') + '</span>' +
            '<span class="tag ' + t.priority + '">優先度: ' + prioLabel[t.priority] + '</span>' +
            (t.dueDate ? '<span class="' + (isOverdue ? 'overdue' : '') + '">期限: ' + t.dueDate + (isOverdue ? '（期限切れ）' : '') + '</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="del-btn" data-id="' + t.id + '">×</button>' +
    '</li>';
  }).join('');
}

// イベント登録（onclick属性を使わない安全な方式）
document.addEventListener('DOMContentLoaded', function() {
  var statusEl = document.getElementById('js-status');
  if (statusEl) {
    statusEl.textContent = 'システム正常稼働中';
    statusEl.style.color = '#137333';
  }

  document.getElementById('add-btn').addEventListener('click', addTodo);
  document.getElementById('task-input').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTodo();
    }
  });
  document.getElementById('search-input').addEventListener('input', render);
  document.getElementById('sort-select').addEventListener('change', render);

  document.getElementById('status-tabs').addEventListener('click', function(e) {
    var val = e.target.getAttribute('data-status');
    if (!val) return;
    currentStatus = val;
    var btns = document.querySelectorAll('#status-tabs .filter-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
    e.target.classList.add('active');
    render();
  });

  document.getElementById('cat-tabs').addEventListener('click', function(e) {
    var val = e.target.getAttribute('data-cat');
    if (!val) return;
    currentCat = val;
    var btns = document.querySelectorAll('#cat-tabs .filter-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
    e.target.classList.add('active');
    render();
  });

  document.getElementById('todo-list').addEventListener('click', function(e) {
    var id = Number(e.target.getAttribute('data-id'));
    if (!id) return;
    if (e.target.classList.contains('del-btn')) {
      todos = todos.filter(function(t) { return t.id !== id; });
      saveAndRender();
    }
  });

  document.getElementById('todo-list').addEventListener('change', function(e) {
    if (e.target.type === 'checkbox') {
      var id = Number(e.target.getAttribute('data-id'));
      for (var i = 0; i < todos.length; i++) {
        if (todos[i].id === id) {
          todos[i].done = e.target.checked;
          break;
        }
      }
      saveAndRender();
    }
  });

  render();
});
