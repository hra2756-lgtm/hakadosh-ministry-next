# Local editor translation

Translation runs only in local Studio. Choose Development for testing or Production to edit live content. Hosted Studio can connect to the authenticated loopback helper described below.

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

## Hosted Production Studio

1. Start LM Studio on this PC with Qwen loaded and port 1234 running. Leave network serving off.
2. From the repository run `npm.cmd run translation:local`. Keep that terminal open.
3. Open http://127.0.0.1:3334 in your browser and copy the private pairing key. Do not share it.
4. Open https://hakadosh-ministry.sanity.studio/production and a Blog or Prophecy entry.
5. Expand **Connect local AI**, paste the key, click **Trust this browser**, and select a translation direction. Allow the browser's local-device access prompt if requested.
6. Review the translated draft, edit it if needed, and publish manually.

The helper binds only 127.0.0.1:3334, checks exact hosted Studio origins and Host, and requires a random 256-bit key on every translation. The one-time pairing key changes on restart. Trust creates a non-extractable P-256 private key in browser IndexedDB; only its public key, approved origin, identifier and 90-day expiry are saved in the Windows user profile. Signed requests include the path, body, timestamp and a nonce. Reloading and restarting the helper preserve trust. No public tunnel, Sanity token, or cloud model is involved. Both the browser and LM Studio must run on the same PC. Embedded sanity.io may restrict local access; use the direct Studio URL above. Browser permission, CORS and content security policies still apply; never disable browser security.

Only translation requests are accepted, with size/time limits and one request at a time. The helper cannot read or write Sanity. Its output reaches the signed-in editor for a draft patch; it never publishes content. Stop the helper to disconnect. Tests: `node --test scripts/translation-bridge.test.mjs` (requires free loopback port 3334).
## Trusted browsers and Windows startup

Use **Unpair this browser** in Studio while the helper is running to revoke the public-key record and delete the browser key. A rejected/offline revocation is reported rather than falsely claiming the device was revoked. Pairing is specific to the browser profile and Studio origin: sanity.io and the direct Studio address need separate approvals. Clearing browser storage loses its key and requires pairing again. Browser-side malicious code on an approved origin could still use a stored signing key, so keep the browser and Studio updated; non-extractable does not mean immune to malicious code.

This PC's helper starts at Windows sign-in via HKCU Software/Microsoft/Windows/CurrentVersion/Run, value HakadoshLocalTranslation, invoking Node in a hidden PowerShell window. It uses no admin rights and does not change PowerShell execution policy. LM Studio must still be running with the model loaded. Remove that Run value to disable startup. If the repository moves, update the startup path.

For emergency revocation, stop the helper, run `node scripts/local-translation-bridge.mjs --revoke-all`, then restart it. Trust records are in `%LOCALAPPDATA%/HakadoshMinistry/LocalTranslation/trusted-browsers.json`; these contain public keys only, not model credentials, private keys or draft text.