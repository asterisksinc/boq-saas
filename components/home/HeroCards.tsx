import { Check, Megaphone, ReceiptIndianRupee } from "lucide-react";

/** Three floating product cards beside the home headline: one job moving from enquiry to approval to payment.
    Decorative; the same steps are described in the page copy. MotionController drives the parallax and pointer depth. */
export default function HeroCards() {
  return (
    <div className="rv-hero-cards" aria-hidden="true">
      <div className="rv-hero-card rv-hero-card--lead" data-parallax>
        <div className="rv-hero-card-in" data-depth>
          <span className="rv-hero-card-icon">
            <Megaphone />
          </span>
          <div>
            <b>New enquiry</b>
            <small>Cafe, Indiranagar · Meta Ads</small>
          </div>
        </div>
      </div>
      <div className="rv-hero-card rv-hero-card--boq" data-parallax>
        <div className="rv-hero-card-in" data-depth>
          <div className="rv-hero-card-head">
            <b>BOQ v2 · Mehta Residence</b>
            <span className="il-pill is-good">
              <Check /> Approved
            </span>
          </div>
          <dl>
            <div><dt>Modular kitchen</dt><dd>₹4,20,000</dd></div>
            <div><dt>Wardrobe shutters</dt><dd>₹1,37,600</dd></div>
            <div><dt>Wall panelling</dt><dd>₹63,000</dd></div>
          </dl>
        </div>
      </div>
      <div className="rv-hero-card rv-hero-card--paid" data-parallax>
        <div className="rv-hero-card-in" data-depth>
          <span className="rv-hero-card-icon is-good">
            <ReceiptIndianRupee />
          </span>
          <div>
            <b>₹2,38,277 received</b>
            <small>INV-014 · Mehta Residence</small>
          </div>
        </div>
      </div>
    </div>
  );
}
