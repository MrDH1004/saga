# SAGA 시스템 아키텍처

> 최종 수정: 2026-05-20 (코드 분리 리팩터링 반영 — playParser, playPromptBuilder, UI 컴포넌트 분리)

---

## 목차

1. [전체 아키텍처 개요](#1-전체-아키텍처-개요)
2. [레이어 구조](#2-레이어-구조)
3. [디렉토리 구조](#3-디렉토리-구조)
4. [데이터 모델 (ERD)](#4-데이터-모델-erd)
5. [API 설계](#5-api-설계)
6. [인증 & 인가 흐름](#6-인증--인가-흐름)
7. [AI 채팅 파이프라인](#7-ai-채팅-파이프라인)
8. [SD 이미지 생성 파이프라인](#8-sd-이미지-생성-파이프라인)
9. [실시간 통신 (Socket.IO)](#9-실시간-통신-socketio)
10. [프론트엔드 구조](#10-프론트엔드-구조)
11. [에이전트 개발 아키텍처](#11-에이전트-개발-아키텍처)
12. [확장 로드맵](#12-확장-로드맵)

---

## 1. 전체 아키텍처 개요

```
┌─────────────────────────────────────────────────────────────────┐
│                        개인 PC (로컬호스트)                        │
│                                                                 │
│  ┌──────────────────┐    HTTP/WS    ┌──────────────────────┐   │
│  │   브라우저 클라이언트  │◄────────────►│  Next.js App (:3000)  │   │
│  │  - React 18      │              │  - App Router (SSR)   │   │
│  │  - Tailwind CSS  │              │  - API Routes (REST)  │   │
│  │  - SWR           │              │  - NextAuth.js v5     │   │
│  │  - Socket.IO CLI │              └──────────┬───────────┘   │
│  └────────┬─────────┘                         │ Prisma ORM     │
│           │                        ┌──────────▼───────────┐   │
│           │ Socket.IO (:3001)      │  SQLite DB            │   │
│           │                        │  (prisma/saga.db)     │   │
│  ┌────────▼─────────┐              └──────────────────────┘   │
│  │  Socket.IO 서버   │                                          │
│  │  (:3001)         │◄──────────── Claude CLI                  │
│  │  - 채팅 스트리밍  │              (child_process.spawn)        │
│  └──────────────────┘                                           │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Stable Diffusion WebUI Forge (:7860)                    │  │
│  │  - txt2img API  - npm run dev 시 run_forge.bat 자동 실행  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. 레이어 구조

```
┌─────────────────────────────────────────────────┐
│               Presentation Layer                │
│  app/(main)/  app/(auth)/  components/          │
│  React 컴포넌트 · 페이지 · 레이아웃               │
├─────────────────────────────────────────────────┤
│                  API Layer                      │
│            app/api/**  (REST)                   │
│  요청 검증 · 인증 · 비즈니스 로직 조율             │
├─────────────────────────────────────────────────┤
│               Service Layer                     │
│           lib/  (유틸리티 & 핵심 로직)             │
│  auth · rbac · ai/ · memory · validators ·      │
│  serializers · sdStorage · play-prefetch-cache  │
├─────────────────────────────────────────────────┤
│                 Data Layer                      │
│       Prisma ORM + SQLite (→ PostgreSQL)        │
│       lib/prisma.ts (싱글톤 PrismaClient)        │
└─────────────────────────────────────────────────┘
```

---

## 3. 디렉토리 구조

```
saga/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx          # 비밀번호 1자 이상
│   ├── (main)/
│   │   ├── layout.tsx
│   │   ├── page.tsx                   # 홈 피드
│   │   ├── characters/[id]/page.tsx
│   │   ├── stories/[id]/page.tsx
│   │   ├── story/[id]/play/page.tsx   # 플레이 (SSE 스트리밍)
│   │   ├── chat/[sessionId]/page.tsx  # 채팅 (SSE 스트리밍)
│   │   └── my/
│   │       ├── stories/new/page.tsx       # 7탭 생성 폼
│   │       └── stories/[id]/edit/page.tsx # 7탭 편집 폼
│   ├── api/
│   │   ├── auth/register/route.ts
│   │   ├── ai/story-profile/route.ts
│   │   ├── generate/image/route.ts        # samplerName 지원
│   │   ├── sd/health/route.ts
│   │   ├── stories/[id]/
│   │   │   ├── play-stream/route.ts       # SSE 플레이 (180줄, playParser·playPromptBuilder 분리)
│   │   │   ├── play-prefetch/route.ts
│   │   │   ├── stats/route.ts             # Phase 2
│   │   │   ├── stats/[statId]/route.ts
│   │   │   ├── endings/route.ts           # Phase 3
│   │   │   ├── endings/[endingId]/route.ts
│   │   │   ├── media/route.ts             # Phase 5
│   │   │   ├── media/generate/route.ts    # SD 자동 생성
│   │   │   └── media/[mediaId]/route.ts
│   │   └── chat/sessions/[sessionId]/stream/route.ts  # SSE 채팅 (any 제거)
│
├── components/
│   ├── layout/Header.tsx
│   ├── layout/Sidebar.tsx
│   └── ui/
│       ├── ImageGenModal.tsx      # SD 스타일 메인 모달 (280줄, 분리 컴포넌트 조합)
│       ├── SliderField.tsx        # 범용 슬라이더 필드 (Steps·CFG Scale 등)
│       ├── SdStatusBadge.tsx      # SD 서버 연결 상태 배지
│       ├── GeneratingAnimation.tsx # 스캔라인 생성 애니메이션 (animate-scanline)
│       └── ModelDropdown.tsx      # Claude 모델 선택
│
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   ├── rbac.ts
│   ├── api-handler.ts
│   ├── memory.ts
│   ├── play-prefetch-cache.ts  # 인메모리 프리페치 캐시
│   ├── sdStorage.ts            # base64 → 파일 저장
│   ├── serializers/story.ts
│   ├── validators/story.ts     # coverImage 길이 제한 없음
│   └── ai/
│       ├── claude.ts              # streamClaude: AbortSignal 지원
│       ├── promptBuilder.ts       # L1~L6 캐릭터 채팅 프롬프트 조립
│       ├── playParser.ts          # parseAIResponseServer, parseCustomStatsUpdate,
│       │                          #   matchMediaFromScene, checkEndingConditions
│       │                          #   타입: StatDef, EndingDef, MediaItemRef
│       ├── playPromptBuilder.ts   # buildPlaySystemPrompt
│       │                          #   타입: PlayerSetup, CurrentStatus
│       ├── imageGen.ts            # 한국어→영어 번역 + SD 통합
│       ├── sdwebui.ts             # SD WebUI HTTP 클라이언트
│       └── sse.ts                 # SSE 공통 유틸 (closed 가드 + AbortSignal)
│
├── prisma/schema.prisma        # Phase 1~5 스키마
├── socket-server/index.ts
└── run_forge.bat               # SD Forge 자동 실행 스크립트
```

---

## 4. 데이터 모델 (ERD)

```
┌──────────┐  1:N  ┌────────────────────────────────────────┐
│   User   │──────►│                Story                   │
├──────────┤       ├────────────────────────────────────────┤
│ id       │       │ id, title, genre, tags, status         │
│ loginId  │       │ promptTemplate, storyInfo              │ ← Phase 1
│ password │       │ exampleDialogs, prologue               │ ← Phase 1
│ nickname │       │ startContext, playGuide                │ ← Phase 1
│ role     │       │ tagline, hashtags, maxOutput           │ ← Phase 4
│          │       │ isAdult, target, conversationFormat    │ ← Phase 4
└──────┬───┘       └───┬────────────────────────────────────┘
       │               │ 1:N
       │         ┌─────┼──────────────────┐
       │         ▼     ▼                  ▼
       │     Chapter  StoryStatDef    StoryEnding    StoryMedia
       │              (Phase 2)       (Phase 3)      (Phase 5)
       │                 │ 1:N           │ 1:N
       │              StatLevel    EndingCondition
       │
       │ 1:N    ┌──────────┐  1:N  ┌──────────────┐
       ├───────►│Character │──────►│  ChatSession │
       │        └──────────┘       └──────┬───────┘
       │           │ 1:N                  │ 1:N
       │        Keyword               Message
       │
       │ 1:N    ┌─────────────┐  1:N  ┌────────────────┐
       └───────►│ PlaySession │──────►│  PlayMessage   │
                └──────┬──────┘       │ (choices JSON) │
                       │ 1:N          └────────────────┘
                  PlayStatValue (Phase 2)
```

**Phase 2 — 커스텀 스탯**
```
StoryStatDef: name, icon(10종), color(9종), minVal, maxVal, defaultVal, description
  └── StatLevel: name, minVal, maxVal, prompt (레벨별 AI 지시)
PlayStatValue: sessionId + statDefId + value (플레이 세션별 실시간 값)
```

**Phase 3 — 엔딩**
```
StoryEnding: grade(N/R/SR/SSR), name, prompt, epilogue, hint, minTurn, startTurn
  └── EndingCondition: statDefId + operator(gt/gte/lt/lte/eq/ne) + value + groupId(AND/OR)
```

**Phase 5 — 미디어**
```
StoryMedia: storyId + category + situation + imageUrl + filename + fileSize
```

---

## 5. API 설계

### 인증
| Method | Path | 설명 | 인가 |
|--------|------|------|------|
| POST | `/api/auth/register` | 회원가입 (pw 1자+) | 없음 |
| POST | `/api/auth/[...nextauth]` | 로그인/로그아웃 | NextAuth |

### 스토리 CRUD
| Method | Path | 인가 |
|--------|------|------|
| GET | `/api/stories` | 없음 |
| POST | `/api/stories` | USER |
| GET/PATCH/DELETE | `/api/stories/[id]` | OWNER/ADMIN |
| POST | `/api/stories/[id]/like` | USER |
| POST | `/api/stories/[id]/bookmark` | USER |

### 플레이
| Method | Path | 설명 | 인가 |
|--------|------|------|------|
| POST | `/api/stories/[id]/play-message` | 단발 응답 | AUTH |
| GET | `/api/stories/[id]/play-stream` | SSE 스트리밍 | AUTH |
| POST | `/api/stories/[id]/play-prefetch` | 프리페치 | AUTH |

### Phase 2~5
| Method | Path | 설명 |
|--------|------|------|
| CRUD | `/api/stories/[id]/stats/**` | 커스텀 스탯 |
| CRUD | `/api/stories/[id]/endings/**` | 엔딩 |
| CRUD | `/api/stories/[id]/media/**` | 미디어 |
| POST | `/api/stories/[id]/media/generate` | SD 자동 생성 |

### 채팅
| Method | Path | 설명 | 인가 |
|--------|------|------|------|
| GET | `/api/chat/sessions/[id]/stream` | SSE 스트리밍 | OWNER |

### AI / 이미지
| Method | Path | 설명 | 인가 |
|--------|------|------|------|
| POST | `/api/ai/story-profile` | 제목+소개 생성 | AUTH |
| POST | `/api/generate/image` | SD 생성 (samplerName) | AUTH |
| GET | `/api/sd/health` | SD 상태 확인 | 없음 |

---

## 6. 인증 & 인가 흐름

```
로그인 요청 (ID/PW)
    │
    ▼
NextAuth Credentials Provider
    │  bcrypt 검증
    ▼
JWT 세션 발급 (NEXTAUTH_SECRET)
    │
    ▼
쿠키 저장 (httpOnly, secure)
    │
    ▼
API 요청 시:
  requireAuth()          → 미인증 → 401
  requireAdmin()         → USER → 403
  requireOwnerOrAdmin()  → 비소유자 → 403
```

---

## 7. AI 채팅 파이프라인

```
사용자 메시지
    ▼
Socket.IO emit / SSE fetch
    ▼
lib/memory.ts — 메모리 4요소 로드
  1. 캐릭터 페르소나
  2. 대화 이력 (최근 N턴)
  3. 사용자 관계 기록
  4. 월드/스토리 컨텍스트
    ▼
lib/ai/promptBuilder.ts — L1~L6 조립
    ▼
lib/ai/claude.ts — child_process.spawn('claude')
    │  signal(AbortSignal) 전달 시 클라이언트 끊김 → SIGTERM
    ▼
stdout 스트림 → Socket.IO chunk / SSE chunk
    ▼
완료 시 DB 저장 (Message)
```

**채팅 스트리밍 any 제거:**  
`chat/sessions/[sessionId]/stream/route.ts`에서 `prisma as unknown as any` 패턴을 제거하고 `prisma.character.findUnique`를 직접 호출.

**스토리 플레이 파이프라인 (`play-stream/route.ts`)**
```
사용자 선택
    ▼
lib/ai/playPromptBuilder.ts
    │  buildPlaySystemPrompt(PlayerSetup, CurrentStatus)
    ▼
lib/ai/claude.ts — SSE 스트리밍
    ▼
lib/ai/playParser.ts
    ├── parseAIResponseServer()     — [STORY]/[STATUS_UPDATE]/[CHOICES] 파싱
    ├── parseCustomStatsUpdate()    — 스탯 변경값 추출
    ├── matchMediaFromScene()       — 장면 → 미디어 매칭
    └── checkEndingConditions()     — 엔딩 조건 평가
    ▼
DB 저장 (PlayMessage) + SSE chunk 전송
```

**SSE 스트림 안정화 (`lib/ai/sse.ts`)**
```
클라이언트 disconnect
    ▼
ReadableStream.cancel() → AbortController.abort()
    ▼
streamClaude signal 수신 → Claude 프로세스 SIGTERM
    ▼
SSEController.send() — closed 플래그 가드 → enqueue 호출 스킵
    (ERR_INVALID_STATE 크래시 방지)
```

---

## 8. SD 이미지 생성 파이프라인

```
한국어 프롬프트 입력
    ▼
lib/ai/imageGen.ts
    │
    ├── askClaude() — 한국어→영어 번역 + 품질 부스터 추가
    │   ("masterpiece, best quality, highly detailed" 자동 삽입)
    │
    ├── lib/ai/sdwebui.ts → POST http://localhost:7860/sdapi/v1/txt2img
    │   { prompt(EN), negative_prompt, width:512, height:768,
    │     steps:28, cfg_scale:7, sampler_name:"DPM++ 2M Karras" }
    │
    ├── lib/sdStorage.ts — base64 PNG → public/media/{storyId}/{ts}_{hex}.png
    │
    └── Prisma — StoryMedia 레코드 생성
         { storyId, category, situation, imageUrl, filename, fileSize }
```

**ImageGenModal UI (SD 스타일, 468줄 → 280줄로 분리)**

| 컴포넌트 | 역할 |
|---------|------|
| `ImageGenModal.tsx` | 상태 관리 + API 호출 메인 컨테이너 |
| `SdStatusBadge.tsx` | SD 연결 상태 배지 (`/api/sd/health` 확인) |
| `SliderField.tsx` | Steps·CFG Scale 슬라이더 (범용) |
| `GeneratingAnimation.tsx` | `animate-scanline` 기반 스캔라인 애니메이션 |

```
[SdStatusBadge] — /api/sd/health 실시간 확인
[긍정 프롬프트] [부정 프롬프트]
[샘플러 선택] [시드 입력 + 랜덤 + 재사용]
[SliderField: Steps] [SliderField: CFG Scale]
[비율 프리셋: 세로2:3 / 정방형 / 가로3:2 / HD세로]
[직접 W/H 슬라이더 (접이식)]
[이미지 생성 버튼] → [GeneratingAnimation: animate-scanline]
[결과: Seed 표시 / 다운로드 / 커버에 적용]
```

**Tailwind 커스텀 애니메이션 (`tailwind.config.ts`)**
```typescript
// keyframes
scanline: { '0%': { transform: 'translateY(-100%)' },
             '100%': { transform: 'translateY(100%)' } }
// animation
scanline: 'scanline 1.5s linear infinite'
```

**SD 모델 관리 API**
```
GET  /sdapi/v1/sd-models            설치된 모델 목록 조회
POST /sdapi/v1/refresh-checkpoints  models/ 폴더 재스캔
GET  /sdapi/v1/options              활성 모델 확인 (sd_model_checkpoint)
POST /sdapi/v1/options              활성 모델 변경 (서버 재시작 없이 전환)
```

**커버 이미지 일괄 생성**
```
scripts/generate-covers.mjs
    │
    ├── 장르 자동 판별 (제목 키워드 기반)
    │   무협 / 판타지 / 역사 / 로맨스 / 미스터리 / SF / 학원 / 일상
    │
    ├── 장르별 SD 프롬프트 → SD txt2img (512×768)
    │
    └── base64 → Story.coverImage (DB 직접 저장)
```

---

## 9. 실시간 통신 (Socket.IO)

```
클라이언트 (:3000)          Socket.IO 서버 (:3001)
      │── connect ─────────────────────►│
      │── chat:message ────────────────►│ → Claude CLI
      │◄── chat:stream (chunk) ─────────│
      │◄── chat:done ───────────────────│
      │── disconnect ──────────────────►│
```

| 이벤트 | 방향 | 설명 |
|--------|------|------|
| `chat:message` | C→S | 사용자 메시지 |
| `chat:stream` | S→C | AI 응답 청크 |
| `chat:done` | S→C | 완료 |
| `chat:error` | S→C | 오류 |

**SSE 대체:** `/api/chat/sessions/[sessionId]/stream` (Socket.IO 미사용 환경용)

---

## 10. 프론트엔드 구조

### 페이지 라우팅

```
/                          홈 (공개 스토리 피드)
├── /login                 로그인
├── /register              회원가입
├── /characters/[id]       캐릭터 상세
├── /stories/[id]          스토리 상세
├── /story/[id]/play       스토리 플레이 (SSE)
├── /chat/[sessionId]      캐릭터 채팅 (Socket.IO + SSE)
└── /my
    ├── /stories/new           7탭 생성 (프로필→설정→시작→스탯→엔딩→미디어→공개)
    └── /stories/[id]/edit     7탭 편집 (동일 구조)
```

### 스토리 편집 폼 상태 (FormState)

```typescript
type FormState = {
  // 기본
  title, summary, description, genre, tags, status, visibility, coverImage,
  // Phase 1
  promptTemplate, storyInfo, exampleDialogs, prologue, startContext, playGuide,
  // Phase 4
  tagline, hashtags, maxOutput, isAdult, target, conversationFormat,
}
```

**React 훅 규칙 준수:**  
`new/page.tsx`에서 모든 `useState`/`useRef`/`useEffect`를 조건부 early return 이전에 선언. 인증 리다이렉트는 `useEffect`로 처리.

### 컴포넌트 계층

```
app/(main)/layout.tsx
    ├── Header
    ├── Sidebar (에피소드 패널: 채팅+플레이 합산)
    └── {children}
        └── (스토리 만들기)
            ├── TabBar (7탭)
            ├── ImageGenModal (SD 스타일)
            └── (스탯/엔딩/미디어 탭은 edit에서만 활성)
```

---

## 11. 에이전트 개발 아키텍처

```
사용자 요청
    ▼
총괄 에이전트 (saga-director)
    ▼
┌──────────┬──────────┬──────────┬──────────┐
│  /plan   │  /dev    │  /test   │ /review  │
│ API설계  │ 컴포넌트 │ Vitest   │ 보안검토 │
│ DB스키마 │ API Route│ 테스트   │ 품질점검 │
└──────────┴──────────┴──────────┴──────────┘
```

---

## 12. 확장 로드맵

### 단기 (현재 SQLite)
- 관리자 UI (`/admin/*`)
- 검색/탐색 페이지
- 댓글 시스템

### 중기
```
PostgreSQL 전환 (schema.prisma datasource 1줄 변경)
Redis (세션 캐싱, 실시간 이벤트 큐)
```

### 장기
```
현재                    →   확장
SQLite                  →   PostgreSQL (Docker/RDS)
로컬 Claude CLI         →   Anthropic API
로컬 SD WebUI           →   외부 이미지 생성 API
단일 서버               →   Vercel/Railway 배포
Socket.IO 단일 프로세스  →   Redis Pub/Sub 멀티 인스턴스
```

---

*SAGA 아키텍처 문서 v3.2 — 2026-05-20*
