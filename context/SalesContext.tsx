import React, { createContext, useContext, useState } from "react";

type Sale = { id: string; partyName: string; totalAmount: number };

type SalesContextType = {
  sales: Sale[];
  addSale: (sale: Sale) => void;
  clearSales: () => void;
};

const SalesContext = createContext<SalesContextType | undefined>(undefined);

export const SalesProvider = ({ children }: { children: React.ReactNode }) => {
  const [sales, setSales] = useState<Sale[]>([]);

  const addSale = (sale: Sale) => {
    setSales((prev) => [...prev, sale]);
  };

  const clearSales = () => setSales([]);

  return (
    <SalesContext.Provider value={{ sales, addSale, clearSales }}>
      {children}
    </SalesContext.Provider>
  );
};

export const useSales = () => {
  const ctx = useContext(SalesContext);
  if (!ctx) throw new Error("useSales must be used inside <SalesProvider>");
  return ctx;
};
