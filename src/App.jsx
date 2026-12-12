import React, { useState } from "react";
import {
  ArrowLeft,
  Menu,
  Globe,
  ChevronDown,
  Search,
  MoreHorizontal,
  Ship,
} from "lucide-react";

export default function App() {
  const [reservation, setReservation] = useState("");
  const [lastName, setLastName] = useState("");
  const [message, setMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  function handleSearch(e) {
    e.preventDefault();

    if (
      reservation.trim().toUpperCase() === "DEMO001" &&
      lastName.trim().toUpperCase() === "TEST"
    ) {
      setMessage("Sample reservation found successfully.");
    } else {
      setMessage("");
setShowModal(true);
    }
  }

  function resetForm() {
    setReservation("");
    setLastName("");
    setMessage("");
  }

  return (
    <div className="app">

      <header className="header">

        <div className="top-bar">
          <button
            className="back-button"
            aria-label="Reset form"
            onClick={resetForm}
          >
            <ArrowLeft size={24} />
          </button>

          <a
  className="brand-logo"
  href="https://stardreamcruises.com/en-my"
  style={{ textDecoration: "none" }}
>
  <img
    src="/logo.png"
    alt="Ocean Voyage"
    style={{
      width: "150px",
      maxHeight: "42px",
      objectFit: "contain",
      cursor: "pointer"
    }}
  />
</a>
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
              Search Booking
            </span>
          </div>

          <div className="language-button">
            <Globe size={16} />
            <span>English EU</span>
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
    <aside className="side-drawer">
      <button
        className="drawer-item"
        onClick={() => setMenuOpen(false)}
      >
        <span>⌕</span>
        Find Reservation
      </button>

      <div className="drawer-version">
        Ocean Voyage Demo
      </div>
    </aside>
  </div>
)}

      </header>

      <main className="main-content">

        <section className="booking-section">

          <div className="booking-container">

            <div className="booking-heading">
  <h1>OCEAN VOYAGE</h1>
  <h2>DEMO WEB CHECK-IN</h2>
</div>

            <form
              className="booking-form"
              onSubmit={handleSearch}
            >

              <input
                type="text"
                className="booking-input"
                placeholder="Demo Res#"
                aria-label="Demo reservation number"
                value={reservation}
                onChange={(e) =>
                  setReservation(e.target.value)
                }
                autoComplete="off"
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
                required
              />

              <p className="booking-description">
                Find your sample reservation using
                Reservation ID DEMO001 and Last Name TEST
                to try the check-in demonstration.
                Do not enter real passenger information.
              </p>

              <button
                type="submit"
                className="search-button"
              >
                <Search size={22} />
                <span>Find Reservation</span>
              </button>

              {message && (
                <div
                  className="booking-message"
                  role="status"
                >
                  {message}
                </div>
              )}

            </form>

          </div>

        </section>

      </main>

      <footer className="footer">
        <button
  onClick={() =>
    window.location.href = "https://stardreamcruises.com/en-my/contact-us"
  }
>
  Contact Us
</button>

<button
  onClick={() =>
    window.location.href = "https://stardreamcruises.com/en-my/privacy-policy"
  }
>
  Privacy Policy
</button>
      </footer>
{showModal && (
  <div className="reservation-modal-overlay"
    onClick={() => setShowModal(false)}
  >
    <div className="reservation-modal"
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
        No demo reservation found.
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
