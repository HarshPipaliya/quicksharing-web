import type { ReactNode } from "react";

export interface InfoSection { title: string; body: ReactNode }

/** Plain content page (About, Privacy, Terms…) that matches the rest of the site. */
export function InfoPage({ title, intro, updated, sections, children }: {
  title: string;
  intro: string;
  updated?: string;
  sections: InfoSection[];
  children?: ReactNode;
}) {
  return (
    <main id="main" className="info-main wrap">
      <article className="info-card">
        <h1>{title}</h1>
        <p className="info-intro">{intro}</p>
        {updated && <p className="info-updated">Last updated {updated}</p>}
        {sections.map(({ title: heading, body }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {typeof body === "string" ? <p>{body}</p> : body}
          </section>
        ))}
        {children}
      </article>
    </main>
  );
}
