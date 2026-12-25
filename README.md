# Prakyat Shetty, portfolio

[prakyats.me](https://prakyats.me): a boat trip through a stone valley, from night to sunrise, passing one monument for each project. Built with React, TypeScript, three.js and Vite.

## Run it

```bash
npm install
npm run dev
```

`npm test`, `npm run lint` and `npm run build` check it.

## Where things are

- `src/data`: all project text, links and contact details. Most edits happen here.
- `src/scene`: the 3D valley. `keyframes.ts` holds the camera and light for each stop.
- `src/pages`, `src/components`: the pages themselves.
- `public/stills`, `public/social`: images rendered from the scene, for devices that cannot run it and for link previews. After changing the scene, render them again with `npm run stills` (needs `npx playwright install chromium` once).

## Contact form

The form appears once `VITE_CONTACT_ENDPOINT` is set to the address of a form service such as [Formspree](https://formspree.io). Set it in Vercel under Settings, Environment Variables, then deploy again. Until then, visitors see the email address and a copy button.
