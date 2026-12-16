import { Link } from "react-router-dom";
import { BiPhone, BiEnvelope, BiMap } from "react-icons/bi";
import useSite from "../hooks/useSite";
import { SOCIAL_STYLES } from "../utils/siteIcons";

function Row({ title, lines, icon, color }) {
  if (!lines || !lines.length) return null;
  return (
    <div className="flex">
      <div className={`flex h-10 w-8 items-center justify-center rounded-lg shadow-md bg-white/10 ${color}`}>{icon}</div>
      <div className="text-left ml-3">
        <p className="text-xs text-gray-400">{title}</p>
        {lines.map((l, i) => (
          <p key={i} className="text-sm text-gray-100">{l}</p>
        ))}
      </div>
    </div>
  );
}

const LINKS = [
  { to: "/about", label: "About Us" },
  { to: "/journal", label: "Journals" },
  { to: "/institute", label: "Institutes" },
  { to: "/archive", label: "Archive" },
  { to: "/academy", label: "Nursing Academy" },
];

const Footer = () => {
  const { content: site } = useSite();
  const contact = site.contact || {};
  const footer = site.footer || {};
  const social = (site.social || []).filter((s) => SOCIAL_STYLES[s.name]);

  return (
    <footer className="bg-gray-800 text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <h3 className="text-[25px] font-semibold mb-3 text-blue-500">NicMaurice Colleges</h3>
            {footer.tagline && <p className="text-gray-400">{footer.tagline}</p>}
            {social.length > 0 && (
              <div className="mt-6">
                <h4 className="text-lg font-semibold mb-3">Stay Connected</h4>
                <div className="flex space-x-4">
                  {social.map((s) => {
                    const Icon = SOCIAL_STYLES[s.name].icon;
                    return (
                      <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name} className="text-gray-400 hover:text-gray-100 text-2xl">
                        <Icon />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <nav aria-label="Footer">
            <h4 className="text-lg font-semibold mb-3">Quick Links</h4>
            <ul className="space-y-2">
              {LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-gray-400 hover:text-white transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-4">
            <Row title="Phone" lines={contact.phones} icon={<BiPhone size="1.2rem" />} color="text-purple-300" />
            <Row title="Email" lines={contact.emails} icon={<BiEnvelope size="1.2rem" />} color="text-amber-300" />
            <Row title="Address" lines={contact.address} icon={<BiMap size="1.2rem" />} color="text-rose-300" />
            {footer.rcNumber && <p className="text-xs text-gray-400">RC Number: {footer.rcNumber}</p>}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-gray-700 text-center text-gray-400 text-sm">
          <p>&copy; {new Date().getFullYear()} NicMaurice College. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
