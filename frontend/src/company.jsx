import { createContext, useContext, useEffect, useState } from "react";

/**
 * Lightweight "current company" state, persisted in localStorage.
 * The api client reads the id from here to scope every request.
 */
const KEY = "atlas_company";
const Ctx = createContext(null);

export function getStoredCompany() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function getCompanyId() {
  return getStoredCompany()?.id || null;
}

export function CompanyProvider({ children }) {
  const [company, setCompanyState] = useState(getStoredCompany);

  const setCompany = (c) => {
    if (c) localStorage.setItem(KEY, JSON.stringify(c));
    else localStorage.removeItem(KEY);
    setCompanyState(c);
  };

  // keep tabs in sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) setCompanyState(getStoredCompany());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return <Ctx.Provider value={{ company, setCompany }}>{children}</Ctx.Provider>;
}

export function useCompany() {
  return useContext(Ctx);
}
