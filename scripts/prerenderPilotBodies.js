/**
 * Inserts build-time React markup into the approved route files
 * after the existing SEO head rewrite. Every other route stays an empty root.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  CALCULATOR_HTML_ROUTES,
  EXCLUDED_CALCULATOR_ROUTES,
  EXCLUDED_JOURNEY_ROUTES,
  JOURNEY_HTML_ROUTES,
  LEARN_LESSON_ROUTES,
  LEARN_PATH_ROUTES,
  PILOT_ROUTES,
  RETAINED_PILOT_ROUTES,
  STATIC_HTML_ROUTES,
  pilotBodyMarkers,
} from "../src/pilot/pilotRoutes.js";
import { routeHtmlPath } from "./prerenderSeoHeads.js";

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");

function assertSafeBody(routePath, html) {
  const markers = pilotBodyMarkers(routePath);
  if (!markers) {
    throw new Error(`Pilot HTML for ${routePath} is not an approved initial-HTML route`);
  }
  if ((html.match(/<h1\b/g) || []).length !== 1) {
    throw new Error(`Pilot HTML for ${routePath} must contain one h1`);
  }
  if ((html.match(/<main\b/g) || []).length !== 1) {
    throw new Error(`Pilot HTML for ${routePath} must contain one main`);
  }
  if (!html.includes("<h1") && !html.includes("<h2")) {
    throw new Error(`Pilot HTML for ${routePath} has no heading`);
  }
  for (const marker of markers) {
    if (!html.includes(marker)) {
      throw new Error(`Pilot HTML for ${routePath} is missing “${marker}”`);
    }
  }
  if (/<script\b/i.test(html)) {
    throw new Error(`Pilot HTML for ${routePath} contains a script element`);
  }
  if (/display\s*:\s*none/i.test(html)) {
    throw new Error(`Pilot HTML for ${routePath} hides content with display:none`);
  }
}

export async function writePilotBodies({ distRoot = distDir } = {}) {
  if (LEARN_LESSON_ROUTES.length !== 39) {
    throw new Error(`Expected 39 completed Learn lessons, found ${LEARN_LESSON_ROUTES.length}`);
  }
  if (
    JOURNEY_HTML_ROUTES.length !== 8
    || !JOURNEY_HTML_ROUTES.includes("/journeys/save-tax")
    || !JOURNEY_HTML_ROUTES.includes("/journeys/build-wealth")
  ) {
    throw new Error(`Expected 8 public journeys including Save Tax and Build Wealth, found ${JOURNEY_HTML_ROUTES.length}`);
  }
  if (EXCLUDED_JOURNEY_ROUTES.length !== 0) {
    throw new Error("Public journeys must stay in the initial HTML allowlist");
  }
  if (LEARN_PATH_ROUTES.length !== 8) {
    throw new Error(`Expected 8 Learn path pages, found ${LEARN_PATH_ROUTES.length}`);
  }
  if (
    STATIC_HTML_ROUTES.length !== 10
    || !STATIC_HTML_ROUTES.includes("/")
    || !STATIC_HTML_ROUTES.includes("/calculators")
    || STATIC_HTML_ROUTES.includes("/guide-trial")
  ) {
    throw new Error("Static initial HTML must cover the proven public pages and omit Guide Trial");
  }
  if (PILOT_ROUTES.length !== 87 || PILOT_ROUTES.includes("/guide-trial")) {
    throw new Error(`Expected 87 initial HTML routes, found ${PILOT_ROUTES.length}`);
  }
  if (RETAINED_PILOT_ROUTES.length !== 1 || RETAINED_PILOT_ROUTES[0] !== "/gst-calculator") {
    throw new Error("The GST calculator must remain the retained calculator route");
  }
  if (
    CALCULATOR_HTML_ROUTES.length !== 22
    || !CALCULATOR_HTML_ROUTES.includes("/gst-calculator")
    || !CALCULATOR_HTML_ROUTES.includes("/emi-calculator")
    || !CALCULATOR_HTML_ROUTES.includes("/advanced-investment-calculator")
    || !CALCULATOR_HTML_ROUTES.includes("/salary-calculator")
  ) {
    throw new Error(`Expected 22 calculator routes including GST, EMI, Advanced Investment, and Salary, found ${CALCULATOR_HTML_ROUTES.length}`);
  }
  if (EXCLUDED_CALCULATOR_ROUTES.length !== 0) {
    throw new Error("Safe public calculators must stay in the initial HTML allowlist");
  }
  if (new Set(PILOT_ROUTES).size !== PILOT_ROUTES.length) {
    throw new Error("Initial HTML routes must stay unique");
  }
  const serverEntry = path.join(distRoot, "server", "entry-server.js");
  const serverModule = await import(pathToFileURL(serverEntry).href);
  const written = [];

  for (const routePath of PILOT_ROUTES) {
    const target = routeHtmlPath(distRoot, routePath);
    const template = await readFile(target, "utf8");
    if (!template.includes('<div id="root"></div>')) {
      throw new Error(`Pilot route ${routePath} must start from the empty SEO root`);
    }

    const first = serverModule.renderPilotRoute(routePath);
    const second = serverModule.renderPilotRoute(routePath);
    if (first.html !== second.html || first.insightDate !== second.insightDate) {
      throw new Error(`Pilot render for ${routePath} was not deterministic`);
    }
    assertSafeBody(routePath, first.html);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(first.insightDate)) {
      throw new Error(`Pilot insight date for ${routePath} is not a calendar date`);
    }

    const next = template.replace(
      '<div id="root"></div>',
      `<div id="root" data-foinwi-hydrate="1" data-foinwi-insight-date="${first.insightDate}">${first.html}</div>`,
    );
    if (next === template || next.includes('<div id="root"></div>')) {
      throw new Error(`Pilot root replacement failed for ${routePath}`);
    }
    await writeFile(target, next);
    written.push(routePath);
  }

  return written;
}
