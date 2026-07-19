import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders problem statements / editorials with Markdown support
 * (headers, lists, tables, code blocks, images).
 */
export default function MarkdownContent({ content, className = "" }) {
  if (!content) {
    return <p className="text-muted">—</p>;
  }

  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer" />
          ),
          img: ({ node, ...props }) => (
            <img
              {...props}
              alt={props.alt || ""}
              style={{ maxWidth: "100%", borderRadius: 8 }}
            />
          ),
          code: ({ node, inline, className: codeClass, children, ...props }) => {
            if (inline) {
              return (
                <code className="md-inline-code" {...props}>
                  {children}
                </code>
              );
            }
            return (
              <pre className="md-code-block">
                <code className={codeClass} {...props}>
                  {children}
                </code>
              </pre>
            );
          },
          table: ({ node, ...props }) => (
            <div className="table-responsive">
              <table className="table table-sm table-bordered" {...props} />
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
