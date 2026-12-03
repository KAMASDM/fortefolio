import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { whoAmI } from "../services/adminService";

const hasClaim = async (user, forceRefresh = false) => {
  if (typeof user?.getIdTokenResult !== "function") return false;
  const result = await user.getIdTokenResult(forceRefresh);
  return result?.claims?.admin === true;
};

/**
 * Whether the signed-in account is an admin.
 *
 * By default this only reads the custom claim already in the ID token (no
 * network call), which is what the dashboard uses to decide whether to show
 * the Admin link. With `bootstrap: true` (the /admin route) a missing claim
 * triggers one `whoami` call: the server checks ADMIN_EMAILS, stores the
 * claim, and the token is refreshed.
 *
 * status: "loading" | "admin" | "denied" | "error"
 */
export const useAdmin = ({ bootstrap = false } = {}) => {
  const { currentUser } = useAuth();
  const [state, setState] = useState({ status: "loading", error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const settle = (next) => !cancelled && setState({ error: "", ...next });
    if (!currentUser) {
      settle({ status: "denied" });
      return undefined;
    }
    settle({ status: "loading" });
    (async () => {
      try {
        if (await hasClaim(currentUser)) return settle({ status: "admin" });
        if (!bootstrap) return settle({ status: "denied" });
        // adminService refreshes the token when the server asks it to.
        const result = await whoAmI();
        return settle({ status: result?.isAdmin ? "admin" : "denied" });
      } catch (error) {
        return settle(
          bootstrap
            ? { status: "error", error: error?.message || "Couldn't check admin access." }
            : { status: "denied" },
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser, bootstrap, attempt]);

  return {
    status: state.status,
    isAdmin: state.status === "admin",
    error: state.error,
    retry: () => setAttempt((value) => value + 1),
  };
};

export default useAdmin;
