import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Menu,
  Globe,
  ChevronDown,
  Search,
  MoreHorizontal,
  Ship,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
} from "lucide-react";


// Public classroom example. No real passenger records are accessible.
const PUBLIC_EXAMPLE = {
  reservation_no: "DEMO-001",
  last_name: "SAMPLE",
  status: "confirmed",
  guests: [
    { full_name: "DEMO SAMPLE GUEST 1", demo_ic_reference: "SIM-IC-000000000000001", demo_passport_reference: "SIM-PP-000000000000001", demo_phone_reference: "N/A" },
    { full_name: "DEMO SAMPLE GUEST 2", demo_ic_reference: "SIM-IC-000000000000002", demo_passport_reference: "N/A", demo_phone_reference: "SIM-TEL-000000000000002" },
  ],
};

function normalizeDemoRef(input) {
  const suffix = String(input || "").trim().toUpperCase().replace(/^DEMO-?/, "");
  return /^[A-Z0-9-]{1,24}$/.test(suffix) ? "DEMO-" + suffix : "";
}

function practiceValue(value, prefix) {
  return typeof value === "string" && new RegExp("^" + prefix + "[0-9]{1,15}$").test(value) ? value : "N/A";
}

function toPreviewBooking(record) {
  return {
    reservation_no: record.reservation_no,
    last_name: record.last_name,
    status: ["pending", "confirmed", "checked_in"].includes(record.status) ? record.status : "pending",
    guests: (Array.isArray(record.guests) ? record.guests : []).slice(0, 20).map((g, index) => ({
      full_name: typeof g.demo_name === "string" && g.demo_name.startsWith("DEMO ") ? g.demo_name : "DEMO GUEST " + (index + 1),
      demo_ic_reference: practiceValue(g.demo_ic_reference, "SIM-IC-"),
      demo_passport_reference: practiceValue(g.demo_passport_reference, "SIM-PP-"),
      demo_phone_reference: practiceValue(g.demo_phone_reference, "SIM-TEL-"),
    })),
  };
}

async function getClassroomConfig() {
  const response = await fetch("/.netlify/functions/lookup-reservation", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok || !data.success || !data.url || !data.key) {
    throw new Error("Private preview is unavailable. Check the Netlify configuration.");
  }
  const url = new URL(data.url);
  if (url.protocol !== "https:" || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid classroom configuration.");
  }
  return { url: url.origin, key: data.key };
}

function authHeaders(session) {
  return {
    apikey: session.key,
    Authorization: "Bearer " + session.token,
    "Content-Type": "application/json",
  };
}

export default function App() {
  const [reservation, setReservation] = useState("");
  const [lastName, setLastName] = useState("");
  const [message, setMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(null);
  const [guestIndex, setGuestIndex] = useState(0);
  const [checkedIn, setCheckedIn] = useState(false);
  const [privateMode, setPrivateMode] = useState(false);
  const [previewSession, setPreviewSession] = useState(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);


  useEffect(() => {
    if (window.location.pathname === "/reservation-details") {
      window.history.replaceState(null, "", "/");
    }
    const onBack = () => {
      window.history.replaceState(null, "", "/");
      setBooking(null);
      setCheckedIn(false);
      setGuestIndex(0);
      setMenuOpen(false);
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  const guests = booking?.guests || [];
  const guest = guests[guestIndex];

  async function signInPreview(e) {
    e.preventDefault();
    if (authBusy || !privateMode) return;
    setAuthBusy(true);
    setLoginError("");
    let token = "";
    let config = null;
    try {
      config = await getClassroomConfig();
      const auth = await fetch(config.url + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: { apikey: config.key, "Content-Type": "application/json" },
        body: JSON.stringify({ email: adminEmail.trim(), password: adminPassword }),
        cache: "no-store",
      });
      const authData = await auth.json();
      if (!auth.ok || !authData.access_token) throw new Error("Unable to sign in as classroom administrator.");
      token = authData.access_token;
      const session = { ...config, token, expires: Date.now() + (Number(authData.expires_in) || 3600) * 1000 };
      const admin = await fetch(config.url + "/rest/v1/rpc/is_admin", {
        method: "POST",
        headers: authHeaders(session),
        body: "{}",
        cache: "no-store",
      });
      if (!admin.ok || (await admin.json()) !== true) throw new Error("Classroom administrator access required.");
      setPreviewSession(session);
    } catch (err) {
      setPreviewSession(null);
      setLoginError(err.message || "Unable to open the private preview.");
      if (config && token) {
        try {
          await fetch(config.url + "/auth/v1/logout?scope=local", {
            method: "POST", headers: authHeaders({ ...config, token }),
          });
        } catch { /* The unsuccessful session is never retained. */ }
      }
    } finally {
      setAdminPassword("");
      setAuthBusy(false);
    }
  }

  async function exitPreview() {
    const previous = previewSession;
    resetForm();
    setPrivateMode(false);
    setPreviewSession(null);
    setAdminEmail("");
    setAdminPassword("");
    setLoginError("");
    if (previous) {
      try {
        await fetch(previous.url + "/auth/v1/logout?scope=local", {
          method: "POST", headers: authHeaders(previous),
        });
      } catch { /* Local access was already cleared. */ }
    }
  }

  function openPreview() {
    resetForm();
    setPrivateMode(true);
    setLoginError("");
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setMessage("");
    setBooking(null);
    setGuestIndex(0);
    setCheckedIn(false);
    setShowModal(false);

    try {
      const reference = normalizeDemoRef(reservation);
      const surname = lastName.trim().toUpperCase();
      let found = null;

      if (!privateMode) {
  if (
    reference === PUBLIC_EXAMPLE.reservation_no &&
    surname === PUBLIC_EXAMPLE.last_name
  ) {
    found = PUBLIC_EXAMPLE;
  } else {
    const response = await fetch(
      "/.netlify/functions/lookup-reservation",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          reservation_no: reference,
          last_name: surname
        })
      }
    );

    const data = await response.json();

    if (
      response.ok &&
      data.success &&
      data.demo &&
      Number.isInteger(data.guest_count) &&
      data.guest_count >= 1 &&
      data.guest_count <= 20
    ) {
      found = {
        reservation_no: reference,
        last_name: "CLASSROOM SAMPLE",
        status: "confirmed",
        guests: Array.from(
          { length: data.guest_count },
          (_, index) => ({
            full_name: `DEMO GUEST ${index + 1}`,
            demo_ic_reference: `SIM-IC-GUEST-${index + 1}`,
demo_passport_reference: `SIM-PP-GUEST-${index + 1}`,
demo_phone_reference: `SIM-TEL-GUEST-${index + 1}`
          })
        )
      };
    }
  }
} else {
        if (!previewSession || Date.now() >= previewSession.expires) {
          setPreviewSession(null);
          throw new Error("Your classroom session expired. Please sign in again.");
        }

        if (reference && surname && surname.length <= 30) {
          // Read only. Database grants and administrator RLS are still enforced by Supabase.
          const query = new URLSearchParams({
            select: "reservation_no,last_name,status,guests",
            reservation_no: "eq." + reference,
            last_name: "eq." + surname,
            limit: "1",
          });
          const response = await fetch(previewSession.url + "/rest/v1/classroom_reservations?" + query, {
            headers: authHeaders(previewSession),
            cache: "no-store",
          });
          if (response.status === 401 || response.status === 403) {
            setPreviewSession(null);
            throw new Error("Please sign in again to access the classroom preview.");
          }
          if (!response.ok) throw new Error("Unable to read the classroom dataset.");
          const records = await response.json();
          if (Array.isArray(records) && records.length === 1) found = toPreviewBooking(records[0]);
        }
      }

      if (!found) {
        setMessage("No demo reservation found.");
        setShowModal(true);
        return;
      }
      setBooking(found);
      window.history.pushState(null, "", "/reservation-details");
      window.scrollTo(0, 0);
    } catch (error) {
      setMessage(error.message || "Connection failed. Please try again.");
      setShowModal(true);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    if (window.location.pathname !== "/") {
      window.history.replaceState(null, "", "/");
    }
    window.scrollTo(0, 0);
    setReservation("");
    setLastName("");
    setMessage("");
    setBooking(null);
    setGuestIndex(0);
    setCheckedIn(false);
    setMenuOpen(false);
    setShowModal(false);
  }

  function handleCheckIn() {
    setCheckedIn(true);
  }

  function getStatus() {
    if (checkedIn) return "Demo Checked In";

    switch (booking?.status) {
      case "confirmed":
        return "Demo Confirmed";
      case "checked_in":
        return "Demo Checked In";
      default:
        return "Demo Pending";
    }
  }

  const panelStyle = {
    background: "#ffffff",
    color: "#17324d",
    padding: "24px",
    borderRadius: "12px",
    width: "100%",
    boxSizing: "border-box",
    boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
  };

  const fieldStyle = {
    padding: "12px 0",
    borderBottom: "1px solid #e5e7eb",
    overflowWrap: "anywhere",
  };

  return (
    <div className="app">
      <header className="header">
        <div className="top-bar">
          <button
            className="back-button"
            aria-label="Reset form"
            onClick={resetForm}
            disabled={loading}
          >
            <ArrowLeft size={24} />
          </button>

          <div
            className="brand-logo"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "#ffffff",
              fontSize: "16px",
              fontWeight: "700",
              letterSpacing: "1px",
            }}
          >
            <Ship size={25} />
            OCEAN VOYAGE DEMO
          </div>
        </div>

        <div className="navigation-bar">
          <div className="navigation-left">
            <button
              className="menu-button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Menu size={24} />
            </button>

            <span className="navigation-title">
              {booking
                ? "Reservation Details"
                : "Search Booking"}
            </span>
          </div>

          <div className="language-button">
            <Globe size={16} />
            <span>English</span>
            <ChevronDown size={14} />
          </div>

          <button
            className="mobile-more"
            aria-label="More information"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <MoreHorizontal size={24} />
          </button>
        </div>

        {menuOpen && (
          <div
            className="drawer-overlay"
            onClick={() => setMenuOpen(false)}
          >
            <aside
              className="side-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="drawer-item"
                onClick={resetForm}
                disabled={loading}
              >
                <Search size={18} />
                Find Reservation
              </button>

              <div className="drawer-version">
                Ocean Voyage Demo · V1.0.0
              </div>
            </aside>
          </div>
        )}
      </header>

      <style>{`
        .ov-detail-page { background: #f4f7fb; flex: 1; padding: 32px 16px; box-sizing: border-box; }
        .ov-detail-panel { max-width: 960px; margin: 0 auto; text-align: left; }
        .ov-detail-panel h2, .ov-detail-panel small, .ov-detail-panel strong { color: #17324d !important; }
        .ov-detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; }
        @media (max-width: 600px) { .ov-detail-grid { grid-template-columns: 1fr; } .ov-detail-page { padding: 16px 10px; } }
      `}</style>
      
      {!booking ? (
      <main
        className="main-content"
        style={{ background: "#edf3f8" }}
      >
        <section className="booking-section">
          <div className="booking-container">
            <div
              className="booking-heading"
              style={{ color: "#ffffff" }}
            >
              <h1 style={{ color: "#ffffff" }}>
                OCEAN VOYAGE
              </h1>
              <h2 style={{ color: "#ffffff" }}>
                DEMO WEB CHECK-IN
              </h2>
            </div>

            {privateMode && !previewSession ? (
              <form className="booking-form" onSubmit={signInPreview}>
                <p style={{ color: "#ffffff", fontWeight: 600, margin: "0 0 8px" }}>
                  ZΞRITH Classroom Administrator Sign-in
                </p>
                <input type="email" className="booking-input" placeholder="Administrator email"
                  aria-label="Classroom administrator email" value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)} autoComplete="username"
                  disabled={authBusy} required />
                <input type="password" className="booking-input" placeholder="Administrator password"
                  aria-label="Classroom administrator password" value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)} autoComplete="current-password"
                  disabled={authBusy} required />
                <p style={{ color: "#ffffff", fontSize: "13px" }}>
                  Only the existing classroom administrator account can open private practice records.
                  This is not a cruise passenger login.
                </p>
                {loginError && <p role="alert" style={{ color: "#ffffff", background: "#8b2635", padding: "8px", borderRadius: "5px" }}>{loginError}</p>}
                <button type="submit" className="search-button" disabled={authBusy}>
                  {authBusy ? "Signing in..." : "Open Private Preview"}
                </button>
              </form>
            ) : (
              <form
                className="booking-form"
                onSubmit={handleSearch}
              >
                <input
                  type="text"
                  className="booking-input"
                  placeholder="Demo Reservation No."
                  aria-label="Demo reservation number"
                  value={reservation}
                  onChange={(e) =>
                    setReservation(e.target.value)
                  }
                  autoComplete="off"
                  disabled={loading}
                  required
                />

                <input
                  type="text"
                  className="booking-input"
                  placeholder="Sample Last Name"
                  aria-label="Sample last name"
                  value={lastName}
                  onChange={(e) =>
                    setLastName(e.target.value)
                  }
                  autoComplete="off"
                  disabled={loading}
                  required
                />

                <p
                  className="booking-description"
                  style={{ color: "#ffffff" }}
                >
                  Independent demonstration only.
                  Use fictional reservation details.
                  This is not a real cruise check-in service.
                </p>

                

                <button
                  type="submit"
                  className="search-button"
                  disabled={loading}
                >
                  <Search size={22} />
                  <span>
                    {loading
                      ? "Searching..."
                      : "Find Reservation"}
                  </span>
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
      ) : (
        <main className="ov-detail-page">
              <div className="ov-detail-panel" style={panelStyle}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "20px",
                  }}
                >
                  <CheckCircle size={24} color="#16a34a" />
                  <h2 style={{ margin: 0 }}>
                    Demo Reservation Found
                  </h2>
                </div>

                <div style={{
                  background: "#e0f5f4", borderLeft: "5px solid #199e97",
                  color: "#17324d", padding: "12px", marginBottom: "16px",
                  borderRadius: "6px", fontWeight: 700,
                }}>
                  CLASSROOM SIMULATION — NO BOARDING AUTHORIZATION
                </div>

                <div className="ov-detail-grid">
                <div style={fieldStyle}>
                  <small>Reservation Number</small>
                  <div>
                    <strong>
                      {booking.reservation_no}
                    </strong>
                  </div>
                </div>

                <div style={fieldStyle}>
                  <small>Simulated Status</small>
                  <div
                    style={{
                      color: checkedIn
                        ? "#16a34a"
                        : "#17324d",
                      fontWeight: "600",
                    }}
                  >
                    {getStatus()}
                  </div>
                </div>

                <div style={fieldStyle}>
                  <small>Demo Last Name</small>
                  <div><strong>{booking.last_name}</strong></div>
                </div>

                <div style={fieldStyle}>
                  <small>Total Guests</small>
                  <div>
                    <strong>{guests.length}</strong>
                  </div>
                </div>

                </div>
                {guest && (
                  <>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: "24px",
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Previous guest"
                        disabled={guestIndex === 0}
                        onClick={() =>
                          setGuestIndex(guestIndex - 1)
                        }
                      >
                        <ChevronLeft size={22} />
                      </button>

                      <strong>
                        Guest {guestIndex + 1} of{" "}
                        {guests.length}
                      </strong>

                      <button
                        type="button"
                        aria-label="Next guest"
                        disabled={
                          guestIndex >= guests.length - 1
                        }
                        onClick={() =>
                          setGuestIndex(guestIndex + 1)
                        }
                      >
                        <ChevronRight size={22} />
                      </button>
                    </div>

                    <div className="ov-detail-grid">
                    <div style={fieldStyle}>
                      <small>Fictional Guest Name</small>
                      <div>
                        <strong>{guest.full_name}</strong>
                      </div>
                    </div>

                    <div style={fieldStyle}>
                      <small>Demo IC Reference</small>
                      <div>{guest.demo_ic_reference}</div>
                    </div>

                    <div style={fieldStyle}>
                      <small>Demo Passport Reference</small>
                      <div>{guest.demo_passport_reference}</div>
                    </div>

                    <div style={fieldStyle}>
                      <small>Demo Phone Reference</small>
                      <div>{guest.demo_phone_reference}</div>
                    </div>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  className="search-button"
                  style={{ marginTop: "24px", width: "100%" }}
                  onClick={handleCheckIn}
                  disabled={
                    checkedIn ||
                    booking.status !== "confirmed" ||
                    guests.length === 0
                  }
                >
                  <CheckCircle size={20} />
                  {checkedIn
                    ? "Demo Check-in Completed"
                    : "Demo Check-in Now"}
                </button>

                <p
                  style={{
                    fontSize: "12px",
                    color: "#64748b",
                    marginTop: "12px",
                  }}
                >
                  This is a student website-development project. All details are fictional.
                  No real booking, ticket or boarding authorization is issued.
                </p>

                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    marginTop: "16px",
                    width: "100%",
                    padding: "12px",
                    background: "#edf3f8",
                    border: "none",
                    borderRadius: "6px",
                    color: "#17324d",
                    cursor: "pointer",
                  }}
                >
                  Back to Search
                </button>
              </div>
        </main>
      )}

      <footer className="footer">
  <div style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px"
  }}>
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: "16px"
    }}>
      <span>Contact Us</span>
      <span>|</span>
      <span>Privacy Policy</span>
    </div>
    <small>Ocean Voyage · Educational Demo · Student Project</small>
  </div>
</footer>

      {showModal && (
        <div
          className="reservation-modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <div
            className="reservation-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Demo reservation information"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="reservation-modal-header">
              <h2>Reservation Info</h2>

              <button
                className="reservation-modal-x"
                aria-label="Close"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <div className="reservation-modal-body">
              {message || "No demo reservation found."}
            </div>

            <div className="reservation-modal-footer">
              <button
                className="reservation-modal-close"
                onClick={() => setShowModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
