/** Trình hiển thị markdown tối giản và an toàn (chỉ **đậm**, gạch đầu dòng, xuống dòng) – không chèn HTML thô. */
function inline(text: string, key: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={`${key}-${i}`} className="text-forest">{part.slice(2, -2)}</strong> : <span key={`${key}-${i}`}>{part}</span>,
  );
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: string) => {
    if (list.length) blocks.push(<ul key={k} className="list-disc pl-5 space-y-1 my-1">{list.map((l, i) => <li key={i}>{inline(l, `${k}-${i}`)}</li>)}</ul>);
    list = [];
  };
  text.split("\n").forEach((line, i) => {
    const t = line.trim();
    if (/^[-•*]\s+/.test(t)) list.push(t.replace(/^[-•*]\s+/, ""));
    else {
      flush(`l${i}`);
      if (!t) return;
      const isSource = /^Nguồn:/i.test(t);
      blocks.push(<p key={`p${i}`} className={isSource ? "text-sm text-[#5B6560] mt-2" : "my-1"}>{inline(t, `p${i}`)}</p>);
    }
  });
  flush("end");
  return <div className={className}>{blocks}</div>;
}
