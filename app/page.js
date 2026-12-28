"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import LiveDeliveryMap from "../components/LiveDeliveryMap";

const ROUTES = {
  "Dundalk -> Dublin (85 km)": { pickup: "Dundalk", dropoff: "Dublin", km: 85, mins: 65 },
  "Dundalk -> Belfast (85 km)": { pickup: "Dundalk", dropoff: "Belfast", km: 85, mins: 65 },
  "Dundalk -> Galway (245 km)": { pickup: "Dundalk", dropoff: "Galway", km: 245, mins: 165 },
  "Dundalk -> Cork (340 km)": { pickup: "Dundalk", dropoff: "Cork", km: 340, mins: 215 },
  "Dublin -> Cork (255 km)": { pickup: "Dublin", dropoff: "Cork", km: 255, mins: 165 },
  "Dublin -> Limerick (200 km)": { pickup: "Dublin", dropoff: "Limerick", km: 200, mins: 135 },
};

export default function CustomerBooking() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [idFile, setIdFile] = useState(null);
  const [submittingProfile, setSubmittingProfile] = useState(false);

  const [selectedRoute, setSelectedRoute] = useState("Dundalk -> Dublin (85 km)");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookedOrder, setBookedOrder] = useState(null);

  async function loadUserAndProfile() {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      setCheckingAuth(false);
      return;
    }
    setUser(authData.user);

    const { data: prof } = await supabase
      .from("users_profile")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    if (prof) {
      setProfile(prof);
      // Load any active order for this customer so they can watch the car live
      const { data: activeOrd } = await supabase
        .from("orders")
        .select("*")
        .eq("customer_name", prof.full_name)
        .in("status", ["pending", "accepted", "in_transit"])
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      if (activeOrd) setBookedOrder(activeOrd);
    }
    setCheckingAuth(false);
  }

  useEffect(() => {
    loadUserAndProfile();
  }, []);

  // Real-time listener so the Yellow & Red car moves live on customer's screen
  useEffect(() => {
    if (!bookedOrder?.id) return;
    const channel = supabase
      .channel(`track-order-${bookedOrder.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${bookedOrder.id}` },
        (payload) => setBookedOrder(payload.new)
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [bookedOrder?.id]);

  async function uploadDoc(file, folder) {
    const ext = file.name.split(".").pop();
    const path = `${folder}/${user.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("driver-docs").upload(path, file);
    if (error) throw error;
    return supabase.storage.from("driver-docs").getPublicUrl(path).data.publicUrl;
  }

  async function handleCustomerRegister(e) {
    e.preventDefault();
    if (!avatarFile || !idFile) {
      alert("Please upload both a Profile Picture and a Photo ID / Driving Licence.");
      return;
    }
    setSubmittingProfile(true);
    try {
      const avatarUrl = await uploadDoc(avatarFile, "customers-avatar");
      const idUrl = await uploadDoc(idFile, "customers-id");

      const { data, error } = await supabase
        .from("users_profile")
        .upsert({
          id: user.id,
          email_or_phone: user.email || user.phone,
          full_name: fullName,
          role: "customer",
          avatar_url: avatarUrl,
          licence_url: idUrl,
          home_address: homeAddress,
          vehicle_type: phone,
          approval_status: "pending",
        })
        .select()
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (err) {
      alert("Registration error: " + err.message);
    }
    setSubmittingProfile(false);
  }

  const route = ROUTES[selectedRoute];
  const priceEur = (20 + route.km * 1.15).toFixed(2);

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
      .insert([
        {
          customer_name: profile.full_name,
          customer_phone: profile.vehicle_type || profile.email_or_phone,
          pickup_city: route.pickup,
          dropoff_city: route.dropoff,
          distance_km: route.km,
          price_eur: Number(priceEur),
          package_details: notes,
          status: "pending",
        },
      ])
      .select()
      .single();

    setLoading(false);
    if (error) {
      alert("Booking error: " + error.message);
    } else {
      setBookedOrder(data);
    }
  }

  const cardStyle = { backgroundColor: "#141414", borderRadius: "12px", padding: "20px", border: "1px solid #262626" };
  const inputStyle = {
    width: "100%",
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #404040",
    backgroundColor: "#0a0a0a",
    color: "#ffffff",
    fontSize: "15px",
    marginTop: "6px",
    marginBottom: "14px",
    boxSizing: "border-box",
  };

  if (checkingAuth) return <p style={{ color: "#a3a3a3" }}>Checking account status...</p>;

  if (!user) {
    return (
      <div style={{ ...cardStyle, textAlign: "center" }}>
        <h1 style={{ fontSize: "22px", margin: "0 0 8px 0", color: "#ffffff" }}>
          Same-Day <span style={{ color: "#f97316" }}>Intercity Courier</span>
        </h1>
        <p style={{ color: "#a3a3a3", fontSize: "14px", marginBottom: "18px" }}>
          Sign in with your email or phone verification code to register and book a same-day delivery.
        </p>
        <a href="/login" style={{ display: "inline-block", padding: "12px 24px", backgroundColor: "#f97316", color: "#000", borderRadius: "8px", fontWeight: "800", textDecoration: "none" }}>
          Sign In / Create Account
        </a>
      </div>
    );
  }

  if (!profile) {
    return (
      <div>
        <h1 style={{ fontSize: "22px", margin: "0 0 6px 0", color: "#ffffff" }}>
          Customer <span style={{ color: "#f97316" }}>Verification</span>
        </h1>
        <p style={{ color: "#a3a3a3", fontSize: "14px", marginBottom: "16px" }}>
          Complete your details and ID below. Want to deliver parcels instead?{" "}
          <a href="/driver" style={{ color: "#f97316", fontWeight: "700" }}>Apply as a Driver here →</a>
        </p>
        <form onSubmit={handleCustomerRegister} style={cardStyle}>
          <label style={{ fontSize: "13px", fontWeight: "600", color: "#d4d4d4" }}>Full Name / Business Name</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Liam Murphy" style={inputStyle} />

          <label style={{ fontSize: "13px", fontWeight: "600", color: "#d4d4d4" }}>Contact Mobile Number</label>
          <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 087 123 4567" style={inputStyle} />

          <label style={{ fontSize: "13px", fontWeight: "600", color: "#d4d4d4" }}>Home / Business Address & Eircode</label>
          <input required value={homeAddress} onChange={(e) => setHomeAddress(e.target.value)} placeholder="Street, Town, County, Eircode" style={inputStyle} />

          <label style={{ fontSize: "13px", fontWeight: "600", color: "#f97316" }}>1. Profile Picture</label>
          <input required type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files[0])} style={inputStyle} />

          <label style={{ fontSize: "13px", fontWeight: "600", color: "#f97316" }}>2. Photo ID / Driving Licence</label>
          <input required type="file" accept="image/*" onChange={(e) => setIdFile(e.target.files[0])} style={inputStyle} />

          <button disabled={submittingProfile} type="submit" style={{ width: "100%", padding: "14px", backgroundColor: "#f97316", color: "#000", border: "none", borderRadius: "8px", fontWeight: "800" }}>
            {submittingProfile ? "Uploading Documents..." : "Request Admin Approval"}
          </button>
        </form>
      </div>
    );
  }

  if (profile.approval_status !== "approved") {
    return (
      <div style={{ ...cardStyle, textAlign: "center" }}>
        <h2 style={{ margin: "0 0 8px 0", color: "#ffffff" }}>
          Account Status: <span style={{ color: "#f97316", textTransform: "uppercase" }}>{profile.approval_status}</span>
        </h2>
        <p style={{ color: "#a3a3a3", fontSize: "14px" }}>
          Your details, address, and ID document have been sent to Admin for verification.
        </p>
        <button onClick={loadUserAndProfile} style={{ marginTop: "14px", padding: "10px 18px", backgroundColor: "#262626", color: "#fff", border: "1px solid #f97316", borderRadius: "8px", fontWeight: "700" }}>
          Check Approval Status
        </button>
      </div>
    );
  }

  // LIVE TRACKING SCREEN WITH YELLOW & RED CAR ON MAP
  if (bookedOrder) {
    return (
      <div style={cardStyle}>
        <div style={{ backgroundColor: "rgba(249, 115, 22, 0.15)", border: "1px solid #f97316", color: "#fb923c", padding: "10px 14px", borderRadius: "8px", fontWeight: "700", marginBottom: "14px" }}>
          {bookedOrder.status === "pending" && "⏳ Waiting for Driver to Accept..."}
          {bookedOrder.status === "accepted" && `🚗 Driver ${bookedOrder.driver_name} is on the way to pickup!`}
          {bookedOrder.status === "in_transit" && `📦 Parcel picked up! ${bookedOrder.driver_name} is heading to ${bookedOrder.dropoff_city}!`}
          {bookedOrder.status === "delivered" && "✅ Delivered!"}
        </div>

        <h2 style={{ margin: "0 0 8px 0", color: "#ffffff" }}>Order #{bookedOrder.id.slice(0, 6).toUpperCase()}</h2>
        <p style={{ color: "#d4d4d4", margin: "4px 0", fontSize: "14px" }}>
          <strong>Route:</strong> {bookedOrder.pickup_city} → {bookedOrder.dropoff_city} (<span style={{ color: "#f97316" }}>€{bookedOrder.price_eur}</span>)
        </p>

        {/* LIVE MAP SHOWING THE YELLOW & RED CAR MOVING */}
        <LiveDeliveryMap
          driverLat={bookedOrder.driver_lat}
          driverLng={bookedOrder.driver_lng}
          pickupCity={bookedOrder.pickup_city}
          dropoffCity={bookedOrder.dropoff_city}
          status={bookedOrder.status}
        />

        <button onClick={() => setBookedOrder(null)} style={{ marginTop: "10px", width: "100%", padding: "12px", backgroundColor: "#262626", color: "#fff", border: "1px solid #f97316", borderRadius: "8px", fontWeight: "700" }}>
          + Book Another Delivery
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: "22px", margin: "0 0 6px 0", color: "#ffffff" }}>
        Book <span style={{ color: "#f97316" }}>Same-Day Delivery</span>
      </h1>
      <p style={{ color: "#a3a3a3", fontSize: "14px", margin: "0 0 18px 0" }}>
        Welcome back, <strong>{profile.full_name}</strong> ✓
      </p>

      <form onSubmit={handleBook} style={cardStyle}>
        <label style={{ fontSize: "13px", fontWeight: "600", color: "#d4d4d4" }}>Select Route Corridor</label>
        <select value={selectedRoute} onChange={(e) => setSelectedRoute(e.target.value)} style={inputStyle}>
          {Object.keys(ROUTES).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <div style={{ backgroundColor: "#0a0a0a", border: "1px solid #262626", padding: "14px", borderRadius: "8px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#a3a3a3" }}>Guaranteed Same-Day Price</div>
            <div style={{ fontSize: "26px", fontWeight: "800", color: "#f97316" }}>€{priceEur}</div>
          </div>
          <span style={{ fontSize: "12px", fontWeight: "700", padding: "5px 9px", borderRadius: "6px", backgroundColor: isEligible ? "rgba(249, 115, 22, 0.15)" : "#450a0a", color: isEligible ? "#fb923c" : "#fca5a5", border: isEligible ? "1px solid #f97316" : "1px solid #991b1b" }}>
            {isEligible ? `Est. Arrival ${arrival.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Past 8 PM Cutoff"}
          </span>
        </div>

        <label style={{ fontSize: "13px", fontWeight: "600", color: "#d4d4d4" }}>Pickup Address & Parcel Details</label>
        <textarea required rows={3} placeholder="Full pickup Eircode, dropoff Eircode, and item size..." value={notes} onChange={(e) => setNotes(e.target.value)} style={inputStyle} />

        <button disabled={loading || !isEligible} type="submit" style={{ width: "100%", padding: "14px", backgroundColor: isEligible ? "#f97316" : "#262626", color: isEligible ? "#000" : "#737373", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "800" }}>
          {loading ? "Dispatching..." : isEligible ? "Confirm Same-Day Booking" : "Same-Day Window Closed"}
        </button>
      </form>
    </div>
  );
}
