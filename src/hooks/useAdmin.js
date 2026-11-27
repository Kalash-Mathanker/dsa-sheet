import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, provider } from "../services/firebase";

// The email check only decides whether to SHOW admin tools.
// Firestore rules are what actually protect writes.
export function useAdmin() {
  const [user, setUser] = useState(null);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const isAdmin = !!user && user.email === import.meta.env.VITE_ADMIN_EMAIL;
  return {
    user,
    isAdmin,
    login: () => signInWithPopup(auth, provider).catch(() => {}),
    logout: () => signOut(auth),
  };
}
