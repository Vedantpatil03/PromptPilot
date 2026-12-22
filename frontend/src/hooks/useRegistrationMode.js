import { useEffect, useState } from "react";
import { getRegistrationMode } from "../services/registrationService";

/** Fail closed if the registration mode cannot be determined. */
export function useRegistrationMode() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ loading: true, mode: null, error: "" });

  useEffect(() => {
    const controller = new AbortController();
    setResult({ loading: true, mode: null, error: "" });

    getRegistrationMode({ signal: controller.signal }).then((mode) => {
      if (!controller.signal.aborted) setResult({ loading: false, mode, error: "" });
    }).catch(() => {
      if (!controller.signal.aborted) {
        setResult({
          loading: false, mode: null,
          error: "Unable to check registration availability. Please try again.",
        });
      }
    });

    return () => controller.abort();
  }, [attempt]);

  return {
    ...result,
    retry: () => {
      setResult({ loading: true, mode: null, error: "" });
      setAttempt((value) => value + 1);
    },
  };
}
