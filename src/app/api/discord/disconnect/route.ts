import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST() {
  return NextResponse.json(
    { error: "Verification required. Disconnect Discord from Settings using the verification modal." },
    { status: 403, headers: NO_STORE }
  );
}
