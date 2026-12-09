This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Share the project with ChatGPT

Run `python scripts/export_for_chatgpt.py` to create `chatgpt-project-export.txt` in the project root. Upload that file to ChatGPT along with your question. The export includes Git-tracked and unignored text files, excluding dependencies, build output, the lockfile, default Next.js images, and common secret files. Review it for sensitive information before sharing. Python 3 and Git must be installed. To choose another output path, run `python scripts/export_for_chatgpt.py path/to/output.txt`.


## PDF tools and compatibility

PDF files are processed locally in the browser. Merge, reorder and delete produce a new PDF; split produces a ZIP of PDFs. PDF.js renders previews only, and the original files are not changed.

PDF features cannot be guaranteed to survive editing. Links, annotations, interactive forms, bookmarks, metadata, attachments and accessibility structures may be lost or stop working, and digital signatures may become invalid. Encrypted or damaged PDFs may not be supported. Keep the original and check the result. Large documents or ZIPs may require substantial browser memory.

To manually check the tools, use a small multi-page PDF and two separate PDFs: merge the two files, reorder and delete pages in the multi-page file, and split it using individual pages, boundaries and overlapping ranges. Download each output and check page order and contents in a PDF viewer. Repeat with keyboard controls and a narrow viewport; check that a changed selection requires confirmation again. Test feature-rich documents separately and verify results in multiple viewers.
