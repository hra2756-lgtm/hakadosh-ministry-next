# Local editor translation

Translation runs only in local Studio. Choose Development for testing or Production to edit live content. Hosted Studio does not offer local AI translation.

1. Open LM Studio on the same PC and load **Qwen 3.5 9B**.
2. Start the Developer server on port **1234**, with network serving disabled (loopback only). No CORS setting is needed: the local Studio server calls LM Studio, not the browser.
3. Run `npm.cmd --prefix studio run dev` from the website project.
4. Open `http://127.0.0.1:3333/development`, or /production for live content, then a Blog or Prophecy entry.
5. Click **English → Español** or **Español → English** above the form. Confirm replacing an existing translation if prompted.
6. Review and edit the resulting draft. Publish manually when ready.

Blog: title, introduction, formatted body and image description.
Prophecy: title, message, results, follow-up notes, source/evidence titles and context, and topic tags (English and Spanish lists in matching order).
URLs, reference IDs, dates and workflow statuses are not translated. Empty source fields are skipped; delete their target text manually if desired. Links and rich-text structure are copied from the source body; the model supplies only translated text. Formatting remains attached to the corresponding text segments, but review wording around formatting boundaries because languages order words differently.

No cloud fallback is used. The model has no Sanity credentials or tools. Drafts are still saved to Sanity by the signed-in Studio. The middleware accepts only same-origin requests on localhost:3333 / 127.0.0.1:3333, has request-size and time limits, and allows one translation at a time. It is absent from production builds. If LM Studio authentication is enabled, set `LOCAL_TRANSLATION_API_KEY` in the server process environment before starting Studio; never use a `SANITY_STUDIO_` prefix for that secret.

Cancelling, model errors or editing the entry while a request is running discard the pending result. Repeated translation replaces the target language fields after confirmation. Standard Studio undo/history remains available. The original language is not replaced.

Checks: `node --test --test-isolation=none scripts/local-translation.test.mjs`
