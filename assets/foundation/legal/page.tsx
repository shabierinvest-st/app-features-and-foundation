import { ArrowLeft } from "lucide-react";
import { Fragment } from "react";

import { APP, Logo } from "../app";
import { buttonClass } from "../button";
import { AppLink } from "../router";
import { useTexts } from "../texts";
import { ThemeToggle } from "../theme-toggle";
import { Panel } from "../ui";
import type { LegalBlock, LegalDoc } from "./documents";
import { FACTS, type LegalFacts, missingFacts } from "./facts";
import { LegalLinks } from "./links";

/** The text with e-mail and www addresses as links. */
function Linked({ text }: { text: string }) {
  const parts = text.split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+|www(?:\.[\w-]+)+)/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 0 ? (
          <Fragment key={i}>{part}</Fragment>
        ) : (
          <a
            key={i}
            href={part.includes("@") ? `mailto:${part}` : `https://${part}`}
            {...(part.includes("@") ? {} : { target: "_blank", rel: "noreferrer" })}
            className="fd-link"
          >
            {part}
          </a>
        ),
      )}
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string")
    return (
      <p>
        <Linked text={block} />
      </p>
    );
  if ("list" in block)
    return (
      <ul className="fd-list">
        {block.list.map((item) => (
          <li key={item}>
            <Linked text={item} />
          </li>
        ))}
      </ul>
    );
  return (
    <div className="fd-legal-block">
      <h3>{block.title}</h3>
      <dl>
        {block.rows.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <Linked text={text} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** One of the legal documents. Readable without signing in, and printable. The documents are in Swedish. */
export function LegalPage({ doc, facts = FACTS }: { doc: LegalDoc; facts?: LegalFacts }) {
  const t = useTexts();
  const missing = missingFacts(facts);
  return (
    <div className="fd-legal">
      <div>
        <header lang="sv">
          <div className="fd-noprint">
            <AppLink to={APP.home} aria-label={APP.name} className="fd-home">
              <Logo />
            </AppLink>
            <span className="fd-actions">
              <AppLink to={APP.home} className={buttonClass({ variant: "ghost" })}>
                <ArrowLeft /> {t.back}
              </AppLink>
              <ThemeToggle />
            </span>
          </div>
          <h1 className="fd-title">{doc.title}</h1>
          <p className="fd-lead">{doc.intro}</p>
          {facts.date && <p className="fd-muted">{t.updated(facts.date)}</p>}
        </header>
        {missing.length > 0 && (
          <p role="note" className="fd-notice fd-tone-warning">
            <strong>{t.draft}</strong> {t.missing} {missing.join(", ")}.
          </p>
        )}
        {doc.short.length > 0 && (
          <Panel title={t.inShort}>
            <ul className="fd-list" lang="sv">
              {doc.short.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Panel>
        )}
        <nav aria-label={t.contents} className="fd-chips fd-noprint">
          {doc.sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.title}
            </a>
          ))}
        </nav>
        {doc.sections.map((s) => (
          <div key={s.id} id={s.id} lang="sv">
            <Panel title={s.title}>
              <div>
                {s.body.map((b, i) => (
                  <Block key={i} block={b} />
                ))}
              </div>
            </Panel>
          </div>
        ))}
        <Panel title={t.laws}>
          <ul lang="sv">
            {doc.sources.map((s) => (
              <li key={s.reference}>
                <a href={s.url} target="_blank" rel="noreferrer" className="fd-link">
                  {s.reference}
                </a>
                <div className="fd-muted">
                  {s.provision}. {t.read(s.readAt)}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <LegalLinks />
      </div>
    </div>
  );
}
