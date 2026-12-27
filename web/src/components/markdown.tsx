import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Raw HTML in the text is not rendered, so model output cannot inject markup.
// Images are left out because loading one would call an address the model chose.
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-result">
      <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
