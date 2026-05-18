import { Router, type IRouter } from "express";

const router: IRouter = Router();

function normalizeYahooTicker(ticker: string): string {
  if (/^\d{6}$/.test(ticker)) return `${ticker}.KS`;
  if (/^\d{6}\.KQ$/.test(ticker)) return ticker;
  return ticker;
}

router.get("/price/:ticker", async (req, res) => {
  const raw = req.params.ticker;
  const ticker = normalizeYahooTicker(raw);
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1m&range=1d`;
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!response.ok) {
      res.status(404).json({ error: "Price not found" });
      return;
    }
    const data = await response.json() as { chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; currency?: string; marketState?: string } }> } };
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta) {
      res.status(404).json({ error: "Price not found" });
      return;
    }
    res.json({
      price: meta.regularMarketPrice ?? 0,
      currency: meta.currency ?? "KRW",
      marketState: meta.marketState ?? "CLOSED",
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch price" });
  }
});

export default router;
