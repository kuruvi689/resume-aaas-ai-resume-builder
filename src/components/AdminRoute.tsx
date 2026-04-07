import React, { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { getDoc, doc } from 'firebase/firestore';
import { Navigate } from 'react-router-dom';

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const [user, loading] = useAuthState(auth);
  const [adminLoading, setAdminLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (loading) {
      setAdminLoading(true);
      return;
    }
    if (!user) {
      setAdminLoading(false);
      setIsAuthorized(false);
      return;
    }

    // Check if user has Google provider
    const hasGoogleProvider = user.providerData?.some(
      provider => provider.providerId === 'google.com'
    );
    if (!hasGoogleProvider || !user.emailVerified) {
      setAdminLoading(false);
      setIsAuthorized(false);
      return;
    }

    // Check Firestore role or specific email
    const checkFirestoreAccess = async () => {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          if (userData.role === 'admin' || user.email === 'ssivanesh544@gmail.com') {
            setIsAuthorized(true);
          } else {
            setIsAuthorized(false);
          }
        } else {
          // If no user document found, not authorized
          setIsAuthorized(false);
        }
      } catch (error) {
        console.error('Error checking admin access:', error);
        setIsAuthorized(false);
      } finally {
        setAdminLoading(false);
      }
    };

    checkFirestoreAccess();
  }, [user, loading]);

  if (adminLoading) {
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