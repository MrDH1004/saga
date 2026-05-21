// 커버 이미지 생성 스크립트
// tagline + prologue 첫 줄 기반으로 SD WebUI로 5종 커버 생성 후 DB 업데이트
import * as fs from "fs/promises";
import * as path from "path";
import * as crypto from "crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SD_BASE_URL = process.env.SD_WEBUI_URL ?? "http://localhost:7860";
const MEDIA_ROOT = path.join(process.cwd(), "public", "media");

// ─────────────────────────────────────────────
// tagline + prologue 첫 줄 → 영어 SD 프롬프트 매핑
// ─────────────────────────────────────────────
const COVER_PROMPTS: {
  title: string;
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  steps: number;
  cfgScale: number;
}[] = [
  {
    // 정통무협 | "검황이 죽기 전 남긴 단 하나의 제자" + "강호는 소문으로 살고 소문으로 죽는다"
    title: "검황의 마지막 제자",
    prompt:
      "wuxia ink painting style, ancient Chinese martial arts world, young swordsman in torn clothes receiving glowing secret sword manual from dying elderly sword master, heavy rain, dark alley, dramatic side lighting, traditional East Asian painting aesthetic, ink wash, moody atmosphere, masterpiece, best quality, highly detailed",
    negativePrompt:
      "modern, western fantasy, bright colors, happy, lowres, bad anatomy, blurry, text, watermark",
    width: 512,
    height: 768,
    steps: 28,
    cfgScale: 7,
  },
  {
    // 무협 회귀물 | "천마가 죽어 돌아온 곳은 입문 첫날이었다" + "죽음은 생각보다 조용했다"
    title: "천마의 두 번째 생",
    prompt:
      "wuxia dark fantasy, young boy standing in demon sect courtyard with swirling dark energy aura, memories of past demon lord life overlapping like transparent shadow, black and crimson robes, ominous red sky, powerful reincarnation scene, dramatic cinematic lighting, Chinese ink style, masterpiece, best quality, highly detailed",
    negativePrompt:
      "cute, childish, bright pastel, modern, western, lowres, bad anatomy, blurry, text, watermark",
    width: 512,
    height: 768,
    steps: 28,
    cfgScale: 7,
  },
  {
    // 무협판타지 | "차원 틈새로 떨어진 현대인, 강호에 서다" + "퇴근 지하철 안, 오후 11시 47분"
    title: "이계에서 온 검객",
    prompt:
      "wuxia portal fantasy, Korean office worker in black business suit standing confused in ancient Chinese martial arts landscape, glowing dimensional portal rift behind him, woman in silk hanfu robe with sword watching him, bright blue sky, green mountains, cinematic contrast between modern and ancient, masterpiece, best quality, highly detailed",
    negativePrompt:
      "dark, horror, bad anatomy, extra limbs, lowres, blurry, text, watermark, nsfw",
    width: 512,
    height: 768,
    steps: 28,
    cfgScale: 7,
  },
  {
    // 회귀 판타지 | "왕국 멸망 3년 전으로 돌아왔다" + "마지막 기억은 불이었다"
    title: "멸망 전 3년, 다시 시작",
    prompt:
      "epic Western fantasy, young knight in silver armor kneeling at knighting ceremony, massive stained glass cathedral window behind him showing burning kingdom engulfed in flames, split scene showing past destruction and present ceremony, dramatic golden and red lighting, determined eyes, medieval fantasy art, masterpiece, best quality, highly detailed",
    negativePrompt:
      "Asian style, wuxia, modern, sci-fi, lowres, bad anatomy, blurry, text, watermark",
    width: 512,
    height: 768,
    steps: 30,
    cfgScale: 7.5,
  },
  {
    // 헌터물/각성물 | "최하위 등급으로 각성했지만, 성장 한계가 없었다" + "각성 검사 결과지에 'Z'가 적혀 있었다"
    title: "각성 등급 Z의 의미",
    prompt:
      "Korean hunter manhwa style, young Korean man holding an assessment paper with large glowing letter Z, standing alone in empty examination hall, subtle blue awakening energy particles swirling invisibly around him, modern Korean city visible through window, slightly disheveled casual clothes, determined expression despite failure, cinematic soft lighting, manhwa webtoon art style, masterpiece, best quality, highly detailed",
    negativePrompt:
      "fantasy armor, medieval, wuxia, overpowered, obvious powers, lowres, bad anatomy, blurry, text, watermark",
    width: 512,
    height: 768,
    steps: 28,
    cfgScale: 7,
  },
];

// ─────────────────────────────────────────────
// SD WebUI txt2img 호출
// ─────────────────────────────────────────────
async function txt2img(params: (typeof COVER_PROMPTS)[0]): Promise<string> {
  const body = {
    prompt: params.prompt,
    negative_prompt: params.negativePrompt,
    width: params.width,
    height: params.height,
    steps: params.steps,
    cfg_scale: params.cfgScale,
    seed: -1,
    sampler_name: "DPM++ 2M Karras",
  };

  const res = await fetch(`${SD_BASE_URL}/sdapi/v1/txt2img`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`SD WebUI 오류 (${res.status}): ${text}`);
  }

  const data = (await res.json()) as { images: string[] };
  return data.images[0]; // raw base64 (no data: prefix)
}

// ─────────────────────────────────────────────
// base64 → public/media/{storyId}/cover_{hash}.png 저장
// ─────────────────────────────────────────────
async function saveImage(base64: string, storyId: string): Promise<string> {
  const buffer = Buffer.from(base64, "base64");
  const hash = crypto.randomBytes(4).toString("hex");
  const filename = `cover_${hash}.png`;
  const dir = path.join(MEDIA_ROOT, storyId);

  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), buffer);

  return `/media/${storyId}/${filename}`;
}

// ─────────────────────────────────────────────
// 메인
// ─────────────────────────────────────────────
async function main() {
  console.log("[seed-cover-images] 커버 이미지 생성 시작...\n");

  // SD 연결 확인
  try {
    const health = await fetch(`${SD_BASE_URL}/sdapi/v1/options`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!health.ok) throw new Error("SD 응답 비정상");
    console.log("✓ Stable Diffusion WebUI 연결 확인\n");
  } catch {
    console.error("✗ SD WebUI에 연결할 수 없습니다. (http://localhost:7860)");
    process.exit(1);
  }

  let success = 0;
  let fail = 0;

  for (const item of COVER_PROMPTS) {
    // DB에서 스토리 조회
    const story = await prisma.story.findFirst({
      where: { title: item.title },
      select: { id: true, coverImage: true },
    });

    if (!story) {
      console.log(`  skip: "${item.title}" — DB에 없음`);
      fail++;
      continue;
    }

    if (story.coverImage && story.coverImage.length > 0) {
      console.log(`  skip: "${item.title}" — 이미 커버 있음 (${story.coverImage})`);
      continue;
    }

    process.stdout.write(`  생성 중: "${item.title}" ... `);

    try {
      const base64 = await txt2img(item);
      const imageUrl = await saveImage(base64, story.id);

      await prisma.story.update({
        where: { id: story.id },
        data: { coverImage: imageUrl },
      });

      console.log(`완료 → ${imageUrl}`);
      success++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.log(`실패 — ${msg}`);
      fail++;
    }
  }

  console.log(`\n[seed-cover-images] 완료 — 성공 ${success}편 / 실패 ${fail}편`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
