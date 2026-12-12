export async function account(client,action,email,password,redirectTo){
  const auth=client.auth;
  const calls={
    login:()=>auth.signInWithPassword({email,password}),
    register:()=>auth.signUp({email,password,options:{emailRedirectTo:redirectTo}}),
    recover:()=>auth.resetPasswordForEmail(email,{redirectTo}),
    update:()=>auth.updateUser({password}),
    logout:()=>auth.signOut({scope:'local'})
  };
  if(!Object.hasOwn(calls,action))throw Error('Unbekannte Aktion');
  const {error,data}=await calls[action]();
  if(error)throw Error('Kontovorgang fehlgeschlagen. Angaben und Verbindung prüfen.');
  return data;
}
