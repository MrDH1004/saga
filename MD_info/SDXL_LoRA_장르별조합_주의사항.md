# SDXL LoRA 장르별 최적 조합 가이드
> 보유 모델 기준 | 8대 분류 / 34개 세부 장르 | 2025년 5월

---

## 📦 보유 파일 참조표

### 베이스 모델
| 약칭 | 파일명 |
|---|---|
| **Juggernaut** | `juggernautXL_ragnarokBy.safetensors` |
| **DreamShaper** | `dreamshaperXL_lightningDPMSDE.safetensors` |
| **RealVis** | `realvisxlV50_v50LightningBakedvae.safetensors` |
| **epiCRealism** | `epicrealismXL_pureFix.safetensors` |
| **ZavyChroma** | `zavychromaXL_v100.safetensors` |
| **GhostMix** | `ghostmix_v20Bakedvae.safetensors` |
| **MeinaMix** | `meinamix_v12Final.safetensors` |

### 웹툰 LoRA
| 약칭 | 파일명 | 트리거 워드 |
|---|---|---|
| **manhwa-art** | `manhwa-artstyle-000005.safetensors` | `manhwa-artstyle` |
| **K-Webtoon** | `K-Webtoon.safetensors` | `webtoon style` |
| **manhwa-style** | `manhwa-style.safetensors` | `manhwa_style` |

### 실사 보조 LoRA
| 약칭 | 파일명 | 트리거 워드 |
|---|---|---|
| **skin-4** | `skin_4-000015.safetensors` | `Detailed natural skin` |
| **skin-zib** | `skin texture style zib v1.1.safetensors` | 없음 |
| **Realism-Yogi** | `Realism_Lora_By_Stable_yogi_SDXL8.1.safetensors` | 없음 |

### 기타 LoRA
| 약칭 | 파일명 | 용도 |
|---|---|---|
| **AnimaDark** | `AnimaMythD4rkL1nes.safetensors` | 다크 판타지 / 호러 분위기 |

---

## 1️⃣ 판타지 이세계

### 🗺️ 판타지 이세계 (이세계 소환/전이)
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
실사 LoRA : skin-zib        [0.4]
CFG       : 6~7
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle
추천 추가 : Dark Gothic Fantasy LoRA (civitai/293532) [0.4]
```

### 🎮 게임 판타지 (게임 속 세계관)
```
베이스    : Juggernaut
웹툰 LoRA : manhwa-art     [0.65]
실사 LoRA : skin-zib        [0.35]
CFG       : 6~8
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle
추천 추가 : RPG-Characters LoRA (civitai/713148) [0.4]
```

### ⚔️ 헌터물 / 각성
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
기타 LoRA : AnimaDark       [0.5]
실사 LoRA : skin-zib        [0.3]
CFG       : 6~7
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle
```

### 🐉 드래곤 / 종족물
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.65]
기타 LoRA : AnimaDark       [0.55]
실사 LoRA : skin-zib        [0.3]
CFG       : 5~7
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle
추천 추가 : Dark Gothic Fantasy LoRA (civitai/293532) [0.35]
```

---

## 2️⃣ 현대 판타지

### 🏙️ 현대 헌터 / 현대 능력자
```
베이스    : Juggernaut
웹툰 LoRA : K-Webtoon       [0.6]
실사 LoRA : Realism-Yogi    [0.5]
실사 LoRA : skin-4          [0.3]
CFG       : 6~8
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style
```

### ☣️ 아포칼립스
```
베이스    : epiCRealism
웹툰 LoRA : K-Webtoon       [0.5]
기타 LoRA : AnimaDark       [0.55]
실사 LoRA : Realism-Yogi    [0.4]
CFG       : 7~8
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style
```

### 🧟 좀비물
```
베이스    : epiCRealism
웹툰 LoRA : K-Webtoon       [0.5]
기타 LoRA : AnimaDark       [0.6]
실사 LoRA : skin-4          [0.3]
CFG       : 7~8
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style, zombie
추천 추가 : Horror Zombie Portrait XL LoRA (civitai/132365) [0.5]
```

---

## 3️⃣ 무협

### 🏯 정통 무협
```
베이스    : Juggernaut
웹툰 LoRA : manhwa-art     [0.65]
실사 LoRA : skin-zib        [0.4]
실사 LoRA : Realism-Yogi    [0.3]
CFG       : 6~8
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle, weapon, sword
추천 추가 : Wuxia V2 LoRA (civitai/76637) [0.5]
```

### ✨ 선협 (신선/도술)
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
실사 LoRA : skin-zib        [0.35]
CFG       : 5~7
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle, sword
추천 추가 : Wuxia V2 LoRA (civitai/76637) [0.45]
```

### 🏙️ 현대 무협
```
베이스    : RealVis
웹툰 LoRA : manhwa-art     [0.6]
실사 LoRA : skin-4          [0.45]
실사 LoRA : Realism-Yogi    [0.3]
CFG       : 5~7
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle
```

### 🧙 무협 판타지
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
기타 LoRA : AnimaDark       [0.4]
실사 LoRA : skin-zib        [0.3]
CFG       : 6~7
Clip Skip : 2
해상도    : 1024×1024
트리거    : manhwa-artstyle, sword
추천 추가 : Wuxia V2 LoRA (civitai/76637) [0.4]
```

---

## 4️⃣ 로맨스

### 💑 현대 로맨스
```
베이스    : RealVis
웹툰 LoRA : manhwa-style    [0.7]
실사 LoRA : skin-4          [0.45]
CFG       : 5~7
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
```

### 💎 재벌물
```
베이스    : epiCRealism
웹툰 LoRA : manhwa-style    [0.65]
실사 LoRA : skin-4          [0.4]
실사 LoRA : Realism-Yogi    [0.3]
CFG       : 6~7
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
```

### 🏢 직장 로맨스
```
베이스    : RealVis
웹툰 LoRA : manhwa-style    [0.65]
실사 LoRA : skin-4          [0.45]
실사 LoRA : Realism-Yogi    [0.3]
CFG       : 5~6
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
```

### 🤝 계약 연애
```
베이스    : DreamShaper
웹툰 LoRA : manhwa-style    [0.75]
실사 LoRA : skin-4          [0.35]
CFG       : 2 이하 ★ Lightning 필수
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
```

---

## 5️⃣ 로맨스 판타지

### 🔄 빙의 / 환생물
```
베이스    : DreamShaper
웹툰 LoRA : manhwa-art     [0.7]
실사 LoRA : skin-4          [0.35]
CFG       : 2 이하 ★ Lightning 필수
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle, Detailed natural skin
```

### 😈 악녀물
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
실사 LoRA : skin-zib        [0.4]
CFG       : 6~7
Clip Skip : 2
해상도    : 1024×1024
트리거    : manhwa-artstyle
```

### 👑 귀족 / 황실물
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.65]
실사 LoRA : skin-zib        [0.4]
실사 LoRA : skin-4          [0.25]
CFG       : 5~7
Clip Skip : 2
해상도    : 1024×1024
트리거    : manhwa-artstyle
```

### ⚡ 복수 로판
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
기타 LoRA : AnimaDark       [0.4]
실사 LoRA : skin-zib        [0.3]
CFG       : 6~7
Clip Skip : 2
해상도    : 1024×1024
트리거    : manhwa-artstyle
```

---

## 6️⃣ BL

### 💙 현대 BL
```
베이스    : RealVis
웹툰 LoRA : manhwa-style    [0.7]
실사 LoRA : skin-4          [0.4]
실사 LoRA : Realism-Yogi    [0.3]
CFG       : 5~7
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
추천 추가 : Muscle Body Male XL / Style Manhwa LoRA (civitai/591678) [0.4]
```

### 🗡️ 판타지 BL
```
베이스    : ZavyChroma
웹툰 LoRA : manhwa-art     [0.7]
실사 LoRA : skin-zib        [0.35]
CFG       : 5~7
Clip Skip : 2
해상도    : 1024×1024
트리거    : manhwa-artstyle
추천 추가 : Muscle Body Male XL / Style Manhwa LoRA (civitai/591678) [0.4]
```

### 🐺 오메가버스
```
베이스    : DreamShaper
웹툰 LoRA : manhwa-art     [0.72]
실사 LoRA : skin-4          [0.35]
CFG       : 2 이하 ★ Lightning 필수
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle, Detailed natural skin
추천 추가 : Muscle Body Male XL / Style Manhwa LoRA (civitai/591678) [0.35]
```

### ⚔️ 무협 BL
```
베이스    : Juggernaut
웹툰 LoRA : manhwa-art     [0.65]
실사 LoRA : skin-zib        [0.4]
CFG       : 6~8
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle, sword
추천 추가 : Wuxia V2 LoRA (civitai/76637) [0.4]
추천 추가 : Muscle Body Male XL / Style Manhwa LoRA (civitai/591678) [0.35]
```

---

## 7️⃣ 드라마 / 현실

### 🌿 힐링물
```
베이스    : RealVis
웹툰 LoRA : manhwa-style    [0.65]
실사 LoRA : skin-4          [0.45]
CFG       : 5~6
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
```

### 👨‍⚕️ 직업물 (의사 / 변호사 / 형사 등)
```
베이스    : epiCRealism
웹툰 LoRA : manhwa-style    [0.6]
실사 LoRA : Realism-Yogi    [0.5]
실사 LoRA : skin-4          [0.3]
CFG       : 6~7
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style
```

### 🏃 스포츠물
```
베이스    : RealVis
웹툰 LoRA : K-Webtoon       [0.65]
실사 LoRA : Realism-Yogi    [0.45]
실사 LoRA : skin-4          [0.3]
CFG       : 5~7
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style
```

### 🏛️ 역사 / 시대극
```
베이스    : Juggernaut
웹툰 LoRA : manhwa-art     [0.65]
실사 LoRA : Realism-Yogi    [0.45]
실사 LoRA : skin-zib        [0.3]
CFG       : 6~8
Clip Skip : 2
해상도    : 1024×1536
트리거    : manhwa-artstyle
```

### 👨‍👩‍👧 가족 / 성장물
```
베이스    : RealVis
웹툰 LoRA : manhwa-style    [0.65]
실사 LoRA : skin-4          [0.45]
CFG       : 5~6
Clip Skip : 1
해상도    : 1024×1536
트리거    : manhwa_style, Detailed natural skin
```

---

## 8️⃣ SF / 스릴러

### 🚀 SF (우주 / 미래 과학)
```
베이스    : Juggernaut
웹툰 LoRA : K-Webtoon       [0.55]
실사 LoRA : skin-zib        [0.45]
CFG       : 6~8
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style
추천 추가 : Cyberpunk World SDXL LoRA (civitai/348895) [0.4]
```

### 🌆 사이버펑크
```
베이스    : Juggernaut
웹툰 LoRA : K-Webtoon       [0.55]
기타 LoRA : AnimaDark       [0.4]
실사 LoRA : skin-zib        [0.35]
CFG       : 6~8
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style, CyberpunkWorld
추천 추가 : Cyberpunk World SDXL LoRA (civitai/348895) [0.45]
```

### 😱 공포 / 호러
```
베이스    : epiCRealism
기타 LoRA : AnimaDark       [0.7]
실사 LoRA : Realism-Yogi    [0.5]
CFG       : 7~8
Clip Skip : 1
해상도    : 1024×1536
추천 추가 : Realistic Horror LoRA (civitai/465835) [0.45]
```

### 🔍 미스터리 / 추리
```
베이스    : epiCRealism
웹툰 LoRA : K-Webtoon       [0.5]
실사 LoRA : Realism-Yogi    [0.5]
CFG       : 6~7
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style
```

### 🧠 심리 스릴러
```
베이스    : epiCRealism
웹툰 LoRA : K-Webtoon       [0.5]
기타 LoRA : AnimaDark       [0.5]
실사 LoRA : Realism-Yogi    [0.4]
CFG       : 7~8
Clip Skip : 1
해상도    : 1024×1536
트리거    : webtoon style
```

---

## ⚠️ 공통 주의사항

### 🔴 절대 규칙

| 항목 | 규칙 |
|---|---|
| LoRA 강도 합산 | **1.3 초과 금지** — 아티팩트 및 스타일 붕괴 발생 |
| 기본 해상도 | **1024×1536** 고정 (소설 표지 2:3 비율) |

### 🟠 베이스 모델별 주의사항

| 모델 | 주의사항 |
|---|---|
| `dreamshaperXL_lightningDPMSDE` | CFG Scale **반드시 2 이하** — 초과 시 노이즈 심각 발생 |
| `zavychromaXL_v100` | 해상도 **1024×1024 또는 640×1536 이내** — 초과 시 이미지 중복 현상 |
| `epicrealismXL_pureFix` | 네거티브 프롬프트 **과도한 사용 금지** — 품질 저하 역효과 |
| `realvisxlV50` | 판타지 요소 단독 생성 한계 — 관련 LoRA 병행 필수 |

### 🟡 LoRA별 주의사항

| LoRA | 주의사항 |
|---|---|
| `manhwa-artstyle-000005` | **Clip Skip 2** 필수 |
| `manhwa-style` | Illustrious 기반 — SDXL 1.0 체크포인트 사용 시 테스트 권장 |
| `skin_4-000015` | 강도 **0.5 초과 금지** — 초과 시 피부 변형 발생 |
| `AnimaMythD4rkL1nes` | 단독 사용 시 인물 왜곡 가능 — 실사 LoRA 반드시 병행 |

---

## 📐 샘플러 권장 설정

| 베이스 모델 | 권장 샘플러 | 스텝 |
|---|---|---|
| Juggernaut XL | DPM++ 2M Karras | 30 ~ 35 |
| DreamShaper XL Lightning | Euler + SGM Uniform | 4 ~ 6 |
| RealVisXL | DPM++ SDE Karras | 25 ~ 35 |
| epiCRealism XL | DPM++ 2M Karras | 30 ~ 40 |
| ZavyChromaXL | DPM++ 3M SDE Exponential | 25 ~ 30 |

---

## 🔄 권장 워크플로우

```
1. 장르 선택 → 위 조합표 확인
2. Clip Skip 설정 (manhwa-art 사용 시 → 2 / 나머지 → 1)
3. 1024×1536 해상도로 초기 생성
4. Face Restore 적용
5. Ultimate SD Upscaler로 2048×3072 업스케일
6. 외부 툴에서 제목·저자명 타이포그래피 합성
```

---

*보유 모델 기준 | 8대 분류 34개 세부 장르 | 2025년 5월*
