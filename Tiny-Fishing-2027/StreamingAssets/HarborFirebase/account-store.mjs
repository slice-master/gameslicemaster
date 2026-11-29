export function normalizeEmail(value) {
  const email=String(value??'').trim().toLowerCase();
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Object.assign(new Error('Enter a valid email address'),{code:'account/invalid-email'});
  return email;
}
export function validatePassword(value,min=8) {
  if(typeof value!=='string'||value.length<min||value.length>128)throw Object.assign(new Error('Invalid password length'),{code:'account/invalid-password'});
  return value;
}
export function validateSave(json) {
  if(typeof json!=='string'||json.length>32000)throw Object.assign(new Error('Invalid save'),{code:'cloud/invalid-save'});
  let save;try{save=JSON.parse(json);}catch{throw Object.assign(new Error('Invalid save'),{code:'cloud/invalid-save'});}
  if(!save||save.version!==1||!Number.isFinite(save.coins)||save.coins<0||!Number.isFinite(save.lifetime)||save.lifetime<0)
    throw Object.assign(new Error('Invalid save'),{code:'cloud/invalid-save'});
  return json;
}
function state(client) {
  const user=client.auth.currentUser;
  return {ok:true,uid:user?.uid??'',registered:!!user&&!user.isAnonymous,email:user?.isAnonymous?'':user?.email??''};
}
async function profile(client) {
  const f=client.firestore;
  const snapshot=await f.getDoc(f.doc(client.db,'harborPlayers',client.auth.currentUser.uid));
  return snapshot.exists()?snapshot.data():null;
}
export async function saveProfile(client,input) {
  const current=state(client);
  if(!current.registered)throw Object.assign(new Error('Sign in first'),{code:'account/not-signed-in'});
  const saveJson=validateSave(input.saveJson);
  const f=client.firestore,ref=f.doc(client.db,'harborPlayers',current.uid);
  return f.runTransaction(client.db,async transaction=>{
    const snapshot=await transaction.get(ref),old=snapshot.exists()?snapshot.data():null;
    const revision=old?.revision??0;
    if(revision!==(input.revision??0))throw Object.assign(new Error('Another session updated this save'),{code:'cloud/conflict'});
    const next={email:current.email,displayName:input.displayName,saveJson,revision:revision+1};
    transaction.set(ref,{...next,updatedAt:f.serverTimestamp()});
    return {...current,...next};
  });
}
export async function accountRequest(client,input) {
  const a=client.authSdk;
  try {
    if(input.action==='account-reset-password') {
      await a.sendPasswordResetEmail(client.auth,normalizeEmail(input.email));
      return {...state(client),resetSent:true};
    }
    if(input.action==='account-register') {
      const email=normalizeEmail(input.email),password=validatePassword(input.password);
      if(!client.auth.currentUser?.isAnonymous)throw Object.assign(new Error('Already signed in'),{code:'account/already-signed-in'});
      await a.linkWithCredential(client.auth.currentUser,a.EmailAuthProvider.credential(email,password));
      await client.auth.currentUser.getIdToken(true);
      return await saveProfile(client,{...input,revision:0});
    }
    if(input.action==='account-login') {
      await a.signInWithEmailAndPassword(client.auth,normalizeEmail(input.email),validatePassword(input.password,6));
      const saved=await profile(client);
      return {...saved,...state(client),revision:saved?.revision??0,resetLocal:!saved};
    }
    if(input.action==='account-logout') {
      if(state(client).registered)await saveProfile(client,input);
      await a.signOut(client.auth);await a.signInAnonymously(client.auth);
      return {...state(client),revision:0,resetLocal:true};
    }
    if(input.action==='cloud-save')return await saveProfile(client,input);
    if(input.action!=='account-status')throw Object.assign(new Error('Invalid action'),{code:'invalid-action'});
    const current=state(client);
    if(!current.registered)return {...current,revision:0};
    const saved=await profile(client);
    return {...saved,...current,revision:saved?.revision??0};
  } catch(error) {
    if(input.action==='account-reset-password'&&error.code==='auth/user-not-found')return {...state(client),resetSent:true};
    return {...state(client),ok:false,errorCode:error.code??'network-error'};
  }
}
