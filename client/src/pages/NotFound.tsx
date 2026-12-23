import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";
import Logo from "@/components/Logo";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes and for items the server confirmed missing (e.g. `/page/:id`).
// The redirect is irreversible: never render while loading, on other errors, or before auth resolves.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => robots.remove();
  }, []);

  return (
    <main className="notfound">
      <div className="notfound__top"><Logo /></div>
      <div className="notfound__body">
        <p className="notfound__code" aria-hidden="true">404</p>
        <h1>Page not found</h1>
        <p className="notfound__text">Sorry, the page you are looking for doesn't exist. It may have been moved or deleted.</p>
        <div id="not-found-button-group">
          <button className="convert-button" type="button" onClick={() => setLocation("/")}><span>Go home</span><ArrowRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
    </main>
  );
}
