const $=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString('en-CA');
let data=JSON.parse(localStorage.getItem('sibaqData')||'{}');
let name=localStorage.getItem('sibaqName')||'';
let selected=$('dhikrSelect').value;
let supabaseClient=null;
let currentUser=null;
let syncTimer=null;
function key(){return today()+'|'+selected}
function val(k){return data[k]||0}
function totalAll(){return Object.values(data).reduce((a,v)=>a+(Number(v)||0),0)}
function totalToday(){return Object.entries(data).filter(([k])=>k.startsWith(today()+'|')).reduce((a,[,v])=>a+(Number(v)||0),0)}
function render(){
 $('nickname').value=name;
 $('dhikrName').textContent=selected;
 $('count').textContent=val(key()).toLocaleString('en');
 $('total').textContent=totalToday().toLocaleString('en');
}
function save(){localStorage.setItem('sibaqData',JSON.stringify(data));render();scheduleSync()}
function setMessage(message){$('profileMsg').textContent=message}
function scheduleSync(){
 if(!supabaseClient||!currentUser||!name)return;
 clearTimeout(syncTimer);
 syncTimer=setTimeout(syncPlayer,700);
}
async function syncPlayer(){
 if(!supabaseClient||!currentUser||!name)return;
 const {error}=await supabaseClient.from('players').upsert({
  user_id:currentUser.id,nickname:name,total_count:totalAll(),updated_at:new Date().toISOString()
 },{onConflict:'user_id'});
 if(error){setMessage('تعذر تحديث الترتيب: '+error.message);return}
 loadLeaderboard();
}
async function loadLeaderboard(){
 if(!supabaseClient)return;
 const {data:rows,error}=await supabaseClient.from('players').select('nickname,total_count').order('total_count',{ascending:false}).limit(50);
 const board=$('leaderboard');board.innerHTML='';
 if(error){const li=document.createElement('li');li.textContent='تعذر تحميل الترتيب حاليا.';board.append(li);return}
 if(!rows||!rows.length){const li=document.createElement('li');li.textContent='كون أول مشارك في السباق!';board.append(li);return}
 rows.forEach((player,index)=>{
  const li=document.createElement('li');
  li.textContent=(index+1)+'. '+player.nickname+' — '+Number(player.total_count||0).toLocaleString('en')+' ذكر';
  board.append(li);
 });
}
async function initSharedRanking(){
 if(!window.supabase||!window.supabase.createClient){setMessage('تعذر تحميل مكتبة قاعدة البيانات.');return}
 supabaseClient=window.supabase.createClient('https://yturepyhmtalekriffhe.supabase.co','sb_publishable_pLJF83XBnKbWEGgb47Cvrg_16EV5A94');
 const {data:sessionData,error:sessionError}=await supabaseClient.auth.getSession();
 if(sessionError){setMessage('تعذر الاتصال بقاعدة البيانات.');return}
 if(!sessionData.session){
  const {data:authData,error}=await supabaseClient.auth.signInAnonymously();
  if(error){setMessage('فعّل Anonymous Sign-ins في Supabase: '+error.message);return}
  currentUser=authData.user;
 }else currentUser=sessionData.session.user;
 await loadLeaderboard();
 if(name)await syncPlayer();
 else setMessage('كتب الاسم ديالك باش يبان فلوحة الترتيب المشتركة.');
}
$('saveName').onclick=async()=>{
 name=$('nickname').value.trim().slice(0,20);
 if(!name){setMessage('دخل الاسم أولا.');return}
 localStorage.setItem('sibaqName',name);
 setMessage('تحفظ الاسم. كنحدّث الترتيب المشترك...');
 render();
 if(currentUser)await syncPlayer();
};
$('dhikrSelect').onchange=e=>{selected=e.target.value;render()};
$('tap').onclick=()=>{data[key()]=val(key())+1;save();if(navigator.vibrate)navigator.vibrate(20)};
$('minus').onclick=()=>{data[key()]=Math.max(0,val(key())-1);save()};
$('reset').onclick=()=>{if(confirm('واش متأكد بغيتي تصفّر هاد الذكر ديال اليوم؟')){data[key()]=0;save()}};
$('refresh').onclick=loadLeaderboard;
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
let deferred;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;$('install').hidden=true}};
render();
initSharedRanking();
