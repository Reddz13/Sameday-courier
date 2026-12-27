"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";

const ROUTES = {
  "Dundalk -> Dublin (85 km)": { pickup: "Dundalk", dropoff: "Dublin", km: 85, mins: 65 },
  "Dundalk -> Belfast (85 km)": { pickup: "Dundalk", dropoff: "Belfast", km: 85, mins: 65 },
  "Dundalk -> Galway (245 km)": { pickup: "Dundalk", dropoff: "Galway", km: 245, mins: 165 },
  "Dundalk -> Cork (340 km)": { pickup: "Dundalk", dropoff: "Cork", km: 340, mins: 215 },
  "Dublin -> Cork (255 km)": { pickup: "Dublin", dropoff: "Cork", km: 255, mins: 165 },
  "Dublin -> Limerick (200 km)": { pickup: "Dublin", dropoff: "Limerick", km: 200, mins: 135 },
};

export default function CustomerBooking() {
  const [selectedRoute, setSelectedRoute] = useState("Dundalk -> Dublin (85 km)");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookedOrder, setBookedOrder] = useState(null);

  const route = ROUTES[selectedRoute];
  const priceEur = (20 + route.km * 1.15).toFixed(2);

  // Check if arrival (now + drive time + 45m buffer) is before 8:00 PM
  const now = new Date();
  const arrival = new Date(now.getTime() + (route.mins + 45) * 60000);
  const deadline = new Date();
  deadline.setHours(20, 0, 0, 0);
  const isEligible = arrival <= deadline;

  async function handleBook(e) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .insert([{
        customer_name: name,
        customer_phone: phone,
        pickup_city: route.pickup,
        dropoff_city: route.dropoff,
        distance_km: route.km,
        price_eur: Number(priceEur),
        package_details: notes,
        status: "pending",
      }])
      .select()
      .single();

    setLoading(false);
    if (error) {
      alert("Booking error: " + error.message);
    } else {
      setBookedOrder(data);
    }
  }

  const cardStyle = { backgroundColor: "#ffffff", borderRadius: "12px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0" };
  const inputStyle = { width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "15px", marginTop: "6px", marginBottom: "14px", boxSizing: "border-box" };

  if (bookedOrder) {
    return (
      <div style={cardStyle}>
        <div style={{ backgroundColor: "#dcfce7", color: "#166534", padding: "10px 14px", borderRadius: "8px", fontWeight: "600", marginBottom: "16px" }}>
          ✓ Same-Day Dispatch Confirmed
        </div>
        <h2 style={{ margin: "0 0 8px 0" }}>Order #{bookedOrder.id.slice(0, 6).toUpperCase()}</h2>
        <p style={{ color: "#475569", margin: "4px 0" }}><strong>Route:</strong> {bookedOrder.pickup_city} to {bookedOrder.dropoff_city}</p>
        <p style={{ color: "#475569", margin: "4px 0" }}><strong>Total Quote:</strong> €{bookedOrder.price_eur}</p>
        <p style={{ color: "#475569", margin: "4px 0" }}><strong>Status:</strong> Searching for nearby long-distance driver...</p>
        <button onClick={() => setBookedOrder(null)} style={{ marginTop: "18px", width: "100%", padding: "12px", backgroundColor: "#0f172a", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "600", cursor: "pointer" }}>
          Book Another Delivery
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: "22px", margin: "0 0 6px 0" }}>Same-Day Intercity Delivery</h1>
      <p style={{ color: "#475569", fontSize: "14px", margin: "0 0 18px 0" }}>Dedicated point-to-point courier delivery across Ireland today.</p>

      <form onSubmit={handleBook} style={cardStyle}>
        <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>Select Route Corridor</label>
        <select value={selectedRoute} onChange={(e) => setSelectedRoute(e.target.value)} style={inputStyle}>
          {Object.keys(ROUTES).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <div style={{ backgroundColor: "#f1f5f9", padding: "14px", borderRadius: "8px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#64748b" }}>Guaranteed Same-Day Price</div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "#0f172a" }}>€{priceEur}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: "12px", fontWeight: "600", padding: "4px 8px", borderRadius: "6px", backgroundColor: isEligible ? "#dcfce7" : "#fee2e2", color: isEligible ? "#166534" : "#991b1b" }}>
              {isEligible ? `Est. Arrival ${arrival.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Past 8 PM Cutoff"}
            </span>
          </div>
        </div>

        <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>Your Name / Business</label>
        <input required placeholder="e.g. Liam Murphy" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />

        <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>Mobile Number (for Driver Updates)</label>
        <input required type="tel" placeholder="e.g. 087 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />

        <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>Pickup Address & Parcel Details</label>
        <textarea required rows={3} placeholder="Full pickup Eircode, dropoff Eircode, and item size..." value={notes} onChange={(e) => setNotes(e.target.value)} style={inputStyle} />

        <button disabled={loading || !isEligible} type="submit" style={{ width: "100%", padding: "14px", backgroundColor: isEligible ? "#0284c7" : "#94a3b8", color: "#fff", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "700", cursor: isEligible ? "pointer" : "not-allowed" }}>
          {loading ? "Dispatching..." : isEligible ? "Confirm Same-Day Booking" : "Same-Day Window Closed"}
        </button>
      </form>
    </div>
  );
}
