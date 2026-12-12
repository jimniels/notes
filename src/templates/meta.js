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

  const suffix = ` | ${siteName}`;
  let ogTitle = title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
  let ogType = "website";
  /** @type {string[]} */
  const extra = [];

  if (note) {
    ogTitle = note.title;
    ogType = "article";
    description = description || excerpt(note.content_html);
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
    tag("property", "og:image", `${baseUrl}/og-image.png`),
    tag(
      "property",
      "og:image:alt",
      "White hand-drawn JN monogram inside a circle on a bright blue background"
    ),
    tag("property", "og:type", ogType),
    ...extra,
    tag("name", "twitter:card", "summary_large_image"),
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
  // Keep blockquote boundaries distinct from quotes in the author's text.
  const open = "\uE000";
  const close = "\uE001";
  const text = decodeEntities(
    String(html || "")
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<blockquote\b[^>]*>/gi, " " + open)
      .replace(/<\/blockquote>/gi, close + " ")
      .replace(/<\/?(?:p|br|li|div|h[1-6]|pre|hr)\b[^>]*>/gi, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\s+/g, " ")
    .replaceAll(open + " ", open)
    .replaceAll(" " + close, close)
    .trim();

  const chars = Array.from(text);
  let result = text;
  if (chars.length > max) {
    let end = max - 1;
    const depth = () => chars.slice(0, end).reduce(
      (n, c) => n + (c === open ? 1 : c === close ? -1 : 0), 0
    );
    while (end + depth() >= max) end--;
    const space = chars.lastIndexOf(" ", end);
    if (space > max * 0.6) end = space;
    while (end && chars[end - 1] === open) end--;
    const prefix = chars.slice(0, end).join("").replace(/[\s.,;:!?—–-]+$/, "");
    result = prefix + "…" + close.repeat(depth());
  }
  return result.replaceAll(open, "“").replaceAll(close, "”");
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
