
'use client';

import { useEffect, useState } from 'react';
import { collection, onSnapshot, Query, DocumentData, QuerySnapshot } from 'firebase/firestore';
import { useFirestore } from '../provider';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

export function useCollection(path: string | Query | null) {
  const db = useFirestore();
  const [data, setData] = useState<DocumentData[]>([]);
  const [loading, setLoading] = useState(path !== null);

  useEffect(() => {
    if (!path) {
      setData([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const collectionRef = typeof path === 'string' ? collection(db, path) : path;
    const unsubscribe = onSnapshot(
      collectionRef,
      (snapshot) => {
        setData(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      },
      async (error) => {
        const permissionError = new FirestorePermissionError({
          path: typeof path === 'string' ? path : 'query',
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [db, path]);

  return { data, loading };
}
