import React from "react";

// Minimal, safe Markdown renderer (headings, bullet lists, bold, italics, paragraphs).
// Builds React elements, never raw HTML, so model output can't inject markup.
function inline(text, keyBase) {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_|\*[^*]+\*)/g);
  return parts.map((p, i) => {
    const key = `${keyBase}-${i}`;
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={key}>{p.slice(2, -2)}</strong>;
    if (/^(_[^_]+_|\*[^*]+\*)$/.test(p)) return <em key={key}>{p.slice(1, -1)}</em>;
    return p;
  });
}

const Markdown = ({ text }) => {
  const blocks = [];
  let list = null;
  text.split("\n").forEach((line, idx) => {
    const bullet = /^\s*(?:[-*]|\d+\.)\s+(.*)$/.exec(line);
    if (bullet) {
      if (!list) blocks.push((list = { type: "ul", items: [] }));
      list.items.push(bullet[1]);
      return;
    }
    list = null;
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) blocks.push({ type: "h4", text: heading[1] });
    else if (line.trim()) blocks.push({ type: "p", text: line });
  });
  return (
    <div className="markdown">
      {blocks.map((b, i) =>
        b.type === "ul" ? (
          <ul key={i}>{b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</ul>
        ) : b.type === "h4" ? (
          <h4 key={i}>{inline(b.text, i)}</h4>
        ) : (
          <p key={i}>{inline(b.text, i)}</p>
        )
      )}
    </div>
  );
};

export default Markdown;
