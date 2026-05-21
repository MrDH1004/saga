"use client";

import { useState, useRef } from "react";
import Image from "next/image";

// ─── 닉네임 변경 모달 ───────────────────────────────────────

type NicknameModalProps = {
  currentNickname: string;
  onClose: () => void;
  onSuccess: (newNickname: string) => void;
};

export function NicknameModal({ currentNickname, onClose, onSuccess }: NicknameModalProps) {
  const [value, setValue] = useState(currentNickname);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/users/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: value }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "변경에 실패했습니다."); return; }
      onSuccess(data.user.nickname);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <h2 className="text-base font-semibold text-t1 mb-4">닉네임 변경</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-t2 mb-1.5">새 닉네임</label>
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={20}
            className="w-full px-3 py-2 rounded-lg bg-bg3 border border-bg3 focus:border-red/50 outline-none text-sm text-t1 transition-colors"
            autoFocus
          />
          <p className="text-xs text-t3 mt-1">2~20자</p>
        </div>
        {error && <p className="text-xs text-red">{error}</p>}
        <ModalActions
          onCancel={onClose}
          disabled={loading || value.trim() === currentNickname}
          loading={loading}
        />
      </form>
    </ModalBackdrop>
  );
}

// ─── 비밀번호 변경 모달 ─────────────────────────────────────

type PasswordModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export function PasswordModal({ onClose, onSuccess }: PasswordModalProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (next !== confirm) { setError("새 비밀번호가 일치하지 않습니다."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/users/me/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "변경에 실패했습니다."); return; }
      onSuccess();
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <h2 className="text-base font-semibold text-t1 mb-4">비밀번호 변경</h2>
      <form onSubmit={handleSubmit} className="space-y-3">
        <PwField label="현재 비밀번호" value={current} onChange={setCurrent} autoFocus />
        <PwField label="새 비밀번호" value={next} onChange={setNext} />
        <PwField label="새 비밀번호 확인" value={confirm} onChange={setConfirm} />
        {error && <p className="text-xs text-red">{error}</p>}
        <ModalActions
          onCancel={onClose}
          disabled={loading || !current || !next || !confirm}
          loading={loading}
        />
      </form>
    </ModalBackdrop>
  );
}

// ─── 프로필 편집 모달 (이미지 + 자기소개) ──────────────────

type ProfileEditModalProps = {
  currentBio: string;
  currentImage: string | null;
  onClose: () => void;
  onSuccess: (data: { bio: string; profileImage: string | null }) => void;
};

export function ProfileEditModal({ currentBio, currentImage, onClose, onSuccess }: ProfileEditModalProps) {
  const [bio, setBio] = useState(currentBio);
  const [previewImage, setPreviewImage] = useState<string | null>(currentImage);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("이미지 크기는 2MB 이하여야 합니다.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPreviewImage(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/users/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio, profileImage: previewImage }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "저장에 실패했습니다."); return; }
      onSuccess({ bio: data.user.bio ?? "", profileImage: data.user.profileImage ?? null });
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <h2 className="text-base font-semibold text-t1 mb-4">프로필 편집</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 프로필 이미지 */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative w-20 h-20 rounded-full overflow-hidden bg-bg3 border-2 border-bg3 hover:border-red/40 transition-colors group"
          >
            {previewImage ? (
              <Image src={previewImage} alt="프로필" fill className="object-cover" unoptimized />
            ) : (
              <span className="w-full h-full flex items-center justify-center text-2xl font-bold text-t3">?</span>
            )}
            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </span>
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-xs text-t2 hover:text-t1 transition-colors px-3 py-1 rounded-lg bg-bg3"
            >
              이미지 변경
            </button>
            {previewImage && (
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="text-xs text-t3 hover:text-red transition-colors px-3 py-1 rounded-lg bg-bg3"
              >
                제거
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* 자기소개 */}
        <div>
          <label className="block text-xs text-t2 mb-1.5">자기소개</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={200}
            rows={3}
            placeholder="간단히 자신을 소개해보세요"
            className="w-full px-3 py-2 rounded-lg bg-bg3 border border-bg3 focus:border-red/50 outline-none text-sm text-t1 transition-colors resize-none"
          />
          <p className="text-xs text-t3 mt-1 text-right">{bio.length}/200</p>
        </div>

        {error && <p className="text-xs text-red">{error}</p>}
        <ModalActions onCancel={onClose} disabled={loading} loading={loading} submitLabel="저장" />
      </form>
    </ModalBackdrop>
  );
}

// ─── 회원 탈퇴 모달 ─────────────────────────────────────────

type DeleteAccountModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export function DeleteAccountModal({ onClose, onSuccess }: DeleteAccountModalProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (confirm !== "탈퇴합니다") {
      setError("확인 문구를 정확히 입력해주세요.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/users/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "탈퇴에 실패했습니다."); return; }
      onSuccess();
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="flex items-center gap-2 mb-1">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red shrink-0">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <h2 className="text-base font-semibold text-t1">회원 탈퇴</h2>
      </div>
      <p className="text-xs text-t3 mb-4">
        탈퇴 후 계정 복구가 불가능합니다. 작성하신 스토리·캐릭터·채팅 기록은 유지되나 계정 접근이 차단됩니다.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <PwField label="현재 비밀번호" value={password} onChange={setPassword} autoFocus />
        <div>
          <label className="block text-xs text-t2 mb-1.5">
            확인을 위해 <span className="text-red font-medium">탈퇴합니다</span> 를 입력하세요
          </label>
          <input
            type="text"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="탈퇴합니다"
            className="w-full px-3 py-2 rounded-lg bg-bg3 border border-bg3 focus:border-red/50 outline-none text-sm text-t1 transition-colors"
          />
        </div>
        {error && <p className="text-xs text-red">{error}</p>}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-lg bg-bg3 text-sm text-t2 hover:text-t1 transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={loading || !password || confirm !== "탈퇴합니다"}
            className="flex-1 py-2 rounded-lg bg-red hover:bg-red/90 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {loading ? "처리 중…" : "탈퇴하기"}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

// ─── 공통 컴포넌트 ───────────────────────────────────────────

function ModalBackdrop({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-sm bg-bg2 border border-bg3 rounded-2xl p-6 shadow-2xl">
        {children}
      </div>
    </div>
  );
}

function ModalActions({
  onCancel,
  disabled,
  loading,
  submitLabel = "변경",
}: {
  onCancel: () => void;
  disabled: boolean;
  loading: boolean;
  submitLabel?: string;
}) {
  return (
    <div className="flex gap-2 pt-1">
      <button
        type="button"
        onClick={onCancel}
        className="flex-1 py-2 rounded-lg bg-bg3 text-sm text-t2 hover:text-t1 transition-colors"
      >
        취소
      </button>
      <button
        type="submit"
        disabled={disabled}
        className="flex-1 py-2 rounded-lg bg-red hover:bg-red/80 text-white text-sm font-medium transition-colors disabled:opacity-50"
      >
        {loading ? "처리 중…" : submitLabel}
      </button>
    </div>
  );
}

function PwField({
  label,
  value,
  onChange,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs text-t2 mb-1.5">{label}</label>
      <input
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        className="w-full px-3 py-2 rounded-lg bg-bg3 border border-bg3 focus:border-red/50 outline-none text-sm text-t1 transition-colors"
      />
    </div>
  );
}
