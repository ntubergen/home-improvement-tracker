import React, {createContext, useContext, useEffect, useState} from 'react';
import {getSetting, setSetting} from '../storage/db';

export interface LocalUser {
  id: string;
}

interface AuthContextValue {
  user: LocalUser | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
});

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        let userId = await getSetting('user_id');
        if (!userId) {
          userId = 'local_' + Date.now().toString(36);
          await setSetting('user_id', userId);
        }
        setUser({id: userId});
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <AuthContext.Provider value={{user, loading}}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
