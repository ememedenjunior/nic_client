import {
  FaBaby, FaBed, FaBook, FaBookOpen, FaBrain, FaCalculator, FaChartLine,
  FaClinicMedical, FaClipboardCheck, FaDumbbell, FaFacebook, FaFileAlt, FaFlask,
  FaGraduationCap, FaHandsHelping, FaHeartbeat, FaInstagram, FaLinkedin,
  FaProcedures, FaShieldAlt, FaStethoscope, FaTwitter, FaUserGraduate, FaUserMd,
  FaUserNurse, FaUsers, FaUtensils, FaWifi, FaYoutube,
} from "react-icons/fa";

// Server content refers to icons by name; this is the set the site can show.
export const ICONS = {
  FaBaby, FaBed, FaBook, FaBookOpen, FaBrain, FaCalculator, FaChartLine,
  FaClinicMedical, FaClipboardCheck, FaDumbbell, FaFacebook, FaFileAlt, FaFlask,
  FaGraduationCap, FaHandsHelping, FaHeartbeat, FaInstagram, FaLinkedin,
  FaProcedures, FaShieldAlt, FaStethoscope, FaTwitter, FaUserGraduate, FaUserMd,
  FaUserNurse, FaUsers, FaUtensils, FaWifi, FaYoutube,
};

export const SOCIAL_STYLES = {
  Facebook: { icon: FaFacebook, color: "bg-blue-600" },
  Twitter: { icon: FaTwitter, color: "bg-sky-500" },
  LinkedIn: { icon: FaLinkedin, color: "bg-blue-700" },
  Instagram: { icon: FaInstagram, color: "bg-pink-600" },
  YouTube: { icon: FaYoutube, color: "bg-red-600" },
};

export const iconFor = (name, fallback = FaGraduationCap) => ICONS[name] || fallback;

// <SiteIcon name="FaBaby" className="h-6 w-6" />
export function SiteIcon({ name, fallback, ...props }) {
  const Icon = iconFor(name, fallback);
  return <Icon {...props} />;
}
