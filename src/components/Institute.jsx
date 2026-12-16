import { MdKeyboardArrowRight } from "react-icons/md";
import { FiExternalLink } from "react-icons/fi";
import { Link } from "react-router-dom";

import Commonwealth from "../assets/Commonwealth.jpg";
import Cone from "../assets/CONE.jpg";
import NAN from "../assets/institute/nan.jpeg";
import NSU from "../assets/institute/NSU.jpg";
import League from "../assets/institute/LEAGUE.jpg";
import IntegratedHealth from "../assets/IntergratedHealth.jpg";
import Maurice from "../assets/maurice.jpg";
import Jani from "../assets/institute/Jani.jpeg";
import ICVS from "../assets/institute/icvs.png";
import ManagementScience from "../assets/institute/management-science.png";
import NursingScience from "../assets/institute/nursing-science.png";
import AgriculturalScience from "../assets/institute/agricultural-science.png";
import HealthScience from "../assets/institute/health-science.png";

// `to` = page inside the app, `href` = external link (opens in a new tab)
const institutes = [
  { title: "Commonwealth of Independent Citizens and Communities", image: Commonwealth, to: "/commonwealth" },
  { title: "Council of Nursing Elders (CONE)", image: Cone, to: "/cne" },
  { title: "Nursing Academy of Nigeria (NAN)", image: NAN, to: "/nan" },
  { title: "Nurse Scientists Union of Nigeria (NSUN)", image: NSU, to: "/nsu" },
  { title: "Nic Maurice League (NML)", image: League, to: "/nml" },
  { title: "Integrated Health Consultancy and Nursing Services", image: IntegratedHealth, to: "/ihcns" },
  { title: "Nic Maurice Company Nigeria (NMCN)", image: Maurice, to: "/nmc" },
  { title: "Joint Action Nursing Initiatives (JANI)", image: Jani, to: "/jani" },
  { title: "Institute of Computer and Vocational Studies (ICVS)", image: ICVS, to: "/icvs" },
  {
    title: "Institute of Management Science",
    image: ManagementScience,
    href: "https://drive.google.com/file/d/18u-ersmpIsg1pKxQoPKrvbJzWTvWtGLM/view?usp=sharing",
  },
  {
    title: "Institute of Nursing Science",
    image: NursingScience,
    href: "https://drive.google.com/file/d/1b-gTwQmxGEmz-vNp5c4PB0lf9XV6F5cO/view?usp=sharing",
  },
  {
    title: "Institute of Agricultural Science",
    image: AgriculturalScience,
    href: "https://drive.google.com/file/d/1IesDLptsASGuhIJa0LI1mUpnfqTq4U4h/view?usp=sharing",
  },
  {
    title: "Institute of Health Science",
    image: HealthScience,
    href: "https://drive.google.com/file/d/1Uf6Ypj6aCzlUJ3yZHH3ITOsI2RAwCfAy/view?usp=sharing",
  },
];

const linkClass =
  "inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded " +
  "after:absolute after:inset-0 after:content-['']"; // stretched link: whole card is clickable

const InstituteCard = ({ title, image, to, href }) => (
  <li className="relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-colors duration-200 hover:border-blue-300 focus-within:border-blue-400">
    <div className="flex h-44 items-center justify-center border-b border-gray-100 bg-white p-5">
      <img
        src={image}
        alt=""
        loading="lazy"
        className="max-h-full max-w-full object-contain"
      />
    </div>

    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
      <h3 className="text-[17px] font-semibold leading-snug text-gray-900">
        {title}
      </h3>

      {to ? (
        <Link to={to} className={linkClass}>
          Read more
          <MdKeyboardArrowRight aria-hidden="true" className="text-lg" />
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
          Read more
          <FiExternalLink aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
    </div>
  </li>
);

const InstituteCol = () => (
  <section className="bg-white pb-16 pt-10">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {institutes.map((item) => (
          <InstituteCard key={item.title} {...item} />
        ))}
      </ul>
    </div>
  </section>
);

export default InstituteCol;
