import Anthropic from "@anthropic-ai/sdk";
import type { IdentifyResult } from "@shared/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function identifyProduct(base64Image: string, mimeType: string): Promise<IdentifyResult> {
  const validMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
  type ValidMimeType = (typeof validMimeTypes)[number];

  const safeMimeType: ValidMimeType = validMimeTypes.includes(mimeType as ValidMimeType)
    ? (mimeType as ValidMimeType)
    : "image/jpeg";

  const response = await anthropic.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 300,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: safeMimeType,
              data: base64Image,
            },
          },
          {
            type: "text",
            text: `Identify this product as precisely as possible. Read any brand names, model numbers, or specs visible in the image. Return ONLY a valid JSON object with these exact fields:
{
  "search_query": "specific search query to find this exact product — include brand name if visible, key specs, material, and distinguishing features",
  "category": "product category",
  "description": "one sentence describing the product including brand, model, and key visible specs"
}
Do not include any text outside the JSON object.`,
          },
        ],
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== "text") throw new Error("Unexpected response type from Claude");

  const cleaned = content.text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned) as IdentifyResult;
}
