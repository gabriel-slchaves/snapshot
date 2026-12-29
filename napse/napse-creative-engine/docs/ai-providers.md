# AI providers and free-tier setup

This page documents the optional no-cost provider mix. Free tiers are subject to account, model, region, billing, and rate-limit eligibility. They are not uptime guarantees or unlimited capacity.

## Recommended setup

| Purpose | Provider | Model | Role |
|---|---|---|---|
| Primary text and multimodal analysis | Google Gemini API | Use the exact model enabled in AI Studio | Existing primary provider |
| Text fallback 1 | Groq | `qwen/qwen3.8-27b` | OpenAI-compatible text-only fallback to reduce input-token pressure |
| Text fallback 2 | OpenRouter | `google/gemma-4-26b-a4b-it:free` | OpenAI-compatible free-model fallback |
| Image generation | Cloudflare Workers AI | `@cf/black-forest-labs/flux-1-schnell` | Dedicated text-to-image provider |
| Image fallback | Local renderer | SVG templates | Deterministic, key-free mockup output |

The fallback chain is sequential, not parallel: primary Gemini is tried first; optional fallbacks are tried in order only when the previous provider errors, times out, returns invalid JSON, or produces a truncated response. A provider is skipped when its API key or model is missing. In the brand-redesign stage, a truncated or malformed JSON response gets one compact retry on the same provider before the chain advances. HTTP 429 is retried once when the response supplies a retry hint (or an explicit wait interval in the error) of at most 90 seconds; this covers short OTPM resets such as Groq's `try again in 51.84s`. Known daily free-model quota exhaustion is not retried. Transient HTTP 408, 425, 502, 503 and 504 failures receive up to two bounded exponential-backoff retries (unless a 503 explicitly says no eligible provider/endpoint exists).

## Environment variables

Copy the values from `.env.example` into your existing `.env.local`, preserving your current Gemini model and API key.

### Gemini primary

```env
CREATIVE_ENGINE_LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
CREATIVE_ENGINE_LLM_API_KEY=YOUR_GOOGLE_AI_STUDIO_KEY
CREATIVE_ENGINE_LLM_MODEL=YOUR_ENABLED_GEMINI_MODEL
CREATIVE_ENGINE_LLM_RESPONSE_FORMAT=json_schema
```

The model must support the OpenAI-compatible Chat Completions interface and image inputs when website/reference screenshots are sent.

### Groq fallback

```env
CREATIVE_ENGINE_LLM_FALLBACK_1_BASE_URL=https://api.groq.com/openai/v1
CREATIVE_ENGINE_LLM_FALLBACK_1_API_KEY=YOUR_GROQ_API_KEY
CREATIVE_ENGINE_LLM_FALLBACK_1_MODEL=qwen/qwen3.8-27b
CREATIVE_ENGINE_LLM_FALLBACK_1_RESPONSE_FORMAT=json_object
```

This fallback receives the compact text audit only; image inputs are intentionally omitted to avoid the TPM pressure seen on small free tiers. Website colors, fonts and reference-site summaries are still passed as structured text. The brand-redesign request is capped at 2,200 output tokens (1,400 on its compact retry), but organization-level OTPM can still be exhausted by the preceding audit or other workloads. When Groq supplies a retry interval of up to 90 seconds, the backend waits once before retrying; this is especially relevant for organization-level OTPM windows, which are shared across requests and users. Verify current free-tier model availability and limits in the Groq console; limits vary by model and account.

Get a key: https://console.groq.com/keys  
Rate limits: https://console.groq.com/docs/rate-limits

### OpenRouter fallback

```env
CREATIVE_ENGINE_LLM_FALLBACK_2_BASE_URL=https://openrouter.ai/api/v1
CREATIVE_ENGINE_LLM_FALLBACK_2_API_KEY=YOUR_OPENROUTER_API_KEY
CREATIVE_ENGINE_LLM_FALLBACK_2_MODEL=google/gemma-4-26b-a4b-it:free
CREATIVE_ENGINE_LLM_FALLBACK_2_RESPONSE_FORMAT=json_object
```

This model supports text and image input. OpenRouter free-model limits currently include daily and per-minute request caps; check the current limit in your account. A 429 can originate from OpenRouter's own quota or the upstream model provider. The backend only retries when a safe short retry hint is returned; daily free-model exhaustion is not treated as a transient wait.

Get a key: https://openrouter.ai/settings/keys  
Free-model limits: https://openrouter.ai/docs/api_reference/limits

## Cloudflare Workers AI image generation

Set these variables:

```env
CREATIVE_ENGINE_IMAGE_PROVIDER=cloudflare
CLOUDFLARE_ACCOUNT_ID=YOUR_CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN=YOUR_CLOUDFLARE_API_TOKEN
CREATIVE_ENGINE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
CREATIVE_ENGINE_IMAGE_STEPS=4
```

Use o template de token Workers AI no painel. Se criar um token manualmente, conceda as permissões Workers AI - Read e Workers AI - Edit. Use o Cloudflare Account ID, não o Zone ID.

The backend calls:

```text
POST https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}
```

The request passes the prompt and step count. The response adapter accepts an image response or a Base64 image in `result.image`.

Cloudflare's Workers AI Free allocation is 10,000 Neurons per day, shared across Workers AI usage on the account, with the quota resetting at 00:00 UTC. At the published FLUX.1 Schnell rates, a 1024×1024 output and four steps would be about 57.6 Neurons, or roughly 170 images/day if this were the only Workers AI workload. Treat this as an estimate, not a guaranteed quota: dimensions, inference parameters, pricing and account eligibility can change. The backend defaults to four steps and caps the setting between one and eight.

Dashboard: https://dash.cloudflare.com/?to=/:account/ai  
Model reference: https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/  
Pricing and free allocation: https://developers.cloudflare.com/workers-ai/platform/pricing/

## Local mockup fallback

When the image provider is unavailable, rate-limited, or unconfigured, the backend creates local SVG mockups using the approved brand palette and logo mark. Current vector fallback scenes include cards, folders/stationery, signage, bottles and tote bags, selected from the requested mockup title. These remain simple illustrations, not realistic photography.

These are not AI-generated photographs or 3D renders. The response warning explicitly marks them as local vector mockups. Downloaded mockups retain their actual format (`.svg`, `.jpg`, `.webp` or `.png`).

## Legacy image providers

To use a provider implementing the OpenAI Images API:

```env
CREATIVE_ENGINE_IMAGE_PROVIDER=openai-compatible
CREATIVE_ENGINE_IMAGE_BASE_URL=https://api.example.com/v1
CREATIVE_ENGINE_IMAGE_API_KEY=YOUR_IMAGE_API_KEY
CREATIVE_ENGINE_IMAGE_MODEL=YOUR_IMAGE_MODEL
```

It must implement `POST /images/generations` and return `data[0].b64_json`. Keep Cloudflare variables out of this mode.

## Operational notes

- Keep all API keys in `.env.local` or deployment secrets. Do not commit them.
- Restart the local server after changing environment variables.
- Adding fallback keys is optional; blank fallback keys cause those providers to be skipped.
- Fallback calls can use different quotas, context windows, model behavior and visual understanding. Compare the resulting quality before using them for client-facing work.
- The app does not currently query provider quota APIs before generation. For LLM calls, it honors retry hints up to 90 seconds once for HTTP 429 responses, skips known daily free-tier exhaustion, and applies up to two exponential-backoff retries to transient 408/425/502/503/504 errors. A truncated brand JSON gets one compact retry on the same provider. If every LLM provider fails, the generation returns the individual provider errors; local SVG fallback applies to mockup images, not to the brand-redesign LLM stage.
- No provider's free plan is permanent, unlimited, or guaranteed. Recheck provider console and documentation before a large batch.
