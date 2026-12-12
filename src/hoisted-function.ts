import { useMemo, useRef } from "react";

export function useActions(send: (n: number) => Promise<void>) {
  const countRef = useRef(0);

  const actions = useMemo(() => {
    function start() {
      countRef.current = 1;
      bump();
    }

    function bump() {
      void send(countRef.current);
    }

    return { bump, start };
  }, [send]);

  return actions;
}
