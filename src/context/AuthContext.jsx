import { createContext, useState, useEffect, useContext } from "react";
import { auth } from "../firebaseConfig";
import {
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  get,
  getDatabase,
  ref,
  serverTimestamp,
  set,
  update,
} from "firebase/database";
import { track } from "../services/usage";

// Keeps the profile current and records when the account first and last
// signed in. Best effort: a failed write must never block signing in.
const recordSignIn = async (user) => {
  try {
    const profileRef = ref(getDatabase(), `users/${user.uid}/profile`);
    await update(profileRef, {
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      lastLoginAt: serverTimestamp(),
    });
    // Written once; the database rules also refuse to change it later.
    const createdRef = ref(getDatabase(), `users/${user.uid}/profile/createdAt`);
    if (!(await get(createdRef)).exists()) await set(createdRef, serverTimestamp());
  } catch (error) {
    console.error("Could not update the profile:", error?.code || error);
  }
};

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await recordSignIn(result.user);
      return true;
    } catch (error) {
      console.error("Google login error:", error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user || null);
      setLoading(false);
      if (user) track("session_start");
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    loading,
    handleGoogleLogin,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
