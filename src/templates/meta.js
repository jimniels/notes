// @ts-check

/**
 * Builds the <meta name="description"> and Open Graph tags for a page.
 *
 * @param {Object} page
 * @param {string} page.siteName - e.g. "Jim Nielsen’s Notes"
 * @param {string} page.baseUrl - e.g. "https://notes.jim-nielsen.com"
 * @param {string} page.title - The page's <title>
 * @param {string} [page.path] - Path of the page, e.g. `/n/2025-01-01-1200/`
 * @param {string} [page.description] - Explicit description for the page
 * @param {import("../../types").Note} [page.note] - When the page is a single note
 * @returns {string}
 */
export default function meta({
  siteName,
  baseUrl,
  title,
  path,
  description,
  note,
}) {
  baseUrl = String(baseUrl).replace(/\/$/, "");
  const url = baseUrl + (path || "/");

  let ogTitle = title;
  let ogType = "website";
  let image = "";
  /** @type {string[]} */
  const extra = [];

  if (note) {
    ogTitle = note.title;
    ogType = "article";
    description = description || excerpt(note.content_html);
    image = firstImage(note.content_html, baseUrl);
    extra.push(tag("property", "article:published_time", note.date_published));
    for (const t of note.tags || []) {
      extra.push(tag("property", "article:tag", t));
    }
  }

  description = description || "";

  return [
    tag("name", "description", description),
    `<link rel="canonical" href="${escapeAttr(url)}" />`,
    tag("property", "og:site_name", siteName),
    tag("property", "og:title", ogTitle),
    tag("property", "og:description", description),
    tag("property", "og:url", url),
    tag("property", "og:type", ogType),
    image ? tag("property", "og:image", image) : "",
    ...extra,
    tag("name", "twitter:card", image ? "summary_large_image" : "summary"),
  ]
    .filter(Boolean)
    .join("\n    ");
}

/**
 * Plain-text excerpt of some HTML, trimmed at a word boundary.
 * @param {string} html
 * @param {number} [max]
 */
export function excerpt(html, max = 160) {
  const text = decodeEntities(
    String(html || "")
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (
    (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(
      /[\s.,;:!?—–-]+$/,
      ""
    ) + "…"
  );
}

/**
 * Absolute URL of the first <img> in some HTML, if any.
 * @param {string} html
 * @param {string} baseUrl
 */
function firstImage(html, baseUrl) {
  const match = String(html || "").match(/<img[^>]*\ssrc=["']([^"']+)["']/i);
  if (!match) return "";
  const src = decodeEntities(match[1]);
  try {
    return new URL(src, baseUrl + "/").href;
  } catch {
    return "";
  }
}

/** @param {string} str */
function decodeEntities(str) {
  /** @type {Record<string, string>} */
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return str.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
    if (code[0] === "#") {
      const n =
        code[1] === "x" || code[1] === "X"
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
      return Number.isNaN(n) ? m : String.fromCodePoint(n);
    }
    return named[code.toLowerCase()] ?? m;
  });
}

/** @param {string} str */
function escapeAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * @param {"name" | "property"} attr
 * @param {string} key
 * @param {string} value
 */
function tag(attr, key, value) {
  return `<meta ${attr}="${key}" content="${escapeAttr(value)}" />`;
}
