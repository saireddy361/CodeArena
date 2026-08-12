import { useTranslation } from "react-i18next";
import { SectionHeading, Reveal } from "./SectionHeading";

const AVATAR_COLORS = ["#6366F1", "#22C55E", "#F59E0B", "#818CF8", "#06B6D4"];

export default function TestimonialsSection() {
  const { t } = useTranslation();
  const items = t("home2.testimonials", { returnObjects: true });
  const list = Array.isArray(items) ? items : [];

  return (
    <section id="testimonials" className="landing-section">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow="Testimonials"
          title={t("home2.testimonials_heading")}
          subtitle={t("home2.testimonials_subheading")}
        />
        <div className="landing-testimonials">
          {list.map((item, i) => (
            <Reveal key={item.name} delay={i * 0.08}>
              <figure className="landing-testimonial-card">
                <div className="landing-testimonial-quote-mark" aria-hidden="true">“</div>
                <blockquote>{item.quote}</blockquote>
                <figcaption>
                  <span className="landing-testimonial-avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }} aria-hidden="true">
                    {item.name.charAt(0)}
                  </span>
                  <div className="landing-testimonial-id">
                    <strong>{item.name}</strong>
                    <span>{item.role}</span>
                  </div>
                  <span className="landing-testimonial-stars" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <svg key={s} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.7h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.04a1 1 0 0 0-.36 1.12l1.07 3.29c.3.92-.76 1.69-1.54 1.12l-2.8-2.04a1 1 0 0 0-1.18 0l-2.8 2.04c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.73c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.7l1.07-3.3z" /></svg>
                    ))}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
