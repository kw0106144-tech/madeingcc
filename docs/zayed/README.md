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

Note: a save in Anam Lab at 13:46:05Z (the owner's voice change) had put back the owner's earlier prompt ("Made in Gulf", the old platform names) over the 13:40 change. The 16:18 update restores `system-prompt.md` word for word and sets `initialMessage` to its OPENING GREETING, the same text as the page clip. The previous initialMessage is in `archive/initial-message-2026-12-03.v1.txt`. Voice (`f1da0427-…`, speed 0, no options), avatar, LLM, tools and `skipGreeting` untouched. Before editing ZAYED in Anam Lab, reload the page there, or Lab saves its old copy over this.

Rollback: send the owner's original prompt as systemPrompt with expectedUpdatedAt set to the "after" value. Its text is in the Anam session history of this change; it is the same as `system-prompt.md` minus the changes above.

Open items:
- The voice is set by the owner in Anam (changed by him on 2026-12-03). Never change Zayed's voice or voice settings from here.

## Knowledge document (replaced with the owner's «اه بدّل ملف زايد», 2026-12-03)

| When | Change |
|---|---|
| 2026-12-03 14:09 UTC | Uploaded `knowledge-ar.md`, v2 with the real platforms, sites, assistants and fees, as `Zayed_Made_in_GCC_Knowledge_AR_v2.md` (document `3aeef098-827b-445e-9d23-30a17c091fa1`, READY) to the folder "ZAYED Knowledge" (`7b5e43f6-ddf6-4f08-ba2c-7c2a1dfc6953`) |
| 2026-12-03 | Deleted the owner's draft `Zayed_Made_in_Gulf_Master_Knowledge_AR.docx` (document `5472633e-…`). The original is kept in `archive/` |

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

