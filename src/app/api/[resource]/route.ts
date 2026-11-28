import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createResource, isResource, listResource, recordActivity } from "@/lib/resources";

type Context = { params: Promise<{ resource: string }> };

function failure(error: unknown) {
  const code = (error as { code?: string }).code;
  const message = error instanceof Error ? error.message : "The operation could not be completed.";
  const status = code === "23505" ? 409 : code === "23503" ? 400 : message === "Record not found." ? 404 : 400;
  return NextResponse.json({ error: code === "23505" ? "A record with these unique details already exists." : message }, { status });
}

export async function GET(request: Request, context: Context) {
  if (!await requireUser(request)) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { resource } = await context.params;
  if (!isResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  try {
    return NextResponse.json(await listResource(resource));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, context: Context) {
  if (!await requireUser(request)) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { resource } = await context.params;
  if (!isResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const row = await createResource(resource, body);
    const detail = String(body.name ?? body.title ?? body.label ?? body.invoiceNo ?? body.businessDate ?? "Record created");
    await recordActivity("created", resource, detail);
    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
