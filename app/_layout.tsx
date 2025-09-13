import { Stack, usePathname, useRouter, useRootNavigationState } from "expo-router";
import React, { createContext, useEffect, useState } from "react";
import { Button, View, Text } from "react-native";
import { ItemProvider } from "../context/ItemContext";
import { SalesProvider } from "../context/SalesContext"; // ✅ import

type Role = "Admin" | "User" | null;

export const RoleContext = createContext<{
  role: Role;
  setRole: React.Dispatch<React.SetStateAction<Role>>;
} | null>(null);

export default function RootLayout() {
  const [role, setRole] = useState<Role>(null);
  const pathname = usePathname();
  const router = useRouter();
  const navState = useRootNavigationState();
  const isNavReady = !!navState?.key;

  useEffect(() => {
    if (!isNavReady) return;
    const id = setTimeout(() => {
      if (role === null && pathname !== "/login") {
        router.replace("/login");
        return;
      }
      if (role === "User" && pathname !== "/Invoice" && pathname !== "/login") {
        router.replace("/Invoice");
      }
    }, 0);
    return () => clearTimeout(id);
  }, [role, pathname, isNavReady]);

  return (
    <RoleContext.Provider value={{ role, setRole }}>
      <ItemProvider>
        <SalesProvider> {/* ✅ wrap SalesProvider */}
          <Stack
            screenOptions={{
              headerShown: true,
              headerRight: () => {
                if (pathname === "/login") return null;
                return (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginRight: 10 }}>
                    <Text style={{ color: "#666" }}>{role ? `Role: ${role}` : "Logged out"}</Text>
                    {role && (
                      <Button
                        title="Logout"
                        onPress={() => setRole(null)}
                      />
                    )}
                  </View>
                );
              },
            }}
          />
        </SalesProvider>
      </ItemProvider>
    </RoleContext.Provider>
  );
}
