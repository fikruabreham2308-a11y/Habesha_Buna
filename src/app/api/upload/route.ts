import { guard, requireAdmin, ApiError } from "@/lib/api";

export async function POST(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "No file uploaded.");
    if (!file.type.startsWith("image/"))
      throw new ApiError(400, "Only image files are allowed.");
    if (file.size > 1_500_000)
      throw new ApiError(400, "Image must be smaller than 1.5 MB.");
    const buf = Buffer.from(await file.arrayBuffer());
    // Stored as a data URL in the database (portable object storage).
    return { url: `data:${file.type};base64,${buf.toString("base64")}` };
  });
}