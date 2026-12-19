import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { disablePrivateRequests, enablePrivateRequests, subscribeUnauthorized } from "../services/api";
import { getCurrentAccount, signInAccount, signOutAccount } from "../services/authService";

const AuthContext = createContext(null);
// This key carries only a notification, never identity, passwords or tokens.
const SYNC_KEY = "promptpilot-auth-change";
const initial = { status: "checking", user: null, error: "", revision: 0 };

function notifyOtherTabs(phase) {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify({
      phase, nonce: `${Date.now()}-${Math.random()}`,
    }));
  } catch {
    // Focus-based session verification is a fallback when storage is unavailable.
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(initial);
  const current = useRef(initial);
  const alive = useRef(false);
  const ticket = useRef(0);
  const verification = useRef(null);
  const mutation = useRef(false);

  const update = useCallback((status, user = null, error = "") => {
    const previous = current.current;
    const changed = previous.status !== "authenticated" || status !== "authenticated" ||
      previous.user?.user_id !== user?.user_id;

    if (status !== "authenticated" || changed) {
      disablePrivateRequests();
      toast.remove();
    }
    if (status === "authenticated") enablePrivateRequests();

    const next = {
      status, user, error,
      revision: changed ? previous.revision + 1 : previous.revision,
    };
    current.current = next;
    if (alive.current) setSession(next);
  }, []);

  const invalidateVerification = useCallback(() => {
    ticket.current += 1;
    verification.current?.abort();
    verification.current = null;
    return ticket.current;
  }, []);

  const restoreSession = useCallback(async ({ background = false } = {}) => {
    if (mutation.current) return;
    const id = invalidateVerification();
    const controller = new AbortController();
    verification.current = controller;
    if (!background) update("checking");

    try {
      const user = await getCurrentAccount({ signal: controller.signal });
      if (alive.current && ticket.current === id) update("authenticated", user);
    } catch (error) {
      if (!alive.current || ticket.current !== id || controller.signal.aborted) return;
      if (error?.status === 401) update("anonymous");
      else update("error", null, error?.message || "Unable to verify your session.");
    } finally {
      if (verification.current === controller) verification.current = null;
    }
  }, [invalidateVerification, update]);

  const signIn = useCallback(async (credentials) => {
    if (mutation.current) throw new Error("An authentication request is already in progress.");
    mutation.current = true;
    const id = invalidateVerification();
    disablePrivateRequests();
    notifyOtherTabs("changing");
    try {
      const expected = await signInAccount(credentials);
      // The actual session, not a login response alone, must identify this account.
      let verified;
      try {
        verified = await getCurrentAccount();
      } catch (failure) {
        if (failure?.status === 401) {
          throw new Error("The browser did not accept the session cookie. Use the same hostname for the frontend and backend, then sign in again.");
        }
        throw failure;
      }
      if (verified.user_id !== expected.user_id) {
        throw new Error("The browser session could not be confirmed. Please sign in again.");
      }
      if (alive.current && ticket.current === id) update("authenticated", verified);
      return verified;
    } catch (error) {
      if (alive.current && ticket.current === id) update("anonymous");
      throw error;
    } finally {
      mutation.current = false;
      notifyOtherTabs("settled");
    }
  }, [invalidateVerification, update]);

  const signOut = useCallback(async () => {
    if (mutation.current) return false;
    mutation.current = true;
    const id = invalidateVerification();
    update("signing-out");
    notifyOtherTabs("changing");
    try {
      await signOutAccount();
      if (alive.current && ticket.current === id) update("anonymous");
      return true;
    } catch (error) {
      // Never pretend logout succeeded if the backend did not confirm it.
      if (alive.current && ticket.current === id) {
        update("signout-error", null, error?.message || "Sign out could not be confirmed.");
      }
      return false;
    } finally {
      mutation.current = false;
      notifyOtherTabs("settled");
    }
  }, [invalidateVerification, update]);

  useEffect(() => {
    alive.current = true;
    const unsubscribe = subscribeUnauthorized(() => {
      invalidateVerification();
      update("anonymous");
      notifyOtherTabs("settled");
    });

    function onStorage(event) {
      if (event.key !== SYNC_KEY || mutation.current) return;
      try {
        const phase = JSON.parse(event.newValue)?.phase;
        if (phase === "changing") {
          invalidateVerification();
          update("checking");
        } else if (phase === "settled") {
          void restoreSession();
        }
      } catch {
        // Ignore unrelated/malformed signals.
      }
    }

    function onFocus() {
      if (mutation.current || verification.current ||
          current.current.status === "signout-error") return;
      if (current.current.status === "authenticated") {
        void restoreSession({ background: true });
      } else if (current.current.status === "checking" || current.current.status === "error") {
        void restoreSession();
      }
    }

    function onPageShow(event) {
      if (event.persisted && !mutation.current) void restoreSession();
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    void restoreSession();

    return () => {
      alive.current = false;
      unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      invalidateVerification();
      disablePrivateRequests();
    };
  }, [invalidateVerification, restoreSession, update]);

  return (
    <AuthContext.Provider value={{ ...session, signIn, signOut, restoreSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider.");
  return context;
}
