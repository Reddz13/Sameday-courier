"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminApp() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);

  async function loadDashboardData() {
    const { data: orderData } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (orderData) setOrders(orderData);

    const { data: userData } = await supabase.from("users_profile").select("*").order("created_at", { ascending: false });
    if (userData) setUsers(userData);
  }

  useEffect(() => {
    if (!unlocked) return;
    loadDashboardData();

    const channel = supabase
      .channel("admin-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "users_profile" }, loadDashboardData)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, loadDashboardData)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [unlocked]);

  async function handleApproval(userId, status) {
    await supabase.from("users_profile").update({ approval_status: status }).eq("id", userId);
    loadDashboardData();
  }

  async function cancelOrder(id) {
    await supabase.from("orders").update({ status: "cancelled" }).eq("id", id);
    loadDashboardData();
  }

  if (!unlocked) {
    return (
      <div style={{ backgroundColor: "#141414", padding: "24px", borderRadius: "12px", border: "1px solid #262626", textAlign: "center" }}>
        <h2 style={{ margin: "0 0 8px 0", color: "#ffffff" }}>Admin <span style={{ color: "#f97316" }}>Control App</span></h2>
        <p style={{ fontSize: "14px", color: "#a3a3a3", marginBottom: "16px" }}>Private Operations Portal • Enter PIN (1234)</p>
        <input
          type="password"
          maxLength={4}
          placeholder="••••"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          style={{ padding: "12px", fontSize: "18px", textAlign: "center", letterSpacing: "6px", width: "140px", borderRadius: "8px", border: "1px solid #f97316", backgroundColor: "#0a0a0a", color: "#fff", marginBottom: "14px" }}
        />
        <br />
        <button onClick={() => (pin === "1234" ? setUnlocked(true) : alert("Incorrect PIN"))} style={{ padding: "12px 24px", backgroundColor: "#f97316", color: "#000", border: "none", borderRadius: "8px", fontWeight: "800" }}>
          Unlock Admin App
        </button>
      </div>
    );
  }

  const pendingUsers = users.filter((u) => u.approval_status === "pending");
  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.price_eur), 0);

  return (
    <div>
      {pendingUsers.length > 0 && (
        <div style={{ backgroundColor: "rgba(249, 115, 22, 0.15)", border: "2px solid #f97316", borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
          <div style={{ fontWeight: "800", color: "#f97316", fontSize: "15px", marginBottom: "12px" }}>
            🔔 {pendingUsers.length} New Account{pendingUsers.length > 1 ? "s" : ""} Waiting for Approval
          </div>

          {pendingUsers.map((u) => (
            <div key={u.id} style={{ backgroundColor: "#0a0a0a", padding: "14px", borderRadius: "10px", marginBottom: "10px", border: "1px solid #262626" }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "10px" }}>
                {u.avatar_url && (
                  <img src={u.avatar_url} alt="Avatar" style={{ width: "50px", height: "50px", borderRadius: "50%", objectFit: "cover", border: "2px solid #f97316" }} />
                )}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: "800", textTransform: "uppercase", backgroundColor: u.role === "driver" ? "#f97316" : "#3b82f6", color: "#000", padding: "2px 6px", borderRadius: "4px" }}>
                    {u.role}
                  </span>
                  <div style={{ fontWeight: "700", color: "#ffffff", fontSize: "16px", marginTop: "4px" }}>{u.full_name}</div>
                  <div style={{ fontSize: "12px", color: "#a3a3a3" }}>{u.email_or_phone} • {u.vehicle_type}</div>
                </div>
              </div>

              <div style={{ fontSize: "12px", color: "#d4d4d4", backgroundColor: "#141414", padding: "10px", borderRadius: "8px", marginBottom: "10px" }}>
                <div><strong>Home Address:</strong> {u.home_address || "Not provided"}</div>
                {u.role === "driver" && (
                  <>
                    <div style={{ marginTop: "4px" }}><strong>Bank Account Holder:</strong> {u.account_holder}</div>
                    <div><strong>Payout IBAN:</strong> <span style={{ color: "#f97316" }}>{u.iban}</span></div>
                  </>
                )}
              </div>

              {u.licence_url && (
                <div style={{ marginBottom: "12px" }}>
                  <div style={{ fontSize: "11px", color: "#a3a3a3", marginBottom: "4px" }}>
                    {u.role === "driver" ? "DRIVING LICENCE DOCUMENT:" : "CUSTOMER ID / LICENCE:"}
                  </div>
                  <a href={u.licence_url} target="_blank" rel="noreferrer">
                    <img src={u.licence_url} alt="Document" style={{ width: "100%", maxHeight: "150px", objectFit: "cover", borderRadius: "8px" }} />
                  </a>
                </div>
              )}

              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => handleApproval(u.id, "approved")} style={{ flex: 1, padding: "10px", backgroundColor: "#16a34a", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "800" }}>
                  ✓ Approve {u.role}
                </button>
                <button onClick={() => handleApproval(u.id, "rejected")} style={{ padding: "10px 14px", backgroundColor: "#450a0a", color: "#fca5a5", border: "1px solid #991b1b", borderRadius: "8px", fontWeight: "700" }}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "20px", margin: 0, color: "#ffffff" }}>Admin <span style={{ color: "#f97316" }}>Dispatch</span></h1>
        <button onClick={loadDashboardData} style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #f97316", backgroundColor: "#141414", color: "#f97316", fontSize: "12px", fontWeight: "700" }}>
          Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "20px" }}>
        <div style={{ backgroundColor: "#141414", padding: "12px", borderRadius: "10px", border: "1px solid #262626" }}>
          <div style={{ fontSize: "11px", color: "#a3a3a3" }}>ORDERS</div>
          <div style={{ fontSize: "20px", fontWeight: "800", color: "#ffffff" }}>{activeOrders.length}</div>
        </div>
        <div style={{ backgroundColor: "#141414", padding: "12px", borderRadius: "10px", border: "1px solid #262626" }}>
          <div style={{ fontSize: "11px", color: "#a3a3a3" }}>VOLUME</div>
          <div style={{ fontSize: "20px", fontWeight: "800", color: "#ffffff" }}>€{totalRevenue.toFixed(2)}</div>
        </div>
        <div style={{ backgroundColor: "#141414", padding: "12px", borderRadius: "10px", border: "1px solid #f97316" }}>
          <div style={{ fontSize: "11px", color: "#fb923c" }}>YOUR 20%</div>
          <div style={{ fontSize: "20px", fontWeight: "800", color: "#f97316" }}>€{(totalRevenue * 0.2).toFixed(2)}</div>
        </div>
      </div>

      {orders.map((o) => (
        <div key={o.id} style={{ backgroundColor: "#141414", padding: "14px", borderRadius: "10px", border: "1px solid #262626", marginBottom: "10px", opacity: o.status === "cancelled" ? 0.5 : 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "700", fontSize: "14px" }}>
            <span style={{ color: "#ffffff" }}>{o.pickup_city} → {o.dropoff_city} (<span style={{ color: "#f97316" }}>€{o.price_eur}</span>)</span>
            <span style={{ textTransform: "uppercase", fontSize: "12px", color: "#fb923c" }}>{o.status}</span>
          </div>
          <div style={{ fontSize: "12px", color: "#a3a3a3", marginTop: "4px" }}>
            Customer: {o.customer_name} • Driver: {o.driver_name || "Unassigned"}
          </div>
          {o.status !== "cancelled" && o.status !== "delivered" && (
            <button onClick={() => cancelOrder(o.id)} style={{ marginTop: "8px", padding: "6px 10px", fontSize: "12px", backgroundColor: "#450a0a", color: "#fca5a5", border: "1px solid #991b1b", borderRadius: "6px" }}>
              Cancel Order
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
