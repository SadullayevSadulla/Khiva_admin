import { useEffect } from "react";
import { checkSession } from "../api";

export function useSessionGuard(intervalMs = 60000) {
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") checkSession();
    };

    check();
    const id = setInterval(check, intervalMs);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);

    return () => {
      clearInterval(id);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [intervalMs]);
}