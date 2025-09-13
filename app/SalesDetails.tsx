import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSales } from "../context/SalesContext";

export default function SalesDetails() {
  const { sales } = useSales();

  const grandTotal = sales.reduce((sum, s) => sum + s.totalAmount, 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Today's Sales</Text>

      <FlatList
        data={sales}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={{ flex: 1 }}>{item.partyName}</Text>
            <Text style={{ fontWeight: "bold" }}>₹{item.totalAmount}</Text>
          </View>
        )}
        ListEmptyComponent={<Text>No sales yet today</Text>}
      />

      <Text style={styles.grandTotal}>Grand Total: ₹{grandTotal}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 12 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  grandTotal: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "right",
  },
});
