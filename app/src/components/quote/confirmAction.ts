// The native dialog also provides focus trapping and Escape handling on touch devices.
export function confirmAction(message:string):Promise<boolean>{
  const dialog=document.createElement('dialog');
  if(typeof dialog.showModal!=='function')return Promise.resolve(window.confirm(message));
  dialog.className='ap-confirm';
  const text=document.createElement('p');text.id='ap-confirm-message';text.textContent=message;
  dialog.setAttribute('aria-labelledby',text.id);
  const buttons=document.createElement('div'),cancel=document.createElement('button'),accept=document.createElement('button');
  cancel.textContent='Abbrechen';cancel.autofocus=true;accept.textContent='Bestätigen';
  buttons.append(cancel,accept);dialog.append(text,buttons);document.body.append(dialog);
  return new Promise(resolve=>{
    cancel.onclick=()=>dialog.close();accept.onclick=()=>dialog.close('yes');
    dialog.addEventListener('close',()=>{dialog.remove();resolve(dialog.returnValue==='yes');},{once:true});
    dialog.showModal();
  });
}
