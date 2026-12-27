export const metadata = {
  title: "SwiftHaul Ireland | Same-Day Long-Distance Courier",
  description: "Guaranteed same-day intercity courier dispatch across Ireland",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", backgroundColor: "#f8fafc", color: "#0f172a" }}>
        <header style={{ backgroundColor: "#0f172a", color: "#ffffff", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <a href="/" style={{ color: "#ffffff", textDecoration: "none", fontWeight: "700", fontSize: "18px", letterSpacing: "-0.5px" }}>
            SwiftHaul<span style={{ color: "#38bdf8" }}>.ie</span>
          </a>
          <nav style={{ display: "flex", gap: "14px", fontSize: "13px" }}>
            <a href="/" style={{ color: "#e2e8f0", textDecoration: "none" }}>Book</a>
            <a href="/driver" style={{ color: "#38bdf8", textDecoration: "none", fontWeight: "600" }}>Driver App</a>
            <a href="/admin" style={{ color: "#fbbf24", textDecoration: "none", fontWeight: "600" }}>Admin</a>
          </nav>
        </header>
        <div style={{ maxWidth: "540px", margin: "0 auto", padding: "20px 16px" }}>
          {children}
        </div>
      </body>
    </html>
  );
}
