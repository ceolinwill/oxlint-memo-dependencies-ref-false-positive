import { useMemo } from "react";

export function useLabel(name: string, count: number) {
  return useMemo(() => `${name}: ${count}`, [name]);
}
