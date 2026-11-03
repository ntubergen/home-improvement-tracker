import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {Home} from '../types';
import {getUserHome} from '../storage/dataService';
import {useAuth} from './AuthContext';

interface HomeContextValue {
  home: Home | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const HomeContext = createContext<HomeContextValue>({
  home: null,
  loading: true,
  refresh: async () => {},
});

export function HomeProvider({children}: {children: React.ReactNode}) {
  const {user} = useAuth();
  const [home, setHome] = useState<Home | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setHome(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const h = await getUserHome(user.id);
      setHome(h);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <HomeContext.Provider value={{home, loading, refresh: load}}>
      {children}
    </HomeContext.Provider>
  );
}

export function useHome() {
  return useContext(HomeContext);
}
