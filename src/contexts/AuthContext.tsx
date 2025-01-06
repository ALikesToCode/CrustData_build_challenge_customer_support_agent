'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';

interface User {
  email: string | null;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  loading: true,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'loading') {
      return;
    }

    if (!session) {
      setUser(null);
      setIsAdmin(false);
      return;
    }

    // Check if the user is an admin
    const checkAdmin = async () => {
      try {
        const response = await fetch('/api/auth/check-admin', {
          credentials: 'include',
        });
        
        if (response.ok) {
          const data = await response.json();
          setIsAdmin(data.isAdmin);
          setUser({
            email: session.user?.email || null,
            isAdmin: data.isAdmin,
          });
        } else {
          setIsAdmin(false);
          setUser({
            email: session.user?.email || null,
            isAdmin: false,
          });
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
        setIsAdmin(false);
        setUser({
          email: session.user?.email || null,
          isAdmin: false,
        });
      }
    };

    checkAdmin();
  }, [session, status]);

  const logout = async () => {
    try {
      await signOut({ callbackUrl: '/' });
    } catch (error) {
      console.error('Logout failed:', error);
      throw error;
    }
  };

  const contextValue = {
    user,
    isAdmin,
    loading: status === 'loading',
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
} 