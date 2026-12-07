const $=id=>document.getElementById(id);
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let recognition=null, listening=false;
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
 const {data:rows,error}=await supabaseClient.from('players').select('nickname,total_count').eq('is_hidden',false).order('total_count',{ascending:false}).limit(50);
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
function normalizeSpeech(s){
 return (s||'').toLowerCase().replace(/[ًٌٍَُِّْـٰٓ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[.,،؛!?؟]/g,' ').replace(/\s+/g,' ').trim();
}
function speechMatches(text,choice){
 const t=normalizeSpeech(text);
 const aliases={
  'استغفر الله':['استغفر الله','استغفرالله'],
  'سبحان الله':['سبحان الله','سبحانالله'],
  'الحمد لله':['الحمد لله','الحمدلله'],
  'الله أكبر':['الله اكبر'],
  'لا حول ولا قوة إلا بالله':['لا حول ولا قوة الا بالله','لاحول ولا قوة الا بالله','لا حول ولا قوه الا بالله'],
  'لا إله إلا الله':['لا اله الا الله','لا اله الاالله']
 };
 return (aliases[choice]||[choice]).some(x=>t===normalizeSpeech(x)||t.includes(normalizeSpeech(x)));
}
function stopVoice(){
 if(recognition){try{recognition.stop()}catch(e){}}
 listening=false;
 $('voiceBtn').textContent='🎙️ ابدأ التسبيح بالصوت';
 $('voiceStatus').textContent='الميكروفون متوقف.';
}
$('voiceBtn').onclick=()=>{
 if(!SpeechRecognition){$('voiceStatus').textContent='هاد المتصفح ما كيدعمش التعرف على الصوت. جرّب Google Chrome.';return}
 if(listening){stopVoice();return}
 recognition=new SpeechRecognition();
 recognition.lang='ar-MA';recognition.continuous=true;recognition.interimResults=false;
 recognition.onstart=()=>{listening=true;$('voiceBtn').textContent='⏹️ وقف الميكروفون';$('voiceStatus').textContent='كنسمع دابا… قول: '+selected};
 recognition.onresult=e=>{
  for(let i=e.resultIndex;i<e.results.length;i++){
   if(e.results[i].isFinal){
    const spoken=e.results[i][0].transcript;
    if(speechMatches(spoken,selected)){
     data[key()]=val(key())+1;save();
     $('voiceStatus').textContent='تسجلات مرة: '+spoken;
     if(navigator.vibrate)navigator.vibrate(20);
    }else $('voiceStatus').textContent='ما تطابقش الكلام مع الذكر المختار: '+spoken;
   }
  }
 };
 recognition.onerror=e=>{$('voiceStatus').textContent='وقع مشكل فالميكروفون: '+e.error;stopVoice()};
 recognition.onend=()=>{if(listening){try{recognition.start()}catch(e){stopVoice()}}};
 try{recognition.start()}catch(e){$('voiceStatus').textContent='ما قدرناش نشغلو الميكروفون.'}
};

if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
let deferred;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;$('install').hidden=true}};
render();
initSharedRanking();
