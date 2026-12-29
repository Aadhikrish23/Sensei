import puppeteer from "puppeteer";
import { setting } from "../lib/settings.js";

type Transcript = {
  question: string;
  answer: string;
  score: number | null;
  missing: string[];
};

// Which interview this was. The time zone is the reader's, sent by the page.
type Interview = { category: string; startedAt: Date; timeZone?: string };

const when = (date: Date, timeZone = "UTC"): string => {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
      timeZoneName: "short",
    }).format(date);
  } catch {
    // Not a time zone this server knows.
    return when(date);
  }
};

// Named as on the reports page.
const nameOf = (category: string) =>
  `${category.charAt(0).toUpperCase()}${category.slice(1)} interview`;

// Everything interpolated into the report is user- or model-written text.
const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const list = (items: unknown) =>
  Array.isArray(items) && items.length
    ? `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
    : "<p><em>None noted</em></p>";

const paragraph = (text: unknown) =>
  typeof text === "string" && text.trim()
    ? `<p>${escapeHtml(text)}</p>`
    : "<p><em>None noted</em></p>";

const score = (value: unknown) => (Number(value) || 0).toFixed(1);

// Drawn as static SVG so the PDF renderer needs neither scripts nor network.
const radarChart = (axes: [string, number][]) => {
  const size = 360;
  const centre = size / 2;
  const radius = 120;

  const point = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    const distance = (Math.min(Math.max(value, 0), 10) / 10) * radius;
    return [
      centre + Math.cos(angle) * distance,
      centre + Math.sin(angle) * distance,
    ];
  };

  const polygon = (values: number[]) =>
    values
      .map((v, i) => point(i, v).map((n) => n.toFixed(1)).join(","))
      .join(" ");

  const rings = [2, 4, 6, 8, 10]
    .map(
      (level) =>
        `<polygon points="${polygon(axes.map(() => level))}" fill="none" stroke="#ddd"/>`,
    )
    .join("");

  const labels = axes
    .map(([label], i) => {
      const [x, y] = point(i, 10);
      const dx = Math.sign(Math.round(x - centre));
      const dy = Math.sign(Math.round(y - centre));
      const anchor = dx > 0 ? "start" : dx < 0 ? "end" : "middle";
      return `<text x="${x + dx * 8}" y="${y + dy * 14 + 4}" text-anchor="${anchor}" font-size="12">${label}</text>`;
    })
    .join("");

  return `<svg width="${size + 160}" height="${size}" viewBox="-80 0 ${size + 160} ${size}">
    ${rings}
    <polygon points="${polygon(axes.map(([, v]) => v))}" fill="rgba(44,62,80,0.25)" stroke="#2c3e50" stroke-width="2"/>
    ${labels}
  </svg>`;
};

export const buildReportHtml = (
  report: any,
  summary: any,
  transcripts: Transcript[],
  interview: Interview,
) => `
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: Arial, sans-serif; padding: 40px; color: #1c1c1c; }
  h1 { color: #2c3e50; }
  h2 { margin-top: 25px; }
  .section { margin-bottom: 20px; }
  .card { padding: 15px; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 15px; }
  .timeline { border-left: 3px solid #2c3e50; padding-left: 15px; }
  .timeline-item { margin-bottom: 20px; }
  .answer { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
</head>
<body>

<h1>Sensei Interview Evaluation</h1>
<p>${escapeHtml(nameOf(interview.category))}, ${escapeHtml(when(interview.startedAt, interview.timeZone))}</p>

<div class="section">
  <h2>Candidate Score</h2>
  <div class="card">Overall Score: ${Math.round(Number(summary.overallScore) || 0)} / 100</div>
</div>

<div class="section">
  <h2>Skill Breakdown (out of 10)</h2>
  <ul>
    <li>Technical: ${score(summary.technicalAvg)}</li>
    <li>Depth: ${score(summary.depthAvg)}</li>
    <li>Communication: ${score(summary.communicationAvg)}</li>
    <li>Relevance: ${score(summary.relevanceAvg)}</li>
  </ul>
</div>

<div class="section">
  <h2>Skill Radar Chart</h2>
  ${radarChart([
    ["Technical", Number(summary.technicalAvg) || 0],
    ["Depth", Number(summary.depthAvg) || 0],
    ["Communication", Number(summary.communicationAvg) || 0],
    ["Relevance", Number(summary.relevanceAvg) || 0],
  ])}
</div>

<div class="section"><h2>Strengths</h2>${list(report.strengths)}</div>
<div class="section"><h2>Weaknesses</h2>${list(report.weaknesses)}</div>
<div class="section"><h2>Technical Depth Feedback</h2>${paragraph(report.technical_depth_feedback)}</div>
<div class="section"><h2>Communication Feedback</h2>${paragraph(report.communication_feedback)}</div>
<div class="section"><h2>Improvement Plan</h2>${list(report.improvement_plan)}</div>

<div style="page-break-after:always;"></div>

<h1>Interview Transcript</h1>

<div class="timeline">
${transcripts
  .map(
    (t, index) => `
  <div class="timeline-item">
    <h3>Question ${index + 1}${t.score === null ? "" : `, ${t.score} / 10`}</h3>
    <p>${escapeHtml(t.question)}</p>
    <h4>Candidate Answer</h4>
    <p class="answer">${t.answer ? escapeHtml(t.answer) : "<em>Not answered</em>"}</p>
    <h4>Missing Points</h4>
    ${list(t.missing)}
  </div>`,
  )
  .join("")}
</div>

</body>
</html>
`;

export const generateInterviewReportPDF = async (
  report: any,
  summary: any,
  transcripts: Transcript[],
  interview: Interview,
) => {
  const html = buildReportHtml(report, summary, transcripts, interview);

  const browser = await puppeteer.launch({
    headless: true,
    // A server without the browser puppeteer downloads names its own.
    executablePath: setting("REPORT_BROWSER_PATH") || undefined,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
  });

  try {
    const page = await browser.newPage();

    // Defence in depth: the report is static, so allow no scripts and no requests.
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      if (request.url().startsWith("data:")) request.continue();
      else request.abort();
    });

    await page.setContent(html, { waitUntil: "load" });

    return await page.pdf({ format: "A4", printBackground: true });
  } finally {
    await browser.close();
  }
};
