"use client";
import Link from "next/link";
import { ArrowRight, HandHeart, Sprout, Scale } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { Img, Reveal, SectionHead, PatternDivider } from "@/components/ui";

const TIMELINE = [
  ["2012", "A jebena in Bole", "Alem Tesfaye begins hosting traditional ceremonies for neighbors in her family compound in Bole — three rounds, every Sunday."],
  ["2015", "The first attendant team", "Word spreads. Alem trains five women in the art of the ceremony, and Habesha Buna begins serving weddings and community events."],
  ["2019", "Our own roastery", "We partner directly with farming families in Yirgacheffe, Sidamo, Harar and Limu, roasting every batch ourselves in Addis Ababa."],
  ["2022", "Buna to your door", "The coffee shop opens online — freshly roasted beans, jebenas, sini and kolo delivered across the city, cash on delivery."],
  ["2024", "2,400 ceremonies strong", "From intimate family gatherings to 150-guest weddings, the aroma of our roasting pans has become a familiar blessing."],
];

const VALUES = [
  { icon: HandHeart, title: "Authenticity", desc: "No shortcuts. Beans washed, roasted and ground before your guests — exactly as our grandmothers did." },
  { icon: Sprout, title: "Fair sourcing", desc: "We buy directly from smallholder families and pay above-market prices for grade-one lots." },
  { icon: Scale, title: "Community", desc: "Every ceremony employs local attendants, potters, weavers and farmers. Buna lifts the whole circle." },
];

const TEAM = [
  ["Alem Tesfaye", "Founder & Ceremony Host", "AT"],
  ["Marta Hailu", "Lead Ceremony Attendant", "MH"],
  ["Yohannes Bekele", "Roast Master", "YB"],
  ["Tigist Alemu", "Customer Care & Deliveries", "TA"],
];

export default function StoryPage() {
  const { t } = useLocale();
  return (
    <div>
      <section className="relative overflow-hidden py-24">
        <Img src="/images/package-wedding.jpg" alt="Celebration ceremony" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#1a0f08]/72" />
        <div className="container-x relative z-10">
          <span className="tag !text-[#d4af37]">{t("story")}</span>
          <h1 className="font-display mt-3 max-w-2xl text-4xl font-bold leading-tight text-[#f7efe2] md:text-5xl">
            One business, one family, one beloved ritual
          </h1>
          <p className="mt-4 max-w-xl text-[15.5px] text-[#e8dcc8]">
            Habesha Buna is a single family-run business — not a marketplace.
            Every ceremony and every roast comes from our own team, with our
            own hands and our own jebenas.
          </p>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>

      <section className="section-pad">
        <div className="container-x">
          <SectionHead tag="Timeline" title="Our journey" />
          <div className="relative ml-3 border-l-2 border-[var(--gold)]/40 pl-8">
            {TIMELINE.map(([year, title, desc], i) => (
              <Reveal key={year} delay={i * 90}>
                <div className="relative pb-10 last:pb-0">
                  <span className="absolute -left-[41px] top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[var(--gold)] bg-[var(--bg)]">
                    <span className="h-1.5 w-1.5 rotate-45 bg-[var(--gold)]" />
                  </span>
                  <p className="font-display text-sm font-bold text-[var(--gold)]">{year}</p>
                  <h3 className="font-display mt-1 text-xl font-bold">{title}</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg2)] py-20">
        <div className="container-x">
          <SectionHead tag="Values" title="What we stand for" center />
          <div className="grid gap-6 md:grid-cols-3">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 110}>
                <div className="card h-full p-7 text-center">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--gold-soft)] text-[var(--coffee)]">
                    <v.icon className="h-6 w-6" />
                  </span>
                  <h3 className="font-display mt-4 text-xl font-bold">{v.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">{v.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-x">
          <SectionHead tag="Team" title="The hands behind the buna" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map(([name, role, initials], i) => (
              <Reveal key={name} delay={i * 80}>
                <div className="card card-hover p-6 text-center">
                  <span className="font-display mx-auto grid h-20 w-20 place-items-center rounded-full bg-[var(--espresso)] text-2xl font-bold text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
                    {initials}
                  </span>
                  <h3 className="font-display mt-4 text-lg font-bold">{name}</h3>
                  <p className="mt-1 text-[13px] font-semibold text-[var(--muted)]">{role}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Link href="/ceremony" className="btn-gold">{t("bookCeremony")} <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/shop" className="btn-outline">{t("orderCoffee")}</Link>
          </div>
        </div>
      </section>
      <PatternDivider />
    </div>
  );
}