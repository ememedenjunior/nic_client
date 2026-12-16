import { Link } from "react-router-dom";
import { NicmauriceLogo } from "./Header";
import useSite from "../../hooks/useSite";
import { SOCIAL_STYLES } from "../../utils/siteIcons";

const Footer = () => {
  const { content: site } = useSite();
  const contact = site.contact || {};
  const footer = site.footer || {};
  const programs = (site.programs || []).slice(0, 4);
  const social = (site.social || []).filter((s) => SOCIAL_STYLES[s.name]);

  const col = "text-white font-medium mb-3";
  const link = "hover:text-white transition-colors";

  return (
    <footer className="py-12 bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row justify-between gap-10 mb-8">
          <div className="flex items-start space-x-3">
            <NicmauriceLogo />
            <div>
              <div className="text-white font-bold text-lg">Nicmaurice Nursing Academy</div>
              {footer.tagline && <div className="text-sm max-w-xs">{footer.tagline}</div>}
              {social.length > 0 && (
                <div className="flex space-x-3 mt-3 text-xl">
                  {social.map((s) => {
                    const Icon = SOCIAL_STYLES[s.name].icon;
                    return (
                      <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name} className={link}>
                        <Icon />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <nav aria-label="Academy">
              <div className={col}>Academy</div>
              <ul className="space-y-2 text-sm">
                <li><Link className={link} to="/academy">Home</Link></li>
                <li><Link className={link} to="/academy/about">About Us</Link></li>
                <li><Link className={link} to="/academy/specializations">Specializations</Link></li>
                <li><Link className={link} to="/academy/admissions">Admissions</Link></li>
              </ul>
            </nav>
            <div>
              <div className={col}>Programs</div>
              <ul className="space-y-2 text-sm">
                {programs.length ? (
                  programs.map((p) => (
                    <li key={p.id || p.title}><Link className={link} to="/academy/specializations">{p.title}</Link></li>
                  ))
                ) : (
                  <li><Link className={link} to="/academy/specializations">View programs</Link></li>
                )}
              </ul>
            </div>
            <nav aria-label="Students">
              <div className={col}>Students</div>
              <ul className="space-y-2 text-sm">
                <li><Link className={link} to="/academy/enroll">Apply Now</Link></li>
                <li><Link className={link} to="/academy/login">Student Portal</Link></li>
                <li><Link className={link} to="/academy/teacher/login">Faculty Portal</Link></li>
              </ul>
            </nav>
            <div>
              <div className={col}>Contact</div>
              <div className="space-y-2 text-sm">
                {[...(contact.emails || []), ...(contact.phones || []), ...(contact.address || []), ...(contact.hours || [])].map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
                <Link className={`${link} underline`} to="/academy/about#contact">Send us a message</Link>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 text-center text-sm">
          <p>© {new Date().getFullYear()} Nicmaurice Nursing Academy. All rights reserved.</p>
          {footer.accreditation && <p className="mt-2">{footer.accreditation}</p>}
          {footer.rcNumber && <p className="mt-2">RC Number: {footer.rcNumber}</p>}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
