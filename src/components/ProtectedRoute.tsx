import React, { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { getDoc, doc } from 'firebase/firestore';
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ role, children }: { role: string; children: React.ReactNode }) {
  const [user, loading] = useAuthState(auth);
  const [roleLoading, setRoleLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (loading) {
      setRoleLoading(true);
      return;
    }
    if (!user) {
      setRoleLoading(false);
      setIsAuthorized(false);
      return;
    }

    // Check Firestore for user role
    const checkUserRole = async () => {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          if (userData.role === role) {
            setIsAuthorized(true);
          } else {
            setIsAuthorized(false);
          }
        } else {
          // If no user document found, not authorized
          setIsAuthorized(false);
        }
      } catch (error) {
        console.error('Error checking user role:', error);
        setIsAuthorized(false);
      } finally {
        setRoleLoading(false);
      }
    };

    checkUserRole();
  }, [user, loading, role]);

  if (roleLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
        Verifying access...
      </div>
    );
  }

  if (!isAuthorized) {
    return <Navigate to="/" />;
  }

  return <>{children}</>;
}