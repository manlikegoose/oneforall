
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import InnerHeader from "./Components/InnerHeader";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Services from "./pages/Services";
import ServiceDetails from "./pages/ServiceDetails";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";

function AppContent() {
  return (
    <>
      <InnerHeader />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:id" element={<ServiceDetails />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signin" element={<SignIn />} />

        <Route
          path="*"
          element={
            <main className="empty-state">
              <h1>Page not found</h1>
              <a href="/" className="primary-button">
                Return home
              </a>
            </main>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </CartProvider>
  );
}
