import type { ReactNode } from "react";

import { AppLink } from "../router";
import { useTexts } from "../texts";
import { FACTS, LEGAL_PATHS, type LegalFacts, missingFacts, operatorKnown } from "./facts";

/** Opens in a new tab, so that nothing typed in a form is lost. */
function NewTab({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={to} target="_blank" rel="noopener" className="fd-link">
      {children}
    </a>
  );
}

/** Stands above the button that creates an account. A draft cannot be accepted, so then it says that it is a draft. */
export function SignupTerms({ facts = FACTS }: { facts?: LegalFacts }) {
  const t = useTexts();
  const draft = missingFacts(facts).length > 0;
  const [a, first, b, second, c] = draft ? t.signupDraft : t.signup;
  const [one, two] = draft
    ? [LEGAL_PATHS.privacy, LEGAL_PATHS.terms]
    : [LEGAL_PATHS.terms, LEGAL_PATHS.privacy];
  return (
    <p className="fd-muted" data-testid="signup-terms">
      {a}
      <NewTab to={one}>{first}</NewTab>
      {b}
      <NewTab to={two}>{second}</NewTab>
      {c}
    </p>
  );
}

/** The row of links at the bottom of the start page, the sign-in page and the settings. */
export function LegalLinks({ facts = FACTS }: { facts?: LegalFacts }) {
  const t = useTexts();
  return (
    <nav aria-label={t.legalNav} className="fd-legal-links fd-noprint">
      <AppLink to={LEGAL_PATHS.privacy}>{t.privacy}</AppLink>
      <AppLink to={`${LEGAL_PATHS.privacy}#lagring`}>{t.cookies}</AppLink>
      <AppLink to={LEGAL_PATHS.terms}>{t.terms}</AppLink>
      {facts.processor && <AppLink to={LEGAL_PATHS.processor}>{t.processor}</AppLink>}
    </nav>
  );
}

/** Who stands behind the website (e-handelslagen 8 §). Shown on the start page when all four facts are known. */
export function OperatorLine({ facts = FACTS }: { facts?: LegalFacts }) {
  if (!operatorKnown(facts)) return null;
  const o = facts.operator;
  return (
    <p className="fd-muted">
      {o.name}, org.nr {o.orgNumber}, {o.address},{" "}
      <a href={`mailto:${o.email}`} className="fd-link">
        {o.email}
      </a>
    </p>
  );
}
