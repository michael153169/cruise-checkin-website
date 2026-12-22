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
    return respond(405, { success: false });
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const number = String(
      body.reservation_no || ""
    ).trim().toUpperCase();

    const name = String(
      body.last_name || ""
    ).trim().toUpperCase();

    if (
      !/^DEMO-[A-Z0-9-]{1,24}$/.test(number) ||
      !name ||
      name.length > 30
    ) {
      return respond(404, { success: false });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) {
      return respond(500, { success: false });
    }

    const response = await fetch(
      `${url.replace(/\/$/, "")}/rest/v1/rpc/lookup_public_classroom_sample`,
      {
        method: "POST",
        headers: {
          apikey: key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_reservation_no: number,
          p_last_name: name
        })
      }
    );

    if (!response.ok) {
      return respond(502, { success: false });
    }

    const count = await response.json();

    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 20
    ) {
      return respond(404, { success: false });
    }

    return respond(200, {
      success: true,
      demo: true,
      guest_count: count
    });

  } catch {
    return respond(500, { success: false });
  }
};
