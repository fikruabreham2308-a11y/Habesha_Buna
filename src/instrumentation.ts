export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { ensureDatabase } = await import("./db/ensure");
      await ensureDatabase();
    } catch (e) {
      console.error("Database bootstrap failed:", e);
    }
  }
}