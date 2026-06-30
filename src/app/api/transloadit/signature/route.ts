import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { params } = body;
    
    const secret = process.env.TRANSLOADIT_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "TRANSLOADIT_SECRET is not set" }, { status: 500 });
    }

    const paramsStr = typeof params === "string" ? params : JSON.stringify(params);
    const signature = crypto
      .createHmac("sha1", secret)
      .update(Buffer.from(paramsStr, "utf-8"))
      .digest("hex");

    return NextResponse.json({ signature });
  } catch (error: any) {
    console.error("Transloadit signature error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
