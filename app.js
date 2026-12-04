var STORAGE_KEY_TODOS = 'myTodos_permanent';
var STORAGE_KEY_CATS = 'myCats_permanent';
var LEGACY_TODO_KEYS = ['myTodosV6', 'myTodosV5', 'myTodosV4', 'myTodosV3', 'myTodosV2', 'myTodos'];
var LEGACY_CAT_KEYS = ['myCatsV6', 'myCatsV5'];

var DEFAULT_CATS = ['仕事', '個人', '勉強', '買い物', 'その他'];
var todos = [];
var categories = DEFAULT_CATS.slice();

// データの読み込み＆過去バージョンの自動引き継ぎ
(function initStorage() {
  try {
    var savedTodos = localStorage.getItem(STORAGE_KEY_TODOS);
    if (savedTodos) {
      todos = JSON.parse(savedTodos);
    } else {
      // 固定キーがまだ空の場合、過去バージョンのデータから自動移行
      for (var i = 0; i < LEGACY_TODO_KEYS.length; i++) {
        var oldData = localStorage.getItem(LEGACY_TODO_KEYS[i]);
        if (oldData) {
          var parsed = JSON.parse(oldData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            todos = parsed;
            localStorage.setItem(STORAGE_KEY_TODOS, JSON.stringify(todos));
            break;
          }
        }
      }
    }

    var savedCats = localStorage.getItem(STORAGE_KEY_CATS);
    if (savedCats) {
      categories = JSON.parse(savedCats);
    } else {
      for (var j = 0; j < LEGACY_CAT_KEYS.length; j++) {
        var oldCats = localStorage.getItem(LEGACY_CAT_KEYS[j]);
        if (oldCats) {
          var parsedCats = JSON.parse(oldCats);
          if (Array.isArray(parsedCats) && parsedCats.length > 0) {
            categories = parsedCats;
            localStorage.setItem(STORAGE_KEY_CATS, JSON.stringify(categories));
            break;
          }
        }
      }
    }
  } catch (e) {}
})();

var currentStatus = 'all';
var currentCat = 'all';
var editingId = null;

function saveAll() {
  try {
    localStorage.setItem(STORAGE_KEY_TODOS, JSON.stringify(todos));
    localStorage.setItem(STORAGE_KEY_CATS, JSON.stringify(categories));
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
  var memoEl = document.getElementById('memo-input');
  var text = input.value.trim();
  if (!text) return;

  todos.unshift({
    id: Date.now(),
    text: text,
    memo: memoEl ? memoEl.value.trim() : '',
    category: document.getElementById('category-input').value || 'その他',
    priority: document.getElementById('priority-input').value,
    dueDate: document.getElementById('date-input').value,
    done: false,
    subtasks: []
  });

  input.value = '';
  if (memoEl) memoEl.value = '';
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
  var memoEl = document.getElementById('edit-memo-' + id);
  var catEl = document.getElementById('edit-cat-' + id);
  var prioEl = document.getElementById('edit-prio-' + id);
  var dateEl = document.getElementById('edit-date-' + id);
  var newText = textEl.value.trim();
  if (!newText) return;

  for (var i = 0; i < todos.length; i++) {
    if (todos[i].id === id) {
      todos[i].text = newText;
      todos[i].memo = memoEl ? memoEl.value.trim() : '';
      todos[i].category = catEl.value;
      todos[i].priority = prioEl.value;
      todos[i].dueDate = dateEl.value;
      break;
    }
  }
  editingId = null;
  saveAll();
}

function addSubtask(todoId) {
  var input = document.getElementById('sub-input-' + todoId);
  if (!input) return;
  var text = input.value.trim();
  if (!text) return;

  for (var i = 0; i < todos.length; i++) {
    if (todos[i].id === todoId) {
      if (!todos[i].subtasks) todos[i].subtasks = [];
      todos[i].subtasks.push({ id: Date.now(), text: text, done: false });
      break;
    }
  }
  saveAll();
}

function exportBackup() {
  var data = {
    version: 'permanent',
    exportedAt: new Date().toISOString(),
    categories: categories,
    todos: todos
  };
  var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'todo-backup-' + new Date().toISOString().split('T')[0] + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importBackup(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var parsed = JSON.parse(e.target.result);
      if (Array.isArray(parsed.todos)) {
        todos = parsed.todos;
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          categories = parsed.categories;
        }
        currentCat = 'all';
        currentStatus = 'all';
        saveAll();
        alert('データの復元が完了しました！');
      } else {
        alert('正しいバックアップファイルではありません。');
      }
    } catch (err) {
      alert('ファイルの読み込みに失敗しました。');
    }
  };
  reader.readAsText(file);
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
    if (keyword) {
      var inText = t.text.toLowerCase().indexOf(keyword) !== -1;
      var inMemo = (t.memo || '').toLowerCase().indexOf(keyword) !== -1;
      if (!inText && !inMemo) return false;
    }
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
          '<textarea id="edit-memo-' + t.id + '" placeholder="メモ・詳細">' + escapeHtml(t.memo || '') + '</textarea>' +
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
    var subs = t.subtasks || [];
    var subHtml = subs.map(function(s) {
      return '<div class="subtask-item">' +
        '<label class="subtask-left">' +
          '<input type="checkbox" data-role="sub-check" data-todo-id="' + t.id + '" data-sub-id="' + s.id + '" ' + (s.done ? 'checked' : '') + '>' +
          '<span class="' + (s.done ? 'subtask-done' : '') + '">' + escapeHtml(s.text) + '</span>' +
        '</label>' +
        '<button type="button" class="sub-del-btn" data-action="del-sub" data-todo-id="' + t.id + '" data-sub-id="' + s.id + '">×</button>' +
      '</div>';
    }).join('');

    return '<li class="todo-item ' + (t.done ? 'done' : '') + '">' +
      '<div class="todo-main-row">' +
'' +
'<input type="checkbox" data-role="main-check" data-id="' + t.id + '" ' + (t.done ? 'checked' : '') + '>' +
'' +
'' + escapeHtml(t.text) + '' +
(t.memo ? '' + escapeHtml(t.memo) + '' : '') +
'' +
'' + escapeHtml(t.category || 'その他') + '' +
'優先度: ' + prioLabel[t.priority] + '' +
(t.dueDate ? '期限: ' + t.dueDate + (isOverdue ? '（期限切れ）' : '') + '' : '') +
(subs.length > 0 ? 'サブタスク: ' + subs.filter(function(s){return s.done;}).length + '/' + subs.length + '' : '') +
'' +
'' +
'' +
'' +
'編集' +
'×' +
'' +
'' +
'' +
subHtml +
'' +
'' +
'＋追加' +
'' +
'' +
'';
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
document.getElementById('export-btn').addEventListener('click', exportBackup);
document.getElementById('import-btn').addEventListener('click', function() {
document.getElementById('import-file').click();
});
document.getElementById('import-file').addEventListener('change', function(e) {
if (e.target.files && e.target.files[0]) {
importBackup(e.target.files[0]);
e.target.value = '';
}
});
document.getElementById('clear-done-btn').addEventListener('click', function() {
var doneCount = todos.filter(function(t) { return t.done; }).length;
if (doneCount === 0) return;
if (confirm('完了済みのタスク（' + doneCount + '件）をすべて削除しますか？')) {
todos = todos.filter(function(t) { return !t.done; });
saveAll();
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
renderCategories();
render();
});
document.getElementById('todo-list').addEventListener('click', function(e) {
var action = e.target.getAttribute('data-action');
if (!action) return;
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
} else if (action === 'add-sub') {
addSubtask(id);
} else if (action === 'del-sub') {
var todoId = Number(e.target.getAttribute('data-todo-id'));
var subId = Number(e.target.getAttribute('data-sub-id'));
for (var i = 0; i < todos.length; i++) {
if (todos[i].id === todoId) {
todos[i].subtasks = (todos[i].subtasks || []).filter(function(s) { return s.id !== subId; });
break;
}
}
saveAll();
}
});
document.getElementById('todo-list').addEventListener('keydown', function(e) {
if (e.key === 'Enter' && e.target.classList.contains('subtask-input')) {
e.preventDefault();
var todoId = Number(e.target.getAttribute('data-todo-id'));
addSubtask(todoId);
}
});
document.getElementById('todo-list').addEventListener('change', function(e) {
var role = e.target.getAttribute('data-role');
if (role === 'main-check') {
var id = Number(e.target.getAttribute('data-id'));
for (var i = 0; i < todos.length; i++) {
if (todos[i].id === id) {
todos[i].done = e.target.checked;
break;
}
}
saveAll();
} else if (role === 'sub-check') {
var todoId = Number(e.target.getAttribute('data-todo-id'));
var subId = Number(e.target.getAttribute('data-sub-id'));
for (var j = 0; j < todos.length; j++) {
if (todos[j].id === todoId) {
var subs = todos[j].subtasks || [];
for (var k = 0; k < subs.length; k++) {
if (subs[k].id === subId) {
subs[k].done = e.target.checked;
break;
}
}
break;
}
}
saveAll();
}
});
});
