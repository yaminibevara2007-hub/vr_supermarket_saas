import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { SupportTicket } from "@/models/SupportTicket";

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, email, subject, message } = body;

    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    await connectDB();

    const newTicket = await SupportTicket.create({
      name,
      email,
      subject,
      message,
    });

    return NextResponse.json(
      { message: "Your message has been sent successfully. Our support team will contact you soon.", ticket: newTicket },
      { status: 201 }
    );
  } catch (error) {
    console.error("Support form submission error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
