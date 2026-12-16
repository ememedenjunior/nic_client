import { Link } from "react-router-dom";
import Cookies from "js-cookie";

// Shown to the SuperAdmin only: link to the website content editor.
export default function SiteContentLink({ className = "" }) {
  let role = "";
  try {
    role = JSON.parse(Cookies.get("data") || "null")?.role || "";
  } catch {
    role = "";
  }
  if (role !== "SuperAdmin") return null;
  return (
    <Link to="/academy/admin/site" className={className || "px-3 py-2 mr-2 text-sm font-medium text-gray-700 hover:text-blue-600"}>
      Website content
    </Link>
  );
}
