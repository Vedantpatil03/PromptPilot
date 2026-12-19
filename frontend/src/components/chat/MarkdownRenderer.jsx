import { useState, useEffect, useRef } from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Copy, Check, ExternalLink } from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// CODE BLOCK COMPONENT
// ========================================

function CodeBlock({ children }) {

  const [copied, setCopied] = useState(false);

  const timeoutRef = useRef(null);

  const codeElement = children;

  const className =
    codeElement?.props?.className || "";

  const language =
    className.match(/language-([^\s]+)/)?.[1] ||
    "text";

  const code = String(
    codeElement?.props?.children ?? children ?? ""
  ).replace(/\n$/, "");


  // Clean up copy feedback timer.

  useEffect(() => {

    return () => {

      clearTimeout(timeoutRef.current);

    };

  }, []);


  // Copy code to clipboard.

  async function handleCopy() {

    try {

      await navigator.clipboard.writeText(code);

      setCopied(true);

      clearTimeout(timeoutRef.current);

      timeoutRef.current = setTimeout(() => {

        setCopied(false);

      }, 2000);

    } catch {

      toast.error("Unable to copy code.");

    }

  }


  return (
    <div
      className="my-4 overflow-hidden rounded-xl
                 border border-slate-700
                 bg-slate-950"
    >

      {/* Code Block Header */}

      <div
        className="flex items-center
                   justify-between gap-3
                   border-b border-slate-700
                   bg-slate-900 px-4 py-2"
      >

        <span
          className="text-xs font-medium
                     text-slate-400"
        >
          {language}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={
            copied ? "Code copied" : "Copy code"
          }
          className="inline-flex items-center
                     gap-1.5 rounded-md px-2 py-1
                     text-xs text-slate-400
                     hover:bg-slate-800
                     hover:text-white
                     focus-visible:outline-none
                     focus-visible:ring-2
                     focus-visible:ring-primary-500"
        >

          {copied ? (

            <Check
              size={14}
              className="text-green-400"
            />

          ) : (

            <Copy size={14} />

          )}

          {copied ? "Copied" : "Copy"}

        </button>

      </div>


      {/* Code Content */}

      <pre
        className="overflow-x-auto p-4
                   text-sm leading-relaxed
                   text-slate-200"
      >

        <code className="font-mono">
          {code}
        </code>

      </pre>

    </div>
  );
}


// ========================================
// MARKDOWN COMPONENT CONFIGURATION
// ========================================

const markdownComponents = {

  h1: ({ children }) => (
    <h1 className="mb-3 mt-6 text-2xl font-bold">
      {children}
    </h1>
  ),

  h2: ({ children }) => (
    <h2 className="mb-3 mt-5 text-xl font-semibold">
      {children}
    </h2>
  ),

  h3: ({ children }) => (
    <h3 className="mb-2 mt-4 text-lg font-semibold">
      {children}
    </h3>
  ),

  h4: ({ children }) => (
    <h4 className="mb-2 mt-4 text-base font-semibold">
      {children}
    </h4>
  ),

  p: ({ children }) => (
    <p className="my-3 leading-7">
      {children}
    </p>
  ),

  strong: ({ children }) => (
    <strong className="font-semibold">
      {children}
    </strong>
  ),

  em: ({ children }) => (
    <em className="italic">
      {children}
    </em>
  ),

  ul: ({ children }) => (
    <ul
      className="my-3 list-disc
                 space-y-1 pl-6"
    >
      {children}
    </ul>
  ),

  ol: ({ children, start }) => (
    <ol
      start={start}
      className="my-3 list-decimal
                 space-y-1 pl-6"
    >
      {children}
    </ol>
  ),

  li: ({ children }) => (
    <li className="leading-7">
      {children}
    </li>
  ),

  blockquote: ({ children }) => (
    <blockquote
      className="my-4 rounded-r-lg
                 border-l-4 border-primary-500
                 bg-primary-500/5
                 px-4 py-2 text-muted"
    >
      {children}
    </blockquote>
  ),

  hr: () => (
    <hr className="my-6 border-border" />
  ),


  // External hyperlinks.

  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-baseline
                 gap-1 break-all
                 text-primary-600 underline
                 underline-offset-2
                 hover:text-primary-500
                 dark:text-primary-400"
    >

      {children}

      <ExternalLink
        size={12}
        className="shrink-0"
        aria-hidden="true"
      />

    </a>
  ),


  // Inline code.

  code: ({ children, className }) => (
    <code
      className={`rounded-md border border-border
                  bg-background px-1.5 py-0.5
                  font-mono text-[0.85em]
                  text-primary-600
                  dark:text-primary-300
                  ${className || ""}`}
    >
      {children}
    </code>
  ),


  // Multiline code blocks.

  pre: ({ children }) => (
    <CodeBlock>
      {children}
    </CodeBlock>
  ),


  // Markdown tables.

  table: ({ children }) => (
    <div
      className="my-4 max-w-full
                 overflow-x-auto rounded-xl
                 border border-border"
    >

      <table
        className="w-full border-collapse
                   text-left text-sm"
      >
        {children}
      </table>

    </div>
  ),

  thead: ({ children }) => (
    <thead className="bg-surface-hover">
      {children}
    </thead>
  ),

  tbody: ({ children }) => (
    <tbody className="divide-y divide-border">
      {children}
    </tbody>
  ),

  tr: ({ children }) => (
    <tr className="hover:bg-surface-hover/50">
      {children}
    </tr>
  ),

  th: ({ children }) => (
    <th
      className="border-b border-border
                 px-4 py-3 font-semibold"
    >
      {children}
    </th>
  ),

  td: ({ children }) => (
    <td className="px-4 py-3 align-top">
      {children}
    </td>
  ),

};


// ========================================
// MARKDOWN RENDERER
// ========================================

export default function MarkdownRenderer({
  content = "",
}) {

  return (
    <div
      className="min-w-0 break-words
                 text-sm leading-relaxed
                 text-foreground
                 sm:text-[15px]"
    >

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
        skipHtml
        disallowedElements={["img"]}
      >

        {String(content ?? "")}

      </ReactMarkdown>

    </div>
  );
}