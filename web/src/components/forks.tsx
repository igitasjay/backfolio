import { AREAS, type Fork } from "@/lib/types";

/**
 * The spec sheet: forks grouped by area in the fixed order, each line
 * `topic | chosen › over | file:line`, and the developer's answer under it.
 * `codeBase` is the repo's blob URL at a ref; without it, locations show as text.
 */
export function ForkSheet({ forks, codeBase }: { forks: readonly Fork[]; codeBase?: string }) {
  const groups = AREAS.map((area) => ({ area, forks: forks.filter((f) => f.area === area) })).filter(
    (g) => g.forks.length > 0,
  );

  return (
    <>
      {groups.map(({ area, forks }) => (
        <section key={area} className="area" aria-labelledby={`area-${area}`}>
          <h2 className="area-name" id={`area-${area}`}>
            {area.toLowerCase()}
          </h2>
          {forks.map((f) => {
            const where = f.at ? `${f.at.file}:${f.at.line}` : undefined;
            const href = codeBase && f.at ? `${codeBase}/${f.at.file}#L${f.at.line}` : undefined;
            return (
              <article key={f.id} className="fork">
                <div className="fork-line">
                  <span className="fork-topic">{f.topic}</span>
                  <span className="fork-choice">
                    {f.chosen}
                    <span className="sep" aria-label="over">
                      ›
                    </span>
                    <span className="over">{f.over}</span>
                  </span>
                  {href ? (
                    <a className="fork-at" href={href} target="_blank" rel="noreferrer">
                      {where}
                    </a>
                  ) : (
                    <span className="fork-at">{where}</span>
                  )}
                </div>
                {f.answer ? (
                  <p className="fork-answer">{f.answer}</p>
                ) : (
                  <p className="fork-open">— not defended yet</p>
                )}
              </article>
            );
          })}
        </section>
      ))}
    </>
  );
}
