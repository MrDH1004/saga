# 장르별 SDXL 체크포인트 모델 활용 가이드
**소설 표지 제작 실전 가이드 | 포토리얼 & 아트 스타일 전략 포함**

---

## 모델 약어 참조

| 약어 | 모델명 | 핵심 특성 |
|------|--------|-----------|
| **JUG** | Juggernaut XL | 범용 포토리얼, 최다 LoRA 생태계 |
| **DSX** | DreamShaper XL | 회화·아트 스타일, 판타지·감성 특화 |
| **RVX** | RealVisXL | 인물 사실감 최강, 실사 인물 표현 |
| **ZCX** | ZavyChromaXL | 마법+리얼리즘 융합, 독보적 환상 표현 |
| **ECX** | epiCRealism XL | 포토리얼 최상위, 텍스처·조명·표정 특화 |

---

## 1. 판타지 / 다크 판타지

### 1-1. 에픽 판타지 (서사적·웅장한 세계관)

**포토리얼 스타일**

- **1순위: ZCX** — 갑옷 입은 전사, 마법진, 용, 거대한 성 등 현실감 있는 판타지 요소 동시 묘사에 독보적
- **2순위: JUG** — 광활한 배경 + 인물 조합에서 안정적, LoRA로 세계관 보강 용이
- 권장 프롬프트 키워드: `epic fantasy, armored warrior, magical aura, cinematic lighting, volumetric fog`
- 권장 해상도: `1024×1536`
- 권장 샘플러: DPM++ 3M SDE Exponential / CFG 6~8

**아트 스타일**

- **1순위: DSX** — 유화·컨셉아트 느낌의 웅장한 판타지 배경, D&D 일러스트 스타일 재현에 최적
- **2순위: ZCX** — 마법 이펙트를 회화적으로 표현할 때 활용
- 권장 프롬프트 키워드: `fantasy concept art, matte painting, detailed illustration, artstation, dramatic sky`
- 권장 샘플러: DPM++ 2M Karras / CFG 7~9

---

### 1-2. 다크 판타지 (어둡고 음침한 분위기)

**포토리얼 스타일**

- **1순위: ECX** — 어두운 조명 아래 극사실적 인물, 공포감·긴장감 전달에 탁월
- **2순위: ZCX** — 마법적 어둠 요소(저주, 흑마법)와 인물 결합 시 사용
- 권장 프롬프트 키워드: `dark fantasy, gothic atmosphere, deep shadows, blood moon, decrepit castle, cursed`
- 권장 샘플러: DPM++ SDE Karras / CFG 6~8
- ⚠️ 네거티브 프롬프트에 `bright, cheerful, pastel` 명시 권장

**아트 스타일**

- **1순위: DSX** — 어두운 색조의 회화적 표현, 고딕·호러 일러스트 스타일
- 권장 프롬프트 키워드: `dark fantasy illustration, gothic painting, oil painting, shadowy, ominous, detailed`
- 권장 샘플러: Euler A / CFG 7~9

---

### 1-3. 동양 판타지 / 무협 판타지

**포토리얼 스타일**

- **1순위: JUG** — 동양 배경(한복, 한옥, 검객) 처리 시 LoRA 조합 최용이
- **2순위: ZCX** — 기(氣) 이펙트, 영기 표현 등 마법적 동양 요소 표현에 강점
- 권장 프롬프트 키워드: `xianxia, wuxia, hanbok, eastern fantasy, qi energy, jade, ancient China, martial arts`
- LoRA 조합 권장: 동양 의상 LoRA + 에너지 이펙트 LoRA

**아트 스타일**

- **1순위: DSX** — 동양화풍 일러스트, 묵화 느낌 표현 가능
- 권장 프롬프트 키워드: `ink painting style, traditional Asian art, flowing robes, misty mountains`

---

## 2. 로맨스 / 로맨틱 판타지

### 2-1. 현대 로맨스 (실사형)

**포토리얼 스타일**

- **1순위: RVX** — 자연스러운 피부 톤, 감성적 표정, 사실적 커플 묘사 최강
- **2순위: ECX** — 뷰티 샷·하이엔드 감성 포트레이트, 드라마틱한 감정 표현
- 권장 프롬프트 키워드: `romantic couple, soft bokeh, golden hour, tender expression, natural skin, close up`
- 권장 해상도: `1024×1536`
- 권장 샘플러: DPM++ SDE Karras / CFG 5~7

**아트 스타일**

- **1순위: DSX** — 따뜻한 색감의 회화적 로맨스, 감성 일러스트 표지
- 권장 프롬프트 키워드: `romantic illustration, warm tones, painterly, soft light, couples art`

---

### 2-2. 로맨틱 판타지 (판타지 배경 로맨스)

**포토리얼 스타일**

- **1순위: ZCX** — 판타지 배경+사실적 인물 커플 동시 처리, 마법 이펙트+로맨스 융합 독보적
- **2순위: RVX + LoRA** — RVX 베이스에 판타지 배경 LoRA 조합
- 권장 프롬프트 키워드: `fantasy romance, magical environment, glowing particles, enchanted forest, couple, ethereal`
- 권장 샘플러: DPM++ 3M SDE Exponential / CFG 6~8

**아트 스타일**

- **1순위: DSX** — 판타지 로맨스 일러스트의 정수, 강렬한 색채+감성적 분위기
- 권장 프롬프트 키워드: `romantic fantasy art, magical couple, vibrant colors, dreamy atmosphere, detailed illustration`

---

### 2-3. 에로틱 로맨스 / 성인 로맨스 (표지 암시적 표현)

**포토리얼 스타일**

- **1순위: ECX** — 관능적이나 예술적인 인체 표현, 조명·피부 텍스처 최고 수준
- **2순위: RVX** — 자연스럽고 매력적인 인물 묘사
- 권장 프롬프트 키워드: `sensual portrait, dramatic lighting, elegant, confident expression, implied`
- ⚠️ 표지는 직접적 묘사 지양, 분위기·암시적 구도 권장

**아트 스타일**

- **1순위: DSX** — 매혹적이고 예술적인 회화 스타일
- 권장 프롬프트 키워드: `elegant figure, oil painting style, seductive atmosphere, artistic nude implied`

---

## 3. 스릴러 / 미스터리 / 호러

### 3-1. 심리 스릴러 / 범죄 스릴러

**포토리얼 스타일**

- **1순위: ECX** — 극사실적 인물 + 어두운 조명으로 긴장감 극대화, 표정 묘사 최강
- **2순위: JUG** — 도시 배경 + 인물 조합, 시네마틱 느낌
- 권장 프롬프트 키워드: `cinematic thriller, dark alley, tense expression, noir lighting, rain, shadows, film grain`
- 권장 샘플러: DPM++ SDE Karras / CFG 6~8
- 권장 색감: 저채도, 청회색 계열 (`desaturated, cold tones, blue-grey`)

**아트 스타일**

- **1순위: DSX** — 누아르 일러스트, 그래픽노블 느낌
- 권장 프롬프트 키워드: `noir illustration, graphic novel style, high contrast, dramatic shadows`

---

### 3-2. 미스터리 / 추리

**포토리얼 스타일**

- **1순위: ECX** — 탐정·사건 현장의 사실적 묘사
- **2순위: JUG** — 빅토리아 시대 배경 등 시대 배경 재현 시 LoRA 활용
- 권장 프롬프트 키워드: `mystery atmosphere, fog, old mansion, candlelight, detective, vintage, suspicious`

**아트 스타일**

- **1순위: DSX** — 빈티지 추리 소설 일러스트 스타일
- 권장 프롬프트 키워드: `vintage mystery illustration, detailed painting, old book cover style, atmospheric`

---

### 3-3. 호러 / 공포

**포토리얼 스타일**

- **1순위: ECX** — 공포 표정, 극사실적 괴기 묘사, 어두운 음영 처리 최적
- **2순위: ZCX** — 초자연적 공포 요소(귀신, 저주) + 실사 표현
- 권장 프롬프트 키워드: `horror, terrified expression, supernatural, darkness, blood, haunted, eerie, unsettling`
- 권장 샘플러: DPM++ SDE Karras / CFG 7~9
- ⚠️ ECX는 네거티브 프롬프트 최소화 시 공포 요소 더 잘 생성됨

**아트 스타일**

- **1순위: DSX** — 공포 일러스트, 고딕 회화 스타일
- 권장 프롬프트 키워드: `horror illustration, dark painting, gothic art, grotesque, detailed, unsettling atmosphere`

---

## 4. SF / 사이버펑크

### 4-1. 스페이스 오페라 / 우주 SF

**포토리얼 스타일**

- **1순위: JUG** — 우주선, 외계 행성, 우주복 등 광활한 SF 배경 안정적 처리
- **2순위: ZCX** — 에너지 이펙트, 워프 효과 등 시각적 판타지 요소 포함 시
- 권장 프롬프트 키워드: `space opera, starship, alien planet, nebula, futuristic suit, sci-fi, epic scale`
- 권장 샘플러: DPM++ 2M Karras / CFG 6~8

**아트 스타일**

- **1순위: DSX** — SF 컨셉아트, 우주 일러스트 스타일
- 권장 프롬프트 키워드: `sci-fi concept art, space illustration, matte painting, futuristic, artstation`

---

### 4-2. 사이버펑크 / 디스토피아

**포토리얼 스타일**

- **1순위: JUG** — 네온 조명 도시, 사이보그 인물, 미래 도시 배경 처리 최적
- **2순위: ECX** — 사이버 임플란트 인물 표현, 사실적 미래 인물 묘사
- 권장 프롬프트 키워드: `cyberpunk, neon lights, dystopia, cyborg, rain-soaked streets, hologram, futuristic city`
- 권장 색감: 보라+청록 네온 (`neon purple, cyan, dark background`)

**아트 스타일**

- **1순위: DSX** — 사이버펑크 일러스트, 그래픽노블 스타일
- 권장 프롬프트 키워드: `cyberpunk illustration, neon art, digital painting, gritty urban`

---

### 4-3. 포스트 아포칼립스

**포토리얼 스타일**

- **1순위: JUG** — 황폐한 도시 배경, 생존자 인물 묘사 안정적
- **2순위: ECX** — 생존자 인물의 감정·긴장감 사실적 표현
- 권장 프롬프트 키워드: `post-apocalyptic, ruined city, survivor, wasteland, dust, broken buildings, overcast sky`

**아트 스타일**

- **1순위: DSX** — 묵시록적 분위기의 강렬한 회화 스타일
- 권장 프롬프트 키워드: `apocalyptic concept art, detailed painting, grim atmosphere, stylized`

---

## 5. 역사 / 시대극 / 무협

### 5-1. 서양 역사 소설 (중세·근세)

**포토리얼 스타일**

- **1순위: JUG** — 시대 의상·갑옷·성 등 역사적 배경 사실적 재현, 역사 LoRA 생태계 풍부
- **2순위: ECX** — 역사 인물의 사실적 묘사, 시대 의상 디테일 표현
- 권장 프롬프트 키워드: `historical, medieval, period costume, castle, realistic portrait, natural lighting`
- LoRA 조합 권장: 시대별 의상 LoRA (중세 갑옷, 코르셋, 귀족 의상 등)

**아트 스타일**

- **1순위: DSX** — 역사화 느낌의 유화 스타일, 고전 명화 무드
- 권장 프롬프트 키워드: `oil painting style, classical portrait, historical painting, renaissance, baroque influence`

---

### 5-2. 동양 역사 소설 (조선·중국·일본)

**포토리얼 스타일**

- **1순위: JUG** — 동양 역사 배경 LoRA 조합이 가장 용이, 한복·기모노·한푸 재현
- **2순위: RVX** — 동양 인물의 사실적 피부·표정 묘사
- 권장 프롬프트 키워드: `joseon dynasty, hanbok, traditional Korean, qing dynasty, hanfu, kimono, historical Asian`
- LoRA 조합 권장: 한복 LoRA, 동양 배경 LoRA

**아트 스타일**

- **1순위: DSX** — 동양화풍, 전통 채색화 느낌
- 권장 프롬프트 키워드: `traditional Korean painting, court lady, colorful hanbok, palace background`

---

### 5-3. 무협 (순수 무협, 비판타지)

**포토리얼 스타일**

- **1순위: JUG** — 검객, 무술 동작, 자연 배경 안정적 처리
- **2순위: ECX** — 검사의 사실적 인물 묘사, 강렬한 표정
- 권장 프롬프트 키워드: `wuxia, swordsman, flowing robes, bamboo forest, martial arts pose, sword fight`

**아트 스타일**

- **1순위: DSX** — 무협 영화 포스터 스타일, 동양 수묵화 느낌
- 권장 프롬프트 키워드: `wuxia illustration, ink wash style, dynamic pose, traditional Chinese painting influence`

---

## 6. 기타 장르

### 6-1. 현대 문학 / 순수 문학

**포토리얼 스타일**

- **1순위: RVX** — 일상적 인물의 자연스럽고 감성적인 묘사 최적
- **2순위: ECX** — 감정이 풍부한 인물 표정, 절제된 드라마틱 조명
- 권장 프롬프트 키워드: `literary fiction, contemplative, soft natural light, everyday scene, emotional depth`
- 권장 색감: 따뜻하거나 차분한 자연 색조

**아트 스타일**

- **1순위: DSX** — 감성적 일러스트, 시적인 회화 스타일
- 권장 프롬프트 키워드: `literary illustration, painterly, introspective, soft colors, artistic`

---

### 6-2. 청소년 / 어드벤처 / 성장 소설

**포토리얼 스타일**

- **1순위: JUG** — 역동적인 구성, 다양한 배경 처리 안정적
- **2순위: RVX** — 젊은 인물의 생동감 있는 표정 묘사
- 권장 프롬프트 키워드: `adventure, young hero, dynamic pose, vibrant colors, exciting scene, determination`

**아트 스타일**

- **1순위: DSX** — 활기차고 색감 풍부한 어드벤처 일러스트, YA 소설 표지 스타일
- 권장 프롬프트 키워드: `YA book cover illustration, vibrant, energetic, detailed art, adventure scene`

---

### 6-3. 힐링 / 일상 / 코지 픽션

**포토리얼 스타일**

- **1순위: RVX** — 따뜻하고 자연스러운 일상 인물 묘사
- 권장 프롬프트 키워드: `cozy, warm atmosphere, cafe, countryside, soft light, relaxed, daily life`
- 권장 색감: 따뜻한 황금빛, 파스텔 계열

**아트 스타일**

- **1순위: DSX** — 따뜻한 색감의 회화적 일상 일러스트
- 권장 프롬프트 키워드: `cozy illustration, warm watercolor style, charming, slice of life`

---

## 전체 장르 모델 선택 요약표

| 장르 세부 | 포토리얼 1순위 | 포토리얼 2순위 | 아트 스타일 |
|-----------|:-------------:|:-------------:|:-----------:|
| 에픽 판타지 | ZCX | JUG | DSX |
| 다크 판타지 | ECX | ZCX | DSX |
| 동양/무협 판타지 | JUG | ZCX | DSX |
| 현대 로맨스 | RVX | ECX | DSX |
| 로맨틱 판타지 | ZCX | RVX+LoRA | DSX |
| 에로틱/성인 로맨스 | ECX | RVX | DSX |
| 심리/범죄 스릴러 | ECX | JUG | DSX |
| 미스터리/추리 | ECX | JUG | DSX |
| 호러/공포 | ECX | ZCX | DSX |
| 스페이스 오페라 | JUG | ZCX | DSX |
| 사이버펑크 | JUG | ECX | DSX |
| 포스트 아포칼립스 | JUG | ECX | DSX |
| 서양 역사극 | JUG | ECX | DSX |
| 동양 역사극 | JUG | RVX | DSX |
| 무협 | JUG | ECX | DSX |
| 현대 문학 | RVX | ECX | DSX |
| 청소년/어드벤처 | JUG | RVX | DSX |
| 힐링/일상 | RVX | JUG | DSX |

---

## 공통 실전 팁

**해상도 기준**

- 표준 소설 표지: `1024×1536` (2:3 비율)
- ZavyChromaXL 사용 시: `640×1536` 또는 `1024×1024` 이하 권장

**업스케일 워크플로우**

1. 베이스 모델로 `1024×1536` 생성
2. Face Restore 적용 (ADetailer 또는 GFPGAN)
3. Ultimate SD Upscaler로 `2048×3072` 이상 확대
4. 외부 툴에서 제목·저자명 타이포그래피 합성

**스타일 전환 시 VAE 주의**

- 각 모델 전용 VAE fix 버전 반드시 적용 — 색상 틀어짐 방지
- DreamShaper XL Lightning 사용 시 CFG Scale **반드시 2 이하** 설정

**LoRA 조합 전략**

- 포토리얼: 인물 LoRA(얼굴/피부) + 배경/환경 LoRA
- 아트 스타일: 화풍 LoRA(수채화, 유화 등) + 장르 특화 LoRA
- ZavyChromaXL 사용 시 LoRA 강도 기본 0.6 → 1.0으로 상향 권장

---

*본 가이드는 Civitai 커뮤니티 데이터 및 모델 공식 설명 기반 | 2025년 5월 기준*
