// Reminders by Web Push. The signing key is made on this phone. It leaves only when the user copies the code into a GitHub secret.
const KEY='daily-plan-push';
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export const supported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY));}catch{return null;}};
export async function current(){
  if(!supported()||Notification.permission!=='granted'||!stored()) return null;
  return (await navigator.serviceWorker.ready).pushManager.getSubscription();
}
export async function enable(){
  if(await Notification.requestPermission()!=='granted') throw Error('denied');
  const reg=await navigator.serviceWorker.ready;let k=stored(),sub=await reg.pushManager.getSubscription();
  if(!k){
    if(sub){await sub.unsubscribe();sub=null;}
    const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    k={pub:b64(await crypto.subtle.exportKey('raw',pair.publicKey)),key:(await crypto.subtle.exportKey('jwk',pair.privateKey)).d};
    localStorage.setItem(KEY,JSON.stringify(k));
  }
  sub??=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(k.pub)});
  await reg.showNotification('അറിയിപ്പ് ഓൺ ആയി!',{body:'This phone can show reminders. Now finish step 2.',icon:'icon-192.png',tag:'test'});
  return sub;
}
export async function code(){const s=await current();if(!s)throw Error('off');return JSON.stringify({...stored(),sub:s.toJSON()});}
export async function disable(){
  localStorage.removeItem(KEY);
  if(supported()) await (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.unsubscribe();
}
export const secretPage=()=>{
  const u=location.hostname.match(/^(.+)\.github\.io$/)?.[1],r=location.pathname.split('/')[1];
  return u&&r?`https://github.com/${u}/${r}/settings/secrets/actions/new`:'https://github.com';
};
