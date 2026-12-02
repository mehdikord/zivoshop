"use client";

import { createContext, useContext } from "react";
import { EMPTY_NAVIGATION, type NavigationData } from "@/lib/navigation-defs";

const NavigationContext = createContext<NavigationData>(EMPTY_NAVIGATION);

/**
 * Categories, brands and support phone for the storefront chrome. Read once
 * on the server (root layout) so the header, mega menu, search and mobile
 * drawer render real links on first paint without client fetches.
 */
export function NavigationProvider({
  value,
  children,
}: {
  value: NavigationData;
  children: React.ReactNode;
}) {
  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation(): NavigationData {
  return useContext(NavigationContext);
}
