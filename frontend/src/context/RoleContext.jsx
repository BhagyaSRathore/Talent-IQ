import { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';

const RoleContext = createContext();

export const useRole = () => {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
};

export const RoleProvider = ({ children }) => {
  const { user } = useUser();
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      // Check if role is stored in localStorage
      const storedRole = localStorage.getItem(`user_role_${user.id}`);
      if (storedRole) {
        setRole(storedRole);
      }
      setLoading(false);
    }
  }, [user]);

  const selectRole = (selectedRole) => {
    if (user) {
      localStorage.setItem(`user_role_${user.id}`, selectedRole);
      setRole(selectedRole);
      
      // Store in Clerk user metadata
      user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          role: selectedRole,
        },
      }).catch(err => console.error('Failed to update Clerk metadata:', err));
    }
  };

  const clearRole = () => {
    if (user) {
      localStorage.removeItem(`user_role_${user.id}`);
      setRole(null);
    }
  };

  const value = {
    role,
    setRole: selectRole,
    clearRole,
    loading,
    isHost: role === 'host',
    isParticipant: role === 'participant',
  };

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};
