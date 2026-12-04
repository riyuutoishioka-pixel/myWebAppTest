const K_T='myTodos_permanent',K_C='myCats_permanent',DEF=['仕事','個人','勉強','買い物','その他'];
let todos=[],cats=[...DEF],st='all',cat='all',ed=null;
try{
  todos=JSON.parse(localStorage.getItem(K_T))||['myTodosV6','myTodosV5','myTodosV4','myTodosV3','myTodosV2','myTodos'].map(k=>JSON.parse(localStorage.getItem(k)||'null')).find(v=>Array.isArray(v)&&v.length)||[];
  cats=JSON.parse(localStorage.getItem(K_C))||['myCatsV6','myCatsV5'].map(k=>JSON.parse(localStorage.getItem(k)||'null')).find(v=>Array.isArray(v)&&v.length)||[...DEF];
}catch(e){}
const $=id=>document.getElementById(id),on=(id,ev,fn)=>{if($(id))$(id).addEventListener(ev,fn);};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
function save(){try{localStorage.setItem(K_T,JSON.stringify(todos));localStorage.setItem(K_C,JSON.stringify(cats));}catch(e){}renderCats();render();}
function renderCats(){
  if($('category-input')){const p=$('category-input').value;$('category-input').innerHTML=cats.map(c=>`<option value="${esc(c)}">カテゴリ: ${esc(c)}</option>`).join('');if(cats.includes(p))$('category-input').value=p;}
  if($('cat-tabs'))$('cat-tabs').innerHTML=[`<button type="button" class="filter-btn ${cat==='all'?'active':''}" data-cat="all">全カテゴリ</button>`,...cats.map(c=>`<button type="button" class="filter-btn ${cat===c?'active':''}" data-cat="${esc(c)}">${esc(c)}</button>`)].join('');
}
function addTodo(){
  const t=$('task-input')?.value.trim();if(!t)return;
  todos.unshift({id:Date.now(),text:t,memo:$('memo-input')?.value.trim()||'',category:$('category-input')?.value||'その他',priority:$('priority-input')?.value||'mid',dueDate:$('date-input')?.value||'',done:false,subtasks:[]});
  $('task-input').value='';if($('memo-input'))$('memo-input').value='';if($('date-input'))$('date-input').value='';save();
}
function render(){
  const l=$('todo-list');if(!l)return;
  const kw=($('search-input')?.value||'').trim().toLowerCase(),sb=$('sort-select')?.value||'newest';
  if($('count-badge'))$('count-badge').textContent='残り '+todos.filter(t=>!t.done).length+' 件';
  let f=todos.filter(t=>(st==='active'?!t.done:st==='done'?t.done:true)&&(cat==='all'||(t.category||'その他')===cat)&&(!kw||t.text.toLowerCase().includes(kw)||(t.memo||'').toLowerCase().includes(kw)));
  const w={high:3,mid:2,low:1};
  f.sort((a,b)=>sb==='priority'?w[b.priority]-w[a.priority]:sb==='dueDate'?(!a.dueDate&&!b.dueDate?0:!a.dueDate?1:!b.dueDate?-1:a.dueDate.localeCompare(b.dueDate)):b.id-a.id);
  if(!f.length){l.innerHTML='<li class="empty">条件に合うタスクはありません</li>';return;}
  const pl={high:'高',mid:'中',low:'低'},td=new Date().toISOString().split('T')[0];
  l.innerHTML=f.map(t=>{
    if(ed===t.id)return`<li class="todo-item"><div class="edit-form"><input type="text" id="et-${t.id}" value="${esc(t.text)}"><textarea id="em-${t.id}">${esc(t.memo||'')}</textarea><div class="edit-row"><select id="ec-${t.id}">${cats.map(c=>`<option value="${esc(c)}" ${t.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select><select id="ep-${t.id}"><option value="high" ${t.priority==='high'?'selected':''}>優先度: 高</option><option value="mid" ${t.priority==='mid'?'selected':''}>優先度: 中</option><option value="low" ${t.priority==='low'?'selected':''}>優先度: 低</option></select><input type="date" id="ed-${t.id}" value="${t.dueDate||''}"><button type="button" class="save-btn" data-act="save" data-id="${t.id}">保存</button><button type="button" class="cancel-btn" data-act="cancel">戻る</button></div></div></li>`;
    const ov=t.dueDate&&!t.done&&t.dueDate<td,subs=t.subtasks||[];
    return`<li class="todo-item ${t.done?'done':''}"><div class="todo-main-row"><div class="todo-left"><input type="checkbox" data-role="mc" data-id="${t.id}" ${t.done?'checked':''}><div class="todo-info"><span class="todo-text">${esc(t.text)}</span>${t.memo?`<div class="todo-memo">${esc(t.memo)}</div>`:''}<div class="meta"><span class="cat-tag">${esc(t.category||'その他')}</span><span class="tag ${t.priority}">優先度: ${pl[t.priority]}</span>${t.dueDate?`<span class="${ov?'overdue':''}">期限: ${t.dueDate}${ov?'（期限切れ）':''}</span>`:''}${subs.length?`<span>サブタスク: ${subs.filter(s=>s.done).length}/${subs.length}</span>`:''}</div></div></div><div class="actions"><button type="button" class="edit-btn" data-act="edit" data-id="${t.id}">編集</button><button type="button" class="del-btn" data-act="del" data-id="${t.id}">×</button></div></div><div class="subtasks-box">${subs.map(s=>`<div class="subtask-item"><label class="subtask-left"><input type="checkbox" data-role="sc" data-tid="${t.id}" data-sid="${s.id}" ${s.done?'checked':''}><span class="${s.done?'subtask-done':''}">${esc(s.text)}</span></label><button type="button" class="sub-del-btn" data-act="dsub" data-tid="${t.id}" data-sid="${s.id}">×</button></div>`).join('')}<div class="subtask-add-row"><input type="text" class="subtask-input" id="si-${t.id}" data-tid="${t.id}" placeholder="サブタスクを追加..."><button type="button" class="subtask-add-btn" data-act="asub" data-id="${t.id}">＋追加</button></div></div></li>`;
  }).join('');
}
document.addEventListener('DOMContentLoaded',()=>{
  renderCats();render();
  on('add-btn','click',addTodo);
  on('task-input','keydown',e=>{if(e.key==='Enter'){e.preventDefault();addTodo();}});
  on('toggle-cat-btn','click',()=>$('custom-cat-box')?.classList.toggle('open'));
  on('add-cat-btn','click',()=>{const n=$('new-cat-input')?.value.trim();if(n&&!cats.includes(n)){cats.push(n);save();if($('category-input'))$('category-input').value=n;}if($('new-cat-input'))$('new-cat-input').value='';});
  on('del-cat-btn','click',()=>{const t=$('category-input')?.value;if(t&&cats.length>1){cats=cats.filter(c=>c!==t);if(cat===t)cat='all';save();}});
  on('export-btn','click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({categories:cats,todos},null,2)],{type:'application/json'}));a.download='todo-backup-'+new Date().toISOString().split('T')[0]+'.json';a.click();});
  on('import-btn','click',()=>$('import-file')?.click());
  on('import-file','change',e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=ev=>{try{const d=JSON.parse(ev.target.result);if(Array.isArray(d.todos)){todos=d.todos;if(Array.isArray(d.categories)&&d.categories.length)cats=d.categories;cat='all';st='all';save();alert('復元完了');}}catch(err){alert('読込失敗');}};r.readAsText(f);e.target.value='';});
  on('clear-done-btn','click',()=>{const c=todos.filter(t=>t.done).length;if(c&&confirm(`完了済み${c}件を削除しますか？`)){todos=todos.filter(t=>!t.done);save();}});
  on('search-input','input',render);on('sort-select','change',render);
  on('status-tabs','click',e=>{const v=e.target.dataset.status;if(!v)return;st=v;document.querySelectorAll('#status-tabs .filter-btn').forEach(b=>b.classList.remove('active'));e.target.classList.add('active');render();});
  on('cat-tabs','click',e=>{const v=e.target.dataset.cat;if(!v)return;cat=v;renderCats();render();});
  on('todo-list','click',e=>{
    const act=e.target.dataset.act,id=Number(e.target.dataset.id);if(!act)return;
    if(act==='del'){todos=todos.filter(t=>t.id!==id);save();}
    else if(act==='edit'){ed=id;render();}
    else if(act==='cancel'){ed=null;render();}
    else if(act==='save'){const nt=$('et-'+id)?.value.trim();if(!nt)return;const t=todos.find(x=>x.id===id);if(t){t.text=nt;t.memo=$('em-'+id)?.value.trim()||'';t.category=$('ec-'+id)?.value||t.category;t.priority=$('ep-'+id)?.value||t.priority;t.dueDate=$('ed-'+id)?.value||'';}ed=null;save();}
    else if(act==='asub'){const v=$('si-'+id)?.value.trim(),t=todos.find(x=>x.id===id);if(v&&t){(t.subtasks=t.subtasks||[]).push({id:Date.now(),text:v,done:false});save();}}
    else if(act==='dsub'){const t=todos.find(x=>x.id===Number(e.target.dataset.tid)),sid=Number(e.target.dataset.sid);if(t&&t.subtasks){t.subtasks=t.subtasks.filter(s=>s.id!==sid);save();}}
  });
  on('todo-list','keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('subtask-input')){e.preventDefault();const id=Number(e.target.dataset.tid),v=$('si-'+id)?.value.trim(),t=todos.find(x=>x.id===id);if(v&&t){(t.subtasks=t.subtasks||[]).push({id:Date.now(),text:v,done:false});save();}}});
  on('todo-list','change',e=>{
    const r=e.target.dataset.role;
    if(r==='mc'){const t=todos.find(x=>x.id===Number(e.target.dataset.id));if(t){t.done=e.target.checked;save();}}
    else if(r==='sc'){const t=todos.find(x=>x.id===Number(e.target.dataset.tid)),s=t?.subtasks?.find(x=>x.id===Number(e.target.dataset.sid));if(s){s.done=e.target.checked;save();}}
  });
});
