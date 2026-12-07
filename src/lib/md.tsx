/** Renders the *emphasis* used in content notes. Splits text; no HTML injection possible. */
export function Md({ text, lang }: { text: string; lang?: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <em key={i} className="font-semibold not-italic text-brand" lang={lang}>
            {part.slice(1, -1)}
          </em>
        ) : (
          part
        ),
      )}
    </>
  );
}
