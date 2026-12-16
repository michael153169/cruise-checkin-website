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

    if (
      !/^DEMO[0-9]{1,12}$/.test(reservationNo) ||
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

    if (!data || data.is_demo !== true) {
      return respond(404, {
        success: false,
        message: "No reservation found."
      });
    }

    return respond(200, {
      success: true,
      demo: true,
      reservation: {
        reservation_no: data.reservation_no,
        last_name: "TEST",
        status: data.status,
        guests: (data.guests || []).map((guest) => ({
          guest_number: guest.guest_number,
          full_name: `DEMO GUEST ${guest.guest_number}`,
          ic_number: "N/A",
          passport_number: "N/A",
          phone_number: "N/A"
        }))
      }
    });

  } catch (error) {
    return respond(500, {
      success: false,
      message: "Internal server error."
    });
  }
};
