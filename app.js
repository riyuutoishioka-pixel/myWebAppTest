var DEFAULT_CATS = ['仕事', '個人', '勉強', '買い物', 'その他'];
var todos = [];
var categories = DEFAULT_CATS.slice();

try {
  var savedTodos = localStorage.getItem('myTodosV5');
  if (savedTodos) todos = JSON.parse(savedTodos);
  var savedCats = localStorage.getItem('myCatsV5');
  if (savedCats) categories = JSON.parse(savedCats);
} catch (e) {}

var currentStatus = 'all';
var currentCat = 'all';
var editingId = null;

function saveAll() {
  try {
    localStorage.setItem('myTodosV5', JSON.stringify(todos));
    localStorage.setItem('myCatsV5', JSON.stringify(categories));
  } catch (e) {}
  renderCategories();
  render();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, function(m) {
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m];
  });
}

function renderCategories() {
  var selectEl = document.getElementById('category-input');
  var prevVal = selectEl.value;
  selectEl.innerHTML = categories.map(function(c) {
    return '<option value="' + escapeHtml(c) + '">カテゴリ: ' + escapeHtml(c) + '</option>';
  }).join('');
  if (categories.indexOf(prevVal) !== -1) {
    selectEl.value = prevVal;
  }

  var tabsEl = document.getElementById('cat-tabs');
  var html = '<button type="button" class="filter-btn ' + (currentCat === 'all' ? 'active' : '') + '" data-cat="all">全カテゴリ</button>';
  for (var i = 0; i < categories.length; i++) {
    var c = categories[i];
    html += '<button type="button" class="filter-btn ' + (currentCat === c ? 'active' : '') + '" data-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>';
  }
  tabsEl.innerHTML = html;
}

function addTodo() {
  var input = document.getElementById('task-input');
  var text = input.value.trim();
  if (!text) return;

  todos.unshift({
    id: Date.now(),
    text: text,
    category: document.getElementById('category-input').value || 'その他',
    priority: document.getElementById('priority-input').value,
    dueDate: document.getElementById('date-input').value,
    done: false
  });

  input.value = '';
  document.getElementById('date-input').value = '';
  saveAll();
}

function addCategory() {
  var input = document.getElementById('new-cat-input');
  var name = input.value.trim();
  if (!name) return;
  if (categories.indexOf(name) === -1) {
    categories.push(name);
    saveAll();
    document.getElementById('category-input').value = name;
  }
  input.value = '';
}

function deleteSelectedCategory() {
  var target = document.getElementById('category-input').value;
  if (categories.length <= 1) return;
  categories = categories.filter(function(c) { return c !== target; });
  if (currentCat === target) currentCat = 'all';
  saveAll();
}

function saveEdit(id) {
  var textEl = document.getElementById('edit-text-' + id);
  var catEl = document.getElementById('edit-cat-' + id);
  var prioEl = document.getElementById('edit-prio-' + id);
  var dateEl = document.getElementById('edit-date-' + id);
  var newText = textEl.value.trim();
  if (!newText) return;

  for (var i = 0; i < todos.length; i++) {
    if (todos[i].id === id) {
      todos[i].text = newText;
      todos[i].category = catEl.value;
      todos[i].priority = prioEl.value;
      todos[i].dueDate = dateEl.value;
      break;
    }
  }
  editingId = null;
  saveAll();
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
    if (editingId === t.id) {
      var catOptions = categories.map(function(c) {
        return '<option value="' + escapeHtml(c) + '" ' + (t.category === c ? 'selected' : '') + '>' + escapeHtml(c) + '</option>';
      }).join('');
      return '<li class="todo-item">' +
        '<div class="edit-form">' +
          '<input type="text" id="edit-text-' + t.id + '" value="' + escapeHtml(t.text) + '">' +
          '<div class="edit-row">' +
            '<select id="edit-cat-' + t.id + '">' + catOptions + '</select>' +
            '<select id="edit-prio-' + t.id + '">' +
              '<option value="high" ' + (t.priority === 'high' ? 'selected' : '') + '>優先度: 高</option>' +
              '<option value="mid" ' + (t.priority === 'mid' ? 'selected' : '') + '>優先度: 中</option>' +
              '<option value="low" ' + (t.priority === 'low' ? 'selected' : '') + '>優先度: 低</option>' +
            '</select>' +
            '<input type="date" id="edit-date-' + t.id + '" value="' + (t.dueDate || '') + '">' +
            '<button type="button" class="save-btn" data-action="save-edit" data-id="' + t.id + '">保存</button>' +
            '<button type="button" class="cancel-btn" data-action="cancel-edit">戻る</button>' +
          '</div>' +
        '</div>' +
      '</li>';
    }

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
      '<div class="actions">' +
        '<button type="button" class="edit-btn" data-action="edit" data-id="' + t.id + '">編集</button>' +
        '<button type="button" class="del-btn" data-action="delete" data-id="' + t.id + '">×</button>' +
      '</div>' +
    '</li>';
  }).join('');
}

document.addEventListener('DOMContentLoaded', function() {
  renderCategories();
  render();

  document.getElementById('add-btn').addEventListener('click', addTodo);
  document.getElementById('task-input').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') { e.preventDefault(); addTodo(); }
  });

  document.getElementById('toggle-cat-btn').addEventListener('click', function() {
    document.getElementById('custom-cat-box').classList.toggle('open');
  });
  document.getElementById('add-cat-btn').addEventListener('click', addCategory);
  document.getElementById('del-cat-btn').addEventListener('click', deleteSelectedCategory);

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
    renderCategories();
    render();
  });

  document.getElementById('todo-list').addEventListener('click', function(e) {
    var action = e.target.getAttribute('data-action');
    var id = Number(e.target.getAttribute('data-id'));
    if (action === 'delete') {
      todos = todos.filter(function(t) { return t.id !== id; });
      saveAll();
    } else if (action === 'edit') {
      editingId = id;
      render();
    } else if (action === 'cancel-edit') {
      editingId = null;
      render();
    } else if (action === 'save-edit') {
      saveEdit(id);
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
      saveAll();
    }
  });
});
