import { createRoot } from "react-dom/client";
import "@fontsource/oswald/cyrillic-300.css";
import "@fontsource/oswald/cyrillic-400.css";
import "@fontsource/oswald/latin-300.css";
import "@fontsource/oswald/latin-400.css";
import App from "./App.tsx";
import "./globals.css";

createRoot(document.getElementById("root")!).render(<App />);
