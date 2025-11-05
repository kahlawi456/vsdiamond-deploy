import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import app from '../backend/firebaseConfig';

const SecurePersonnelSignUp = ({ children, personnelType }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingKey, setPendingKey] = useState(null);
  
  const navigate = useNavigate();
  const location = useLocation();
  const db = getFirestore(app);

  useEffect(() => {
    const checkAuthorization = async () => {
      try {
        // Check if user came from ManagePersonnel with a pendingKey
        const state = location.state;
        if (state && state.pendingKey) {
          // Verify the pendingKey exists in pendingPersonnel collection
          const pendingRef = doc(db, 'pendingPersonnel', state.pendingKey);
          const pendingSnap = await getDoc(pendingRef);
          
          if (pendingSnap.exists()) {
            const pendingData = pendingSnap.data();
            
            // Check if personnel type matches
            if (pendingData.type === personnelType) {
              setIsAuthorized(true);
              setPendingKey(state.pendingKey);
              setIsLoading(false);
              return;
            }
          }
        }

        // Check URL parameters for pendingKey (fallback)
        const urlParams = new URLSearchParams(location.search);
        const urlPendingKey = urlParams.get('pendingKey');
        
        if (urlPendingKey) {
          const pendingRef = doc(db, 'pendingPersonnel', urlPendingKey);
          const pendingSnap = await getDoc(pendingRef);
          
          if (pendingSnap.exists()) {
            const pendingData = pendingSnap.data();
            
            if (pendingData.type === personnelType) {
              setIsAuthorized(true);
              setPendingKey(urlPendingKey);
              setIsLoading(false);
              return;
            }
          }
        }

        // No valid authorization found
        setIsAuthorized(false);
        setIsLoading(false);
        
        // Redirect to unauthorized page or show error
        navigate('/unauthorized', { 
          state: { 
            from: location.pathname,
            reason: `No valid ${personnelType} invitation found. Please contact your administrator to get proper credentials.`,
            userRole: 'Unauthorized',
            requiredRoles: ['Invited Personnel']
          },
          replace: true 
        });

      } catch (error) {
        console.error('Error checking authorization:', error);
        setIsAuthorized(false);
        setIsLoading(false);
        
        navigate('/unauthorized', { 
          state: { 
            from: location.pathname,
            reason: `Error verifying ${personnelType} authorization. Please try again or contact your administrator.`,
            userRole: 'Unauthorized',
            requiredRoles: ['Invited Personnel']
          },
          replace: true 
        });
      }
    };

    checkAuthorization();
  }, [navigate, location, personnelType, db]);

  // Show loading spinner while checking authorization
  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#fdf8f2'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '2rem'
        }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '5px solid #e0d6c3',
            borderTop: '5px solid #8b4513',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }}></div>
          <p style={{ color: '#8b4513', fontSize: '1.1rem' }}>Verifying invitation...</p>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // If authorized, render the sign-up form with pendingKey
  if (isAuthorized && pendingKey) {
    return React.cloneElement(children, { 
      pendingKey: pendingKey,
      personnelType: personnelType
    });
  }

  // This should not render, but just in case
  return null;
};

export default SecurePersonnelSignUp;
