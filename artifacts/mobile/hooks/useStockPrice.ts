import { useQuery } from "@tanstack/react-query";
import { Platform } from "react-native";

interface PriceResult {
  price: number;
  currency: string;
  marketState: string;
}

function getApiBase(): string {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) return `https://${domain}`;
  return process.env.EXPO_PUBLIC_API_URL ?? "";
}

export async function fetchStockPrice(symbol: string): Promise<PriceResult | null> {
  try {
    if (Platform.OS === "web") {
      const res = await fetch(`${getApiBase()}/api/price/${encodeURIComponent(symbol)}`);
      if (!res.ok) return null;
      return res.json() as Promise<PriceResult>;
    }
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1m&range=1d`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) return null;
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta) return null;
    return {
      price: meta.regularMarketPrice ?? 0,
      currency: meta.currency ?? "KRW",
      marketState: meta.marketState ?? "CLOSED",
    };
  } catch {
    return null;
  }
}

export function useStockPrice(ticker: string | undefined) {
  return useQuery({
    queryKey: ["stockPrice", ticker],
    queryFn: () => fetchStockPrice(ticker!),
    enabled: !!ticker,
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: 1,
  });
}
