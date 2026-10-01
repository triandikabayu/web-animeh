import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { name, email, passwordHash } = await request.json();

    if (!name || !email || !passwordHash) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }
    if (!passwordHash.startsWith("$2")) {
      return NextResponse.json({ error: "Invalid password hash" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
      },
    });

    return NextResponse.json({ success: true, userId: user.id });
  } catch (e) {
    console.error("register error", e);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
