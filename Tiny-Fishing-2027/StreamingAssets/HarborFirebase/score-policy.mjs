export function validateSubmission(data) {
  const displayName = String(data?.displayName ?? '').trim().replace(/\s+/gu,' ');
  if (!/^[\p{L}\p{N} _.-]{3,20}$/u.test(displayName)) throw Object.assign(new Error('Invalid captain name'),{code:'invalid-argument'});
  const score = data?.score;
  if (!Number.isSafeInteger(score) || score < 0 || score > 1e12) throw Object.assign(new Error('Invalid score'),{code:'invalid-argument'});
  return {displayName,score};
}

export async function submitScore(client,input) {
  const data=validateSubmission(input);
  const f=client.firestore;
  const ref=f.doc(client.db,'harborLeaderboard',client.auth.currentUser.uid);
  return f.runTransaction(client.db,async transaction => {
    const snapshot=await transaction.get(ref);
    const previous=snapshot.exists()?snapshot.data():undefined;
    if(previous && previous.displayName===data.displayName && previous.score>=data.score)
      return {displayName:previous.displayName,score:previous.score};
    const score=Math.max(previous?.score ?? 0,data.score);
    const next={displayName:data.displayName,score};
    transaction.set(ref,{...next,updatedAt:f.serverTimestamp()});
    return next;
  });
}
