import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';


interface AuthContextType {
  user: User | null;
  loading: boolean;
  token: string | null;
  claims: Record<string, any> | null;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  token: null,
  claims: null,
  logout: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [claims, setClaims] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const tokenResult = await currentUser.getIdTokenResult();
          setToken(tokenResult.token);
          setClaims(tokenResult.claims);
        } catch (error) {
          console.error("Failed to get ID token", error);
          setToken(null);
          setClaims(null);
        }
      } else {
        setToken(null);
        setClaims(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setToken(null);
    setClaims(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, token, claims, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
