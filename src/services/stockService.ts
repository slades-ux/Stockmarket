export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: string;
  marketCap: string;
  high: number;
  low: number;
  history: { time: string; value: number }[];
  logo: string;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  time: string;
  url: string;
  category: 'Market' | 'Tech' | 'Global' | 'Economy';
}

const GENERATED_STOCKS: Stock[] = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 185.92,
    change: 1.45,
    changePercent: 0.79,
    volume: '52.1M',
    marketCap: '2.89T',
    high: 187.12,
    low: 184.21,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 180 + Math.random() * 10,
    })),
    logo: 'https://logo.clearbit.com/apple.com'
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corp.',
    price: 415.32,
    change: -2.15,
    changePercent: -0.52,
    volume: '21.5M',
    marketCap: '3.08T',
    high: 418.12,
    low: 414.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 410 + Math.random() * 15,
    })),
    logo: 'https://logo.clearbit.com/microsoft.com'
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    price: 147.25,
    change: 0.85,
    changePercent: 0.58,
    volume: '18.2M',
    marketCap: '1.85T',
    high: 148.10,
    low: 146.50,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 140 + Math.random() * 10,
    })),
    logo: 'https://logo.clearbit.com/abc.xyz'
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc.',
    price: 178.15,
    change: 2.15,
    changePercent: 1.22,
    volume: '40.2M',
    marketCap: '1.85T',
    high: 180.12,
    low: 175.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 175 + Math.random() * 10,
    })),
    logo: 'https://logo.clearbit.com/amazon.com'
  },
  {
    symbol: 'META',
    name: 'Meta Platforms Inc.',
    price: 485.50,
    change: 5.42,
    changePercent: 1.13,
    volume: '15.4M',
    marketCap: '1.24T',
    high: 488.12,
    low: 480.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 480 + Math.random() * 15,
    })),
    logo: 'https://logo.clearbit.com/meta.com'
  },
  {
    symbol: 'NFLX',
    name: 'Netflix Inc.',
    price: 615.12,
    change: -4.35,
    changePercent: -0.70,
    volume: '5.2M',
    marketCap: '265B',
    high: 620.12,
    low: 610.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 610 + Math.random() * 20,
    })),
    logo: 'https://logo.clearbit.com/netflix.com'
  },
  {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    price: 192.35,
    change: -5.42,
    changePercent: -2.74,
    volume: '88.4M',
    marketCap: '612B',
    high: 198.12,
    low: 190.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 185 + Math.random() * 20,
    })),
    logo: 'https://logo.clearbit.com/tesla.com'
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corp.',
    price: 875.28,
    change: 12.45,
    changePercent: 1.44,
    volume: '42.1M',
    marketCap: '2.18T',
    high: 882.12,
    low: 865.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 850 + Math.random() * 50,
    })),
    logo: 'https://logo.clearbit.com/nvidia.com'
  },
  {
    symbol: 'AMD',
    name: 'Advanced Micro Devices',
    price: 165.25,
    change: 3.14,
    changePercent: 1.94,
    volume: '65.2M',
    marketCap: '267B',
    high: 168.12,
    low: 160.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 160 + Math.random() * 15,
    })),
    logo: 'https://logo.clearbit.com/amd.com'
  },
  {
    symbol: 'INTC',
    name: 'Intel Corp.',
    price: 32.15,
    change: -0.45,
    changePercent: -1.38,
    volume: '45.1M',
    marketCap: '136B',
    high: 33.12,
    low: 31.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 30 + Math.random() * 5,
    })),
    logo: 'https://logo.clearbit.com/intel.com'
  },
  {
    symbol: 'DIS',
    name: 'The Walt Disney Co.',
    price: 112.50,
    change: 1.25,
    changePercent: 1.12,
    volume: '12.5M',
    marketCap: '206B',
    high: 115.12,
    low: 110.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 110 + Math.random() * 8,
    })),
    logo: 'https://logo.clearbit.com/disney.com'
  },
  {
    symbol: 'SBUX',
    name: 'Starbucks Corp.',
    price: 85.35,
    change: 0.45,
    changePercent: 0.53,
    volume: '8.2M',
    marketCap: '96B',
    high: 86.12,
    low: 84.05,
    history: Array.from({ length: 20 }, (_, i) => ({
      time: `${9 + Math.floor(i / 2)}:${(i % 2) * 30}`,
      value: 80 + Math.random() * 10,
    })),
    logo: 'https://logo.clearbit.com/starbucks.com'
  },
];

const NEWS: NewsItem[] = [
  {
    id: '1',
    title: 'Fed Signals Potential Rate Cut in Late 2024',
    summary: 'Central bank officials suggest that inflation is cooling faster than expected, opening the door for policy shifts.',
    source: 'Financial Times',
    time: '2h ago',
    url: '#',
    category: 'Economy',
  },
  {
    id: '2',
    title: 'Tech Giants Rally as AI Demand Surges',
    summary: 'NVIDIA and Microsoft hit new highs as enterprise adoption of generative AI tools continues to accelerate.',
    source: 'Reuters',
    time: '4h ago',
    url: '#',
    category: 'Tech',
  },
  {
    id: '3',
    title: 'Global Markets Brace for Election Volatility',
    summary: 'Analysts warn of increased market swings as multiple major economies head to the polls this year.',
    source: 'Bloomberg',
    time: '6h ago',
    url: '#',
    category: 'Global',
  },
];

export const getStocks = (): Promise<Stock[]> => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(GENERATED_STOCKS), 500);
  });
};

export const getNews = (): Promise<NewsItem[]> => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(NEWS), 500);
  });
};

export const getStockDetails = (symbol: string): Promise<Stock | undefined> => {
  return new Promise((resolve) => {
    const stock = GENERATED_STOCKS.find(s => s.symbol === symbol);
    setTimeout(() => resolve(stock), 300);
  });
};
