// src/api.ts
import axios from "axios";
import { API_BASE } from "./constants";

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { "Content-Type": "application/json" }
});

// Types
export type Product = {
  id?: string;
  name: string;
  unit: string;
  price: number;
  photoUrl?: string | null;
  createdAt?: any;
  updatedAt?: any;
};

export type InvoiceItemInput = {
  productId: string;
  qty: number;
};

export type Invoice = {
  id?: string;
  items: Array<{
    productId: string;
    productName: string;
    unit: string;
    price: number;
    qty: number;
    total: number;
  }>;
  totalAmount: number;
  createdAt?: any;
};

// API calls
export const listProducts = async (): Promise<Product[]> => {
  const { data } = await api.get("/products");
  return data;
};

export const createProduct = async (p: Product): Promise<Product> => {
  const { data } = await api.post("/products", {
    name: p.name,
    unit: p.unit,
    price: Number(p.price),
    photoUrl: p.photoUrl ?? null
  });
  return data;
};

export const getProduct = async (id: string): Promise<Product> => {
  const { data } = await api.get(`/products/${id}`);
  return data;
};

export const updateProduct = async (id: string, patch: Partial<Product>) => {
  const { data } = await api.put(`/products/${id}`, patch);
  return data;
};

export const deleteProduct = async (id: string) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};

export const listInvoices = async (): Promise<Invoice[]> => {
  const { data } = await api.get("/invoices");
  return data;
};

export const createInvoice = async (items: InvoiceItemInput[]): Promise<Invoice> => {
  const { data } = await api.post("/invoices", { items });
  return data;
};
