import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import axios from "axios";
import Constants from "expo-constants";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { WebView } from "react-native-webview";
import { useSales } from "../context/SalesContext";

/* ------------ Types ------------ */
type Product = { _id?: string; id?: string; name: string; price: number; unit: string };
type CartItem = { product: Product; qty: number };

type ServerInvoiceItem = {
  productId: string;
  productName: string;
  unit: string;
  price: number;
  qty: number;
  total: number;
};
type ServerInvoice = {
  id: string;
  partyName?: string;
  items: ServerInvoiceItem[];
  totalAmount: number;
};

/* ------------ Config ------------ */
const API_BASE =
  (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ||
  "http://172.20.10.2:5000";

const getId = (p: Product | undefined) => (p?._id || p?.id || "").toString();

/* ------------ Helpers ------------ */
const toWords = (num: number) => {
  const a = [
    "", "One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven",
    "Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen",
  ];
  const b = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  const s = (n:number, suf:string) =>
    n ? (n<20?a[n]:b[Math.floor(n/10)]+(n%10?" "+a[n%10]:""))+(suf?" "+suf:"")+" " : "";
  if (num===0) return "Zero Rupees Only";
  const crore = Math.floor(num/10000000);
  const lakh  = Math.floor((num/100000)%100);
  const th    = Math.floor((num/1000)%100);
  const h     = Math.floor((num/100)%10);
  const r     = Math.floor(num%100);
  return (
    (s(crore,"Crore")+s(lakh,"Lakh")+s(th,"Thousand")+(h?a[h]+" Hundred ":"")+(r?(num>100?"and ":"")+(r<20?a[r]:b[Math.floor(r/10)]+(r%10?" "+a[r%10]:"")):"")).trim()
    +" Rupees Only"
  );
};

const buildInvoiceHtml = (inv: ServerInvoice) => {
  const rows = inv.items.map(it => `
    <tr>
      <td style="text-align:left">${it.productName}</td>
      <td style="text-align:center">${it.qty}</td>
      <td style="text-align:right">${it.price}</td>
      <td style="text-align:right">${it.total}</td>
    </tr>`).join("");

  return `
  <html><head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body{font-family:-apple-system,Roboto,Arial;margin:0;padding:12px}
      .hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
      .brand{font-weight:700;font-size:16px}
      table{width:100%;border-collapse:collapse}
      th,td{border-bottom:1px solid #ddd;padding:6px;font-size:12px}
      th{text-align:center;background:#f6f7fb}
      .meta{font-size:12px;margin-bottom:8px}
      .gt{margin-top:8px;text-align:right;font-weight:700}
      .words{margin-top:6px;font-size:12px}
    </style>
  </head><body>
    <div class="hdr"><div class="brand">ESTIMATE</div><div>${new Date().toLocaleDateString()}</div></div>
    <div class="meta">No: ${inv.id}<br/>Cash / Party: ${inv.partyName || ""}</div>
    <table><thead>
      <tr><th style="text-align:left">Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr>
    </thead><tbody>${rows}</tbody></table>
    <div class="words">In words: ${toWords(Math.round(inv.totalAmount))}</div>
    <div class="gt">G. TOTAL : ₹ ${inv.totalAmount}</div>
  </body></html>`;
};

/* ------------ Screen ------------ */
export default function InvoiceScreen() {
  const { addSale } = useSales();

  // Party / search (TOP section)
  const [partyType, setPartyType] = useState<"Cash"|"Party">("Cash");
  const [partyName, setPartyName] = useState("");
  const cap = (t:string) => t.replace(/\b\w/g, c => c.toUpperCase());
  const [search, setSearch] = useState("");

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  // Preview & saved invoice
  const [lastInvoice, setLastInvoice] = useState<ServerInvoice|null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string>("");

  /* Fetch products (we paginate client-side so we enforce 5/pg + alphabetic) */
  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_BASE}/products`, { params: { search, page: 1, limit: 500 } });
      const list: Product[] = Array.isArray(res.data) ? res.data : (res.data.products || []);
      setProducts(list);
    } catch (e:any) {
      console.log("Fetch products error:", e?.response?.data || e?.message);
      Alert.alert("Error", "Failed to fetch products");
    }
  };
  useEffect(() => { fetchProducts(); }, [search]);

  /* Alphabetic + paginate 5 per page */
  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q ? products.filter(p => p.name?.toLowerCase().includes(q)) : products;
    return [...filtered].sort((a,b)=> (a.name||"").localeCompare(b.name||"", undefined, {sensitivity:"base"}));
  }, [products, search]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  useEffect(()=>{ if(page>totalPages) setPage(totalPages); }, [totalPages]);
  const pageSlice = useMemo(() => {
    const start = (page-1)*PAGE_SIZE;
    return sorted.slice(start, start+PAGE_SIZE);
  }, [sorted, page]);

  /* Cart operations */
  const addToCart = (p:Product) => {
    const id = getId(p); if (!id) return;
    setCart(prev => {
      const f = prev.find(c => getId(c.product)===id);
      return f ? prev.map(c => getId(c.product)===id ? {...c, qty:c.qty+1} : c)
               : [...prev, { product:p, qty:1 }];
    });
  };
  const increaseQty = (id:string) =>
    setCart(prev => prev.map(c => getId(c.product)===id?{...c,qty:c.qty+1}:c));
  const decreaseQty = (id:string) =>
    setCart(prev => prev.map(c => getId(c.product)===id?{...c,qty:c.qty-1}:c).filter(c=>c.qty>0));
  const totalLocal = cart.reduce((s, it) => s + it.product.price*it.qty, 0);

  /* Save -> open Preview modal (Print button only appears there) */
  const handleSave = async () => {
    if (!cart.length) return Alert.alert("Cart is empty");
    const finalParty = partyType==="Cash" ? "Cash" : cap(partyName.trim());
    if (!finalParty) return Alert.alert("Party name required");

    const payload = {
      partyName: finalParty,
      items: cart.map(c => ({ productId: getId(c.product), qty: c.qty })),
    };
    if (payload.items.some(i => !i.productId || !Number.isFinite(i.qty) || i.qty<=0)) {
      return Alert.alert("Error", "Each item needs productId and qty (> 0)");
    }

    try {
      const { data } = await axios.post<ServerInvoice>(`${API_BASE}/invoices`, payload, {
        headers: { "Content-Type":"application/json" },
      });
      const saved:ServerInvoice = { ...data, partyName: data.partyName || finalParty };
      setLastInvoice(saved);
      addSale({ id: saved.id, partyName: saved.partyName!, totalAmount: saved.totalAmount });

      // Build HTML preview and open modal
      const html = buildInvoiceHtml(saved);
      setPreviewHtml(html);
      setPreviewVisible(true);

      // Clear cart after save
      setCart([]);
    } catch (e:any) {
      const msg = e?.response?.data?.error || e?.message || "Failed to save invoice";
      console.log("Save invoice error:", e?.response?.data || e?.message);
      Alert.alert("Error", msg);
    }
  };

  /* Print (only from preview) */
  const handlePrint = async () => {
    if (!lastInvoice) return;
    const html = previewHtml || buildInvoiceHtml(lastInvoice);
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri, { dialogTitle: "Print / Share Invoice" });
  };

  return (
    <View style={s.root}>
      {/* --------- TOP: Cash/Party + Party input + Search (unchanged) --------- */}
      <View style={s.card}>
        <Text style={s.heading}>Invoice</Text>

        <View style={s.segmentWrap}>
          <Pressable
            onPress={() => setPartyType("Cash")}
            style={[s.segmentBtn, partyType==="Cash" && s.segmentActive]}>
            <Text style={[s.segmentText, partyType==="Cash" && s.segmentTextActive]}>Cash</Text>
          </Pressable>
          <Pressable
            onPress={() => setPartyType("Party")}
            style={[s.segmentBtn, partyType==="Party" && s.segmentActive]}>
            <Text style={[s.segmentText, partyType==="Party" && s.segmentTextActive]}>Party</Text>
          </Pressable>
        </View>

        {partyType==="Party" && (
          <TextInput
            style={s.input}
            placeholder="Enter Party Name"
            placeholderTextColor="#555"
            value={partyName}
            onChangeText={(t)=>setPartyName(cap(t))}
          />
        )}

        <TextInput
          style={s.input}
          placeholder="Search products…"
          placeholderTextColor="#555"
          value={search}
          onChangeText={(t)=>{ setSearch(t); setPage(1); }}
        />
      </View>

      {/* --------- CENTER: Items (top half) + Cart (bottom half) --------- */}
      <View style={s.halves}>
        {/* Items half */}
        <View style={s.halfCard}>
          <View style={s.tableHeader}>
            <Text style={[s.th, {flex:2, textAlign:"left"}]}>Items</Text>
            <Text style={s.th}>Unit</Text>
            <Text style={s.th}>Price</Text>
            <Text style={s.th}>Add</Text>
          </View>

          <FlatList
            data={pageSlice}
            keyExtractor={(item, i) => getId(item) || `p-${i}`}
            renderItem={({ item }) => (
              <View style={s.row}>
                <Text style={[s.td, {flex:2}]} numberOfLines={1}>{item.name}</Text>
                <Text style={s.tdCenter}>{item.unit}</Text>
                <Text style={s.tdCenter}>₹{item.price}</Text>
                <Pressable style={s.pillBtn} onPress={()=>addToCart(item)}>
                  <Text style={s.pillText}>Add</Text>
                </Pressable>
              </View>
            )}
            ListEmptyComponent={<Text style={{paddingVertical:8,color:"#666"}}>No products</Text>}
          />

          {/* Pagination */}
          <View style={s.pagination}>
            <Pressable
              disabled={page===1}
              onPress={()=>setPage(p=>Math.max(1,p-1))}
              style={[s.pageBtn, page===1 && s.pageBtnDisabled]}>
              <Text style={s.pageBtnText}>Previous</Text>
            </Pressable>
            <Text style={{color:"#555"}}>Page {page} of {totalPages}</Text>
            <Pressable
              disabled={page===totalPages}
              onPress={()=>setPage(p=>Math.min(totalPages,p+1))}
              style={[s.pageBtn, page===totalPages && s.pageBtnDisabled]}>
              <Text style={s.pageBtnText}>Next</Text>
            </Pressable>
          </View>
        </View>

        {/* Cart half */}
        <View style={s.halfCard}>
          <View style={s.tableHeader}>
            <Text style={[s.th, {flex:2, textAlign:"left"}]}>Cart</Text>
            <Text style={s.th}>Unit</Text>
            <Text style={s.th}>Price</Text>
            <Text style={s.th}>Total</Text>
            <Text style={s.th}>Qty</Text>
          </View>

          <FlatList
            data={cart}
            keyExtractor={(it)=>`c-${getId(it.product)}`}
            renderItem={({item})=>{
              const id = getId(item.product);
              return (
                <View style={s.row}>
                  <Text style={[s.td, {flex:2}]} numberOfLines={1}>{item.product.name}</Text>
                  <Text style={s.tdCenter}>{item.product.unit}</Text>
                  <Text style={s.tdCenter}>₹{item.product.price}</Text>
                  <Text style={s.tdCenter}>₹{item.product.price * item.qty}</Text>
                  <View style={s.qtyWrap}>
                    <Pressable onPress={()=>decreaseQty(id)} style={[s.qtyBtn,{backgroundColor:"#ef4444"}]}>
                      <Text style={s.qtyText}>−</Text>
                    </Pressable>
                    <Text style={{marginHorizontal:8, minWidth:16, textAlign:"center"}}>{item.qty}</Text>
                    <Pressable onPress={()=>increaseQty(id)} style={[s.qtyBtn,{backgroundColor:"#16a34a"}]}>
                      <Text style={s.qtyText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={<Text style={{paddingVertical:8,color:"#666"}}>Cart is empty</Text>}
          />
        </View>
      </View>

      {/* --------- FOOTER: ONLY Save --------- */}
      <View style={s.footer}>
        <Text style={s.total}>Total: <Text style={{color:"#111"}}>₹{totalLocal}</Text></Text>
        <Pressable onPress={handleSave} style={[s.cta, {backgroundColor:"#6C63FF"}]}>
          <Text style={s.ctaText}>Save</Text>
        </Pressable>
      </View>

      {/* --------- PREVIEW MODAL (Print & Close at bottom) --------- */}
      <Modal
        visible={previewVisible}
        animationType="slide"
        onRequestClose={() => setPreviewVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: "#fff" }}>
          <WebView
            originWhitelist={["*"]}
            source={{ html: previewHtml || "<html><body><p>No preview</p></body></html>" }}
            style={{ flex: 1 }}
          />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-around",
              padding: 14,
              borderTopWidth: 1,
              borderTopColor: "#e5e7eb",
              backgroundColor: "#fff",
            }}
          >
            <Pressable
              onPress={handlePrint}
              style={{
                backgroundColor: "#16a34a",
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
                Print
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPreviewVisible(false)}
              style={{
                backgroundColor: "#6b7280",
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------------ Styles ------------ */
const s = StyleSheet.create({
  root:{ flex:1, backgroundColor:"#f4f5f7" },

  card:{
    backgroundColor:"#fff",
    marginHorizontal:16,
    marginTop:14,
    padding:14,
    borderRadius:14,
    shadowColor:"#000",
    shadowOpacity:0.06,
    shadowOffset:{width:0,height:2},
    shadowRadius:6,
    elevation:2,
  },

  heading:{ fontSize:22, fontWeight:"800", color:"#111", marginBottom:12 },

  segmentWrap:{ flexDirection:"row", backgroundColor:"#EEF0F5", borderRadius:12, padding:4, marginBottom:10 },
  segmentBtn:{ flex:1, alignItems:"center", justifyContent:"center", paddingVertical:10, borderRadius:10 },
  segmentActive:{ backgroundColor:"#fff", shadowColor:"#000", shadowOpacity:0.06, shadowRadius:4, elevation:1 },
  segmentText:{ color:"#6b7280", fontWeight:"700" },
  segmentTextActive:{ color:"#6C63FF" },

  input:{ borderWidth:1, borderColor:"#E4E6EC", borderRadius:10, padding:12, marginTop:10, backgroundColor:"#fafafa", color:"#111" },

  halves:{ flex:1, gap:12, marginHorizontal:16, marginTop:12 },
  halfCard:{
    flex:1,
    backgroundColor:"#fff",
    borderRadius:14,
    padding:10,
    shadowColor:"#000",
    shadowOpacity:0.05,
    shadowOffset:{width:0,height:2},
    shadowRadius:6,
    elevation:1,
  },

  tableHeader:{ flexDirection:"row", backgroundColor:"#f6f7fb", borderRadius:10, paddingVertical:10, paddingHorizontal:10, alignItems:"center", marginBottom:6 },
  th:{ flex:1, fontSize:13, fontWeight:"800", color:"#374151", textAlign:"center" },

  row:{ flexDirection:"row", alignItems:"center", paddingVertical:8, paddingHorizontal:8, borderBottomWidth:1, borderBottomColor:"#f0f1f4" },
  td:{ flex:1, color:"#111" },
  tdCenter:{ flex:1, textAlign:"center", color:"#111" },

  pillBtn:{ backgroundColor:"#6C63FF", paddingVertical:6, paddingHorizontal:14, borderRadius:999 },
  pillText:{ color:"#fff", fontWeight:"800" },

  pagination:{ marginTop:8, flexDirection:"row", justifyContent:"space-between", alignItems:"center" },
  pageBtn:{ backgroundColor:"#e9eaf1", paddingVertical:8, paddingHorizontal:14, borderRadius:999 },
  pageBtnDisabled:{ backgroundColor:"#dcdfe6" },
  pageBtnText:{ color:"#334155", fontWeight:"700" },

  qtyWrap:{ flexDirection:"row", alignItems:"center", justifyContent:"center" },
  qtyBtn:{ paddingHorizontal:10, paddingVertical:4, borderRadius:8 },
  qtyText:{ color:"#fff", fontWeight:"900", fontSize:16 },

  footer:{
    position:"absolute", left:0, right:0, bottom:0,
    backgroundColor:"#ffffffee",
    borderTopWidth:1, borderTopColor:"#ececf1",
    padding:14, gap:10,
    flexDirection:"row", alignItems:"center", justifyContent:"space-between",
  },
  total:{ fontSize:18, fontWeight:"900", color:"#6C63FF" },

  cta:{ paddingVertical:12, paddingHorizontal:18, borderRadius:12, minWidth:110, alignItems:"center" },
  ctaText:{ color:"#fff", fontWeight:"800", fontSize:16 },
});
