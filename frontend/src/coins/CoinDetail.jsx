import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  formatApiError,
  formatChange,
  formatCompact,
  formatDateTime,
  formatFull,
  formatPrice,
  toNumber,
} from "./format.jsx";

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

const POLL_MS = 10000;

export default function CoinDetail() {
  const { symbol: rawSymbol } = useParams();
  const symbol = rawSymbol.toUpperCase();
  const location = useLocation();
  const navigate = useNavigate();

  const stateCoin = location.state?.coin;
  const [coin, setCoin] = useState(
    stateCoin?.symbol?.toUpperCase() === symbol ? stateCoin : null
  );
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const [flash, setFlash] = useState("");
  const lastPriceRef = useRef(toNumber(coin?.price));

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      const token = localStorage.getItem("access_token");
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/v1/coins/${encodeURIComponent(symbol)}`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (response.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          navigate("/login", { replace: true });
          return;
        }

        if (response.status === 404) {
          setNotFound(true);
          return;
        }

        const data = await response.json();
        if (!response.ok) {
          throw new Error(formatApiError(data.detail, "Failed to load coin"));
        }

        const nextPrice = toNumber(data.price);
        const prevPrice = lastPriceRef.current;
        if (prevPrice !== null && nextPrice !== null && nextPrice !== prevPrice) {
          setFlash(nextPrice > prevPrice ? "up" : "down");
          window.setTimeout(() => setFlash(""), 1200);
        }
        lastPriceRef.current = nextPrice;

        setCoin(data);
        setNotFound(false);
        setError(null);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load coin");
      }
    }

    load();

    // опрашиваем только пока вкладка видна
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);

    // вернулись на вкладку — сразу обновляем
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [symbol, navigate]);

  const change = coin ? formatChange(coin.percent_change_24h) : null;

  return (
    <div className="page-container--wide">
      <div className="card">
        <div className="page-header">
          <h2 className="coin-title">
            {coin ? coin.name : symbol} <span className="coin-symbol">{symbol}</span>
          </h2>
          <div className="header-actions">
            <Link to="/coins" className="btn btn--secondary btn--sm">
              ← All coins
            </Link>
          </div>
        </div>

        {error && !coin && <div className="alert alert--error">{error}</div>}
        {notFound && !coin && <div className="alert alert--error">Coin {symbol} was not found.</div>}
        {!coin && !error && !notFound && <p>Loading coin...</p>}

        {coin && (
          <>
            <div className="coin-price-row">
              <span className={`coin-price mono ${flash ? `price-flash--${flash}` : ""}`}>
                {formatPrice(coin.price)}
              </span>
              <span className={`coin-change mono ${change.className}`}>
                {change.arrow} {change.text}
              </span>
              <span className="coin-updated">24h</span>
              <span className="live-badge" title={`Auto-refresh every ${POLL_MS / 1000}s`}>
                <span className="live-dot" /> Live
              </span>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Market Cap</div>
                <div className="stat-value mono">{formatCompact(coin.market_cap)}</div>
                <div className="stat-sub mono">{formatFull(coin.market_cap)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Volume (24h)</div>
                <div className="stat-value mono">{formatCompact(coin.volume_24h)}</div>
                <div className="stat-sub mono">{formatFull(coin.volume_24h)}</div>
              </div>
            </div>

            <h3>Details</h3>
            <div className="info-list">
              <div className="info-row">
                <span className="info-label">Name</span>
                <span className="info-value">{coin.name}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Symbol</span>
                <span className="info-value mono">{coin.symbol}</span>
              </div>
              <div className="info-row">
                <span className="info-label">CMC ID</span>
                <span className="info-value mono">{coin.cmc_id ?? "—"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Source</span>
                <span className="info-value">{coin.source || "coinmarketcap"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Last updated</span>
                <span className="info-value mono">{formatDateTime(coin.updated_at)}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}