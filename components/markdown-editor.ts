import { el } from "../utils/dom";
import { renderMarkdown } from "../utils/markdown";

export interface MarkdownEditorOptions {
  initialValue?: string;
  saveLabel: string;
  onSave: (value: string) => Promise<void>;
  onCancel?: () => void;
}

type ToolbarAction = {
  label: string;
  title: string;
  prefix: string;
  suffix: string;
  placeholder: string;
};

const actions: ToolbarAction[] = [
  {
    label: "B",
    title: "Bold",
    prefix: "**",
    suffix: "**",
    placeholder: "bold text",
  },
  {
    label: "I",
    title: "Italic",
    prefix: "*",
    suffix: "*",
    placeholder: "italic text",
  },
  {
    label: "H2",
    title: "Heading",
    prefix: "## ",
    suffix: "",
    placeholder: "Heading",
  },
  {
    label: "Link",
    title: "Link",
    prefix: "[",
    suffix: "](https://)",
    placeholder: "link text",
  },
  {
    label: "Red",
    title: "Red text",
    prefix: "[color:red]",
    suffix: "[/color]",
    placeholder: "red text",
  },
  {
    label: "Blue",
    title: "Blue text",
    prefix: "[color:blue]",
    suffix: "[/color]",
    placeholder: "blue text",
  },
  {
    label: "S",
    title: "Small text",
    prefix: "[size:small]",
    suffix: "[/size]",
    placeholder: "small text",
  },
  {
    label: "L",
    title: "Large text",
    prefix: "[size:large]",
    suffix: "[/size]",
    placeholder: "large text",
  },
  {
    label: "Left",
    title: "Align left",
    prefix: "[align:left]",
    suffix: "[/align]",
    placeholder: "left aligned text",
  },
  {
    label: "Center",
    title: "Align center",
    prefix: "[align:center]",
    suffix: "[/align]",
    placeholder: "centered text",
  },
  {
    label: "Right",
    title: "Align right",
    prefix: "[align:right]",
    suffix: "[/align]",
    placeholder: "right aligned text",
  },
];

export function markdownEditor(options: MarkdownEditorOptions) {
  const textarea = el("textarea", {
    className: "markdown-input",
    placeholder: "Write a private note in Markdown",
    "aria-label": "Markdown note editor",
  }) as HTMLTextAreaElement;
  textarea.value = options.initialValue ?? "";
  const preview = el("div", { className: "markdown-preview" });
  const renderPreview = () => {
    preview.replaceChildren(
      el("strong", { className: "markdown-preview-label", text: "Preview" }),
      renderMarkdown(textarea.value),
    );
  };
  const apply = (action: ToolbarAction) => {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.slice(start, end) || action.placeholder;
    textarea.setRangeText(
      `${action.prefix}${selected}${action.suffix}`,
      start,
      end,
      "select",
    );
    textarea.focus();
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const toolbar = el("div", {
    className: "markdown-toolbar",
    "aria-label": "Markdown formatting",
  });
  actions.forEach((action) =>
    toolbar.append(
      el(
        "button",
        {
          type: "button",
          title: action.title,
          "aria-label": action.title,
          onClick: () => apply(action),
        },
        action.label,
      ),
    ),
  );
  textarea.addEventListener("input", renderPreview);
  renderPreview();

  const save = async () => {
    const value = textarea.value.trim();
    if (!value) return;
    await options.onSave(value);
  };
  const editor = el(
    "div",
    { className: "markdown-editor" },
    toolbar,
    textarea,
    preview,
    el(
      "div",
      { className: "markdown-editor-actions" },
      el(
        "button",
        {
          className: "primary-button",
          type: "button",
          onClick: () => void save(),
        },
        options.saveLabel,
      ),
      options.onCancel
        ? el(
            "button",
            {
              className: "secondary-button",
              type: "button",
              onClick: options.onCancel,
            },
            "Cancel",
          )
        : null,
    ),
  );
  return editor;
}
