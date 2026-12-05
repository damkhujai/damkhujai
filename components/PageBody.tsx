import { Fragment } from "react";

/** Tiny, safe text format for admin-written pages: "# heading", "- bullet", blank line = new paragraph. Plain text only, never HTML. */
export default function PageBody({ body }: { body: string }) {
  const blocks = body.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const out: React.ReactNode[] = [];
        let list: string[] = [];
        const flush = () => { if (list.length) { out.push(<ul key={`u${out.length}`} className="page-ul">{list.map((x, k) => <li key={k}>{x}</li>)}</ul>); list = []; } };
        lines.forEach((l) => {
          if (l.startsWith("- ")) list.push(l.slice(2));
          else { flush(); out.push(l.startsWith("# ") ? <h2 key={`h${out.length}`} className="detail-h2">{l.slice(2)}</h2> : <p key={`p${out.length}`} className="detail-muted page-p">{l}</p>); }
        });
        flush();
        return <Fragment key={i}>{out}</Fragment>;
      })}
    </>
  );
}
