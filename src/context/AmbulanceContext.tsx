import React, { createContext, useContext, useState, useCallback } from 'react';

export interface AmbulanceBooking {
  hospitalName: string;
  location: string;
  dispatchedAt: number;  // Unix ms timestamp when ambulance was confirmed
  etaMinutes: number;    // Initial ETA in minutes at dispatch time
}

interface AmbulanceContextType {
  booking: AmbulanceBooking | null;
  dispatch: (info: AmbulanceBooking) => void;
  clear: () => void;
}

const AmbulanceContext = createContext<AmbulanceContextType | undefined>(undefined);

export const AmbulanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [booking, setBooking] = useState<AmbulanceBooking | null>(() => {
    // Restore from sessionStorage if page was refreshed
    try {
      const stored = sessionStorage.getItem('ambulance_booking');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });

  const dispatch = useCallback((info: AmbulanceBooking) => {
    setBooking(info);
    sessionStorage.setItem('ambulance_booking', JSON.stringify(info));
  }, []);

  const clear = useCallback(() => {
    setBooking(null);
    sessionStorage.removeItem('ambulance_booking');
  }, []);

  return (
    <AmbulanceContext.Provider value={{ booking, dispatch, clear }}>
      {children}
    </AmbulanceContext.Provider>
  );
};

export const useAmbulance = () => {
  const ctx = useContext(AmbulanceContext);
  if (!ctx) throw new Error('useAmbulance must be used within AmbulanceProvider');
  return ctx;
};
