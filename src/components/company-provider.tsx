"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { defaultCompany, letterheadFrom, type CompanyDetails } from "@/lib/company";
import { companyDetails } from "@/server/company";

/*
 * Company details (Settings > Company details) for the documents printed in the system.
 * Loaded once a member is signed in; `ready` turns true when they arrive (or cannot be read).
 */

type CompanyState = {
  company: CompanyDetails;
  ready: boolean;
  /** Use the details just saved in Settings, without reloading them. */
  replace: (details: CompanyDetails) => void;
};

const CompanyContext = createContext<CompanyState>({ company: defaultCompany, ready: true, replace: () => {} });

export function CompanyProvider({ children }: { children: React.ReactNode }) {
  const { user, getToken } = useAuth();
  const [company, setCompany] = useState<CompanyDetails>(defaultCompany);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const tokenRef = useRef(getToken);
  useEffect(() => {
    tokenRef.current = getToken;
  });
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid) return;
    let active = true;
    void (async () => {
      const reply = await companyDetails(await tokenRef.current()).catch(() => null);
      if (!active) return;
      if (reply?.ok) setCompany(reply.details);
      setLoadedFor(uid);
    })();
    return () => {
      active = false;
    };
  }, [uid]);

  const replace = useCallback((details: CompanyDetails) => setCompany(details), []);
  const value = useMemo(
    () => ({ company, ready: uid !== null && loadedFor === uid, replace }),
    [company, loadedFor, replace, uid],
  );
  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}

export function useCompany() {
  return useContext(CompanyContext);
}

/** Letterhead values for quotation and contract documents. */
export function useLetterhead() {
  const { company } = useCompany();
  return useMemo(() => letterheadFrom(company), [company]);
}
