import { useCallback, useEffect, useRef, useState } from "react";

// After a submit that found mistakes, go to the first field with one.
export function useFocusInvalid() {
  const form = useRef<HTMLFormElement>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!tries) return;
    form.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [tries]);

  const focusInvalid = useCallback(() => setTries((n) => n + 1), []);
  return { form, focusInvalid };
}
