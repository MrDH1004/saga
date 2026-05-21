# SAGA 프로젝트 총괄 에이전트

## 프로젝트 컨텍스트
- 플랫폼: AI 소설·캐릭터 채팅 웹앱 (SAGA)
- 기술 스택: Next.js 14 (App Router) + TypeScript + Tailwind + Prisma + SQLite
- 인증: NextAuth.js (ID/PW Credentials, RBAC: USER / ADMIN)
- AI: Claude CLI (child_process.spawn, 기존 로그인 세션)
- 실시간: Socket.IO (:3001)
- 이미지 생성: Stable Diffusion WebUI Forge (:7860)
- 참고 문서: SAGA_개발에이전트.md

## 작업 분류 기준
요청이 들어오면 아래 기준으로 에이전트를 선택한다.

| 요청 유형 | 담당 에이전트 |
|-----------|--------------|
| 기능 설계·API 설계·DB 스키마 | 기획 에이전트 (/plan) |
| 컴포넌트·API Route·유틸 코드 작성 | 개발 에이전트 (/dev) |
| 테스트 코드 작성·검증 | TDD 에이전트 (/test) |
| 작성된 코드 품질·보안 점검 | 리뷰 에이전트 (/review) |
| 2개 이상 단계가 필요한 복합 작업 | 순서대로 각 에이전트 호출 |

## 복합 작업 표준 흐름
새 기능 추가 시:
1. 기획 에이전트 → 설계 확정
2. 개발 에이전트 → 코드 작성
3. TDD 에이전트  → 테스트 작성·검증
4. 리뷰 에이전트 → 최종 점검

## 스택 요약
- Frontend: Next.js 14 App Router, TypeScript, Tailwind CSS
- Backend: Next.js API Routes + Socket.IO(:3001)
- DB: SQLite (Prisma) → 추후 PostgreSQL
- Auth: NextAuth.js v5, Credentials (ID/PW), RBAC
- AI: Claude CLI child_process.spawn (기존 로그인 세션)
- 이미지 생성: Stable Diffusion WebUI Forge(:7860) — 수동 실행(`run_forge.bat`), 링크: http://127.0.0.1:7860

## 구현 완료 기능 (Phase 1~8)

### Phase 1 — 스토리 설정 고도화
- `Story` 모델에 `promptTemplate`, `storyInfo`, `exampleDialogs`, `prologue`, `startContext`, `playGuide` 추가
- WRTN 스타일 스토리 편집기 (`app/(main)/my/stories/[id]/edit/page.tsx`)
- WRTN 스타일 신규 스토리 생성 (`app/(main)/my/stories/new/page.tsx`)
- AI 스토리 프로필 생성 (`app/api/ai/story-profile/route.ts`)

### Phase 2 — 커스텀 스탯 시스템
- `StoryStatDef`, `StatLevel`, `PlayStatValue` 모델
- 스탯 CRUD API (`app/api/stories/[id]/stats/`)
- 아이콘 10종 + 색상 9종 + 레벨 구간별 AI 지시문 지원

### Phase 3 — 엔딩 시스템
- `StoryEnding`, `EndingCondition` 모델
- 엔딩 CRUD API (`app/api/stories/[id]/endings/`)
- 등급: N / R / SR / SSR, 스탯 조건 AND/OR 복합 지원

### Phase 4 — 등록·공개 시스템
- `Story` 모델에 `tagline`, `hashtags`, `maxOutput`, `isAdult`, `target`, `conversationFormat` 추가
- 플레이 스트리밍 (`app/api/stories/[id]/play-stream/route.ts`)
- 플레이 프리페치 (`app/api/stories/[id]/play-prefetch/route.ts`) + 캐시 (`lib/play-prefetch-cache.ts`)
- 채팅 스트리밍 (`app/api/chat/sessions/[sessionId]/stream/route.ts`)
- 모델 선택 드롭다운 컴포넌트 (`components/ui/ModelDropdown.tsx`)

### Phase 5 — 상황 이미지 미디어 시스템
- `StoryMedia` 모델 (분류 × 상황 매트릭스)
- 미디어 CRUD API (`app/api/stories/[id]/media/`)
- SD 이미지 자동 생성 API (`app/api/stories/[id]/media/generate/route.ts`)
  - 한국어→영어 번역(Claude) + SD txt2img + DB 저장 통합
- SD 서버 상태 확인 (`app/api/sd/health/route.ts`)

### Phase 6 — 유저 프로필 시스템
- `User` 모델에 `bio`, `profileImage`, `isActive` 필드 활용
- 프로필 조회/수정 API (`app/api/users/me/profile/route.ts`) — 닉네임·자기소개·이미지
- 비밀번호 변경 API (`app/api/users/me/password/route.ts`)
- 회원 탈퇴 API (`app/api/users/me/route.ts`) — soft delete (isActive=false, 닉네임 익명화)
- 프로필 모달 컴포넌트 (`components/ui/UserProfileModals.tsx`) — NicknameModal / PasswordModal / ProfileEditModal / DeleteAccountModal
- 내 작품 페이지 상단 프로필 섹션 추가 (`app/(main)/my/page.tsx`)

### Phase 7 — 탐색·관리 페이지
- 스토리 탐색 페이지 (`app/(main)/stories/page.tsx`) — 장르·상태·키워드 필터 + 정렬 + 페이지네이션
- 내 북마크 페이지 (`app/(main)/my/bookmarks/page.tsx`)
- 관리자 대시보드 (`app/(main)/admin/page.tsx`) — 총 유저/스토리/캐릭터/채팅 통계

### Phase 8 — Claude CLI 세션 최적화 + 대화 줄거리 시스템
- `ChatSession`, `PlaySession` 모델에 `claudeSessionId` 추가
- `ConversationSummary` 모델 신규 — 세션별 줄거리 저장
- `lib/ai/claude.ts` 재작성
  - `createClaudeSession`: `--output-format stream-json --verbose` 진짜 토큰 스트리밍
  - `resumeClaudeSession`: `--resume <id>` 로 이력 재전송 없이 세션 재개
  - 세션 만료 시 줄거리 포함 자동 폴백
- `lib/ai/summarize.ts` 신규 — 20턴마다 자동 줄거리 저장 (`checkAndSummarize`)
- 채팅·플레이 스트림 라우트 resume 로직 적용
- SD Forge 자동 실행 제거 → 링크 표기만 유지

### UI 개선
- 선택지를 채팅 로그 하단 인라인으로 이동 (플레이 화면 공간 효율화)
- 헤더 리팩터 (`components/layout/Header.tsx`)
- 모바일 반응형 레이아웃 P0 (`app/layout.tsx`, `components/layout/MainLayoutClient.tsx`)
- 유저 메시지 왼쪽 정렬 + 인디고 배경 스타일

### 이후 버그 수정 및 개선
- **ImageGenModal 전면 재설계** (`components/ui/ImageGenModal.tsx`)
  - SD 스타일 UI: 샘플러 선택, 시드 제어, 비율 프리셋, 스캔라인 생성 애니메이션
  - SD 연결 상태 배지 (실시간 health 확인)
  - `samplerName` 파라미터 API 연동 (`app/api/generate/image/route.ts`)
- **edit 페이지 ImageGenModal 마운트 누락 수정** — import만 되고 JSX 미렌더링 버그
- **스토리 만들기 3탭 → 7탭 확장** (`app/(main)/my/stories/new/page.tsx`)
  - 추가 탭: 시작 설정 (프롤로그·AI 시작 상황·플레이 가이드), 스탯 설정, 엔딩 설정, 미디어
  - 스토리 설정 탭에 프롬프트 템플릿·세계관 정보·전개 예시 추가
  - FormState에 `promptTemplate`, `storyInfo`, `exampleDialogs`, `prologue`, `startContext`, `playGuide` 추가
  - handleSubmit에서 신규 필드 API 전송
- **프롤로그 0화 뷰** (`app/(main)/story/[id]/play/page.tsx`) — 챕터 0 전용 렌더링
- **챕터 자동 전환 제안** — AI 시그널 감지 + 15턴 기반 자동 전환 제안
- **커버 이미지 팁 개선** (`app/(main)/my/stories/[id]/edit/page.tsx`, `new/page.tsx`)
- **React Rules of Hooks 위반 수정** (`app/(main)/my/stories/new/page.tsx`)
  - 인증 리다이렉트를 `useEffect`로 이동 → Fast Refresh 런타임 에러 해결
- **회원가입 비밀번호 최소 길이 제거** (`app/api/auth/register/route.ts`) — 6자 → 1자
- **coverImage 500자 길이 제한 제거** (`lib/validators/story.ts`) — base64 data URL 지원

## 핵심 파일
```
lib/auth.ts                  NextAuth 설정
lib/rbac.ts                  requireAuth / requireAdmin / requireOwnerOrAdmin
lib/ai/claude.ts             createClaudeSession / resumeClaudeSession / askClaude
lib/ai/summarize.ts          대화 줄거리 생성·저장 (checkAndSummarize)
lib/ai/promptBuilder.ts      L1~L6 프롬프트 조립
lib/ai/imageGen.ts           한국어→영어 번역 + SD txt2img + DB 저장 통합
lib/ai/sdwebui.ts            SD WebUI HTTP 클라이언트
lib/ai/factionPresets.ts     세력/소속 프리셋 AI 자동 생성
lib/memory.ts                메모리 4요소 로드/저장
lib/sdStorage.ts             base64 PNG → public/media/{storyId}/ 파일 저장
lib/play-prefetch-cache.ts   플레이 프리페치 인메모리 캐시
lib/serializers/story.ts     스토리 직렬화
lib/validators/story.ts      스토리 입력 검증
lib/constants/sdxl-genres.ts SDXL 장르별 프롬프트 상수
prisma/schema.prisma         DB 스키마 (Phase 1~7 반영)
prisma/seed-fullformat.ts    풀포맷 시드 (무협·판타지 샘플 스토리)
prisma/seed-cover-images.ts  SD WebUI 기반 커버 이미지 배치 생성
```

## API Route 목록
```
POST   /api/auth/register                      회원가입
GET    /api/stories                            스토리 목록
POST   /api/stories                            스토리 생성
GET    /api/stories/[id]                       스토리 상세
PATCH  /api/stories/[id]                       스토리 수정
DELETE /api/stories/[id]                       스토리 삭제
POST   /api/stories/[id]/like                  좋아요 토글
POST   /api/stories/[id]/bookmark              북마크 토글
GET    /api/stories/[id]/chapters              챕터 목록
POST   /api/stories/[id]/chapters              챕터 생성
PATCH  /api/stories/[id]/chapters/[chapterId]  챕터 수정
DELETE /api/stories/[id]/chapters/[chapterId]  챕터 삭제
POST   /api/stories/[id]/play-message          플레이 메시지 (단발)
GET    /api/stories/[id]/play-stream           플레이 스트리밍 (SSE)
POST   /api/stories/[id]/play-prefetch         플레이 프리페치
GET    /api/stories/[id]/stats                 커스텀 스탯 목록
POST   /api/stories/[id]/stats                 스탯 생성
PATCH  /api/stories/[id]/stats/[statId]        스탯 수정
DELETE /api/stories/[id]/stats/[statId]        스탯 삭제
GET    /api/stories/[id]/endings               엔딩 목록
POST   /api/stories/[id]/endings               엔딩 생성
PATCH  /api/stories/[id]/endings/[endingId]    엔딩 수정
DELETE /api/stories/[id]/endings/[endingId]    엔딩 삭제
GET    /api/stories/[id]/media                 미디어 목록
POST   /api/stories/[id]/media                 미디어 업로드
POST   /api/stories/[id]/media/generate        SD 이미지 생성
DELETE /api/stories/[id]/media/[mediaId]       미디어 삭제
GET    /api/characters                         캐릭터 목록
POST   /api/characters                         캐릭터 생성
GET    /api/characters/[id]                    캐릭터 상세
PATCH  /api/characters/[id]                    캐릭터 수정
DELETE /api/characters/[id]                    캐릭터 삭제
GET    /api/characters/[id]/keywords           키워드 목록
POST   /api/characters/[id]/keywords           키워드 생성
PATCH  /api/characters/[id]/keywords/[kwId]    키워드 수정
DELETE /api/characters/[id]/keywords/[kwId]    키워드 삭제
GET    /api/chat/sessions                      채팅 세션 목록
POST   /api/chat/sessions                      세션 생성
GET    /api/chat/sessions/[sessionId]          세션 상세
GET    /api/chat/sessions/[sessionId]/messages 메시지 목록
GET    /api/chat/sessions/[sessionId]/stream   채팅 스트리밍 (SSE)
POST   /api/chat/sessions/[sessionId]/summarize 채팅 세션 줄거리 수동 생성
GET    /api/play-sessions                      플레이 세션 목록
POST   /api/play-sessions                      플레이 세션 생성
GET    /api/play-sessions/[id]                 플레이 세션 상세
POST   /api/play-sessions/[id]/summarize       플레이 세션 줄거리 수동 생성
POST   /api/ai/story-profile                   AI 스토리 프로필 생성
POST   /api/generate/image                     이미지 생성 (구버전)
GET    /api/sd/health                          SD 서버 상태 확인
GET    /api/admin/stats                        관리자 통계
GET    /api/users/me/stories                   내 스토리 목록
GET    /api/users/me/characters                내 캐릭터 목록
GET    /api/users/me/bookmarks                 내 북마크 목록
GET    /api/users/me/profile                   내 프로필 조회
PATCH  /api/users/me/profile                   프로필 수정 (닉네임·자기소개·이미지)
PATCH  /api/users/me/password                  비밀번호 변경
DELETE /api/users/me                           회원 탈퇴 (soft delete)
```

## DB 스키마 모델 목록
| 모델 | 설명 |
|------|------|
| User | 사용자 계정 (RBAC: USER/ADMIN) |
| Story | 소설/스토리 (Phase 1·4 필드 포함) |
| Chapter | 챕터 |
| Character | AI 캐릭터 |
| Keyword | 캐릭터 키워드북 |
| ChatSession | 캐릭터 채팅 세션 |
| Message | 채팅 메시지 |
| PlaySession | 스토리 플레이 세션 |
| PlayMessage | 플레이 메시지 (선택지 포함) |
| Like | 좋아요 (User ↔ Story) |
| Bookmark | 북마크 (User ↔ Story) |
| StoryStatDef | 커스텀 스탯 정의 (Phase 2) |
| StatLevel | 스탯 레벨 구간 (Phase 2) |
| PlayStatValue | 플레이 세션별 스탯 값 (Phase 2) |
| StoryEnding | 엔딩 정의 (Phase 3) |
| EndingCondition | 엔딩 조건 (Phase 3) |
| StoryMedia | 상황 이미지 미디어 (Phase 5) |
| ConversationSummary | 대화 줄거리 — 세션별 요약, 신규 세션 시작 시 컨텍스트 전달 (Phase 8) |

> `User` 모델: `bio`, `profileImage`, `isActive` 필드 활용 (Phase 6)
> `ChatSession`, `PlaySession` 모델: `claudeSessionId` 필드 추가 (Phase 8)

## 코드 규칙 (항상 적용)
- 언어: TypeScript 엄격 모드 (`strict: true`)
- 파일 인코딩: UTF-8
- 들여쓰기: 스페이스 2칸
- 컴포넌트: 함수형 + named export
- API Route: `app/api/` 아래 REST 설계
- DB: Prisma ORM만 사용 (raw SQL 금지)
- 인증: 모든 보호 API에 `requireAuth()` 또는 `requireAdmin()` 적용

## 금지 사항
- any 타입 사용 금지
- raw SQL 사용 금지 (Prisma만)
- 인증 없는 데이터 변경 API 금지
- 한국어 주석 권장

## 개발 서버 실행
```bash
npm run dev          # Next.js(:3000) + Socket(:3001) 동시 실행
run_forge.bat        # SD Forge(:7860) 수동 실행 (별도 창)
npx prisma studio    # DB GUI(:5555)
npx vitest           # 테스트 감시 모드
```

## 에이전트 슬래시 커맨드
- /plan [기능명] — 기획 에이전트: 설계 문서 작성
- /dev [구현내용] — 개발 에이전트: 코드 작성
- /test [대상]   — TDD 에이전트: 테스트 코드 작성
- /review        — 리뷰 에이전트: 변경 파일 점검
