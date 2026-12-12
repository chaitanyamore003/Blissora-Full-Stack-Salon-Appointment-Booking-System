import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

import { questions } from "../../data/landing.data";

export default function FAQSection() {
  return (
    <section className="lp-container lp-section" id="faq">
      <div className="lp-faq-grid">
        <SectionHeading
          eyebrow="GOOD TO KNOW"
          title={
            <>
              A few things you might want to{" "}
              <span className="lp-accent">know.</span>
            </>
          }
          description="Everything you need to get started with Blissora."
        />

        <div className="lp-faq-list">
          {questions.map((item) => (
            <details key={item.question}>
              <summary>
                <span>{item.question}</span>

                <span className="lp-faq-icon">
                  <BrandIcon name="plus" size={20} />
                </span>
              </summary>

              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
