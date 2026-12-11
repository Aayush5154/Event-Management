import { useContext } from 'react';

import { AuthContext } from '../context/AuthContext.jsx';

/** Reads the signed-in user. It must be used inside <AuthProvider>. */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }

  return context;
}
