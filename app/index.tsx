import { Link } from "expo-router";
import React, { useContext } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RoleContext } from "./_layout";

export default function HomeScreen() {
  const ctx = useContext(RoleContext);

  if (!ctx) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Error: RoleContext not found!</Text>
      </View>
    );
  }

  const { role } = ctx;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Home Page ({role})</Text>

      {/* Admin only: Item */}
      {role === "Admin" && (
        <Link href="/Item" asChild>
          <TouchableOpacity style={styles.card}>
            <Text style={styles.cardText}> Item</Text>
          </TouchableOpacity>
        </Link>
      )}

      {/* Everyone: Invoice */}
      <Link href="/Invoice" asChild>
        <TouchableOpacity style={styles.card}>
          <Text style={styles.cardText}>Bill / Invoice</Text>
        </TouchableOpacity>
      </Link>

      {/* Admin only: Sales */}
      {role === "Admin" && (
        <Link href="/SalesDetails" asChild>
          <TouchableOpacity style={styles.card}>
            <Text style={styles.cardText}> Sales Details</Text>
          </TouchableOpacity>
        </Link>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16, justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 24, textAlign: "center" },

  card: {
    backgroundColor: "#f9f9f9",
    padding: 16,
    borderRadius: 10,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  cardText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#6C63FF",
  },
});
