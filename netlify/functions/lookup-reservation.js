export const handler = async (event) => {
  const respond = (statusCode, data) => ({
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== "POST") {
    return respond(405, {
      success: false,
      message: "Method not allowed"
    });
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const reservationNo = String(
      body.reservation_no || ""
    ).trim().toUpperCase();

    const lastName = String(
      body.last_name || ""
    ).trim().toUpperCase();

    if (!reservationNo || !lastName) {
      return respond(400, {
        success: false,
        message: "Please complete all fields."
      });
    }

    // Only allow the synthetic demo reservation.
    if (
      reservationNo !== "DEMO001" ||
      lastName !== "TEST"
    ) {
      return respond(404, {
        success: false,
        message: "No reservation found."
      });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) {
      return respond(500, {
        success: false,
        message: "Server configuration error."
      });
    }

    const response = await fetch(
      `${url.replace(/\/$/, "")}/rest/v1/rpc/lookup_demo_reservation`,
      {
        method: "POST",
        headers: {
          apikey: key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_reservation_no: reservationNo,
          p_last_name: lastName
        })
      }
    );

    if (!response.ok) {
      return respond(502, {
        success: false,
        message: "Reservation lookup failed."
      });
    }

    const data = await response.json();

    if (!data) {
      return respond(404, {
        success: false,
        message: "No reservation found."
      });
    }

    return respond(200, {
      success: true,
      demo: true,
      reservation: {
        reservation_no: "DEMO001",
        last_name: "TEST",
        status: "confirmed",
        guests: [
          {
            guest_number: 1,
            full_name: "Sample Guest",
            ic_number: "N/A",
            passport_number: "N/A",
            phone_number: "N/A"
          }
        ]
      }
    });

  } catch (error) {
    return respond(500, {
      success: false,
      message: "Internal server error."
    });
  }
};
