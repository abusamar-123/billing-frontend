import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Button, StyleSheet, Text, TextInput, View } from "react-native";
import { useItemContext } from "../context/ItemContext";

export default function ItemDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, updateItemPrice } = useItemContext();
  const item = items.find((i) => i.id === id);
  const router = useRouter();

  const [price, setPrice] = useState(item?.price.toString() || "");

  if (!item) return <Text>Item not found</Text>;

  const handleSave = () => {
    updateItemPrice(item.id, Number(price));
    router.back(); // Go back to Item List
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{item.name}</Text>
      <Text>Units: {item.units}</Text>
      <TextInput
        style={styles.input}
        value={price}
        keyboardType="numeric"
        onChangeText={setPrice}
      />
      <Button title="Save" onPress={handleSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    marginVertical: 10,
    borderRadius: 5,
  },
});
