// Stage-move authorization password lives ONLY on the server (functions-alerts: salted hash in hrms_secure, unreadable by clients).
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../config/firebase';

// -> { ok, notSet? }. Throws on network/server failure: callers must treat that as "not verified" (fail closed).
export async function verifyAtsStagePassword(password) {
  const res = await httpsCallable(functions, 'verifyAtsStagePassword')({ password });
  return res.data;
}

export async function setAtsStagePassword(newPassword) {
  const res = await httpsCallable(functions, 'setAtsStagePassword')({ newPassword });
  return res.data;
}
