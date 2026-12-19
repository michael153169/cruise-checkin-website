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

  async function handleSearch(e) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setBooking(null);
    setGuestIndex(0);
    setCheckedIn(false);

    try {
      const response = await fetch(
        "/.netlify/functions/lookup-reservation",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reservation_no: reservation.trim().toUpperCase(),
            last_name: lastName.trim().toUpperCase(),
          }),
        }
      );

      const data = await response.json();

      if (
        !response.ok ||
        !data.success ||
        !data.demo ||
        !data.reservation
      ) {
        setMessage("No demo reservation found.");
        setShowModal(true);
        return;
      }

      setBooking({
        reservation_no: data.reservation.reservation_no,
        last_name: data.reservation.last_name,
        status: data.reservation.status,
        guests: (
          data.reservation.guests ||
          data.guests ||
          []
        ).map((item, index) => ({
          full_name: `Sample Guest ${index + 1}`,
          guest_number: index + 1,
        })),
      });
      window.history.pushState(null, "", "/reservation-details");
      window.scrollTo(0, 0);

    } catch (error) {
      setMessage("Connection failed. Please try again.");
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
        return "Booking Confirmed";
      case "checked_in":
        return "Checked In";
      default:
        return "Pending";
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
                  <small>Booking Status</small>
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
                      <small>Full Name</small>
                      <div>
                        <strong>{guest.full_name}</strong>
                      </div>
                    </div>

                    <div style={fieldStyle}>
                      <small>IC Number</small>
                      <div>N/A — Demo</div>
                    </div>

                    <div style={fieldStyle}>
                      <small>Passport Number</small>
                      <div>N/A — Demo</div>
                    </div>

                    <div style={fieldStyle}>
                      <small>Phone Number</small>
                      <div>N/A — Demo</div>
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
                  Simulation only. No actual boarding
                  authorization is issued.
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
    <small>Ocean Voyage · Independent Demo</small>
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
