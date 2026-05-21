# SAGA — AI 소설·캐릭터 채팅 플랫폼 개발 문서

> **개인 PC 베타 운용 기준** | 무료 스택 | 로컬 우선 설계  
> 최종 업데이트: 2026-05-21 (코드 분리 리팩터링 반영 — playParser, playPromptBuilder, UI 컴포넌트 분리 + 프롤로그 0화 뷰 도입)

---

## 1. 기술 스택

| 항목 | 선택 | 비고 |
|------|------|------|
| **프레임워크** | Next.js 14 (App Router) | SSR + API Routes |
| **언어** | TypeScript (strict) | |
| **스타일** | Tailwind CSS | CSS Variables 테마 |
| **상태관리** | SWR | 서버 상태 캐싱 |
| **ORM** | Prisma | SQLite (개발) |
| **인증** | NextAuth.js v5 | Credentials (ID/PW), RBAC |
| **AI** | Claude CLI | `child_process.spawn`, 기존 로그인 세션 |
| **실시간** | Socket.IO (:3001) | 캐릭터 채팅 스트리밍 |
| **이미지 생성** | Stable Diffusion WebUI Forge (:7860) | `npm run dev` 시 자동 실행 |

---

## 2. 전체 아키텍처

```
┌─────────────────────────────────────────────────────────┐
│                    개인 PC (로컬호스트)                    │
│                                                         │
│  ┌──────────────────────┐   ┌──────────────────────┐   │
│  │  Next.js :3000       │   │  Socket Server :3001  │   │
│  │  - 페이지 SSR         │   │  - 캐릭터 채팅 스트림  │   │
│  │  - API Routes        │   └──────────────────────┘   │
│  └──────────┬───────────┘                               │
│             │                                           │
│  ┌──────────▼────────────────────────────────────────┐  │
│  │              SQLite (prisma/saga.db)               │  │
│  └────────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────┐   ┌──────────────────────┐ │
│  │  Claude CLI (로컬 프로세스) │   │  SD WebUI Forge:7860 │ │
│  │  child_process.spawn()   │   │  - 한국어→영어 번역    │ │
│  └──────────────────────────┘   │  - txt2img 생성       │ │
│                                 └──────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## 3. 디렉토리 구조

```
saga/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx               # ID/PW 로그인
│   │   └── register/page.tsx            # 회원가입 (비밀번호 1자 이상)
│   ├── (main)/
│   │   ├── layout.tsx
│   │   ├── page.tsx                     # 홈 (스토리 목록)
│   │   ├── characters/[id]/page.tsx
│   │   ├── chat/[sessionId]/page.tsx    # 캐릭터 채팅 (SSE 스트리밍)
│   │   ├── stories/[id]/page.tsx
│   │   ├── story/[id]/play/page.tsx     # 스토리 플레이
│   │   └── my/
│   │       ├── page.tsx
│   │       ├── stories/new/page.tsx     # 스토리 생성 (7탭)
│   │       └── stories/[id]/edit/page.tsx  # 스토리 편집 (7탭)
│   ├── api/
│   │   ├── auth/register/route.ts       # 회원가입
│   │   ├── admin/stats/route.ts
│   │   ├── ai/story-profile/route.ts    # AI 프로필 자동 생성
│   │   ├── generate/image/route.ts      # SD 이미지 생성 (samplerName 지원)
│   │   ├── sd/health/route.ts           # SD 서버 상태 확인
│   │   ├── stories/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       ├── like/route.ts
│   │   │       ├── bookmark/route.ts
│   │   │       ├── chapters/route.ts
│   │   │       ├── chapters/[chapterId]/route.ts
│   │   │       ├── play-message/route.ts
│   │   │       ├── play-stream/route.ts     # SSE 스트리밍 플레이
│   │   │       ├── play-prefetch/route.ts   # 플레이 프리페치
│   │   │       ├── stats/route.ts           # 커스텀 스탯 CRUD
│   │   │       ├── stats/[statId]/route.ts
│   │   │       ├── endings/route.ts         # 엔딩 CRUD
│   │   │       ├── endings/[endingId]/route.ts
│   │   │       ├── media/route.ts           # 미디어 업로드/목록
│   │   │       ├── media/generate/route.ts  # SD 이미지 자동 생성
│   │   │       └── media/[mediaId]/route.ts
│   │   ├── characters/[id]/keywords/route.ts
│   │   ├── chat/sessions/[sessionId]/stream/route.ts  # SSE 채팅 스트리밍
│   │   ├── play-sessions/route.ts
│   │   ├── play-sessions/[id]/route.ts
│   │   └── users/me/
│   │       ├── bookmarks/route.ts
│   │       ├── stories/route.ts
│   │       └── characters/route.ts
│
├── components/
│   ├── layout/Header.tsx
│   ├── layout/Sidebar.tsx
│   ├── layout/MainLayoutClient.tsx
│   ├── ui/
│   │   ├── ImageGenModal.tsx       # SD 스타일 이미지 생성 모달 (SliderField·SdStatusBadge·GeneratingAnimation 분리 후 280줄)
│   │   ├── SliderField.tsx         # Steps·CFG Scale 등 범용 슬라이더 필드 컴포넌트
│   │   ├── SdStatusBadge.tsx       # SD 서버 연결 상태 배지 (실시간 health 확인)
│   │   ├── GeneratingAnimation.tsx # 스캔라인 생성 애니메이션 (animate-scanline 클래스)
│   │   ├── ModelDropdown.tsx       # Claude 모델 선택 드롭다운
│   │   ├── StoryCard.tsx
│   │   ├── SectionRow.tsx
│   │   └── MyItemRow.tsx
│   └── story/
│       ├── StartSettingsModal.tsx
│       └── CharacterStatusPanel.tsx
│
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   ├── rbac.ts
│   ├── api-handler.ts
│   ├── memory.ts
│   ├── play-prefetch-cache.ts      # 플레이 프리페치 인메모리 캐시
│   ├── sdStorage.ts                # base64 PNG → public/media/{storyId}/ 저장
│   ├── serializers/
│   │   ├── story.ts
│   │   ├── character.ts
│   │   ├── chapter.ts
│   │   └── chat.ts
│   ├── validators/
│   │   ├── story.ts                # coverImage 길이 제한 없음 (base64 지원)
│   │   ├── character.ts
│   │   ├── chapter.ts
│   │   └── chat.ts
│   └── ai/
│       ├── claude.ts               # streamClaude: AbortSignal 지원 (클라이언트 끊김 시 프로세스 종료)
│       ├── promptBuilder.ts        # L1~L6 캐릭터 채팅 프롬프트 조립
│       ├── playParser.ts           # parseAIResponseServer, parseCustomStatsUpdate, matchMediaFromScene, checkEndingConditions + 관련 타입(StatDef, EndingDef, MediaItemRef 등)
│       ├── playPromptBuilder.ts    # buildPlaySystemPrompt, PlayerSetup, CurrentStatus 타입
│       ├── imageGen.ts             # 한국어→영어 번역 + SD txt2img + DB 저장
│       ├── sdwebui.ts              # SD WebUI HTTP 클라이언트
│       └── sse.ts                  # SSE 공통 유틸 (closed 가드 + AbortSignal 노출)
│
├── prisma/
│   ├── schema.prisma               # Phase 1~5 스키마
│   ├── migrations/
│   │   ├── 20260518052432_phase1_4_features/
│   │   └── 20260518060442_phase5_media/
│   └── saga.db
│
├── socket-server/index.ts
├── run_forge.bat                   # SD WebUI Forge 실행 스크립트
└── Doc/
```

---

## 4. 데이터베이스 스키마

### 마이그레이션 이력

| 마이그레이션 | 내용 |
|-------------|------|
| `20260515090114_init` | 초기 스키마 (User, Story, Chapter, Character, ChatSession, Message, Like, Bookmark) |
| `20260515124559_add_keyword` | Keyword 모델 |
| `20260515140131_add_chat_session_model` | ChatSession 보완 |
| `20260515140925_add_play_session` | PlaySession, PlayMessage |
| `20260518052432_phase1_4_features` | Phase 1~4: Story 필드 추가, StoryStatDef, StatLevel, PlayStatValue, StoryEnding, EndingCondition |
| `20260518060442_phase5_media` | Phase 5: StoryMedia |

### 모델 목록

| 모델 | 설명 |
|------|------|
| User | 사용자 (RBAC: USER/ADMIN) |
| Story | 소설 (Phase 1·4 필드 포함) |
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

### Story 모델 주요 필드

```prisma
model Story {
  // 기본
  id, title, description, genre, tags, status, visibility, coverImage, viewCount, authorId

  // Phase 1 — 스토리 설정
  promptTemplate  String  @default("basic")  // basic|roleplay|simulation|custom
  storyInfo       String?                    // 세계관/등장인물 (4000자)
  exampleDialogs  String  @default("[]")     // JSON [{user,ai}]
  prologue        String?                    // 플레이 오프닝 (1000자)
  startContext    String?                    // AI 시작 상황 (1000자)
  playGuide       String?                    // 유저 가이드 (500자, AI 미전달)

  // Phase 4 — 등록·공개
  tagline            String?
  hashtags           String  @default("[]")
  maxOutput          Int     @default(1024)
  isAdult            Boolean @default(false)
  target             String?                 // ALL|TEEN|ADULT
  conversationFormat String?                 // CHAT|NOVEL|GAME

  // Relations
  statDefs   StoryStatDef[]
  endings    StoryEnding[]
  mediaItems StoryMedia[]
}
```

---

## 5. API 엔드포인트

### 인증
```
POST /api/auth/register          회원가입 (비밀번호 1자 이상)
POST /api/auth/[...nextauth]     로그인/로그아웃
```

### 스토리
```
GET    /api/stories                            목록
POST   /api/stories                            생성 [AUTH]
GET    /api/stories/[id]                       상세
PATCH  /api/stories/[id]                       수정 [OWNER/ADMIN]
DELETE /api/stories/[id]                       삭제 [OWNER/ADMIN]
POST   /api/stories/[id]/like                  좋아요 토글 [AUTH]
POST   /api/stories/[id]/bookmark              북마크 토글 [AUTH]
```

### 챕터
```
GET    /api/stories/[id]/chapters
POST   /api/stories/[id]/chapters              [OWNER]
PATCH  /api/stories/[id]/chapters/[chapterId]  [OWNER]
DELETE /api/stories/[id]/chapters/[chapterId]  [OWNER]
```

### 스토리 플레이
```
POST   /api/stories/[id]/play-message     AI 응답 (단발) [AUTH]
GET    /api/stories/[id]/play-stream      SSE 스트리밍 플레이 [AUTH]
POST   /api/stories/[id]/play-prefetch    다음 턴 프리페치 [AUTH]
```

### 커스텀 스탯 (Phase 2)
```
GET    /api/stories/[id]/stats             목록 [AUTH]
POST   /api/stories/[id]/stats             생성 [OWNER]
PATCH  /api/stories/[id]/stats/[statId]    수정 [OWNER]
DELETE /api/stories/[id]/stats/[statId]    삭제 [OWNER]
```

### 엔딩 (Phase 3)
```
GET    /api/stories/[id]/endings                   목록 [AUTH]
POST   /api/stories/[id]/endings                   생성 [OWNER]
PATCH  /api/stories/[id]/endings/[endingId]        수정 [OWNER]
DELETE /api/stories/[id]/endings/[endingId]        삭제 [OWNER]
```

### 미디어 (Phase 5)
```
GET    /api/stories/[id]/media             목록 [AUTH]
POST   /api/stories/[id]/media             업로드 [OWNER]
POST   /api/stories/[id]/media/generate    SD 자동 생성 [OWNER]
DELETE /api/stories/[id]/media/[mediaId]   삭제 [OWNER]
```

### 캐릭터
```
GET    /api/characters
POST   /api/characters                     [AUTH]
GET    /api/characters/[id]
PATCH  /api/characters/[id]                [OWNER/ADMIN]
DELETE /api/characters/[id]                [OWNER/ADMIN]
GET    /api/characters/[id]/keywords       [OWNER]
POST   /api/characters/[id]/keywords       [OWNER]
PATCH  /api/characters/[id]/keywords/[kwId]
DELETE /api/characters/[id]/keywords/[kwId]
```

### 채팅
```
GET    /api/chat/sessions
POST   /api/chat/sessions                             [AUTH]
GET    /api/chat/sessions/[sessionId]
GET    /api/chat/sessions/[sessionId]/messages
GET    /api/chat/sessions/[sessionId]/stream          SSE 스트리밍 [AUTH]
```

### 플레이 세션
```
GET    /api/play-sessions          [AUTH]
POST   /api/play-sessions          [AUTH]
GET    /api/play-sessions/[id]     [OWNER]
```

### AI / 이미지
```
POST   /api/ai/story-profile       AI 제목+소개 자동 생성 [AUTH]
POST   /api/generate/image         SD 이미지 생성 (samplerName 지원) [AUTH]
GET    /api/sd/health              SD 서버 상태 확인
```

### 내 작품 / 관리자
```
GET    /api/users/me/stories
GET    /api/users/me/characters
GET    /api/users/me/bookmarks
GET    /api/admin/stats            [ADMIN]
```

---

## 6. 핵심 기능 상세

### 스토리 만들기 — 7탭 구성

`app/(main)/my/stories/new/page.tsx` 및 `edit/page.tsx` 동일 구조:

| 탭 | 내용 |
|----|------|
| 프로필 | 커버이미지(AI 생성·업로드·URL), 제목, 한 줄 소개 |
| 스토리 설정 | 장르, 태그, 연재상태, 상세설명, 프롬프트 템플릿, 세계관/등장인물, 전개 예시 |
| 시작 설정 | 플레이 오프닝(프롤로그), AI 시작 상황(내부용), 플레이 가이드(유저용) |
| 스탯 설정 | 커스텀 스탯 CRUD (아이콘·색상·레벨 구간) — 저장 후 설정 |
| 엔딩 설정 | 엔딩 CRUD (N/R/SR/SSR 등급, 스탯 조건 AND/OR) — 저장 후 설정 |
| 미디어 | 분류×상황 이미지 매트릭스, SD 자동 생성 — 저장 후 설정 |
| 공개 설정 | 공개 범위, 연재상태, tagline, hashtags, 성인 여부, 최종 확인 |

**주의:** new 페이지에서 스탯·엔딩·미디어 탭은 storyId가 없으므로 저장 후 edit 페이지에서 설정 안내 표시.

### AI 이미지 생성 모달 (ImageGenModal)

SD WebUI 스타일 재설계 후 세 개의 분리 컴포넌트로 구성 (468줄 → 280줄):

| 컴포넌트 | 역할 |
|---------|------|
| `ImageGenModal.tsx` | 상태 조합 및 API 호출 메인 컨테이너 |
| `SliderField.tsx` | Steps·CFG Scale 슬라이더 + 현재값 표시 (범용) |
| `SdStatusBadge.tsx` | SD 서버 연결 상태 배지 (`/api/sd/health` 실시간 확인) |
| `GeneratingAnimation.tsx` | 스캔라인 생성 애니메이션 (`animate-scanline` Tailwind 키프레임) |

기능 목록:
- 긍정/부정 프롬프트 (font-mono 입력창)
- 샘플러 선택 (DPM++ 2M Karras 외 7종, `samplerName` API 연동)
- 비율 프리셋 (세로 2:3 / 정방형 / 가로 3:2 / HD 세로)
- 시드 입력 + 랜덤 주사위 버튼 + 이전 시드 재사용
- 결과: 다운로드 + "커버에 적용" 버튼

### SD 이미지 생성 파이프라인 (`lib/ai/imageGen.ts`)

```
한국어 프롬프트
    → Claude (한국어→영어 번역 + 품질 부스터 추가)
    → SD WebUI txt2img (512×768, DPM++ 2M Karras, steps=28)
    → base64 PNG → public/media/{storyId}/{timestamp}_{hex}.png 저장
    → StoryMedia DB 레코드 생성
```

### SD 모델 관리

SD WebUI Forge API로 모델 목록 조회 및 런타임 전환 가능:

```
GET  /sdapi/v1/sd-models               # 설치된 모델 목록
POST /sdapi/v1/refresh-checkpoints     # models/ 폴더 재스캔
GET  /sdapi/v1/options                 # 현재 활성 모델 확인 (sd_model_checkpoint)
POST /sdapi/v1/options                 # 활성 모델 변경
```

### 커버 이미지 일괄 생성 (`scripts/generate-covers.mjs`)

DB의 스토리 전체에 SD로 커버 이미지를 일괄 생성하는 유틸리티 스크립트:

```
node scripts/generate-covers.mjs
```

- 제목 키워드로 장르 자동 판별 → 장르별 최적 SD 프롬프트 적용
- 장르: 무협 / 판타지 / 역사·시대극 / 로맨스 / 미스터리 / SF / 학원·청춘 / 일상·힐링
- 생성된 base64를 `Story.coverImage`에 직접 저장
- 요청 간 300ms 딜레이로 SD 서버 과부하 방지
- `where: { coverImage: null }` 조건 제거 시 전체 재생성 모드

### 스토리 플레이 시스템 (`lib/ai/playParser.ts` + `lib/ai/playPromptBuilder.ts`)

`play-stream/route.ts`가 590줄에서 180줄로 축소되고 로직이 두 모듈로 분리됨:

| 모듈 | 내보내는 심볼 |
|------|-------------|
| `lib/ai/playParser.ts` | `parseAIResponseServer`, `parseCustomStatsUpdate`, `matchMediaFromScene`, `checkEndingConditions` + 타입 `StatDef`, `EndingDef`, `MediaItemRef` |
| `lib/ai/playPromptBuilder.ts` | `buildPlaySystemPrompt` + 타입 `PlayerSetup`, `CurrentStatus` |

**AI 응답 형식:**
```
[STORY]
2~4단락 서사 묘사
[/STORY]

[STATUS_UPDATE]
스탯명: +10
[/STATUS_UPDATE]

[CHOICES]
선택지 1
선택지 2
선택지 3
[/CHOICES]
```

**저장 이중화:**
- `localStorage`: 즉시 저장
- DB (`PlaySession` + `PlayMessage`): 크로스 디바이스 복원

### SSE 스트림 안정화 (`lib/ai/sse.ts`)

클라이언트 연결 끊김 시 발생하던 `ERR_INVALID_STATE` 크래시 수정:

```
문제: 클라이언트 disconnect → ReadableStream 컨트롤러 닫힘
      → Claude 프로세스는 계속 onChunk 발화
      → enqueue() 호출 → TypeError [ERR_INVALID_STATE]

수정:
  ├── SSEController: closed 플래그로 send/close/error 가드
  ├── ReadableStream.cancel() → AbortController.abort() 발화
  ├── SSEController.signal 노출 (AbortSignal)
  └── streamClaude: signal abort 시 Claude 프로세스 SIGTERM
```

`play-stream/route.ts`, `chat/sessions/.../stream/route.ts` 모두 `signal: ctrl.signal` 전달.

### 캐릭터 채팅 시스템

- Socket.IO 실시간 스트리밍 (`:3001`)
- SSE 대체 스트리밍 (`/api/chat/sessions/[sessionId]/stream`)
  - `any` 타입 제거: `prisma as unknown as any` 대신 `prisma.character.findUnique` 직접 호출
- L1~L6 프롬프트 조립 (`lib/ai/promptBuilder.ts`)
- 메모리 4요소 로드/저장 (`lib/memory.ts`)
- 키워드북: 대화 중 키워드 감지 시 컨텍스트 자동 삽입

---

## 7. 인증 · RBAC

| Role | 자신의 콘텐츠 | 타인 콘텐츠 | 관리자 |
|------|:---:|:---:|:---:|
| USER | CRUD | 읽기 | ❌ |
| ADMIN | CRUD | CRUD | ✅ |

```typescript
requireAuth()                              // 미인증 → 401
requireAdmin()                             // USER → 403
requireOwnerOrAdmin(ownerId, requesterId)  // 비소유자 → 403
```

---

## 8. 환경변수 (.env.local)

```bash
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<openssl rand -base64 32>
DATABASE_URL="file:./prisma/saga.db"
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
SD_WEBUI_URL=http://localhost:7860        # SD WebUI 주소
UPLOAD_DIR=./public/uploads
```

---

## 9. 개발 명령

```bash
npm run dev          # Next.js(:3000) + Socket(:3001) + SD Forge(:7860) 동시 실행
npx prisma studio    # DB GUI(:5555)
npx prisma migrate dev --name <name>
npx vitest           # 테스트 감시 모드
npx tsc --noEmit     # 타입 오류 확인
```

---

## 10. 구현 현황

### 완료 ✅

**기반**
- Next.js 14 App Router + TypeScript strict + Tailwind 다크 테마
- NextAuth Credentials 로그인/회원가입 (비밀번호 1자 이상)
- RBAC: USER / ADMIN
- Prisma SQLite, api-handler 래퍼

**스토리 (Phase 1~4)**
- 스토리 CRUD, 챕터 CRUD
- 좋아요 / 북마크 토글
- 7탭 편집기 (프로필·스토리설정·시작설정·스탯·엔딩·미디어·공개설정)
- WRTN 스타일 스토리 빌더
- AI 프로필 자동 생성 (`/api/ai/story-profile`)
- 스토리 플레이 (인터랙티브 소설)
  - StartSettingsModal: 세력·캐릭터 설정
  - CharacterStatusPanel: 우측 STATUS 패널
  - [STORY][STATUS_UPDATE][CHOICES] 파싱
  - 분기 생성, 재생성, 자동재생(3턴)
  - localStorage + DB(PlaySession/PlayMessage) 이중 저장
  - 사이드바 최근대화 탭 통합
  - **프롤로그 0화 뷰**: `story.prologue` 존재 시 챕터 진입 전 전용 화면 표시
    - "0화. 프롤로그" 헤더 + 본문 → "1화 시작" 버튼으로 1화 진입
    - `saga-play-prologue-{storyId}` localStorage 키로 읽음 상태 저장 (재방문 시 스킵)
    - 2단계 로딩: 스토리·챕터 목록 먼저 로드(isBaseLoading) → 챕터 상세는 별도(isLoading)
  - SSE 스트리밍·프리페치
- 커스텀 스탯 시스템 (Phase 2)
- 엔딩 시스템 N/R/SR/SSR (Phase 3)
- 공개·등록 설정 (Phase 4)

**미디어 (Phase 5)**
- 분류×상황 이미지 매트릭스
- 이미지 업로드 + SD 자동 생성
- SD 서버 health 확인

**캐릭터**
- 캐릭터 CRUD
- 키워드북
- Socket.IO + SSE 채팅 스트리밍
- L1~L6 프롬프트 / 메모리 4요소

**UI**
- SD 스타일 ImageGenModal (샘플러·시드·비율 프리셋·생성 애니메이션)
- ModelDropdown (Claude 모델 선택)
- 사이드바 에피소드 패널 (채팅+플레이 합산)

**버그 수정**
- edit 페이지 ImageGenModal 마운트 누락
- new 페이지 React Rules of Hooks 위반 (탭 깜빡임 원인)
- coverImage 500자 제한 제거 (base64 지원)
- 비밀번호 최소 6자 → 1자
- SSE `ERR_INVALID_STATE` 크래시 수정 (closed 플래그 + AbortSignal 연동)
- 채팅 스트리밍 `any` 제거 (`prisma as unknown as any` → `prisma.character.findUnique` 직접 호출)

**SD 관련**
- SD 모델 런타임 전환 (API 기반)
- 커버 이미지 일괄 생성 스크립트 (`scripts/generate-covers.mjs`) — 151개 스토리 전체 적용

**리팩터링**
- `play-stream/route.ts` 590줄 → 180줄: `playParser.ts`·`playPromptBuilder.ts` 분리
- `ImageGenModal.tsx` 468줄 → 280줄: `SliderField.tsx`·`SdStatusBadge.tsx`·`GeneratingAnimation.tsx` 분리
- `tailwind.config.ts` `keyframes.scanline` + `animation.scanline` 추가 (스캔라인 애니메이션 Tailwind 클래스화)
- `.gitignore`에 `prisma/schema_out.prisma`, `prisma/schema_temp.prisma` 추가

### 미구현 / 예정 🔲
- 관리자 페이지 UI
- 홈 히어로 배너 슬라이더
- 탐색/검색 페이지
- 댓글
- 소셜 로그인
- PostgreSQL 전환
- 모바일 최적화

---

*SAGA 개발문서 v3.3 — 2026-05-21 기준 실제 구현 현황*
