import React, { useState, useContext } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import axios from "axios";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { RoleContext } from "./_layout";

const API_BASE =
  (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ||
  "http://172.20.10.2:5000";

// Optional: set axios base once
axios.defaults.baseURL = API_BASE;

export default function Login() {
  const router = useRouter();
  const roleCtx = useContext(RoleContext);
  const [email, setEmail] = useState("admin@example.com"); // quick test values
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    const e = email.trim();
    const p = password.trim();
    if (!e || !p) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }

    try {
      setLoading(true);
      const { data } = await axios.post("/auth/login", { email: e, password: p });
      // data = { token, email, role, name, uid }
      axios.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;

      // Save role
      roleCtx?.setRole?.(data.role);

      // Route based on role
      if (data.role === "Admin") {
        router.replace("/");          // Admin can access all pages
      } else {
        router.replace("/Invoice");   // User goes to Invoice only
      }
    } catch (err: any) {
      console.log("Login error:", err.response?.data || err.message);
      const msg = err.response?.data?.error || "Login failed";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign In</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.btn} onPress={onLogin} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Logging in..." : "Login"}</Text>
      </Pressable>

      <Text style={{ marginTop: 12, color: "#666" }}>
        Try admin@example.com / admin123 or user@example.com / user123
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: "center", backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 16, textAlign: "center" },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, marginBottom: 10 },
  btn: { backgroundColor: "#6C63FF", padding: 12, borderRadius: 8, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "bold" },
});
