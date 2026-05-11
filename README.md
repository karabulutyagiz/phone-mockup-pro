# Phone Mockup Pro

Phone Mockup Pro is a browser-based mockup editor for creating polished iPhone product visuals from screenshots. It focuses on a simple workflow: upload screenshots, adjust the phone framing, choose a background style, and export clean PNG assets in common social/app-store sizes.

## Why I Built It

I built this project to solve a practical design/developer workflow problem: quickly producing good-looking app presentation images without opening a separate design tool. The project demonstrates client-side image handling, canvas rendering, responsive UI composition, and export-focused product thinking in a Next.js application.

## Features

- Upload one or multiple PNG, JPG, or WebP images
- Smart initial crop placement for uploaded screenshots
- Drag and zoom controls for precise screenshot positioning
- iPhone device template selection
- Multiple device color options
- Background presets with generated canvas gradients and glow effects
- Export presets for story, square, tall, and App Store-style dimensions
- Single PNG export and batch export support
- Responsive editor layout for desktop and smaller screens

## Tech Stack

- Next.js 15
- React 18
- TypeScript
- Tailwind CSS
- HTML Canvas API

## Technical Highlights

- The mockup is rendered directly with the Canvas API instead of relying on static exported images.
- Uploaded images are loaded in the browser with `FileReader` and kept client-side.
- Device geometry, screen clipping, background generation, and export presets are separated into `src/lib/mockup.ts`.
- Export output is generated from a hidden canvas at the selected target resolution.
- The UI is built with reusable panel/control patterns while keeping the core editor flow straightforward.

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Project Structure

```text
src/app/page.tsx      Main editor interface and user interactions
src/lib/mockup.ts     Canvas rendering, device templates, backgrounds, export helpers
public/frames/        Device/frame assets
```

## Notes

This project runs entirely in the browser. Uploaded screenshots are not sent to a backend, which keeps the workflow fast and private.
