const colorNames = ["red", "blue", "green", "orange", "purple"] as const;
const sizeNames = ["small", "large"] as const;
const alignmentNames = ["left", "center", "right"] as const;

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function safeLink(rawUrl: string) {
  const url = rawUrl.replaceAll("&amp;", "&");
  try {
    const protocol = new URL(url).protocol;
    return ["http:", "https:", "mailto:"].includes(protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

function inlineMarkdown(value: string) {
  let html = escapeHtml(value);
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(
    /\[([^\]]+)\]\(([^\s)]+)\)/g,
    (_match, label: string, rawUrl: string) => {
      const url = safeLink(rawUrl);
      return url
        ? `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label}</a>`
        : label;
    },
  );
  html = html.replace(
    /\[color:(red|blue|green|orange|purple)\]([\s\S]*?)\[\/color\]/g,
    (_match, color: (typeof colorNames)[number], content: string) =>
      `<span class="markdown-color-${color}">${content}</span>`,
  );
  html = html.replace(
    /\[size:(small|large)\]([\s\S]*?)\[\/size\]/g,
    (_match, size: (typeof sizeNames)[number], content: string) =>
      `<span class="markdown-size-${size}">${content}</span>`,
  );
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/~~([^~]+)~~/g, "<s>$1</s>");
  return html;
}

function paragraph(line: string) {
  const aligned = line.match(
    /^\[align:(left|center|right)\]([\s\S]*)\[\/align\]$/,
  );
  if (aligned) {
    return `<p class="markdown-align-${aligned[1]}">${inlineMarkdown(aligned[2]!)}</p>`;
  }
  return `<p>${inlineMarkdown(line)}</p>`;
}

// User HTML is escaped before any generated markup is added. The custom
// Markdown extensions map only to fixed classes, so note content stays safe.
export function markdownToHtml(markdown: string) {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index]!;
    if (!line.trim()) {
      index += 1;
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1]!.length;
      blocks.push(`<h${level}>${inlineMarkdown(heading[2]!)}</h${level}>`);
      index += 1;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index]!)) {
        items.push(
          `<li>${inlineMarkdown(lines[index]!.replace(/^[-*]\s+/, ""))}</li>`,
        );
        index += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index]!)) {
        items.push(
          `<li>${inlineMarkdown(lines[index]!.replace(/^\d+\.\s+/, ""))}</li>`,
        );
        index += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(`<blockquote>${inlineMarkdown(line.slice(2))}</blockquote>`);
      index += 1;
      continue;
    }
    blocks.push(paragraph(line));
    index += 1;
  }
  return blocks.join("");
}

export function renderMarkdown(markdown: string) {
  const container = document.createElement("div");
  container.className = "markdown-content";
  container.innerHTML = markdownToHtml(markdown);
  return container;
}
