import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/users/me/profile — 내 프로필 조회
export async function GET() {
  let authUser;
  try {
    authUser = await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { id: true, nickname: true, bio: true, profileImage: true },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ user });
}

// PATCH /api/users/me/profile — 닉네임 / 자기소개 / 프로필 이미지 변경
export async function PATCH(req: NextRequest) {
  let authUser;
  try {
    authUser = await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const updates: { nickname?: string; bio?: string; profileImage?: string | null } = {};

  // 닉네임
  if (typeof body.nickname === "string") {
    const nickname = body.nickname.trim();
    if (!nickname || nickname.length < 2 || nickname.length > 20) {
      return NextResponse.json({ error: "닉네임은 2~20자 사이여야 합니다." }, { status: 400 });
    }
    const existing = await prisma.user.findFirst({
      where: { nickname, NOT: { id: authUser.id } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: "이미 사용 중인 닉네임입니다." }, { status: 409 });
    }
    updates.nickname = nickname;
  }

  // 자기소개
  if (typeof body.bio === "string") {
    updates.bio = body.bio.slice(0, 200);
  } else if (body.bio === null) {
    updates.bio = "";
  }

  // 프로필 이미지 (base64 data URL 또는 null)
  if (typeof body.profileImage === "string" || body.profileImage === null) {
    updates.profileImage = body.profileImage;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "변경할 내용이 없습니다." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: authUser.id },
    data: updates,
    select: { id: true, nickname: true, bio: true, profileImage: true },
  });

  return NextResponse.json({ user: updated });
}
