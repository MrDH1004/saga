import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// PATCH /api/users/me/password — 비밀번호 변경
export async function PATCH(req: NextRequest) {
  let authUser;
  try {
    authUser = await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { currentPassword, newPassword } = body;

  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }
  if (newPassword.length < 1) {
    return NextResponse.json({ error: "새 비밀번호를 입력해주세요." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { password: true },
  });
  if (!user) {
    return NextResponse.json({ error: "사용자를 찾을 수 없습니다." }, { status: 404 });
  }

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) {
    return NextResponse.json({ error: "현재 비밀번호가 일치하지 않습니다." }, { status: 400 });
  }

  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: authUser.id },
    data: { password: hashed },
  });

  return NextResponse.json({ ok: true });
}
