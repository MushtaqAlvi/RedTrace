// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { markdownEditor } from "../components/markdown-editor";
import { markdownToHtml } from "../utils/markdown";

describe("Markdown notes", () => {
  it("renders supported styles while escaping unsafe note HTML and links", () => {
    const html = markdownToHtml(
      "## Heading\n**Bold** [safe](https://example.com) [bad](javascript:alert(1))\n[color:red]Red[/color] [size:large]Large[/size]\n[align:center]Centered[/align]\n<script>alert(1)</script>",
    );
    expect(html).toContain("<h2>Heading</h2>");
    expect(html).toContain("<strong>Bold</strong>");
    expect(html).toContain('href="https://example.com"');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain("markdown-color-red");
    expect(html).toContain("markdown-size-large");
    expect(html).toContain("markdown-align-center");
    expect(html).toContain("&lt;script&gt;");
  });

  it("uses the toolbar to update Markdown and its live preview", () => {
    const editor = markdownEditor({
      saveLabel: "Save note",
      onSave: async () => undefined,
    });
    document.body.append(editor);
    const textarea =
      editor.querySelector<HTMLTextAreaElement>(".markdown-input")!;
    const bold = [
      ...editor.querySelectorAll<HTMLButtonElement>(".markdown-toolbar button"),
    ].find((button) => button.title === "Bold")!;
    bold.click();
    expect(textarea.value).toBe("**bold text**");
    expect(editor.querySelector(".markdown-content strong")?.textContent).toBe(
      "bold text",
    );
  });
});
