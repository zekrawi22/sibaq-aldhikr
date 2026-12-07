const $=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString('en-CA');
let data=JSON.parse(localStorage.getItem('sibaqData')||'{}');
let name=localStorage.getItem('sibaqName')||'';
let selected=$('dhikrSelect').value;
function key(){return today()+'|'+selected}
function save(){localStorage.setItem('sibaqData',JSON.stringify(data));render()}
function val(k){return data[k]||0}
function render(){
 $('nickname').value=name;
 $('dhikrName').textContent=selected;
 $('count').textContent=val(key()).toLocaleString('en');
 $('total').textContent=Object.entries(data).filter(([k])=>k.startsWith(today()+'|')).reduce((a,[,v])=>a+v,0).toLocaleString('en');
 const board=$('leaderboard');board.innerHTML='';
 if(name){const li=document.createElement('li');li.textContent=name+' — '+$('total').textContent+' ذكر اليوم';board.append(li)}
 else {const li=document.createElement('li');li.textContent='سجّل اسمك وابدأ الذكر.';board.append(li)}
}
$('saveName').onclick=()=>{name=$('nickname').value.trim().slice(0,20);if(!name){$('profileMsg').textContent='دخل الاسم أولا.';return}localStorage.setItem('sibaqName',name);$('profileMsg').textContent='تحفظ الاسم بنجاح على هاد الجهاز.';render()};
$('dhikrSelect').onchange=e=>{selected=e.target.value;render()};
$('tap').onclick=()=>{data[key()]=val(key())+1;save();if(navigator.vibrate)navigator.vibrate(20)};
$('minus').onclick=()=>{data[key()]=Math.max(0,val(key())-1);save()};
$('reset').onclick=()=>{if(confirm('واش متأكد بغيتي تصفّر هاد الذكر ديال اليوم؟')){data[key()]=0;save()}};
$('refresh').onclick=render;
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
let deferred;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;$('install').hidden=true}};
render();