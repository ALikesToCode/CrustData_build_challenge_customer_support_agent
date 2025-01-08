'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';

interface User {
  id: string;
  email: string | null | undefined;
  isAdmin: boolean;
}

interface SessionUser extends User {
  email: string | null | undefined;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  error: Error | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, name: string, password: string) => Promise<void>;
  isRegistrationEnabled: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  loading: true,
  error: null,
  login: async () => {},
  logout: async () => {},
  register: async () => {},
  isRegistrationEnabled: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRegistrationEnabled] = useState(process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === 'true');

  useEffect(() => {
    if (status === 'loading') {
      setLoading(true);
      return;
    }

    if (session?.user) {
      setUser({
        id: (session.user as SessionUser).id,
        email: session.user.email,
        isAdmin: (session.user as SessionUser).isAdmin || false,
      });
    } else {
      setUser(null);
    }

    setLoading(false);
  }, [session, status]);

  const logout = async () => {
    await signOut({ callbackUrl: '/' });
  };

  const register = async (email: string, name: string, password: string) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, name, password }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Registration failed');
      }
    } catch (error) {
      throw error instanceof Error ? error : new Error('Registration failed');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.isAdmin || false,
        loading,
        error: null,
        login: async () => {},
        logout,
        register,
        isRegistrationEnabled,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 