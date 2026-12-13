import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import AdminApp from "./AdminApp";

// The admin page (admin.html → /admin). It shares the shop's colours and fonts
// but none of its code; the shop never links here.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>
);
