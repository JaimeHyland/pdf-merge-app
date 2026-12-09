# Project guidance

## Project and scope

- This is a browser-based PDF merger built with Next.js App Router, React, TypeScript, Tailwind CSS and pdf-lib. Work with the existing architecture and keep changes simple and proportionate.
- Preserve the site's privacy promise: process documents locally in the browser. Do not introduce uploads, accounts, a backend, tracking or additional document tools unless explicitly requested.
- Treat the working tree as authoritative; verify relevant files before editing and preserve unrelated changes. Respect supplied text and scope instructions.
- Preserve responsive layouts and keyboard accessibility. Avoid unnecessary dependencies, speculative abstractions and unrelated refactoring.

## Workflow and validation

- Keep work tightly scoped and economical. Read only relevant material, batch independent checks, reuse valid results and avoid frequent polling. Do not delegate unless explicitly requested.
- Before running automated tests, identify the specific tests that cover the change and why; run only those unless a broader run is requested. Select builds and other checks according to the actual risk; documentation and minor presentation changes generally do not need a build.
- Do not open browser pages, take screenshots or perform visual walkthroughs of the development site; the user reviews it. For substantial user-facing changes, provide concise manual checks with preconditions, steps and expected results where useful.
- Do not stage, commit, push or deploy without separate authorization. Preserve unrelated work and never rewrite history without explicit approval.

## Communication

- Report what changed, relevant checks and their actual results, and any material outstanding issues. Keep reports concise and do not claim unverified outcomes.
- Copy each completed report to the Windows clipboard before sending it, unless the user explicitly says otherwise. Copy the complete report without secrets using a standalone PowerShell Set-Clipboard call, then read it back to verify. After verifying the copy, finish every report with an explicit confirmation that it was copied to the clipboard. If clipboard access fails, say so instead of claiming success.
- Before substantial extra investigation or expensive work outside the request, explain why and obtain agreement; proceed with routine authorized work without asking.
