export const handler = async (event) => {
  const respond = (statusCode, data) => ({
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(data),
  });

  if (event.httpMethod !== "GET") {
    return respond(405, {
      success: false,
      message: "Method not allowed."
    });
  }

  try {
    const url = new URL(process.env.SUPABASE_URL || "");
    const key = String(
      process.env.SUPABASE_PUBLISHABLE_KEY || ""
    ).trim();

    let isPublicKey = key.startsWith("sb_publishable_");

    if (!isPublicKey && key.split(".").length === 3) {
      try {
        const claims = JSON.parse(
          Buffer.from(key.split(".")[1], "base64url").toString("utf8")
        );
        isPublicKey = claims.role === "anon";
      } catch {
        isPublicKey = false;
      }
    }

    if (
      url.protocol !== "https:" ||
      !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !isPublicKey
    ) {
      return respond(503, {
        success: false,
        message: "Classroom preview is not configured."
      });
    }

    return respond(200, {
      success: true,
      url: url.origin,
      key
    });

  } catch {
    return respond(503, {
      success: false,
      message: "Classroom preview is not configured."
    });
  }
};
