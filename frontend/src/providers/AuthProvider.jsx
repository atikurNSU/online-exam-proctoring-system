import { createContext, useCallback, useEffect, useState } from 'react';
import useAxiosPublic from '../hooks/useAxiosPublic';
import { queryClient } from '../lib/queryClient';

// Create the AuthContext to provide authentication data to other components
export const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const axiosPublic = useAxiosPublic();
  // The signed-in user: { name, email, studentId, role }, or null
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((nextUser) => {
    // Pages saved for the previous user must not be shown to the next one.
    queryClient.clear();
    setUserState(nextUser);
  }, []);

  const logOut = async () => {
    await axiosPublic.post('/logout');
    setUser(null);
  };

  // The session is in a cookie that scripts cannot read, so ask the server who is signed in.
  useEffect(() => {
    // Older versions kept the password and the face data here.
    localStorage.removeItem('mongoUser');
    localStorage.removeItem('registeredPersons');

    axiosPublic.get('/me')
      .then(({ data }) => setUserState(data.user))
      .catch((error) => console.error('Could not check the sign-in:', error.message))
      .finally(() => setLoading(false));
  }, [axiosPublic]);

  return (
    <AuthContext.Provider value={{ user, setUser, logOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
