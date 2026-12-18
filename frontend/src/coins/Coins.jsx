import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  formatApiError,
  formatChange,
  formatCompact,
  formatPrice,
  toNumber,
} from "./format.jsx";

export default function Coins() {
  const navigate = useNavigate();
  const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

  const [coins, setCoins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");

  const clearAuthAndRedirect = useCallback(() => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login", { replace: true });
  }, [navigate]);

  const loadCoins = useCallback(
    async (signal) => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_URL}/api/v1/coins`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });

        if (response.status === 401) {
          clearAuthAndRedirect();
          return;
        }

        const data = await response.json();
        if (!response.ok) {
          throw new Error(formatApiError(data.detail, "Failed to load coins"));
        }

        // Підтримуємо і масив, і обгортку {items: [...]} / {coins: [...]}
        const list = Array.isArray(data) ? data : data.items || data.coins || [];

        const sorted = [...list].sort(
          (a, b) => (toNumber(b.market_cap) ?? -1) - (toNumber(a.market_cap) ?? -1)
        );
        setCoins(sorted);
        setLoading(false);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load coins");
        setLoading(false);
      }
    },
    [API_URL, navigate, clearAuthAndRedirect]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCoins(controller.signal);
    return () => controller.abort();
  }, [loadCoins]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ranked = coins.map((coin, index) => ({ coin, rank: index + 1 }));
    if (!q) return ranked;
    return ranked.filter(
      ({ coin }) =>
        coin.symbol.toLowerCase().includes(q) || coin.name.toLowerCase().includes(q)
    );
  }, [coins, query]);

  const openCoin = (coin) =>
    navigate(`/coins/${encodeURIComponent(coin.symbol)}`, { state: { coin } });

  return (
    <div className="page-container--wide">
      <div className="card">
        <div className="page-header">
          <h2>Top 100 Coins</h2>
          <div className="header-actions">
            <Link to="/profile" className="btn btn--primary btn--sm">
              ← Profile
            </Link>
          </div>
        </div>

        {loading && <p>Loading coins...</p>}

        {!loading && error && (
          <div>
            <div className="alert alert--error">{error}</div>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => loadCoins()}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && coins.length === 0 && (
          <p>No coins yet. Data is synced every minute — try again shortly.</p>
        )}

        {!loading && !error && coins.length > 0 && (
          <>
            <div className="toolbar">
              <input
                type="search"
                className="form-input toolbar-search"
                placeholder="Search by name or symbol…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="coins-table-wrap">
              <table className="coins-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Symbol</th>
                    <th>Name</th>
                    <th className="num">Price</th>
                    <th className="num">24h %</th>
                    <th className="num">Volume (24h)</th>
                    <th className="num">Market Cap</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ coin, rank }) => {
                    const change = formatChange(coin.percent_change_24h);
                    return (
                      <tr
                        key={coin.symbol}
                        className="coins-row"
                        tabIndex={0}
                        onClick={() => openCoin(coin)}
                        onKeyDown={(e) => e.key === "Enter" && openCoin(coin)}
                      >
                        <td className="mono">{rank}</td>
                        <td className="mono">
                          <strong>{coin.symbol}</strong>
                        </td>
                        <td>{coin.name}</td>
                        <td className="num mono">{formatPrice(coin.price)}</td>
                        <td className={`num mono ${change.className}`}>{change.text}</td>
                        <td className="num mono">{formatCompact(coin.volume_24h)}</td>
                        <td className="num mono">{formatCompact(coin.market_cap)}</td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={7}>Nothing found for “{query}”.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}