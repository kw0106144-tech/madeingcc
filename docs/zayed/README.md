# زايد · Zayed — the Made in GCC guide on Anam

The owner created the persona in Anam on 2026-12-03:
- persona `f1d379df-763d-413f-8cb3-656b81ea4d62` "ZAYED"
- avatar `5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d` (cara-4.1-express)
- voice Gabriel
- LLM `65421f1c-…`, language ar
- knowledge folders: "ZAYED Knowledge" (`7b5e43f6-…`, one document, `Zayed_Made_in_Gulf_Master_Knowledge_AR.docx`) and Sultan's UAE folder (`8bc6dc17-…`)

`system-prompt.md` is the live system prompt. It is the owner's text with these changes:
- the brand is Made in GCC / منصة صنع في الخليج (www.madeingcc.org), with the umbrella and operator lines of `../OWNER-DECISIONS.md`;
- the creator answer «د. محمد حمزة الحسيني، المطوّر التقني العالمي»;
- the real national platforms, with their sites, assistants and yearly fees from each repo's `config/plans.json`. Bahrain is «قريباً». The owner's draft had placeholder names: «منصة الأعمال القطرية», «منصة الاتحاد الرقمية», «منصة الكويت للمناقصات والموردين», «بوابة قطاع الأعمال»;
- GCC Tenders Gate as the sister platform;
- the Made in GCC packages;
- the real-data and members-only rules;
- the SAFETY block of the national assistants;
- a note that the prompt wins over the knowledge documents, and that Sultan's folder is UAE-only.

| When | Field | updatedAt before → after |
|---|---|---|
| 2026-12-03 | systemPrompt only (expectedUpdatedAt) | 2026-12-03T13:37:38.876Z → 2026-12-03T13:40:40.759Z |
| 2026-12-03 16:18 UTC | systemPrompt + initialMessage (expectedUpdatedAt; owner «APPROVE ALL»: one greeting everywhere) | 2026-12-03T13:46:05.782Z → 2026-12-03T16:18:56.110Z |
| 2026-12-04 02:06 UTC | systemPrompt «# LANGUAGE» → any language in the world (Arabic default, follows the visitor) + voiceDetectionOptions.sttLanguages ["auto-detect"] (owner «زايد يتكلم اي لغه مش عربي بس»). Voice, avatar, LLM, tools, greeting unchanged | 2026-12-03T16:18:56.110Z → 2026-12-04T02:06:34.695Z |
| 2026-12-04 02:14 UTC | systemPrompt «# REGISTRATION GUIDANCE» → «# HELP EVERY VISITOR REGISTER»: the owner's line (the only advanced digital platform linking the GCC markets in one market, factory → outlet and supplier, directly, without restrictions), the five packages and their real benefits, an honest recommendation by size, the 5 steps with each country's /register link (owner «لازم زايد يساعد اي حد … يسجل»). Voice, avatar, LLM, tools, greeting, language unchanged | 2026-12-04T02:06:34.695Z → 2026-12-04T02:14:16.628Z |
| 2026-12-05 12:44 UTC | voiceDetectionOptions only: sttProvider cartesia_ink_2 + ["auto-detect"] → anam, listening in ar (sttLanguages null), speechEnhancementLevel 1, endOfSpeechSensitivity 0.45, skip turn 30 s, end 180 s: the same hearing as Janna. Reason: the owner's call of 12:17 UTC ("زايد مش بيرد عليا ومش بيتفاعل") heard him once in 70 s and wrote his Arabic in Latin letters. Voice and voice settings unchanged | 2026-12-04T16:24:37.369Z → 2026-12-05T12:44:42.996Z |
| 2026-12-05 12:46 UTC | systemPrompt: «# CONVERSATION STYLE» one to three short sentences per answer, answer what he said first, stop when he talks; «# OPENING GREETING» the page already plays the welcome, so in the live call a visitor who speaks first gets a one-line welcome and an answer, not the 32 s greeting (same owner message) | 2026-12-05T12:44:42.996Z → 2026-12-05T12:46:13.573Z |
| 2026-12-05 13:03 UTC | systemPrompt «# LANGUAGE»: his ears hear one language at a time (Anam's recognition takes no language list), so he calls change_language with "en" when the visitor speaks English and "ar" when he goes back; the site (app/src/zayed.ts, scene/src/components/LiveCall.ts) switches them to English on the English pages (mid-session persona_config languageCode) — owner «خليه يفهم عربي إنجليزي» | 2026-12-05T12:46:13.573Z → 2026-12-05T13:03:00.888Z |

Note: a save in Anam Lab at 13:46:05Z (the owner's voice change) had put back the owner's earlier prompt ("Made in Gulf", the old platform names) over the 13:40 change. The 16:18 update restores `system-prompt.md` word for word and sets `initialMessage` to its OPENING GREETING, the same text as the page clip. The previous initialMessage is in `archive/initial-message-2026-12-03.v1.txt`. Voice (`f1da0427-…`, speed 0, no options), avatar, LLM, tools and `skipGreeting` untouched. Before editing ZAYED in Anam Lab, reload the page there, or Lab saves its old copy over this.

Rollback: send the owner's original prompt as systemPrompt with expectedUpdatedAt set to the "after" value. Its text is in the Anam session history of this change; it is the same as `system-prompt.md` minus the changes above.

Open items:
- The voice is set by the owner in Anam (changed by him on 2026-12-03). Never change Zayed's voice or voice settings from here.

## Knowledge document (replaced with the owner's «اه بدّل ملف زايد», 2026-12-03)

| When | Change |
|---|---|
| 2026-12-03 14:09 UTC | Uploaded `knowledge-ar.md`, v2 with the real platforms, sites, assistants and fees, as `Zayed_Made_in_GCC_Knowledge_AR_v2.md` (document `3aeef098-827b-445e-9d23-30a17c091fa1`, READY) to the folder "ZAYED Knowledge" (`7b5e43f6-ddf6-4f08-ba2c-7c2a1dfc6953`) |
| 2026-12-03 | Deleted the owner's draft `Zayed_Made_in_Gulf_Master_Knowledge_AR.docx` (document `5472633e-…`). The original is kept in `archive/` |

2026-12-26 15:30 UTC (owner «نزل الملفات وحدثهم»): `zayed-knowledge-v4.md` (document `25aa3068-6eb9-4834-ae4f-b32619aa4212`, READY, identical to the file) is in the new folder "Zayed knowledge 2026-12" (`85bfd6a9-b6ee-4103-aa93-4ebf74e8a17f`), and the tool `Knowledge_ZAYED` (`c71f47d7-…`) searches it. The old folder `7b5e43f6-ddf6-4f08-ba2c-7c2a1dfc6953` keeps the old document and no tool uses it. Rollback: point the tool back to the old folder.

Rollback: upload `archive/Zayed_Made_in_Gulf_Master_Knowledge_AR.v1.docx` to the same folder and delete the v2 document.

## Page clips (owner: «زايد لازم يتكلم زي باقي المساعدين ويتحرك ويمشي على الصفحة، ميبقاش واقف», 2026-12-03)

His figure on the page is made from his own Anam renders, like Reem's and Sheikha's on the national platforms (`app/scripts/zayed-clips.py`,
`app/src/figure.ts`, `app/ASSETS-LICENSES.md`):

| When | Anam item | What |
|---|---|---|
| 2026-12-03 14:44 UTC | avatar `5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d` (read only) | its idle video `idling_video.mp4` (17.24 s) → `app/public/media/zayed/zayed-cut-idle.mp4` |
| 2026-12-03 14:53 UTC | **created** avatar video `avv_eb1d5f7d-1920-4801-ba32-4019a731543d` (session `5e02c291-526f-4741-b743-791e84e0dc65`), completed 34.4 s | his welcome → `app/public/media/zayed/zayed-cut-home.mp4`. Metadata `{"use":"page welcome clip","site":"www.madeingcc.org","persona":"zayed","approved_by_owner":"2026-12-03"}`; idempotency key `madeingcc-zayed-welcome-2026-12-03` |

- Made with `personaId` only: the persona's own avatar and voice (voice "ZAYED" `f1da0427-…`, Cartesia sonic-3.6) and voice speed exactly as
  the owner set them. No voice id, voice options or speed were passed, and no persona, voice or avatar was changed. Nothing was deleted.
- The script is the four paragraphs of «OPENING GREETING» in `system-prompt.md`, word for word. Note: the persona on Anam reads
  2026-12-03T13:46:05Z held the owner's earlier greeting text; at 16:18 UTC (owner «APPROVE ALL») its prompt and `initialMessage` were set
  to the clip's text, so the page, the clip and the live call now say the same greeting.
- Only one avatar video was made (the idle loop is the avatar's own idle video). The render stays in the Anam organisation (no
  retention limit was set); it can be deleted there only with the owner's word.


## The presentation room's clips (owner: «كمل كده», 2026-12-04)

The homepage of www.madeingcc.org is now the 3D presentation room (`scene/`), where Zayed stands beside the GCC map table and
presents each country. Every country clip is an Anam avatar video made with the ZAYED `personaId` only
(`f1d379df-763d-413f-8cb3-656b81ea4d62`): his own avatar and voice, no voice id, voice options or speed passed, no persona, voice or
avatar changed, nothing deleted. Metadata `{"use":"scene <country> clip","site":"www.madeingcc.org","persona":"zayed","approved_by_owner":<date>}`.
Each script is the Arabic of that country's cues in `scene/src/lib/script.ts`, word for word: only facts of `system-prompt.md` and the
counts of `app/public/data/snapshot.json` (2026-12-03), introduced by «حسب ما تعرضه المنصة اليوم». A count of 0 is not spoken.

| When | Avatar video | Anam session | Render length (the room trims the silence) | Idempotency key | Room file |
|---|---|---|---|---|---|
| 2026-12-03 | `avv_e58790d4-2e4e-40d1-8c27-37995ae6329e` (Saudi Arabia) | `e2b32315-27e8-41e1-bd35-28e92ca5dde6` | 48.6 s | | `zayed-full-saudi.mp4` |
| 2026-12-04 | `avv_f40ccc47-98d1-444f-b27d-1c42d7326c64` (UAE) | `57ed3cd0-b98a-4fde-80ef-1062713c2e23` | 38.6 s | `madeingcc-zayed-scene-uae-2026-12-04` | `zayed-full-uae.mp4` |
| 2026-12-04 | `avv_2ac38d85-08e2-4808-b4b6-9635b1d968cf` (Qatar) | `f57ef254-170a-46f1-b7ed-190dd304f965` | 35.7 s | `madeingcc-zayed-scene-qatar-2026-12-04` | `zayed-full-qatar.mp4` |
| 2026-12-04 | `avv_91843774-2973-4ec1-ab1c-c8eaf013689a` (Kuwait) | `eb20dda8-facb-4d99-b9e1-38e01d22af6d` | 38.2 s | `madeingcc-zayed-scene-kuwait-2026-12-04` | `zayed-full-kuwait.mp4` |
| 2026-12-04 | `avv_acbf5d98-d470-4bca-9eac-5a42c3172805` (Oman) | `7e497e31-bbbc-46df-8268-2ee8b76b76dd` | 36.1 s | `madeingcc-zayed-scene-oman-2026-12-04` | `zayed-full-oman.mp4` |
| 2026-12-04 (today's counts) | `avv_b743d3b9-07c6-42bf-8c62-28c4e3c6c24a` (Saudi Arabia) | `20c8d12d-add4-4ed6-aafa-e55262bca1f3` | 49.4 s | `madeingcc-zayed-scene-saudi-2026-12-04-data` | `zayed-full-saudi.mp4` (replaces the row above) |
| 2026-12-04 (today's counts) | `avv_5964aaed-4055-4fdd-ae02-0d2a08fa62f3` (UAE) | `65b98824-24b0-47c4-945f-a623a9967dea` | 38.1 s | `madeingcc-zayed-scene-uae-2026-12-04-data` | `zayed-full-uae.mp4` (replaces the row above) |
| 2026-12-04 (today's counts) | `avv_e210ea52-5aaf-4906-9abb-620b766b4e07` (Kuwait) | `82e848dc-d24b-46b6-b221-f277d563c359` | 37.7 s | `madeingcc-zayed-scene-kuwait-2026-12-04-data` | `zayed-full-kuwait.mp4` (replaces the row above) |
| 2026-12-04 (today's counts) | `avv_295d6ef8-3cd2-4f08-9023-dea280222592` (Oman) | `fbeb0091-ae17-4cd7-9bcb-540230c33c44` | 34.3 s | `madeingcc-zayed-scene-oman-2026-12-04-data` | `zayed-full-oman.mp4` (replaces the row above) |

The welcome is the page clip above (`avv_eb1d5f7d-…`). Bahrain has no clip («قريباً»: a caption only). The renders stay in the Anam
organisation; they can be deleted there only with the owner's word. How they are composited: `scene/ASSETS.md`.

The room's live call («🎥 كلّم زايد مباشرة») uses the same Pages Function `/api/zayed/session` and the same persona as the map app
(now under `/explore/`).
