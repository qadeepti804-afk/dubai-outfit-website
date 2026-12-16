import { MotionConfig } from "framer-motion";
import { CartProvider } from "./context/CartContext";
import { CatalogProvider } from "./context/CatalogContext";
import { PricingProvider } from "./context/PricingContext";
import { I18nProvider, useI18n } from "./i18n/context";
import Navbar, { AnnouncementBar } from "./components/Navbar";
import Hero from "./components/Hero";
import Ticker from "./components/Ticker";
import Products from "./components/Products";
import Features from "./components/Features";
import Lookbook from "./components/Lookbook";
import Testimonials from "./components/Testimonials";
import FAQ from "./components/FAQ";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import CartDrawer from "./components/CartDrawer";
import WhatsAppFab from "./components/WhatsAppFab";
import PalettePicker from "./components/PalettePicker";

function SkipLink() {
  const { t } = useI18n();
  return (
    <a
      href="#contenido"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
    >
      {t.a11y.skipToContent}
    </a>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <CatalogProvider>
          {/* Retail/wholesale and the live flash sale; the bag follows the mode, so it sits inside. */}
          <PricingProvider>
            <CartProvider>
              <SkipLink />
              <AnnouncementBar />
              <Navbar />

              <main id="contenido">
                <Hero />
                <Ticker />
                <Products />
                <Features />
                <Lookbook />
                <Testimonials />
                <FAQ />
              </main>

              <Footer />
              <CartDrawer />
              <Toast />
              <WhatsAppFab />
              <PalettePicker />
            </CartProvider>
          </PricingProvider>
        </CatalogProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
