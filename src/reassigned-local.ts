import { useMemo, useRef } from "react";

export function useLabeledActions(send: (count: number, label: string) => void, loud: boolean) {
  const countRef = useRef(0);

  return useMemo(() => {
    let label = "quiet";
    if (loud) {
      label = "loud";
    }

    function bump() {
      send(countRef.current, label);
    }

    return { bump };
  }, [send, loud]);
}
