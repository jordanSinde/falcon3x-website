// Préchargement Playwright uniquement. Toutes les requêtes externes sont interceptées.
const fetchLocal = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(
    typeof input === "string" || input instanceof URL ? input : input.url,
  );
  if (url.hostname === "challenges.cloudflare.com") {
    const token = init.body.get("response");
    return Response.json({
      success: token === "test-pass",
      hostname: "127.0.0.1",
      action: "contact",
    });
  }
  if (url.hostname === "api.resend.com") {
    const email = JSON.parse(init.body);
    if (email.text.includes("Simuler un refus Resend")) {
      return Response.json(
        { name: "test_error", message: "Erreur simulée" },
        { status: 503 },
      );
    }
    return Response.json({ id: "test-message-id" });
  }
  if (url.hostname === "127.0.0.1") return fetchLocal(input, init);
  throw new Error(`Réseau externe bloqué pendant les tests (${url.hostname})`);
};
