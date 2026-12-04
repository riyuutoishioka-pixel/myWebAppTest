document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&'IJCijc'.includes(e.key))||(e.ctrlKey&&'UuSs'.includes(e.key)))e.preventDefault();});

const U_KEY='todo_sec_users_v1',ADM_KEY='todo_admin_hash_v1',DEF=['仕事','個人','勉強','買い物','その他'],IDLE_MS=30*60*1000;
let users={},curUser=null,cryptoKey=null,isAdmin=false,authMode='login',todos=[],cats=[...DEF],st='all',cat='all',ed=null,idleTimer=null;
try{users=JSON.parse(localStorage.getItem(U_KEY)||'{}');}catch(e){}
const $=id=>document.getElementById(id),on=(id,ev,fn)=>{if($(id))$(id).addEventListener(ev,fn);};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
const b2s=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const s2b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

function resetIdleTimer(){
  if(idleTimer)clearTimeout(idleTimer);
  if((curUser&&cryptoKey)||isAdmin){
    idleTimer=setTimeout(()=>{curUser=null;cryptoKey=null;isAdmin=false;todos=[];switchScreen();if($('auth-msg'))$('auth-msg').textContent='30分間操作がなかったため自動ログアウトしました';},IDLE_MS);
  }
}
async function sha256(str){
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str+'_secSalt2026'));
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function deriveKey(pass,salt){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function encryptObj(obj){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},cryptoKey,new TextEncoder().encode(JSON.stringify(obj)));
  return JSON.stringify({iv:b2s(iv),d:b2s(enc)});
}
async function decryptObj(str){
  const p=JSON.parse(str);
  const dec=await crypto.subtle.decrypt({name:'AES-GCM',iv:s2b(p.iv)},cryptoKey,s2b(p.d));
  return JSON.parse(new TextDecoder().decode(dec));
}
async function save(){
  if(!curUser||!cryptoKey)return;
  try{localStorage.setItem('sec_data_'+curUser,await encryptObj({todos,cats}));}catch(e){}
  renderCats();render();
}
async function loadUserData(u){
  try{
    const raw=localStorage.getItem('sec_data_'+u);
    if(raw){const d=await decryptObj(raw);todos=Array.isArray(d.todos)?d.todos:[];cats=Array.isArray(d.cats)&&d.cats.length?d.cats:[...DEF];}
    else{todos=[];cats=[...DEF];}
  }catch(e){todos=[];cats=[...DEF];}
  await save();
}
function renderAdmin(){
  const list=$('admin-user-list'),names=Object.keys(users);
  if(!names.length){list.innerHTML='<li class="empty">登録されているアカウントはありません</li>';return;}
  list.innerHTML=names.map(u=>`<li class="admin-item"><span><strong>${esc(u)}</strong></span><button type="button" class="tool-btn danger" data-del-user="${esc(u)}">アカウント削除</button></li>`).join('');
}
function switchScreen(){
  $('auth-view').classList.add('hidden');$('app-view').classList.add('hidden');$('admin-view').classList.add('hidden');
  if(isAdmin){$('admin-view').classList.remove('hidden');renderAdmin();resetIdleTimer();}
  else if(curUser&&cryptoKey){$('app-view').classList.remove('hidden');$('current-user-name').textContent=curUser;resetIdleTimer();}
  else{if(idleTimer)clearTimeout(idleTimer);curUser=null;cryptoKey=null;isAdmin=false;todos=[];$('auth-view').classList.remove('hidden');}
}
async function handleAuth(){
  const u=$('auth-user').value.trim(),p=$('auth-pass').value;$('auth-msg').textContent='';
  if(authMode==='admin'){
    const savedAdm=localStorage.getItem(ADM_KEY)||await sha256('admin1234');
    if(await sha256(p)!==savedAdm){$('auth-msg').textContent='管理者パスワードが違います';return;}
    isAdmin=true;$('auth-pass').value='';switchScreen();return;
  }
  if(!u||!p){$('auth-msg').textContent='ユーザーIDとパスワードを入力してください';return;}
  $('auth-submit').disabled=true;
  try{
    const h=await sha256(u+':'+p);
    if(authMode==='signup'){
      if(users[u]){$('auth-msg').textContent='そのユーザーIDは既に使われています';$('auth-submit').disabled=false;return;}
      users[u]=h;localStorage.setItem(U_KEY,JSON.stringify(users));
    }else{
      if(!users[u]||users[u]!==h){$('auth-msg').textContent='IDまたはパスワードが違います';$('auth-submit').disabled=false;return;}
    }
    cryptoKey=await deriveKey(p,'salt_'+u);curUser=u;$('auth-user').value='';$('auth-pass').value='';
    switchScreen();await loadUserData(u);
  }catch(e){$('auth-msg').textContent='認証エラーが発生しました';}
  $('auth-submit').disabled=false;
}
async function changeUserPw(){
  const op=$('old-pw')?.value,np=$('new-pw')?.value;
  if(!op||!np){alert('現在のPWと新しいPWを入力してください');return;}
  if(await sha256(curUser+':'+op)!==users[curUser]){alert('現在のパスワードが違います');return;}
  users[curUser]=await sha256(curUser+':'+np);
  localStorage.setItem(U_KEY,JSON.stringify(users));
  cryptoKey=await deriveKey(np,'salt_'+curUser);
  await save();
  $('old-pw').value='';$('new-pw').value='';$('user-pw-box').classList.add('hidden');
  alert('パスワードを変更し、データを再暗号化しました！');
}
async function changeAdminPw(){
  const np=$('admin-new-pw')?.value;
  if(!np){alert('新しい管理者パスワードを入力してください');return;}
  localStorage.setItem(ADM_KEY,await sha256(np));
  $('admin-new-pw').value='';
  alert('管理者パスワードを変更しました！');
}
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
function setAuthTab(mode){
  authMode=mode;$('auth-msg').textContent='';
  ['tab-login','tab-signup','tab-admin'].forEach(id=>$(id).classList.remove('active'));
  $('tab-'+mode).classList.add('active');
  $('auth-user').classList.toggle('hidden',mode==='admin');
  $('auth-pass').placeholder=mode==='admin'?'管理者パスワード（初期値: admin1234）':'パスワード';
  $('auth-submit').textContent=mode==='login'?'ログイン':mode==='signup'?'新規登録して開始':'管理者ログイン';
}
function boot(){
  switchScreen();
  ['click','keydown','touchstart','scroll'].forEach(ev=>document.addEventListener(ev,resetIdleTimer,{passive:true}));
  on('tab-login','click',()=>setAuthTab('login'));
  on('tab-signup','click',()=>setAuthTab('signup'));
  on('tab-admin','click',()=>setAuthTab('admin'));
  on('auth-submit','click',handleAuth);
  on('auth-pass','keydown',e=>{if(e.key==='Enter')handleAuth();});
  on('admin-logout-btn','click',()=>{isAdmin=false;switchScreen();});
  on('admin-pw-btn','click',changeAdminPw);
  on('admin-user-list','click',e=>{const u=e.target.dataset.delUser;if(u&&confirm(`ユーザー「${u}」と全データを完全に削除しますか？`)){delete users[u];localStorage.setItem(U_KEY,JSON.stringify(users));localStorage.removeItem('sec_data_'+u);renderAdmin();}});
  on('toggle-pw-btn','click',()=>$('user-pw-box')?.classList.toggle('hidden'));
  on('save-pw-btn','click',changeUserPw);
  on('logout-btn','click',()=>{curUser=null;cryptoKey=null;switchScreen();});
  on('add-btn','click',addTodo);
  on('task-input','keydown',e=>{if(e.key==='Enter'){e.preventDefault();addTodo();}});
  on('toggle-cat-btn','click',()=>$('custom-cat-box')?.classList.toggle('open'));
  on('add-cat-btn','click',()=>{const n=$('new-cat-input')?.value.trim();if(n&&!cats.includes(n)){cats.push(n);save();if($('category-input'))$('category-input').value=n;}if($('new-cat-input'))$('new-cat-input').value='';});
  on('del-cat-btn','click',()=>{const t=$('category-input')?.value;if(t&&cats.length>1){cats=cats.filter(c=>c!==t);if(cat===t)cat='all';save();}});
  on('export-btn','click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({user:curUser,categories:cats,todos},null,2)],{type:'application/json'}));a.download=`todo-${curUser}-${new Date().toISOString().split('T')[0]}.json`;a.click();});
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
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
