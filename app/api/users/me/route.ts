import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// DELETE /api/users/me — 회원 탈퇴 (soft delete)
export async function DELETE(req: NextRequest) {
  let authUser;
  try {
    authUser = await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { password } = body;

  if (typeof password !== "string" || !password) {
    return NextResponse.json({ error: "비밀번호를 입력해주세요." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { password: true },
  });
  if (!user) return NextResponse.json({ error: "사용자를 찾을 수 없습니다." }, { status: 404 });

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    return NextResponse.json({ error: "비밀번호가 일치하지 않습니다." }, { status: 400 });
  }

  // soft delete — isActive = false, 닉네임 익명화
  await prisma.user.update({
    where: { id: authUser.id },
    data: {
      isActive: false,
      nickname: `탈퇴회원_${authUser.id.slice(-6)}`,
    },
  });

  return NextResponse.json({ ok: true });
}
