import { useMemo, useRef } from "react";

export function useActions(send: (n: number) => Promise<void>) {
  const countRef = useRef(0);

  const actions = useMemo(() => {
    function bump() {
      void send(countRef.current);
    }

    function start() {
      countRef.current = 1;
      bump();
    }

    return { bump, start };
  }, [send]);

  return actions;
}
