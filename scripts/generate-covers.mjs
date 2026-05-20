/**
 * 표지 없는 스토리 전체에 SD로 커버 이미지 일괄 생성
 * Usage: node scripts/generate-covers.mjs
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SD_URL = "http://localhost:7860";

// ─── 장르 판별 & 프롬프트 생성 ───────────────────────────────────────────────

function detectGenrePrompt(title) {
  const t = title;

  // 무협
  if (/검|협객|무공|강호|사파|문주|도|협|무림|검왕|검사|무학|맹주|독|내공|수련|무녀|검법|철혈|야차|수라|빙화|폐관|천하|황실/.test(t)) {
    return {
      prompt: "wuxia martial arts warrior, ancient chinese landscape, dramatic sword pose, flowing robes, misty mountains, cinematic lighting, ink wash painting style, highly detailed, masterpiece, best quality",
      negative: "modern, western, fantasy elf, gun, lowres, bad anatomy, watermark",
    };
  }

  // 판타지 (이세계·서양 판타지)
  if (/마법|용사|마왕|엘프|드워프|이세계|마족|신수|수호|예언|전설|마법학교|기사단|왕국|왕도|신전|마녀|마법사|귀환|신|불멸|폐관|던전|퀘스트|파티|약초/.test(t)) {
    return {
      prompt: "fantasy magical scene, enchanted forest, glowing runes, epic character, dramatic lighting, high fantasy art, detailed illustration, masterpiece, best quality, highly detailed",
      negative: "lowres, bad anatomy, modern clothes, gun, watermark, text",
    };
  }

  // 역사·시대극
  if (/조선|고려|백제|임진|황실|왕|독립군|사신|통역|역사|왕도|사제|천문|의관|의녀|장녹수/.test(t)) {
    return {
      prompt: "historical korean drama scene, hanbok costume, palace architecture, candlelight, traditional setting, cinematic composition, detailed illustration, masterpiece, best quality",
      negative: "modern, western, fantasy, lowres, bad anatomy, watermark",
    };
  }

  // 로맨스
  if (/CEO|계약|연인|벚꽃|사랑|재벌|비밀|이별|운명|붉은|홀리데이|로맨스|만남|365|숨겨진/.test(t)) {
    return {
      prompt: "romantic couple silhouette, cherry blossom petals falling, soft golden hour light, cinematic photo, emotional atmosphere, beautiful scenery, masterpiece, best quality, highly detailed",
      negative: "lowres, bad anatomy, nsfw, watermark, text, blurry",
    };
  }

  // 미스터리·스릴러
  if (/살인|탐정|목격자|사건|추리|범죄|비밀|증인|형사|독서|유언|죽|아무도|새벽|반지하|인형|통화|꿈|303|304|빨간/.test(t)) {
    return {
      prompt: "dark mystery thriller scene, noir atmosphere, dramatic shadows, rainy night street, detective silhouette, moody cinematic lighting, masterpiece, best quality, highly detailed",
      negative: "bright colors, cheerful, lowres, bad anatomy, watermark",
    };
  }

  // SF·미래
  if (/AI|우주|화성|복제|시간여행|기억|뇌파|외계인|로봇|탐정사무소|미래|인류|도서관|표류|번역기/.test(t)) {
    return {
      prompt: "science fiction futuristic scene, glowing neon lights, cyberpunk or space environment, advanced technology, cinematic composition, masterpiece, best quality, highly detailed",
      negative: "historical, medieval, lowres, bad anatomy, watermark",
    };
  }

  // 학원·청춘
  if (/학교|대학|밴드|체육|급식|전학생|수능|동아리|졸업|학생|교내|방과후|신문부/.test(t)) {
    return {
      prompt: "korean high school scene, students in uniform, spring campus, warm sunlight, youth atmosphere, anime-influenced illustration, masterpiece, best quality, highly detailed",
      negative: "adult, dark, horror, lowres, bad anatomy, watermark",
    };
  }

  // 일상·힐링
  if (/편의점|빵집|카페|식당|고시원|주말|시장|식물|러닝|옥탑방|책방|냉장고|택배|퇴직|할머니|레시피|창업|고양이|주막/.test(t)) {
    return {
      prompt: "cozy everyday life scene, warm interior, soft natural lighting, slice of life, comfortable atmosphere, detailed illustration, masterpiece, best quality",
      negative: "dark, horror, battle, lowres, bad anatomy, watermark",
    };
  }

  // 기본 (장르 불명확)
  return {
    prompt: `story book cover illustration, korean novel, dramatic scene, cinematic composition, vibrant colors, masterpiece, best quality, highly detailed`,
    negative: "lowres, bad anatomy, bad hands, text, watermark, blurry",
  };
}

// ─── SD txt2img 호출 ───────────────────────────────────────────────────────────

async function txt2img(prompt, negativePrompt) {
  const body = {
    prompt,
    negative_prompt: negativePrompt ?? "lowres, bad anatomy, bad hands, text, error, blurry, watermark",
    width: 512,
    height: 768,
    steps: 25,
    cfg_scale: 7,
    seed: -1,
    sampler_name: "DPM++ 2M Karras",
  };

  const res = await fetch(`${SD_URL}/sdapi/v1/txt2img`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`SD 오류 (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  return `data:image/png;base64,${data.images[0]}`;
}

// ─── 메인 ─────────────────────────────────────────────────────────────────────

async function main() {
  // SD 서버 확인
  try {
    const health = await fetch(`${SD_URL}/sdapi/v1/options`, { signal: AbortSignal.timeout(5000) });
    if (!health.ok) throw new Error("not ok");
    console.log("✅ SD 서버 연결 확인\n");
  } catch {
    console.error("❌ SD 서버(:7860)에 연결할 수 없습니다. npm run dev 실행 후 재시도하세요.");
    process.exit(1);
  }

  // 전체 스토리 조회 (커버 유무 관계없이 전부 재생성)
  const stories = await prisma.story.findMany({
    select: { id: true, title: true },
    orderBy: { createdAt: "asc" },
  });

  console.log(`📚 표지 생성 대상: ${stories.length}개\n`);

  let success = 0;
  let fail = 0;

  for (let i = 0; i < stories.length; i++) {
    const story = stories[i];
    const { prompt, negative } = detectGenrePrompt(story.title);

    process.stdout.write(`[${i + 1}/${stories.length}] ${story.title} ... `);

    try {
      const base64 = await txt2img(prompt, negative);
      await prisma.story.update({
        where: { id: story.id },
        data: { coverImage: base64 },
      });
      console.log("✅");
      success++;
    } catch (err) {
      console.log(`❌ ${err.message}`);
      fail++;
    }

    // SD 서버 과부하 방지: 요청 간 약간의 딜레이
    await new Promise((r) => setTimeout(r, 300));
  }

  console.log(`\n🎉 완료 — 성공: ${success}, 실패: ${fail}`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
