"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminApp() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [orders, setOrders] = useState([]);

  async function loadAllOrders() {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setOrders(data);
  }

  useEffect(() => {
    if (unlocked) {
      loadAllOrders();
    }
  }, [unlocked]);

  async function cancelOrder(id) {
    await supabase.from("orders").update({ status: "cancelled" }).eq("id", id);
    loadAllOrders();
  }

  if (!unlocked) {
    return (
      <div style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
        <h2 style={{ margin: "0 0 8px 0" }}>Admin Control Center</h2>
        <p style={{ fontSize: "14px", color: "#64748b", marginBottom: "16px" }}>Enter your 4-digit operations PIN (Default: 1234)</p>
        <input
          type="password"
          maxLength={4}
          placeholder="••••"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          style={{ padding: "12px", fontSize: "18px", textAlign: "center", letterSpacing: "6px", width: "140px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "14px" }}
        />
        <br />
        <button
          onClick={() => (pin === "1234" ? setUnlocked(true) : alert("Incorrect PIN"))}
          style={{ padding: "12px 24px", backgroundColor: "#0f172a", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "600" }}
        >
          Unlock Dashboard
        </button>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.price_eur), 0);
  const platformFee = (totalRevenue * 0.2).toFixed(2); // 20% commission

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "22px", margin: 0 }}>Operations & Dispatch</h1>
        <button onClick={loadAllOrders} style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", backgroundColor: "#fff", fontSize: "12px" }}>
          Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "20px" }}>
        <div style={{ backgroundColor: "#fff", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", color: "#64748b" }}>TOTAL ORDERS</div>
          <div style={{ fontSize: "20px", fontWeight: "800" }}>{activeOrders.length}</div>
        </div>
        <div style={{ backgroundColor: "#fff", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", color: "#64748b" }}>GROSS VOLUME</div>
          <div style={{ fontSize: "20px", fontWeight: "800" }}>€{totalRevenue.toFixed(2)}</div>
        </div>
        <div style={{ backgroundColor: "#fff", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", color: "#64748b" }}>YOUR 20% CUT</div>
          <div style={{ fontSize: "20px", fontWeight: "800", color: "#16a34a" }}>€{platformFee}</div>
        </div>
      </div>

      {orders.map((o) => (
        <div key={o.id} style={{ backgroundColor: "#fff", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0", marginBottom: "10px", opacity: o.status === "cancelled" ? 0.5 : 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "700", fontSize: "14px" }}>
            <span>{o.pickup_city} → {o.dropoff_city} (€{o.price_eur})</span>
            <span style={{ textTransform: "uppercase", fontSize: "12px", color: "#0284c7" }}>{o.status}</span>
          </div>
          <div style={{ fontSize: "12px", color: "#475569", marginTop: "4px" }}>
            Customer: {o.customer_name} • Driver: {o.driver_name || "Unassigned"}
          </div>
          {o.status !== "cancelled" && o.status !== "delivered" && (
            <button onClick={() => cancelOrder(o.id)} style={{ marginTop: "8px", padding: "6px 10px", fontSize: "12px", backgroundColor: "#fee2e2", color: "#991b1b", border: "none", borderRadius: "6px" }}>
              Cancel Order
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
