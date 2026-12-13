export const handler = async () => {
  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      success: true,
      system: "Ocean Voyage Demo",
      message: "Backend is operational"
    })
  };
};
