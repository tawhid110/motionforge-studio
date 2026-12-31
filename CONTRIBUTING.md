# Contributing

Thanks for helping improve MotionForge Studio. Keep changes focused, preserve the shared Project/Scene schema and local-first behavior, and avoid making AI or network access a requirement for core features.

## Development

1. Use Node.js and npm, then run `npm install`.
2. Start the app with `npm run dev`.
3. Before opening a pull request, run:

   ```bash
   npm run lint
   npm test
   npm run build
   ```

4. Add or update focused tests when changing behavior. Do not remove tests or weaken TypeScript checks to make a change pass.

## Pull requests

- Explain the user-visible change and any relevant tradeoffs.
- Link related issues and include screenshots for visual changes when useful.
- Keep each pull request focused and update documentation when behavior or setup changes.
- Confirm that all checks pass and that no credentials or private data are included.

## Reporting issues

Use the bug report or feature request form in the GitHub issue tracker. Include reproducible steps and relevant browser/runtime details, but do not post API keys, personal data, or other secrets.
