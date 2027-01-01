"use client";

import * as React from "react";

interface BlueprintContextValue {
  enabled: boolean;
  toggle: () => void;
}

const BlueprintContext = React.createContext<BlueprintContextValue>({
  enabled: false,
  toggle: () => {},
});

export function BlueprintProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = React.useState(false);

  React.useEffect(() => {
    document.documentElement.classList.toggle("blueprint-mode", enabled);
  }, [enabled]);

  const toggle = React.useCallback(() => setEnabled((prev) => !prev), []);

  return (
    <BlueprintContext.Provider value={{ enabled, toggle }}>
      {children}
    </BlueprintContext.Provider>
  );
}

export function useBlueprint() {
  return React.useContext(BlueprintContext);
}
