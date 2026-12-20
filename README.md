<p align="center">
  <img src="docs/logo.svg" alt="PakApp logo" width="88" height="88">
</p>

<h1 align="center">PakApp</h1>

<p align="center">
  <strong>One profile for every university in Pakistan.</strong><br>
  Upload your result cards once. See your aggregate, your chances and every deadline across 10 universities and 13 Punjab medical colleges.
</p>

<p align="center">
  <a href="https://pakapp-ten.vercel.app"><strong>Open the live app</strong></a>
</p>

<p align="center">
  Built for the Banao Express 72-hour micro-app buildathon by <strong>Muhammad Anas Tahir</strong> (team The Synthesizers).
</p>

![PakApp home page](docs/screenshots/home.png)

## The problem

A student in Pakistan applying to university works out a different aggregate for every university, each with its own weights for Matric, FSc and its own entry test. O and A Level students first have to convert their grades through IBCC equivalence. Closing merits, test dates and deadlines are spread across ten websites and a dozen prep blogs. PakApp puts all of that in one place.

## What it does

| Tab | What you get |
|---|---|
| **Overview** | Your dashboard: Matric and FSc (or IBCC equivalents), how many tests you have entered, Safe, Target and Reach counts, and every programme in your fields, grouped by university, with your aggregate, last year's closing merit and your chance. |
| **My profile** | Choose Matric/FSc or O/A Levels, upload result cards (photo or PDF) and let the reader fill in your marks, pick your fields, and enter entry test, SAT or ACT scores. |
| **Universities** | All 10 universities in one list. Each one shows its own formula, your aggregate for every programme, last year's closing merit with its source, the test score you would need, and your chance. |
| **Deadlines** | Application, test and merit-list dates for every university, nearest first. |
| **Medical colleges** | MBBS at the 13 public medical colleges of Punjab: the UHS formula, your MDCAT target per college, and your chance. |

Universities covered, in this order: **LUMS, IBA Karachi, GIKI, NUST, FAST-NUCES, PIEAS, COMSATS, NED, Punjab University and Air University.**

<table>
  <tr>
    <td><img src="docs/screenshots/dashboard.png" alt="Dashboard with programmes and chances"></td>
    <td><img src="docs/screenshots/profile.png" alt="Profile with result card upload"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/universities.png" alt="Universities tab with formulas and closing merits"></td>
    <td><img src="docs/screenshots/medical.png" alt="Punjab medical colleges with MDCAT targets"></td>
  </tr>
</table>

## How it works

### Reading result cards

Upload a photo or a PDF of a Matric, FSc, O Level or A Level result. A vision-language model reads the name and marks, or each subject with its grade and exam year, and fills in the profile. The request goes through a small serverless function (`api/extract.ts`), so the API key never reaches the browser.

- Photos are shrunk to 1600 px before upload. PDFs are turned into page images in the browser with pdf.js (up to 4 pages).
- Every subject is listed. For O and A Levels, IBCC counts only the best 8 O Levels and the best 3 A Levels, and the rest are marked "Not counted".
- Model: `nvidia/nemotron-3.5-super-vl:free` through OpenRouter, with `deepseek/deepseek-v4.1-flash-1214` as the fallback.

### IBCC equivalence for O and A Levels

IBCC converts grades to marks: A 85, B 75, C 65, D 55, E 45. From the 2021 session onwards, A* is set by IBCC **for each subject and each exam year**, from 93 to 96. PakApp holds IBCC's published A* tables for O and A Levels from 2021 to 2026, and uses the exam year read from the certificate.

- **Matric equivalent:** best 8 O Levels out of 800, scaled to 1100 (IBCC's worked example: 750/800 x 1100 = 844).
- **FSc equivalent:** the same 8 O Levels plus the best 3 A Levels, out of 1100.

### Aggregates

Each university's own published weights are used, for example:

| University | Matric | FSc | Test |
|---|---|---|---|
| NUST | 10% | 15% | 75% (NET, or SAT/ACT) |
| FAST-NUCES | 10% | 40% | 50% (NU test) |
| COMSATS | 10% | 40% | 50% (NTS NAT) |
| GIKI | 15% | | 85% (GIKI test) |
| PIEAS | 15% | 25% | 60% |
| NED | | 40% | 60% |
| UHS medical colleges | 10% | 40% | 50% (MDCAT) |

LUMS and IBA admit by overall review, so PakApp shows whether you meet their published minimum marks (Eligible or Not eligible) instead of a score.

### Chances

Your aggregate is compared with last year's closing merit for the same programme:

- **Safe:** 2 or more points above. **Target:** within 2 points. **Reach:** 2 or more points below. Medical colleges use 1 point, because their merits sit very close together.
- **The percentage** is an estimate from a smooth curve: level with the closing merit is 50%, 2 points above is about 73%. It never shows more than 97% or less than 3%, because cut-offs move every year.
- If a test score is missing, PakApp shows the score you would need instead.

## Where the numbers come from

Official university sources come first. A prep site is used only where the university publishes nothing, and every closing merit in the app is labelled **Official** or **Prep site** with a link to its source.

| Source | Closing merits |
|---|---|
| [UHS, thirteenth and final MBBS selection list 2025-26](https://www.uhs.edu.pk/13selecionlistpublicom25.php) | **Official.** All 13 Punjab medical colleges: the lowest open-merit aggregate at each college. |
| [Punjab University, merit of last year 2025](https://pu.edu.pk/downloads/Merit-of-Last-Year-2025.pdf) | **Official.** 12 programmes. |
| [Air University, Fall 2026 closing merits](https://www.au.edu.pk/pdf/Fall_2026_CS_Engg_Closing_Updated.pdf) | **Official.** 14 programmes. |
| [COMSATS Islamabad, Spring 2025 closing merits](https://ww2.comsats.edu.pk/ciitblogs/files/merit-list-2nd-2025/Closing-merits-Spring-2025.pdf) and [COMSATS Lahore, Fall 2026](https://lahore.comsats.edu.pk/news/merit.aspx) | **Official.** 12 of 15 programmes. |
| Prep sites (parhlai.com, maqsad.io, tayarishayari.com and others) | NUST, FAST-NUCES and GIKI, which publish no closing aggregates on their own sites, plus 3 COMSATS programmes. |

Formulas, eligibility rules and deadlines come from each university's admissions pages, and IBCC equivalence from [ibcc.edu.pk](https://ibcc.edu.pk/?p=5225). PIEAS and NED publish no closing merits, so PakApp shows your aggregate for them without a chance.

## Privacy

- Nothing is stored. Every page refresh starts from a clean profile, and there are no accounts.
- A result card is sent to the reader only when you upload it, and only to read the marks.
- The sample student, Ali, and his result cards are made up and marked "Sample for demonstration only".

## Tech stack

- **React 19** and **TypeScript**, built with **Vite 8**
- **Tailwind CSS v4** for styling, **Motion** for transitions, **Phosphor** icons, Plus Jakarta Sans
- **pdf.js** to turn PDF certificates into images in the browser
- **OpenRouter** vision models for reading result cards, behind a **Vercel** serverless function
- Hosted on **Vercel**

## Run it locally

You need Node.js 20 or newer and an [OpenRouter](https://openrouter.ai) API key (only for reading result cards; everything else works without it).

```bash
git clone https://github.com/MuhammadAnasTahir/PakApp.git
cd PakApp
npm install
```

Create a file called `.env.local` in the project folder. It is gitignored, so it never reaches GitHub:

```bash
OPENROUTER_API_KEY=your-key-here
OPENROUTER_MODEL=nvidia/nemotron-3.5-super-vl:free
OPENROUTER_FALLBACK_MODEL=deepseek/deepseek-v4.1-flash-1214
```

Then start it and open http://localhost:5173:

```bash
npm run dev
```

The Vite dev server also serves `/api/extract` locally, so the reader works the same as on Vercel.

## Deploy

```bash
npm i -g vercel
vercel link
vercel env add OPENROUTER_API_KEY production
vercel deploy --prod
```

## Project structure

```
api/extract.ts            Serverless function that reads result cards through OpenRouter
src/App.tsx               Tabs, profile state and navigation
src/components/           Overview, Profile, Universities, Deadlines and Medical tabs, upload and UI parts
src/lib/merit.ts          Aggregates, IBCC equivalence, eligibility and chance estimates
src/lib/pdf.ts            PDF pages to images with pdf.js
src/data/universities.json  Formulas, programmes, closing merits, deadlines, IBCC tables, with sources
public/logos/             University and medical college logos
public/samples/           The sample student's made-up result cards
```

## Limitations

- Closing merits are last year's figures. This year's will differ.
- NUST, FAST-NUCES and GIKI closing merits come from prep sites, because these universities publish none on their own websites.
- The chance percentage is an estimate, not a prediction from admissions data.

## Author

**Muhammad Anas Tahir**, team The Synthesizers. Built for the Banao Express buildathon, December 2026.
