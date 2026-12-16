import React from "react";

/*
  IMHSIC 2027 conference page — Tailwind only, no extra CSS.
  Brand colors use Tailwind arbitrary values, so no tailwind.config changes are needed:
    navy  #0b1f5c / #081644   green #0f7a3c / #3ecf7a   gold #d4a62a
  Works with Tailwind v3 and v4.
*/

const oneItems = [
  "Professional Community",
  "Global Health Vision",
  "Innovation Platform",
  "Commitment to Saving Lives",
];

const attendees = [
  "Nurses", "Doctors", "Midwives", "Pharmacists",
  "Medical Laboratory Scientists", "Public Health Professionals",
  "Allied Health Professionals", "Health Scientists", "Researchers",
  "Academics", "Health Technologists", "Digital Health Experts",
  "Biomedical Scientists", "Healthcare Administrators", "Innovators",
  "Students", "Entrepreneurs", "Policymakers",
];

const highlights = [
  "Keynote Speakers",
  "Scientific Sessions",
  "Paper & Poster Presentations",
  "Workshops & Masterclasses",
  "Innovation & Technology Expo",
  "Networking & Partnerships",
  "Awards & Recognition",
];

const organizers = [
  "International Nurse Scientists Union, Nigeria/Africa Chapter",
  "International Institute for Nursing Research and Development (IINRED)",
  "International Foundation for Nursing (IFN)",
  "Nic Maurice Colleges of Health, Management, Science and Technology Ltd.",
];

const collaborators = [
  "Academy of Exercise Health and Therapy",
  "Bureau for Health and Education",
  "Osteopro, Pain Nivaran Clinic",
  "Mata Gujarat Physiotherapy Center",
  "European Register of Therapists",
  "Urmila Hospital",
];

function SectionTitle({ children, center = false, light = false }) {
  return (
    <div className={center ? "text-center" : ""}>
      <h2
        className={`text-2xl font-black sm:text-4xl ${
          light ? "text-white" : "text-[#0b1f5c]"
        }`}
      >
        {children}
      </h2>
      <div
        className={`mt-3 h-1 w-14 rounded-full ${
          light ? "bg-[#d4a62a]" : "bg-[#0f7a3c]"
        } ${center ? "mx-auto" : ""}`}
      />
    </div>
  );
}

export default function IMHSICPage() {
  return (
    <div className="min-h-screen scroll-smooth bg-slate-50 text-slate-800 antialiased">
      {/* NAV */}
      <nav className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <span className="font-black tracking-wider text-[#0b1f5c]">IMHSIC 2027</span>
          <div className="flex items-center gap-6 text-sm font-semibold text-[#0b1f5c]">
            <a href="#about" className="hidden hover:text-[#0f7a3c] md:inline">About</a>
            <a href="#attend" className="hidden hover:text-[#0f7a3c] md:inline">Who Attends</a>
            <a href="#highlights" className="hidden hover:text-[#0f7a3c] md:inline">Highlights</a>
            <a href="#partners" className="hidden hover:text-[#0f7a3c] md:inline">Partners</a>
            <a
              href="#register"
              className="rounded-full bg-[#0f7a3c] px-4 py-2 text-white transition hover:bg-[#0c6431]"
            >
              Register Interest
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="bg-gradient-to-br from-[#1a3a8f] via-[#0b1f5c] to-[#081644] px-5 py-20 text-center text-white sm:py-28">
        <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#d4a62a]">
          International Nurse Scientists Union · Nigeria/Africa Chapter
        </p>
        <h1 className="mx-auto max-w-4xl">
          <span className="block text-xl font-semibold sm:text-3xl">
            International Multidisciplinary
          </span>
          <span className="mt-2 block bg-gradient-to-r from-white to-[#3ecf7a] bg-clip-text text-4xl font-black leading-tight text-transparent sm:text-6xl">
            Health Sciences &amp; Innovation Conference 2027
          </span>
        </h1>
        <p className="mt-6 font-semibold tracking-wide">
          Research <span className="mx-2 text-[#d4a62a]">•</span>
          Innovation <span className="mx-2 text-[#d4a62a]">•</span>
          Collaboration <span className="mx-2 text-[#d4a62a]">•</span>
          Excellence
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <div className="min-w-[230px] rounded-2xl border border-white/20 bg-white/10 px-8 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#d4a62a]">When</p>
            <p className="text-2xl font-bold">October 2027</p>
            <p className="text-xs opacity-75">Dates to be announced</p>
          </div>
          <div className="min-w-[230px] rounded-2xl border border-white/20 bg-white/10 px-8 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#d4a62a]">Where</p>
            <p className="text-2xl font-bold">Lagos, Nigeria</p>
            <p className="text-xs opacity-75">Venue to be announced</p>
          </div>
        </div>

        <a
          href="#register"
          className="mt-10 inline-block rounded-full bg-[#d4a62a] px-8 py-3 font-extrabold text-[#081644] transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          Register Your Interest
        </a>
        <p className="mt-8 text-sm uppercase tracking-widest opacity-80">
          Connecting Professionals · Transforming Healthcare · Saving Lives
        </p>
      </header>

      {/* ABOUT */}
      <section id="about" className="mx-auto max-w-6xl px-5 py-16">
        <SectionTitle>One Health, One Team</SectionTitle>
        <p className="mt-5 max-w-2xl text-lg text-slate-500">
          Transforming healthcare through interprofessional collaboration, research,
          innovation and evidence-based practice.
        </p>

        <div className="mt-8 space-y-3 rounded-2xl border-l-8 border-[#d4a62a] bg-[#0b1f5c] p-7 text-white">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#d4a62a]">
            Global Professional Summons
          </p>
          <h3 className="text-3xl font-black text-[#3ecf7a] sm:text-4xl">Let us unite now!</h3>
          <p className="leading-relaxed">
            The future of healthcare demands unity, collaboration, innovation and collective
            action. We call on all health, medical, allied health, science, research,
            innovation, technology and policy professionals worldwide to come together.
          </p>
          <p className="leading-relaxed">
            Let us break professional boundaries, share knowledge, advance research, embrace
            technology, strengthen healthcare systems and build sustainable solutions for the
            health challenges of our time.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {oneItems.map((t) => (
            <div
              key={t}
              className="rounded-2xl border-t-4 border-[#d4a62a] bg-white p-5 text-center shadow-md"
            >
              <p className="text-2xl font-black text-[#d4a62a]">ONE</p>
              <p className="text-sm font-bold uppercase text-[#0b1f5c]">{t}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BANNER */}
      <div className="bg-gradient-to-r from-[#b8860b] via-[#f0c64a] to-[#b8860b] px-5 py-4 text-center font-extrabold text-[#081644]">
        Together, we can connect professionals · transform healthcare · save lives.
      </div>

      {/* WHO ATTENDS */}
      <section id="attend" className="mx-auto max-w-6xl px-5 py-16">
        <SectionTitle>Who Should Attend?</SectionTitle>
        <ul className="mt-8 flex flex-wrap gap-3">
          {attendees.map((a) => (
            <li
              key={a}
              className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-[#0b1f5c]"
            >
              <span className="mr-2 text-[#0f7a3c]">✔</span>
              {a}
            </li>
          ))}
        </ul>
      </section>

      {/* HIGHLIGHTS */}
      <section id="highlights" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-5">
          <SectionTitle>Conference Highlights</SectionTitle>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map((h, i) => (
              <div key={h} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <span className="text-3xl font-black text-[#0f7a3c]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-1 font-bold text-[#0b1f5c]">{h}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY ATTEND */}
      <section className="mx-auto max-w-3xl px-5 py-16 text-center">
        <SectionTitle center>Why Attend?</SectionTitle>
        <p className="mt-6 text-lg text-slate-500">
          Gain knowledge. Share research. Build global partnerships. Showcase innovations.
          Shape the future of healthcare.
        </p>
        <p className="mt-6 text-lg font-bold text-[#0b1f5c]">
          Africa is ready. <span className="text-[#0f7a3c]">Nigeria is ready.</span> The
          global health community is invited.
        </p>
      </section>

      {/* PARTNERS */}
      <section id="partners" className="mx-auto max-w-6xl px-5 pb-16">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <SectionTitle>Organizers</SectionTitle>
            <ul className="mt-6">
              {organizers.map((o) => (
                <li key={o} className="border-b border-slate-200 py-3">{o}</li>
              ))}
            </ul>
          </div>
          <div>
            <SectionTitle>In Collaboration With</SectionTitle>
            <ul className="mt-6">
              {collaborators.map((c) => (
                <li key={c} className="border-b border-slate-200 py-3">{c}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* REGISTER */}
      <section id="register" className="bg-[#0f7a3c] px-5 py-16 text-center text-white">
        <SectionTitle center light>Register Your Interest and Stay Updated</SectionTitle>
        <p className="mt-6">Official dates and venue will be announced soon.</p>
        <a
          href="https://www.imhsic2027.org"
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-block rounded-full bg-[#d4a62a] px-8 py-3 font-extrabold text-[#081644] transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          www.imhsic2027.org
        </a>
        <p className="mt-6 text-sm opacity-90">
          Conference partner:{" "}
          <a
            href="https://www.nicmauricecolleges.com/nsu"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Nicmaurice College
          </a>
        </p>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#081644] px-5 py-5 text-sm text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2">
          <span>info@imhsic2027.org</span>
          <span>@IMHSIC2027</span>
          <span>#IMHSIC2027 #OneHealthOneTeam #ConnectTransformSaveLives</span>
        </div>
      </footer>
    </div>
  );
}