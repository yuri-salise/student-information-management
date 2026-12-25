import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User, UserRole, AuthResponse } from '../types/auth';
import { apiClient } from '../api/client';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  switchDemoAccount: (role: UserRole) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_CREDENTIALS: Record<UserRole, { email: string; password: string }> = {
  ADMIN: { email: 'admin@sims.edu', password: 'Password123!' },
  REGISTRAR: { email: 'registrar@sims.edu', password: 'Password123!' },
  INSTRUCTOR: { email: 'instructor.smith@sims.edu', password: 'Password123!' },
  STUDENT: { email: 'student.demo@sims.edu', password: 'Password123!' },
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem('sims_user');
      return cached ? (JSON.parse(cached) as User) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('sims_access_token'),
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    return typeof localStorage !== 'undefined'
      ? !!localStorage.getItem('sims_access_token')
      : false;
  });

  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem('sims_access_token');
      if (!storedToken) {
        localStorage.removeItem('sims_user');
        setUser(null);
        setIsLoading(false);
        return;
      }
      try {
        const userData = await apiClient.get<User, User>('/auth/me');
        setUser(userData);
        localStorage.setItem('sims_user', JSON.stringify(userData));
      } catch {
        localStorage.removeItem('sims_access_token');
        localStorage.removeItem('sims_user');
        setUser(null);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      queryClient.clear();
    };
    window.addEventListener('sims:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('sims:unauthorized', handleUnauthorized);
  }, [queryClient]);

  const login = async (email: string, password: string) => {
    const res = await apiClient.post<AuthResponse, AuthResponse>('/auth/login', {
      email,
      password,
    });
    localStorage.setItem('sims_access_token', res.accessToken);
    localStorage.setItem('sims_user', JSON.stringify(res.user));
    // After the new token is stored, so nothing can refill the cache as the previous user
    queryClient.clear();
    setToken(res.accessToken);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await apiClient.post<{ message: string }, { message: string }>('/auth/logout');
    } catch {
      // Ignore errors on logout
    } finally {
      localStorage.removeItem('sims_access_token');
      localStorage.removeItem('sims_user');
      setUser(null);
      setToken(null);
      queryClient.clear();
    }
  };

  const switchDemoAccount = async (role: UserRole) => {
    const creds = DEMO_CREDENTIALS[role];
    await login(creds.email, creds.password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        switchDemoAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
