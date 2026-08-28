import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const phone = url.searchParams.get("phone") || "9876543210";
    const pin = url.searchParams.get("pin") || "1234";
    const name = url.searchParams.get("name") || "Demo Nurse";

    const mappedEmail = `${phone}@nurse.carepin.com`;
    const mappedPassword = `${pin}_CarePin`;

    // Neon Auth doesn't expose auth.api directly, so we just call the endpoint natively!
    const authUrl = process.env.NEON_AUTH_BASE_URL + "/sign-up/email";
    const authRes = await fetch(authUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000"
      },
      body: JSON.stringify({ email: mappedEmail, password: mappedPassword, name: name })
    });
    
    const data = await authRes.json();

    if (!authRes.ok) {
       return NextResponse.json({ success: false, error: data }, { status: authRes.status });
    }

    return NextResponse.json({ success: true, message: `Created nurse ${name} with phone ${phone} and PIN ${pin}`, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
