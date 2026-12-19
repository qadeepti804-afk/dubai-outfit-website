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
import HowToOrder from "./components/HowToOrder";
import FAQ from "./components/FAQ";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import CartDrawer from "./components/CartDrawer";
import WhatsAppFab from "./components/WhatsAppFab";
import PalettePicker from "./components/PalettePicker";
import CollectionPage from "./components/CollectionPage";
import { RouterProvider, useRouter } from "./lib/router";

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

/** The home page, or one collection's page (/coleccion/<id>). Header, footer and bag are shared. */
function Page() {
  const { route } = useRouter();
  if (route.name === "collection") {
    return (
      <main id="contenido">
        <CollectionPage key={route.id} id={route.id} />
      </main>
    );
  }
  return (
    <main id="contenido">
      <Hero />
      <Ticker />
      <Products />
      <Features />
      <Lookbook />
      <HowToOrder />
      <FAQ />
    </main>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider>
        <I18nProvider>
          <CatalogProvider>
            {/* Retail/wholesale and the live flash sale; the bag follows the mode, so it sits inside. */}
            <PricingProvider>
              <CartProvider>
                <SkipLink />
                <AnnouncementBar />
                <Navbar />

                <Page />

                <Footer />
                <CartDrawer />
                <Toast />
                <WhatsAppFab />
                <PalettePicker />
              </CartProvider>
            </PricingProvider>
          </CatalogProvider>
        </I18nProvider>
      </RouterProvider>
    </MotionConfig>
  );
}
