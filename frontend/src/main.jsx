import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import Login from "./auth/Login.jsx";
import Register from "./auth/Register.jsx";
import VerifyEmail from "./auth/VerifyEmail.jsx";
import Profile from "./users/profile.jsx";
import Coins from "./coins/Coins";
import CoinDetail from "./coins/CoinDetail";


createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Navigate to="/profile" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify" element={<VerifyEmail />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/coins" element={<Coins />} />
      <Route path="/coins/:symbol" element={<CoinDetail />} />
      <Route path="*" element={<Navigate to="/profile" replace />} />
    </Routes>
  </BrowserRouter>
);