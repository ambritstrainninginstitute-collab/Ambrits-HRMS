import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '../config/firebase';

const BranchContext = createContext({ branches: [], activeBranchId: 'main', setActiveBranchId: () => {} });

export function BranchProvider({ children }) {
  const [branches, setBranches] = useState([]);
  const [activeBranchId, setActiveBranchId] = useState('main');

  useEffect(() => {
    return onSnapshot(
      collection(firestore, 'branches'),
      snap => setBranches(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => console.warn('[BranchContext]', err.message),
    );
  }, []);

  return (
    <BranchContext.Provider value={{ branches, activeBranchId, setActiveBranchId }}>
      {children}
    </BranchContext.Provider>
  );
}

export const useBranch = () => useContext(BranchContext);

/** Filter any list of docs by activeBranchId. 'all' skips filter. */
export function useBranchFilter(items = []) {
  const { activeBranchId } = useBranch();
  if (!activeBranchId || activeBranchId === 'all') return items;
  return items.filter(i => !i.branchId || i.branchId === activeBranchId);
}

/** Admin helpers — create / deactivate a branch */
export async function createBranch({ name, city, address }) {
  return addDoc(collection(firestore, 'branches'), {
    name, city: city || '', address: address || '',
    status: 'active', isDefault: false, createdAt: serverTimestamp(),
  });
}

export async function updateBranch(branchId, updates) {
  return updateDoc(doc(firestore, 'branches', branchId), updates);
}
