import { useCallback, useEffect, useState } from 'react';
import {
  getCurrentPartnerSession,
  hasAnyRegisteredPartner,
  isAdminPartner,
  loginPartner,
  logoutPartner,
  registerPartner,
  updatePartnerLineUrl,
  validateCloudSession
} from '../services/authService';
import type {
  LoginPartnerInput,
  PartnerProfile,
  RegisterPartnerInput
} from '../types/auth';

export function usePartnerAuth() {
  const [currentPartner, setCurrentPartner] = useState<PartnerProfile | null>(
    getCurrentPartnerSession
  );

  useEffect(() => {
    let active = true;
    validateCloudSession()
      .then((profile) => {
        if (active) {
          setCurrentPartner(profile);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const register = useCallback(async (input: RegisterPartnerInput) => {
    const profile = await registerPartner(input);
    setCurrentPartner(profile);
    return profile;
  }, []);

  const login = useCallback(async (input: LoginPartnerInput) => {
    const profile = await loginPartner(input);
    setCurrentPartner(profile);
    return profile;
  }, []);

  const updateLineUrl = useCallback(async (rawLineUrl: string) => {
    const profile = await updatePartnerLineUrl(rawLineUrl);
    setCurrentPartner(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    await logoutPartner();
    setCurrentPartner(null);
  }, []);

  return {
    currentPartner,
    isAuthenticated: currentPartner !== null,
    isAdmin: isAdminPartner(currentPartner),
    hasRegisteredAccounts: hasAnyRegisteredPartner,
    register,
    login,
    updateLineUrl,
    logout
  };
}
