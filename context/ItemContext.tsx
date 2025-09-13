import React, { createContext, useContext, useState } from "react";

type Item = {
  id: string;
  name: string;
  photo: string;
  price: number;
  units: number;
};

type ItemContextType = {
  items: Item[];
  setItems: React.Dispatch<React.SetStateAction<Item[]>>;
  updateItemPrice: (id: string, newPrice: number) => void;
};

const ItemContext = createContext<ItemContextType | undefined>(undefined);

export const ItemProvider = ({ children }: { children: React.ReactNode }) => {
  const [items, setItems] = useState<Item[]>([
    { id: "1", name: "Item A", photo: "https://via.placeholder.com/100", price: 100, units: 10 },
    { id: "2", name: "Item B", photo: "https://via.placeholder.com/100", price: 200, units: 5 },
  ]);

  const updateItemPrice = (id: string, newPrice: number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, price: newPrice } : item))
    );
  };

  return (
    <ItemContext.Provider value={{ items, setItems, updateItemPrice }}>
      {children}
    </ItemContext.Provider>
  );
};

export const useItemContext = () => {
  const context = useContext(ItemContext);
  if (!context) throw new Error("useItemContext must be used inside ItemProvider");
  return context;
};
