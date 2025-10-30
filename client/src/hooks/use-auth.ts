import { useState, useEffect } from 'react';

interface User {
  id: number;
  username: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setAuthState({
          user: data.user,
          isLoading: false,
          isAuthenticated: true,
        });
        
        // Store in localStorage for backwards compatibility
        localStorage.setItem('userName', data.user.username);
        localStorage.setItem('userId', data.user.id.toString());
      } else {
        // Not authenticated, check localStorage for fallback
        const savedUserName = localStorage.getItem('userName');
        const savedUserId = localStorage.getItem('userId');
        
        if (savedUserName && savedUserId) {
          setAuthState({
            user: {
              id: parseInt(savedUserId),
              username: savedUserName,
            },
            isLoading: false,
            isAuthenticated: true,
          });
        } else {
          setAuthState({
            user: null,
            isLoading: false,
            isAuthenticated: false,
          });
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      
      // Fallback to localStorage
      const savedUserName = localStorage.getItem('userName');
      const savedUserId = localStorage.getItem('userId');
      
      if (savedUserName && savedUserId) {
        setAuthState({
          user: {
            id: parseInt(savedUserId),
            username: savedUserName,
          },
          isLoading: false,
          isAuthenticated: true,
        });
      } else {
        setAuthState({
          user: null,
          isLoading: false,
          isAuthenticated: false,
        });
      }
    }
  };

  const signOut = async () => {
    try {
      await fetch('/api/auth/signout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Sign out failed:', error);
    } finally {
      // Clear localStorage and reset state
      localStorage.removeItem('userName');
      localStorage.removeItem('userId');
      setAuthState({
        user: null,
        isLoading: false,
        isAuthenticated: false,
      });
      
      // Redirect to home
      window.location.href = '/';
    }
  };

  return {
    ...authState,
    signOut,
    refreshAuth: checkAuth,
  };
}