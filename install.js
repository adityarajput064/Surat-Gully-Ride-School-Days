let installPrompt=null;
const installButton=document.getElementById('installApp');
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();installPrompt=event;installButton.hidden=false;
});
installButton.onclick=async()=>{
 if(!installPrompt)return;
 await installPrompt.prompt();await installPrompt.userChoice;
 installPrompt=null;installButton.hidden=true;
};
window.addEventListener('appinstalled',()=>{installPrompt=null;installButton.hidden=true});
if('serviceWorker' in navigator&&location.protocol==='https:'){
 navigator.serviceWorker.register('./sw.js').catch(console.warn);
}
