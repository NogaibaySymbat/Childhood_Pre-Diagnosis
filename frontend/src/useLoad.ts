import { useCallback, useEffect, useState } from "react";
import { errorText } from "./api";

/** Load data when the component opens. Pass a stable `load` function. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    load().then(
      (value) => active && setData(value),
      (reason) => active && setError(errorText(reason)),
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  return { data, error, reload: useCallback(() => setAttempt((n) => n + 1), []) };
}
