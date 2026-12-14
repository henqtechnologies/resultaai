import { createContext, useContext } from "react";

const OrgContext = createContext(null);

export function OrgProvider({ value, children }) {
    return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

export function useOrg() {
    const value = useContext(OrgContext);
    if (!value) throw new Error("useOrg precisa estar dentro de OrgProvider");
    return value;
}