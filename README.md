# DSA Sheet

A focused, mobile-friendly **Data Structures & Algorithms revision sheet** built with React, Tailwind CSS, and Firebase Firestore. Designed for fast revision of core patterns (**Crux**), time/space complexities, multi-approach solutions, edge cases, and visual examples—with zero custom backend.

---

## Features

- **Topic-Focused Revision**: Switch cleanly between 20 DSA topics from a single icon dropdown beside the topic banner; remembers your last active topic in `localStorage`.
- **Fast Filtering**: Filter within a topic by title, crux, or tag, difficulty (`All`, `Easy`, `Medium`, `Hard` — compact color-dot dropdown on mobile), and tag dropdown.
- **Revision-First Drawer**:
  - Sticky **Prev / Next** navigation at the top (plus `ArrowLeft` / `ArrowRight` keyboard shortcuts).
  - Compact header with difficulty, **Best Time · Space**, and problem link icon.
  - **Approach tabs** and **Code Viewer** at the top—featuring line numbers, syntax highlighting, line-wrap toggle (on by default), copy button, and a **fullscreen code mode**.
  - **Approach**, **Crux**, **Edge cases & mistakes**, **Follow-ups**, plus collapsed-by-default **Problem statement** and **Examples**.
  - Mobile **left-to-right swipe-to-close** (preserves left-edge browser back gesture and horizontal code scroll) and mobile **Back** handling with an exit confirmation prompt at home.
- **Visual Example Renderer**: Renders Arrays, Linked Lists (with cycle detection), Matrices/Intervals, Binary Trees (SVG from LeetCode level-order arrays), Graphs, Stacks, Queues, and Text from clean JSON. See [ADDING_QUESTIONS.md](./ADDING_QUESTIONS.md).
- **Theme & Font Settings**:
  - 6 presets (**Clean Sheet**, **Paper Notes**, **Retro Arcade**, **Midnight Terminal**, **Nordic Frost**, **Matcha Studio**), plus custom Light/Dark/System mode, accent colors, and 5 font styles—saved in `localStorage` and applied before first paint.
- **Cache & Admin Tools**:
  - 1-hour `localStorage` question cache to minimize Firestore reads, with public **Clear questions cache** and **Clear all cache** buttons in Settings.
  - Google Auth admin mode (discreet **Admin** trigger in the footer) with **Add / Edit / Delete**, **Seed sample questions**, and **Delete all** (with confirmation).
- **PWA Ready**: Includes `public/manifest.webmanifest` and `192×192` / `512×512` app icons with dynamic `theme-color` syncing.

---

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS 3, Lucide React
- **Backend / Auth**: Firebase v10 (Cloud Firestore + Google Authentication)
- **Hosting**: Vercel (`vercel.json` SPA rewrite included) or GitHub Pages

---

## Project Structure

```text
public/
├── icons/
│   ├── dsa-icon.png
│   ├── icon-192.png
│   └── icon-512.png
└── manifest.webmanifest
src/
├── components/
│   ├── CodeViewer.jsx       # Syntax-highlighted code viewer, wrap, copy, fullscreen
│   ├── ExampleBlock.jsx     # Visual renderer (array, linked list, matrix, tree, graph, stack, queue)
│   ├── FilterBar.jsx        # Search, difficulty filter, tag dropdown
│   ├── Footer.jsx           # Low-profile admin login trigger
│   ├── Header.jsx           # Logo/title, settings toggle, signed-in admin buttons
│   ├── QuestionDrawer.jsx   # Slide-over revision drawer with sticky pager & swipe-to-close
│   ├── QuestionForm.jsx     # Admin modal for creating/editing questions & examples
│   ├── QuestionList.jsx     # Numbered question cards
│   ├── SettingsPage.jsx     # Theme presets, fonts, cache controls, admin Firestore tools
│   ├── TagBadge.jsx         # Question tag pill
│   ├── TopicBar.jsx         # Topic switcher dropdown
│   ├── TopicHero.jsx        # Active topic banner
│   └── TopicIcon.jsx        # Lucide icon resolver for topics
├── constants/
│   ├── questions.js         # Difficulty levels, languages, example types
│   ├── settings.js          # Theme presets, palettes, font styles
│   ├── topics.js            # 20 ordered DSA topics & metadata
│   └── ui.js                # Shared Tailwind UI token classes
├── data/
│   └── seed.json            # Sample questions with statements, examples & solutions
├── hooks/
│   ├── useAdmin.js          # Firebase Google Auth + admin email check
│   ├── useQuestions.js      # Firestore fetch/cache & CRUD actions
│   └── useSettings.js       # Theme & font persistence
├── services/
│   ├── firebase.js          # Firebase app, Firestore, and Auth initialization
│   └── questionsApi.js      # Firestore CRUD, batched seed/clear, nested-array codec
├── styles/
│   └── global.css           # Tailwind directives, CSS theme variables, syntax highlight tokens
├── utils/
│   └── highlight.js         # Lightweight syntax highlighter
├── App.jsx                  # Main layout, history back-navigation & exit prompt
└── main.jsx                 # Entry point
```

---

## Setup From Scratch

### 1. Create & Configure Firebase
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Register a **Web App (`</>`)** and copy `apiKey`, `authDomain`, `projectId`, and `appId`.
3. Go to **Build > Authentication > Sign-in method** and enable **Google**.
4. Go to **Build > Firestore Database** and create a database.
5. In the **Rules** tab, paste [`firestore.rules`](./firestore.rules), replace `YOUR_EMAIL@gmail.com` with your admin Google email, and click **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /questions/{id} {
         allow read: if true;
         allow write: if request.auth != null
                      && request.auth.token.email == "YOUR_EMAIL@gmail.com"
                      && request.auth.token.email_verified == true;
       }
     }
   }
   ```

### 2. Configure Environment Variables
Copy [`.env.example`](./.env.example) to `.env` in the project root:

```env
VITE_FB_API_KEY=your_api_key
VITE_FB_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FB_PROJECT_ID=your-project-id
VITE_FB_APP_ID=your_app_id
VITE_ADMIN_EMAIL=your-google-email@gmail.com
```

### 3. Run Locally
```bash
npm install
npm run dev
```

1. Click **Admin** in the footer and sign in with your `VITE_ADMIN_EMAIL` Google account.
2. Click **Import sample** (or open **Settings > Firebase Data > Seed sample questions**) to populate Firestore from [`src/data/seed.json`](./src/data/seed.json).

---

## Adding Questions & Examples

See **[ADDING_QUESTIONS.md](./ADDING_QUESTIONS.md)** for the full question JSON schema, valid topic names, and copy-pasteable examples for Arrays, Linked Lists, Matrices, Binary Trees, Graphs, Stacks, and Queues.

---

## Deployment

### Vercel (Recommended)
1. Push this repository to GitHub and import it in [Vercel](https://vercel.com/).
2. Add the same five `VITE_*` environment variables in Vercel Project Settings.
3. Deploy (`vercel.json` is already configured).
4. Add your deployed Vercel domain under Firebase **Authentication > Settings > Authorized domains** so Google sign-in works in production.

### GitHub Pages
Set `base: "/your-repo-name/"` in [`vite.config.js`](./vite.config.js) before running `npm run build`.
