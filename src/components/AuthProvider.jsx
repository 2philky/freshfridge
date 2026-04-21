import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, googleProvider, hasFirebase } from '@/lib/firebase';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { configureStore } from '@/api/store';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

async function ensureUserDoc(firebaseUser) {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();

  const userData = {
    displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
    email: firebaseUser.email,
    photoURL: firebaseUser.photoURL || null,
    familyId: null,
    foodWaste: 0,
    createdAt: serverTimestamp(),
  };
  await setDoc(ref, userData);
  return userData;
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userDoc, setUserDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasFirebase) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userData = await ensureUserDoc(firebaseUser);
        setUser(firebaseUser);
        setUserDoc(userData);
        configureStore({
          userId: firebaseUser.uid,
          userName: userData.displayName || firebaseUser.displayName,
          familyId: userData.familyId,
        });
      } else {
        setUser(null);
        setUserDoc(null);
        configureStore({ userId: null, userName: null, familyId: null });
      }
      setLoading(false);
    });

    return unsub;
  }, []);

  async function refreshUserDoc() {
    if (!user) return;
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      const data = snap.data();
      setUserDoc(data);
      configureStore({
        userId: user.uid,
        userName: data.displayName || user.displayName,
        familyId: data.familyId,
      });
    }
  }

  async function signInWithGoogle() {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  }

  async function signInWithEmail(email, password) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  }

  async function signUpWithEmail(email, password, displayName) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName) {
      await updateProfile(result.user, { displayName });
    }
    return result.user;
  }

  async function signOut() {
    await firebaseSignOut(auth);
    configureStore({ userId: null, userName: null, familyId: null });
  }

  const value = {
    user,
    userDoc,
    loading,
    isAuthenticated: !!user,
    hasFirebase,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    refreshUserDoc,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
