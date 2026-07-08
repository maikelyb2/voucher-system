"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, signInWithPopup, GoogleAuthProvider, type User } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "@/lib/firebase/client";
import { toast } from "react-hot-toast";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  role: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(auth && firebaseConfigured));

  useEffect(() => {
    if (!auth || !firebaseConfigured) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && db) {
        const profile = await getDoc(doc(db, "users", currentUser.uid));
        setRole(profile.data()?.role ?? "member");
      } else {
        setRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!auth) {
      toast.error("Firebase is not configured yet.");
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success("Signed in successfully.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign in.";
      toast.error(message);
      throw error;
    }
  };

  const signInWithGoogle = async () => {
    if (!auth) {
      toast.error("Firebase is not configured yet.");
      return;
    }

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      if (db && result.user) {
        const userRef = doc(db, "users", result.user.uid);
        const userDoc = await getDoc(userRef);
        
        if (!userDoc.exists()) {
          await setDoc(userRef, {
            email: result.user.email,
            name: result.user.displayName,
            role: "member",
            createdAt: new Date().toISOString(),
          }, { merge: true });
        }
      }
      
      toast.success("Signed in with Google.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign in with Google.";
      toast.error(message);
      throw error;
    }
  };

  const createAccount = async (email: string, password: string) => {
    if (!auth) {
      toast.error("Firebase is not configured yet.");
      return;
    }

    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      if (db) {
        await setDoc(doc(db, "users", credential.user.uid), {
          email: credential.user.email,
          role: "admin",
          createdAt: new Date().toISOString(),
        }, { merge: true });
      }
      toast.success("Admin account created.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to create account.";
      toast.error(message);
      throw error;
    }
  };

  const logout = async () => {
    if (!auth) {
      return;
    }

    try {
      await signOut(auth);
      toast.success("Signed out.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign out.";
      toast.error(message);
      throw error;
    }
  };

  const value = useMemo(
    () => ({ user, loading, role, signIn, signInWithGoogle, createAccount, logout }),
    [user, loading, role]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  return (
    context || {
      user: null,
      loading: false,
      role: null,
      signIn: async () => {},
      signInWithGoogle: async () => {},
      createAccount: async () => {},
      logout: async () => {},
    }
  );
}
