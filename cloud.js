/* Runs the tracker on its own website: Google sign-in, a list of allowed people, and shared saving in Firestore.
   It gives index.html the same small interface that the app uses inside Claude (window.claude.use / hot). */
{
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
let begin;const ready=new Promise(r=>begin=r);
window.claude={hot:{ready:fn=>ready.then(()=>fn({})),snapshot(){}},use:async name=>{await ready;return name==='db'?adapter:name==='user'?{can:async()=>true}:null}};

const style=el('style',{textContent:`
#gate{position:fixed;inset:0;z-index:20;background:#0a4bd1;color:#fff;display:grid;place-content:center;justify-items:start;gap:16px;padding:24px max(24px,calc(50vw - 200px))}
#gate[hidden]{display:none}#gate h1{font-size:44px}#gate p{font-size:18px;overflow-wrap:anywhere;max-width:34ch}#gate button{border-color:#fff}#gate .alt{background:none;color:#fff}
#foot{border-top:1px solid var(--line);padding:20px max(4vw,16px);color:var(--soft);font-size:15px}#foot>div{max-width:1180px;margin:auto}#foot span{overflow-wrap:anywhere;flex:1 1 220px}
#pl{list-style:none;margin:16px 0;padding:0}#pl li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)}#pl span{overflow-wrap:anywhere}`});
document.head.append(style);
const msg=el('p'),err=el('p',{role:'alert'}),go=el('button',{type:'button',textContent:'Sign in with Google'}),other=el('button',{type:'button',className:'alt',textContent:'Use another account',hidden:true});
const gate=el('main',{id:'gate'},el('h1',{textContent:'Golf bookings'}),msg,err,go,other);document.body.append(gate);
const show=(text,button,alt)=>{gate.hidden=false;msg.textContent=text;go.hidden=!button;if(button)go.textContent=button;other.hidden=!alt};
const say={'auth/popup-blocked':'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.','auth/network-request-failed':'Could not connect. Check your internet connection and try again.','auth/unauthorized-domain':'This website still has to be added under Authorized domains in Firebase.','auth/operation-not-allowed':'Google sign-in still has to be turned on in Firebase.','auth/disallowed-useragent':'Open this page in Chrome or Safari to sign in.'};

let fire,me,isOwner=false;
/* The app's error messages use these codes. */
const fix=e=>({code:{'permission-denied':'invalid_argument','resource-exhausted':'resource_exhausted'}[e?.code]||'unavailable',message:String(e?.message||e)});
/* With no signal, a save waits on this device and is sent later, so don't hold the form open for it. */
const save=p=>Promise.race([p.catch(e=>{throw fix(e)}),new Promise(r=>setTimeout(r,navigator.onLine===false?300:6000))]);
const docOf=d=>({id:d.id,path:d.path,set:v=>save(d.set(v)),update:v=>save(d.update(v)),delete:()=>save(d.delete())});
const adapter={collection:name=>{const c=fire.collection(name);return{doc:id=>docOf(id?c.doc(id):c.doc()),onSnapshot:(next,fail)=>c.onSnapshot({includeMetadataChanges:true},next,e=>fail?.(fix(e)))}}};

async function enter(user){
 me=(user.email||'').toLowerCase();show('Checking your access…');
 let owner=false,member=false;
 try{await fire.doc('meta/owner').get({source:'server'});owner=isOwner=true}catch(e){
  if(e.code!=='permission-denied'){/* No signal: go on with what this device saved if this person got in before. */
   if(remembered()===me||remembered()===me+' owner'){isOwner=remembered()!==me;finish(isOwner);return}show('Could not connect. Check your internet connection and try again.','Try again');return}}
 if(!owner)try{member=(await fire.collection('members').doc(me).get({source:'server'})).exists}catch(e){show('Could not connect. Check your internet connection and try again.','Try again');return}
 if(!owner&&!member){
  /* Someone removed from the list: also clear the copy this device kept. */
  if(remembered()){remember('');try{await fire.terminate();await fire.clearPersistence()}catch{}location.reload();return}
  show(`${me} has not been added yet. Ask the person who shared this page to add this address, then try again.`,'Try again',true);return}
 finish(owner)}
const remembered=()=>{try{return localStorage.getItem('golf-user')}catch{return''}},remember=v=>{try{localStorage.setItem('golf-user',v)}catch{}};
let started=false;
function finish(owner){remember(owner?me+' owner':me);gate.hidden=true;if(started)return;started=true;footer(owner);begin();
 /* Close the app here as soon as the owner removes this person. */
 if(!owner)fire.collection('members').doc(me).onSnapshot({includeMetadataChanges:true},s=>{if(!s.exists&&!s.metadata.fromCache&&!isOwner)location.reload()},()=>{})}
async function leave(){remember('');try{await firebase.auth().signOut();await fire.terminate();await fire.clearPersistence()}catch{}location.reload()}

function footer(owner){
 const out=el('button',{type:'button',textContent:'Sign out',onclick:leave}),row=el('div',{className:'row'},el('span',{textContent:'Signed in as '+me}));
 if(owner){const imp=el('button',{type:'button',textContent:'Bring in saved data',hidden:true});row.append(imp,el('button',{type:'button',textContent:'People',onclick:people}));importer(imp)}
 row.append(out);document.body.append(el('footer',{id:'foot'},row))}

/* Owner only: who may use the app. */
let dlg;function people(){
 if(!dlg){const list=el('ul',{id:'pl'}),mail=el('input',{type:'email',id:'pMail',autocomplete:'off',maxLength:120}),bad=el('p',{className:'err',role:'alert'}),add=el('button',{className:'go',textContent:'Add person'});
  const form=el('form',{noValidate:true},el('label',{},'Google email address',mail),bad,el('div',{className:'row'},add,el('button',{type:'button',textContent:'Copy page link',onclick:async e=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]);e.target.textContent='Link copied'}catch{bad.textContent='Could not copy. The link is '+location.href.split('#')[0]}}}),el('button',{type:'button',textContent:'Close',onclick:()=>dlg.close()})));
  form.onsubmit=async e=>{e.preventDefault();bad.textContent='';const v=mail.value.trim().toLowerCase();if(!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(v)){bad.textContent='Enter a full email address.';return}
   add.disabled=true;try{await save(fire.collection('members').doc(v).set({added:Date.now()}));mail.value=''}catch{bad.textContent='This was not saved. Try again.'}add.disabled=false};
  dlg=el('dialog',{},el('h2',{textContent:'People'}),el('p',{className:'hint',textContent:'Everyone listed here can see, add and change all bookings and cards. They sign in with this Google address.'}),list,form);document.body.append(dlg);
  fire.collection('members').onSnapshot(s=>{list.replaceChildren(el('li',{},el('span',{textContent:me+' (you)'})),...s.docs.map(d=>{const b=el('button',{type:'button',className:'del',textContent:'Remove',ariaLabel:'Remove '+d.id});b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again';return}try{await save(d.ref.delete())}catch{bad.textContent='This was not saved. Try again.'}};return el('li',{},el('span',{textContent:d.id}),b)}))},()=>bad.textContent='The list could not be loaded.')}
 dlg.showModal()}

/* Owner only, and only while there are no cards: load a file exported from the earlier version. */
function importer(btn){
 const file=el('input',{type:'file',accept:'.json,application/json',hidden:true,id:'impFile'});document.body.append(file);btn.onclick=()=>file.click();
 fire.collection('cards').limit(1).onSnapshot(s=>{if(!s.metadata.fromCache)btn.hidden=!s.empty},()=>{});
 file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;btn.disabled=true;btn.textContent='Bringing it in…';
  try{const data=JSON.parse(await f.text()),b=fire.batch();let n=0;
   for(const k of['cards','bookings','courses'])for(const {id,...v} of data[k]||[]){if(!/^[\w-]{1,100}$/.test(id))throw 0;b.set(fire.collection(k).doc(id),v);n++}
   if(!n||n>450)throw 0;await b.commit()}catch{btn.textContent='That file did not work. Try again'}
  finally{btn.disabled=false}if(btn.textContent==='Bringing it in…')btn.textContent='Bring in saved data'}}

if(!window.FIREBASE_CONFIG)show('This page is not connected to its database yet.');
else{
 firebase.initializeApp(window.FIREBASE_CONFIG);const auth=firebase.auth();fire=firebase.firestore();
 fire.enablePersistence({synchronizeTabs:true}).catch(()=>{});
 const signIn=async()=>{err.textContent='';if(auth.currentUser&&go.textContent==='Try again'){enter(auth.currentUser);return}
  const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
  try{await auth.signInWithPopup(p)}catch(e){if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code))err.textContent=say[e.code]||'Sign-in did not work. Try again.'}};
 go.onclick=signIn;other.onclick=async()=>{await auth.signOut();go.textContent='Sign in with Google';signIn()};
 show('Loading…');auth.onAuthStateChanged(u=>{if(u)enter(u);else if(started)location.reload();else show('Sign in to see and change the shared bookings.','Sign in with Google')})}
}
