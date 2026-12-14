import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, setUnauthorizedHandler, tokenStore } from "./api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: Boolean(tokenStore.get()), user: null, role: null });

  // `manual: true` = the user pressed "Log out" (go home). Otherwise the session
  // expired, and protected pages should send them to log in again.
  const logout = useCallback((opts) => {
    tokenStore.clear();
    // Clean up keys used by the first version of the app.
    ["workerToken", "employerToken", "workerId", "employerId", "aiMatchesCount"].forEach((k) => localStorage.removeItem(k));
    setState({ loading: false, user: null, role: null, loggedOut: Boolean(opts && opts.manual === true) });
  }, []);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) return setState({ loading: false, user: null, role: null });
    try {
      const me = await api("/auth/me");
      setState({ loading: false, user: me.user, role: me.role });
    } catch (e) {
      if (e.status === 401 || e.status === 403 || e.status === 404) logout();
      else setState((s) => ({ ...s, loading: false }));
    }
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    refresh();
  }, [refresh, logout]);

  const signIn = useCallback((data) => {
    tokenStore.set(data.token);
    setState({ loading: false, user: data.user, role: data.role });
  }, []);

  const updateUser = useCallback((user) => setState((s) => ({ ...s, user: { ...s.user, ...user } })), []);

  const value = useMemo(() => ({ ...state, signIn, logout, refresh, updateUser }), [state, signIn, logout, refresh, updateUser]);
  return createElement(AuthCtx.Provider, { value }, children);
}

export const useAuth = () => useContext(AuthCtx);
