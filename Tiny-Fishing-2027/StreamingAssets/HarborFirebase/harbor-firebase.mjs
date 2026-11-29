import {submitScore} from './score-policy.mjs';
import {accountRequest} from './account-store.mjs';
let connection;
let operation=Promise.resolve();
async function connect() {
  const response = await fetch(new URL('./firebase-config.json', import.meta.url), {cache:'no-store'});
  if (!response.ok) throw Object.assign(new Error('Missing Firebase config'), {code:'not-configured'});
  const config = await response.json();
  if (!config.apiKey || !config.projectId || !config.appId) throw Object.assign(new Error('Firebase is not configured'), {code:'not-configured'});
  const version = '13.4.0';
  const [apps, authSdk, firestore] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${version}/firebase-firestore.js`)
  ]);
  const app = apps.getApps().find(item => item.name === 'harbor-hook') || apps.initializeApp(config, 'harbor-hook');
  const auth = authSdk.getAuth(app);
  await authSdk.setPersistence(auth,authSdk.browserLocalPersistence);
  await auth.authStateReady();
  if (!auth.currentUser) await authSdk.signInAnonymously(auth);
  return {auth, authSdk, firestore, db:firestore.getFirestore(app)};
}
export function request(input) {
  const result=operation.then(()=>performRequest(input));
  operation=result.catch(()=>{});
  return result;
}
async function performRequest(input) {
  if (!connection) connection = connect().catch(error => {connection = undefined; throw error;});
  const client = await connection;
  if(input.action?.startsWith('account-')||input.action==='cloud-save')return accountRequest(client,input);
  let savedName;
  if (input.action === 'submit') {
    const result = await submitScore(client,input);
    savedName = result.displayName;
  } else if (input.action !== 'list') throw Object.assign(new Error('Invalid action'), {code:'invalid-action'});
  const f = client.firestore;
  const [top, own] = await Promise.all([
    f.getDocs(f.query(f.collection(client.db, 'harborLeaderboard'), f.orderBy('score','desc'), f.limit(50))),
    f.getDoc(f.doc(client.db, 'harborLeaderboard', client.auth.currentUser.uid))
  ]);
  const rows = top.docs.map(doc => ({uid:doc.id, displayName:doc.data().displayName, score:doc.data().score}));
  return {ok:true, uid:client.auth.currentUser.uid, displayName:savedName, rows, myScore:own.exists()?own.data().score:0};
}
