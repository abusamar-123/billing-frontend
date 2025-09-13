import { useRouter } from "expo-router";
import React, { useContext, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import axios from "axios";
import Constants from "expo-constants";
import { RoleContext } from "./_layout";

type Product = {
  _id?: string;
  id?: string;
  name: string;
  price: number;
  unit: string;
};

const API_BASE =
  (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ||
  "http://172.20.10.2:5000";

const getId = (p: Product) => (p?._id || p?.id || "").toString();

export default function Item() {
  const roleContext = useContext(RoleContext);
  const router = useRouter();

  const [items, setItems] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newUnits, setNewUnits] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  if (!roleContext) return null;
  const { role } = roleContext;

  const fetchItems = async () => {
    try {
      const res = await axios.get(`${API_BASE}/products`, {
        params: { search, page, limit: 10 },
      });
      const list: Product[] = Array.isArray(res.data)
        ? res.data
        : res.data.products || [];
      setItems(list);
      setTotalPages(res.data.pages || 1);
    } catch (err) {
      console.error("❌ Error fetching products:", err);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [search, page]);

  const handleAdd = async () => {
    if (!newName || !newPrice || !newUnits) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }
    try {
      const payload = {
        name: newName.trim(),
        price: Number(newPrice),
        unit: newUnits.trim(),
      };
      const { data } = await axios.post<Product>(`${API_BASE}/products`, payload, {
        headers: { "Content-Type": "application/json" },
      });
      // prepend new item for quick feedback
      setItems((prev) => [data, ...prev]);
      setNewName("");
      setNewPrice("");
      setNewUnits("");
      setShowForm(false);
      Alert.alert("✅ Success", "Product added successfully!");
    } catch (err: any) {
      console.error("❌ Error adding product:", err?.response?.data || err?.message);
      Alert.alert("Error", err?.response?.data?.error || "Failed to add product");
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert("Confirm Delete", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await axios.delete(`${API_BASE}/products/${id}`);
            setItems((prev) => prev.filter((it) => getId(it) !== id));
          } catch (err) {
            console.error("❌ Error deleting product:", err);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={80}
    >
      <View style={styles.container}>
        <Text style={styles.title}>Items</Text>

        {/* Search */}
        <TextInput
          style={styles.input}
          placeholder="Search items..."
          placeholderTextColor="#555"
          value={search}
          onChangeText={(text) => {
            setSearch(text);
            setPage(1);
          }}
        />

        {/* Add product form (Admin only, when not searching) */}
        {role === "Admin" && search.trim() === "" && (
          <>
            {!showForm ? (
              <Pressable style={styles.addButton} onPress={() => setShowForm(true)}>
                <Text style={styles.addText}>+ New Product</Text>
              </Pressable>
            ) : (
              <View style={styles.formCard}>
                <Text style={styles.subtitle}>➕ New Product</Text>

                <TextInput
                  placeholder="Name"
                  placeholderTextColor="#555"
                  style={styles.input}
                  value={newName}
                  onChangeText={setNewName}
                />
                <TextInput
                  placeholder="Price"
                  placeholderTextColor="#555"
                  style={styles.input}
                  keyboardType="numeric"
                  value={newPrice}
                  onChangeText={setNewPrice}
                />
                <TextInput
                  placeholder="Units (e.g., pcs, kg)"
                  placeholderTextColor="#555"
                  style={styles.input}
                  value={newUnits}
                  onChangeText={setNewUnits}
                />

                <Pressable
                  style={[styles.editButton, { backgroundColor: "#6C63FF" }]}
                  onPress={handleAdd}
                >
                  <Text style={styles.editText}>Save</Text>
                </Pressable>
              </View>
            )}
          </>
        )}

        {/* Item list */}
        <FlatList
          data={items}
          keyExtractor={(item, idx) => getId(item) || `item-${idx}`}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.subtitle}>{item.name}</Text>
                <Text style={styles.date}>
                  ₹{item.price} / {item.unit}
                </Text>
              </View>
              {role === "Admin" && (
                <Pressable
                  style={[styles.editButton, { backgroundColor: "#e74c3c" }]}
                  onPress={() => handleDelete(getId(item))}
                >
                  <Text style={styles.editText}>Delete</Text>
                </Pressable>
              )}
            </View>
          )}
          ListEmptyComponent={<Text>No items found</Text>}
        />

        {/* Pagination */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
          <Pressable
            disabled={page === 1}
            style={[styles.pageButton, page === 1 && { backgroundColor: "#ccc" }]}
            onPress={() => setPage((p) => Math.max(1, p - 1))}
          >
            <Text style={styles.pageText}>Previous</Text>
          </Pressable>
          <Text>
            Page {page} of {totalPages}
          </Text>
          <Pressable
            disabled={page === totalPages}
            style={[styles.pageButton, page === totalPages && { backgroundColor: "#ccc" }]}
            onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <Text style={styles.pageText}>Next</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    marginBottom: 10,
  },
  formCard: {
    padding: 16,
    backgroundColor: "#f9f9f9",
    borderRadius: 10,
    marginBottom: 20,
  },
  subtitle: { fontSize: 16, fontWeight: "bold", color: "#6C63FF" },
  date: { fontSize: 14, color: "#666" },
  addButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 10,
  },
  addText: { color: "#6C63FF", fontWeight: "bold" },
  editButton: {
    padding: 8,
    borderRadius: 6,
    alignItems: "center",
    marginLeft: 10,
    minWidth: 80,
  },
  editText: { color: "#fff", fontWeight: "bold" },
  pageButton: {
    padding: 10,
    borderRadius: 6,
    backgroundColor: "#6C63FF",
    minWidth: 90,
    alignItems: "center",
  },
  pageText: { color: "#fff", fontWeight: "bold" },
});
