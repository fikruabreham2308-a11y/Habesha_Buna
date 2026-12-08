"use client";
import Link from "next/link";
import { ArrowRight, Flame, Leaf, HeartHandshake } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { Img, Reveal, SectionHead, PatternDivider } from "@/components/ui";

const ROUNDS = [
  {
    name: "Abol", am: "አቦል", img: "/images/hero.jpg",
    desc: "The first and strongest pouring. Abol awakens the senses and opens the gathering — guests receive the fullest, richest expression of the bean. It is served to the eldest first, a gesture of deep respect.",
  },
  {
    name: "Tona", am: "ቶና", img: "/images/package-traditional.jpg",
    desc: "Water is added to the same grounds and boiled again. Tona is gentler, and by this round conversation has blossomed — news is shared, disputes softened, bonds renewed.",
  },
  {
    name: "Baraka", am: "በረካ", img: "/images/package-premium.jpg",
    desc: "The third and final round means 'blessing'. To accept Baraka is to receive the host's good wishes. No guest should leave before it — it carries grace for the road ahead.",
  },
];

const STEPS = [
  { img: "/images/beans.jpg", title: "Washing & roasting", desc: "Green beans are washed by hand, then roasted in a flat menkeshkesh pan over coals until they glisten with oil. The host walks the pan among guests so all may bless the aroma." },
  { img: "/images/ground.jpg", title: "Grinding", desc: "The roasted beans are pounded in a wooden mukecha with a zenezna pestle until fine — the rhythmic sound is part of the ceremony's music." },
  { img: "/images/jebena.jpg", title: "Brewing in the jebena", desc: "Grounds and water rise together in the round-bellied clay jebena. The coffee settles below a straw lid, ready to pour." },
  { img: "/images/sini.jpg", title: "Serving in sini", desc: "From a graceful height, an unbroken stream fills each small cup on the rekebot — without spilling, without stopping, eldest guest first." },
  { img: "/images/package-traditional.jpg", title: "Incense (Etan)", desc: "Frankincense smolders in a small burner. Its sweet smoke mingles with the coffee aroma — hospitality for the spirit as well as the senses." },
  { img: "/images/kolo.jpg", title: "Popcorn & Kolo", desc: "Bowls of roasted barley kolo, peanuts and fresh popcorn accompany every round — small crunches of generosity between sips." },
];

const GLOSSARY = [
  ["Jebena · ጀበና", "The black clay pot with a round base and long neck — the heart of Ethiopian brewing."],
  ["Rekebot · ረከቦት", "The woven or carved stand that carries the jebena and cups with dignity."],
  ["Sini · ስኒ", "Small handleless cups, often hand-painted, sized for savoring not gulping."],
  ["Mukecha & Zenezna", "Wooden mortar and pestle for pounding roasted beans by hand."],
  ["Menkeshkesh · መንቀሽቀሻ", "The flat roasting pan used over charcoal to toast green beans."],
  ["Etan · ዕጣን", "Frankincense burned during the ceremony for fragrance and blessing."],
  ["Kolo · ቆሎ", "Roasted barley, chickpeas and peanuts — the classic coffee companion."],
  ["Ketema · ቀተማ", "Fresh grass scattered on the floor, a sign of celebration and welcome."],
];

export default function AboutPage() {
  const { t } = useLocale();
  return (
    <div>
      <section className="relative overflow-hidden py-24">
        <Img src="/images/package-traditional.jpg" alt="Ethiopian coffee ceremony" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#1a0f08]/72" />
        <div className="container-x relative z-10 text-center">
          <span className="tag justify-center !text-[#d4af37]">{t("about")}</span>
          <h1 className="font-display mx-auto mt-3 max-w-3xl text-4xl font-bold leading-tight text-[#f7efe2] md:text-5xl">
            {t("cultureTitle")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-[#e8dcc8]">
            The Ethiopian coffee ceremony is an UNESCO-recognized intangible
            heritage — a daily ritual of respect, friendship and blessing that
            has bound communities together for centuries.
          </p>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>

      <section className="section-pad">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <span className="tag">Origin</span>
            <h2 className="font-display mt-3 text-3xl font-bold">The legend of Kaldi</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted)]">
              In the highlands of Kaffa, a young goatherd named Kaldi noticed his
              goats dancing after eating bright red cherries from a certain
              shrub. He carried the cherries to a monastery, where their aroma
              during roasting drew the monks closer — and coffee was born.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
              Nine centuries later, Ethiopia remains coffee's spiritual home.
              More than half the nation's coffee still grows wild in mountain
              forests, and every household keeps a jebena ready for guests.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              {[
                { icon: Leaf, label: "Birthplace of Arabica" },
                { icon: Flame, label: "Roasted fresh, always" },
                { icon: HeartHandshake, label: "Hospitality first" },
              ].map((x) => (
                <span key={x.label} className="inline-flex items-center gap-2 rounded-full bg-[var(--bg2)] px-4 py-2 text-[13px] font-bold">
                  <x.icon className="h-4 w-4 text-[var(--gold)]" /> {x.label}
                </span>
              ))}
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="overflow-hidden rounded-3xl">
              <Img src="/images/beans.jpg" alt="Ethiopian coffee beans" className="aspect-[4/3] w-full object-cover" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-[var(--bg2)] py-20">
        <div className="container-x">
          <SectionHead tag={t("theThreeRounds")} title="Abol · Tona · Baraka" center />
          <div className="grid gap-6 md:grid-cols-3">
            {ROUNDS.map((r, i) => (
              <Reveal key={r.name} delay={i * 110}>
                <div className="card card-hover h-full overflow-hidden">
                  <div className="relative h-48">
                    <Img src={r.img} alt={r.name} className="h-full w-full object-cover" />
                    <span className="absolute bottom-3 left-4 rounded-full bg-black/60 px-3 py-1 text-sm font-bold text-[#d4af37] backdrop-blur">{r.am}</span>
                  </div>
                  <div className="p-6">
                    <h3 className="font-display text-xl font-bold">{r.name}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">{r.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-x">
          <SectionHead tag={t("howItWorks")} title="The ceremony, step by step" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <div className="card card-hover h-full overflow-hidden">
                  <Img src={s.img} alt={s.title} className="h-44 w-full object-cover" />
                  <div className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--gold)]">Step {i + 1}</p>
                    <h3 className="font-display mt-1 text-lg font-bold">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{s.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg2)] py-20">
        <div className="container-x">
          <SectionHead tag="Glossary" title="The ceremony vocabulary" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GLOSSARY.map(([term, desc], i) => (
              <Reveal key={term} delay={i * 60}>
                <div className="card h-full p-5">
                  <p className="font-display text-[15.5px] font-bold text-[var(--coffee)] dark:text-[var(--gold)]">{term}</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)]">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href="/ceremony" className="btn-gold !px-8 !py-3.5">
              {t("bookCeremony")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
      <PatternDivider />
    </div>
  );
}