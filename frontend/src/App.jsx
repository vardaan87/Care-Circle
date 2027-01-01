import { useCallback, useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Donate from "./pages/Donate";
import Causes from "./pages/Causes";
import CauseDetails from "./pages/CauseDetails";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Profile from "./pages/Profile";
import MyCharities from "./pages/MyCharities";
import MyDonations from "./pages/MyDonations";
import CharityImpact from "./pages/CharityImpact";
import MyCharityManagement from "./pages/MyCharityManagement";
import PublicImpactUpdates from "./pages/PublicImpactUpdates";

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const handleLogin = (newToken) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  };

  const handleLogout = useCallback(
    (redirectTo = "/") => {
      localStorage.removeItem("token");
      setToken(null);
      navigate(redirectTo);
    },
    [navigate],
  );

  return (
    <div>
      <Navbar token={token} onLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route
          path="/donate"
          element={<Donate token={token} onLogout={handleLogout} />}
        />
        <Route path="/causes" element={<Causes />} />
        <Route path="/causes/:charityId" element={<CauseDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route
          path="/profile"
          element={
            token ? (
              <Profile token={token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/my-charities"
          element={
            token ? (
              <MyCharities token={token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/my-charities/:charityId/impact"
          element={
            token ? (
              <CharityImpact token={token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/my-charities/:charityId/manage"
          element={
            token ? (
              <MyCharityManagement token={token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/charities/:charityId/updates"
          element={<PublicImpactUpdates />}
        />
        <Route
          path="/my-donations"
          element={
            token ? (
              <MyDonations token={token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
      <Footer />
      <ToastContainer />
    </div>
  );
};

export default App;
