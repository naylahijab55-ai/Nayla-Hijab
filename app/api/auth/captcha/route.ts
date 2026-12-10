import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const num1 = Math.floor(Math.random() * 9) + 1;
  const num2 = Math.floor(Math.random() * 9) + 1;
  const isPlus = Math.random() > 0.3;

  const question = isPlus ? `${num1} + ${num2}` : `${num1} × ${num2}`;
  const answer = isPlus ? num1 + num2 : num1 * num2;

  // Gunakan btoa (Web API universal) sebagai ganti Buffer
  const token = btoa(`${answer}:${Date.now()}`);

  return NextResponse.json({ question, token });
}
