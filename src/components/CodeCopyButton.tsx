"use client";

import { useEffect, useRef, useState } from "react";

export function CodeCopyButton() {
  const [message, setMessage] = useState("");
  const timeoutRef = useRef<number | null>(null);
  useEffect(() => {
    const blocks = document.querySelectorAll<HTMLElement>(".prose pre");
    const cleanups: (() => void)[] = [];

    blocks.forEach((block) => {
      if (block.parentElement?.classList.contains("code-block")) return;
      const code = block.querySelector("code");
      const languageClass = [...(code?.classList ?? [])].find((name) => name.startsWith("language-"));
      const language = languageClass?.replace("language-", "") ?? "code";
      const languageNames: Record<string, string> = {
        bash: "Bash",
        css: "CSS",
        diff: "Diff",
        html: "HTML",
        javascript: "JavaScript",
        js: "JavaScript",
        json: "JSON",
        php: "PHP",
        python: "Python",
        rust: "Rust",
        sql: "SQL",
        ts: "TypeScript",
        typescript: "TypeScript",
        tsx: "TSX",
        yaml: "YAML",
      };
      const languageLabel = document.createElement("span");
      languageLabel.className = "code-language-label";
      languageLabel.textContent = languageNames[language] ?? language.toUpperCase();
      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy-button";
      button.setAttribute("aria-label", "Sao chép mã");
      button.title = "Sao chép mã";
      button.innerHTML = '<span class="code-copy-icon"></span><span class="code-copy-label">Sao chép</span>';

      const copy = async () => {
        const code = block.querySelector("code")?.textContent ?? block.textContent ?? "";
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(code);
          } else {
            const textarea = document.createElement("textarea");
            textarea.value = code;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.append(textarea);
            textarea.select();
            document.execCommand("copy");
            textarea.remove();
          }
          button.classList.add("is-copied");
          setMessage("Đã sao chép mã");
          button.setAttribute("aria-label", "Đã sao chép mã");
          button.title = "Đã sao chép mã";
          button.querySelector(".code-copy-label")!.textContent = "Đã sao chép";
          timeoutRef.current = window.setTimeout(() => {
            button.classList.remove("is-copied");
            button.setAttribute("aria-label", "Sao chép mã");
            button.title = "Sao chép mã";
            button.querySelector(".code-copy-label")!.textContent = "Sao chép";
            setMessage("");
          }, 1600);
        } catch {
          setMessage("Không thể copy đoạn code");
          button.querySelector(".code-copy-label")!.textContent = "Thất bại";
        }
      };

      button.addEventListener("click", copy);
      const wrapper = document.createElement("div");
      wrapper.className = "code-block";
      const header = document.createElement("div");
      header.className = "code-block-header";
      header.append(languageLabel, button);
      block.parentNode?.insertBefore(wrapper, block);
      wrapper.append(header, block);
      cleanups.push(() => button.removeEventListener("click", copy));
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <div className={`code-copy-toast ${message ? "is-visible" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
