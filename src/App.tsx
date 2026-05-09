/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon, TrendingUp, TrendingDown, Bell, Search, Star, MessageSquare, ChevronRight, Zap, Globe, LogIn, LogOut, Activity } from 'lucide-react';
import { cn } from './lib/utils';
import { getStocks, getNews, Stock, NewsItem } from './services/stockService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { auth, db, signInWithGoogle, logout, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, addDoc, deleteDoc, query, serverTimestamp, getDocFromServer } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'market' | 'news' | 'watchlist'>('market');
  const [showSMA, setShowSMA] = useState(false);
  const [alerts, setAlerts] = useState<{ id?: string; symbol: string; price: number }[]>([]);
  const [orderModal, setOrderModal] = useState<{ isOpen: boolean; type: 'buy' | 'sell'; stock: Stock | null }>({ isOpen: false, type: 'buy', stock: null });
  const [orderQuantity, setOrderQuantity] = useState('1');
  const [orderType, setOrderType] = useState<'market' | 'limit'>('market');

  // Connection Test as per instructions
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      const [stockData, newsData] = await Promise.all([getStocks(), getNews()]);
      setStocks(stockData);
      setNews(newsData);
      setSelectedStock(stockData[0]);
    };
    fetchData();
  }, []);

  // Sync Watchlist from Firestore
  useEffect(() => {
    if (!user) {
      setWatchlist([]);
      return;
    }

    const userDoc = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userDoc, (snapshot) => {
      if (snapshot.exists()) {
        setWatchlist(snapshot.data().watchlist || []);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    return () => unsubscribe();
  }, [user]);

  // Sync Alerts from Firestore
  useEffect(() => {
    if (!user) {
      setAlerts([]);
      return;
    }

    const alertsRef = collection(db, 'users', user.uid, 'alerts');
    const unsubscribe = onSnapshot(alertsRef, (snapshot) => {
      const alertData = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as { id: string; symbol: string; price: number }));
      setAlerts(alertData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/alerts`);
    });

    return () => unsubscribe();
  }, [user]);

  const [lastNotification, setLastNotification] = useState<string | null>(null);

  useEffect(() => {
    const ticker = setInterval(() => {
      setStocks(currentStocks => currentStocks.map(stock => {
        const drift = (Math.random() - 0.48) * 0.5;
        const newPrice = stock.price + drift;
        
        const triggered = alerts.find(a => 
          a.symbol === stock.symbol && 
          ((drift > 0 && newPrice >= a.price) || (drift < 0 && newPrice <= a.price))
        );

        if (triggered) {
          setLastNotification(`Target hit: ${stock.symbol} reached $${newPrice.toFixed(2)}`);
          if (user && triggered.id) {
            deleteDoc(doc(db, 'users', user.uid, 'alerts', triggered.id)).catch(e => console.error(e));
          }
        }

        return { ...stock, price: newPrice };
      }));
    }, 10000);

    return () => clearInterval(ticker);
  }, [alerts]);

  useEffect(() => {
    if (lastNotification) {
      const timer = setTimeout(() => setLastNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [lastNotification]);

  const [showRSI, setShowRSI] = useState(false);

  const calculateRSI = (data: { value: number }[], period: number = 14) => {
    if (data.length <= period) return data.map(d => ({ ...d, rsi: null }));
    let gains = 0;
    let losses = 0;
    for (let i = 1; i <= period; i++) {
      const diff = data[i].value - data[i - 1].value;
      if (diff >= 0) gains += diff;
      else losses -= diff;
    }
    let avgGain = gains / period;
    let avgLoss = losses / period;
    return data.map((d, i) => {
      if (i < period) return { ...d, rsi: null };
      if (i > period) {
        const diff = data[i].value - data[i - 1].value;
        const currentGain = diff >= 0 ? diff : 0;
        const currentLoss = diff < 0 ? -diff : 0;
        avgGain = (avgGain * (period - 1) + currentGain) / period;
        avgLoss = (avgLoss * (period - 1) + currentLoss) / period;
      }
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      return { ...d, rsi: 100 - 100 / (1 + rs) };
    });
  };

  const calculateSMA = (data: { value: number }[], period: number) => {
    return data.map((d, i) => {
      if (i < period - 1) return { ...d, sma: null };
      const sum = data.slice(i - period + 1, i + 1).reduce((acc, curr) => acc + curr.value, 0);
      return { ...d, sma: sum / period };
    });
  };

  const calculateIndicators = () => {
    if (!selectedStock) return [];
    let data = selectedStock.history;
    if (showSMA) data = calculateSMA(data, 5);
    if (showRSI) {
      const rsiResults = calculateRSI(selectedStock.history, 5);
      data = data.map((d, i) => ({ ...d, rsi: rsiResults[i].rsi }));
    }
    return data;
  };

  const chartData = calculateIndicators();

  const toggleWatchlist = async (symbol: string) => {
    if (!user) {
      signInWithGoogle();
      return;
    }

    const newWatchlist = watchlist.includes(symbol) 
      ? watchlist.filter(s => s !== symbol) 
      : [...watchlist, symbol];
    
    try {
      await setDoc(doc(db, 'users', user.uid), { 
        watchlist: newWatchlist,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const createAlert = async (symbol: string, price: number) => {
    if (!user) {
      signInWithGoogle();
      return;
    }
    
    try {
      await addDoc(collection(db, 'users', user.uid, 'alerts'), {
        symbol,
        price,
        active: true,
        createdAt: serverTimestamp()
      });
      setLastNotification(`Alert set for ${symbol} at $${price.toFixed(2)}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/alerts`);
    }
  };

  const filteredStocks = stocks.filter(s => 
    s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedStocks = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
  const topGainerSymbol = sortedStocks[0]?.symbol;
  const topLoserSymbol = sortedStocks[sortedStocks.length - 1]?.symbol;

  return (
    <div className="min-h-screen font-sans selection:bg-blue-500/30 overflow-x-hidden">
      {/* Background Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      <nav className="fixed top-0 left-0 right-0 h-16 glass-morphism z-50 flex items-center justify-between px-6 md:px-12">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center p-1 shadow-lg shadow-slate-200">
             <TrendingUp className="text-white w-5 h-5" />
          </div>
          <span className="font-display font-black text-xl tracking-tight hidden sm:block uppercase">Stock Exchange</span>
        </div>

        <div className="flex-1 max-w-md mx-6">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
            <input
              type="text"
              placeholder="Scan the market..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-200/30 dark:bg-slate-800/30 border border-transparent focus:border-orange-500/30 rounded-full py-2 pl-10 pr-4 outline-none backdrop-blur-sm transition-all focus:bg-white/10"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <button 
                onClick={logout}
                className="p-2 rounded-full hover:bg-slate-200/50 transition-colors flex items-center gap-2"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
              <div className="w-8 h-8 rounded-full border-2 border-slate-900 overflow-hidden">
                <img src={user.photoURL || ''} alt={user.displayName || 'User'} className="w-full h-full object-cover" />
              </div>
            </div>
          ) : (
            <button 
              onClick={signInWithGoogle}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-slate-900/20"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </button>
          )}

          <button className="p-2 rounded-full hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-colors relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-slate-50 dark:border-slate-950" />
          </button>
        </div>
      </nav>

      <main className="pt-24 pb-12 px-6 md:px-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Market Overview */}
        <div className="lg:col-span-4 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-2xl">Markets</h2>
            <div className="flex p-1 bg-white/80 shadow-sm border border-slate-100 rounded-xl">
              {(['market', 'watchlist'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "px-4 py-1.5 text-xs font-bold rounded-lg transition-all capitalize",
                    activeTab === tab ? "bg-black text-white shadow-md shadow-white/20" : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-250px)] pr-2 custom-scrollbar">
            <AnimatePresence mode='popLayout'>
              {(activeTab === 'market' ? filteredStocks : filteredStocks.filter(s => watchlist.includes(s.symbol))).map((stock) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={stock.symbol}
                  onClick={() => setSelectedStock(stock)}
                  className={cn(
                    "group p-4 rounded-2xl cursor-pointer transition-all border border-transparent",
                    selectedStock?.symbol === stock.symbol 
                      ? "glass-card scale-[1.02]" 
                      : "hover:bg-slate-200/30 dark:hover:bg-slate-800/30"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className={cn(
                          "w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-xs overflow-hidden border",
                          stock.symbol === topGainerSymbol ? "border-emerald-500 shadow-md shadow-emerald-500/20" : 
                          stock.symbol === topLoserSymbol ? "border-rose-500 shadow-md shadow-rose-500/20" : "border-slate-200"
                        )}>
                          {stock.logo ? (
                            <img src={stock.logo} alt={stock.symbol} className="w-full h-full object-cover" onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${stock.symbol}&background=random`
                            }} />
                          ) : (
                            stock.symbol.substring(0, 2)
                          )}
                        </div>
                        {stock.symbol === topGainerSymbol && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white" />
                        )}
                        {stock.symbol === topLoserSymbol && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full border-2 border-white" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="font-bold">{stock.symbol}</div>
                          {stock.symbol === topGainerSymbol && <span className="text-[9px] font-bold text-emerald-500 uppercase">Top Gainer</span>}
                          {stock.symbol === topLoserSymbol && <span className="text-[9px] font-bold text-rose-500 uppercase">Top Loser</span>}
                        </div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider">{stock.name}</div>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); toggleWatchlist(stock.symbol); }}
                      className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
                    >
                      <Star className={cn("w-4 h-4", watchlist.includes(stock.symbol) ? "fill-yellow-400 text-yellow-400" : "text-slate-400")} />
                    </button>
                  </div>
                  <div className="flex items-end justify-between">
                    <div className="text-xl font-display font-medium">${stock.price.toFixed(2)}</div>
                    <div className={cn(
                      "flex items-center gap-1 font-medium text-sm",
                      stock.change >= 0 ? "text-emerald-500" : "text-rose-500"
                    )}>
                      {stock.change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      {Math.abs(stock.changePercent).toFixed(2)}%
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Middle Column: Chart & News */}
        <div className="lg:col-span-8 space-y-8">
          {/* Main Chart */}
          <div className="glass-card p-6 rounded-3xl min-h-[450px] relative overflow-hidden">
            {selectedStock ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
                  <div>
                    <div className="flex items-center gap-4 mb-2">
                      {selectedStock.logo && (
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center font-bold text-xs overflow-hidden border border-slate-200">
                          <img src={selectedStock.logo} alt={selectedStock.symbol} className="w-full h-full object-cover" onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${selectedStock.symbol}&background=random`
                          }} />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h1 className="text-4xl font-display font-bold">{selectedStock.symbol}</h1>
                          <div className={cn(
                            "px-2 py-1 rounded-lg text-xs font-bold",
                            selectedStock.change >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                          )}>
                            {selectedStock.changePercent > 0 ? '+' : ''}{selectedStock.changePercent}%
                          </div>
                        </div>
                        <p className="text-slate-500 font-medium">{selectedStock.name}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex gap-2">
                       <button
                        onClick={() => setOrderModal({ isOpen: true, type: 'buy', stock: selectedStock })}
                        className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-600 shadow-md shadow-emerald-500/20 transition-all uppercase tracking-wider"
                       >
                        Buy
                       </button>
                       <button
                        onClick={() => setOrderModal({ isOpen: true, type: 'sell', stock: selectedStock })}
                        className="px-4 py-1.5 rounded-full text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 shadow-md shadow-rose-500/20 transition-all uppercase tracking-wider"
                       >
                        Sell
                       </button>
                       <button 
                        onClick={() => setShowSMA(!showSMA)}
                        className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-bold border transition-all",
                          showSMA ? "bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/20" : "border-slate-300 dark:border-slate-700 text-slate-500"
                        )}
                       >
                        SMA (5)
                       </button>
                       <button 
                        onClick={() => setShowRSI(!showRSI)}
                        className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-bold border transition-all",
                          showRSI ? "bg-purple-500 border-purple-500 text-white shadow-lg shadow-purple-500/20" : "border-slate-300 dark:border-slate-700 text-slate-500"
                        )}
                       >
                        RSI (5)
                       </button>
                       <button 
                        onClick={() => {
                          if (selectedStock) {
                            createAlert(selectedStock.symbol, selectedStock.price * 1.01);
                          }
                        }}
                        className="px-3 py-1 rounded-full text-[10px] font-bold border border-slate-300 dark:border-slate-700 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 transition-all flex items-center gap-1"
                       >
                        <Bell className="w-3 h-3" /> Alert
                       </button>
                    </div>
                    <div className="text-right">
                      <div className="text-4xl font-display font-bold mb-1">${selectedStock.price.toFixed(2)}</div>
                      <div className="flex items-center gap-4 text-[10px] font-medium text-slate-500 uppercase tracking-widest">
                        <span>H: ${selectedStock.high}</span>
                        <span>L: ${selectedStock.low}</span>
                        <span>V: {selectedStock.volume}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={selectedStock.change >= 0 ? "#10b981" : "#f43f5e"} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={selectedStock.change >= 0 ? "#10b981" : "#f43f5e"} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="time" hide />
                      <YAxis domain={['auto', 'auto']} hide />
                      <YAxis yAxisId="rsi" orientation="right" domain={[0, 100]} hide />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(255, 255, 255, 0.9)',
                          borderRadius: '16px',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          backdropFilter: 'blur(12px)',
                          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                        }}
                        labelClassName="font-bold mb-1 text-slate-500"
                        itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke={selectedStock.change >= 0 ? "#10b981" : "#f43f5e"} 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorValue)" 
                        animationDuration={1500}
                      />
                      {showSMA && (
                        <Line 
                          type="monotone" 
                          dataKey="sma" 
                          stroke="#3b82f6" 
                          strokeWidth={2} 
                          dot={false} 
                          animationDuration={500}
                        />
                      )}
                      {showRSI && (
                        <Line 
                          type="monotone" 
                          dataKey="rsi" 
                          stroke="#a855f7" 
                          strokeWidth={2} 
                          dot={false} 
                          animationDuration={500}
                          yAxisId="rsi"
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-4 gap-4 mt-8">
                  {[
                    { label: 'Market Cap', value: selectedStock.marketCap, icon: Globe },
                    { label: 'Volume', value: selectedStock.volume, icon: Activity },
                    { label: 'P/E Ratio', value: '28.4', icon: TrendingUp },
                    { label: 'Dividend', value: '1.2%', icon: Star },
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-2xl bg-slate-200/20 dark:bg-slate-800/20 border border-white/5">
                       <item.icon className="w-4 h-4 text-slate-400 mb-2" />
                       <div className="text-xs text-slate-500 mb-0.5">{item.label}</div>
                       <div className="font-bold text-sm tracking-tight">{item.value}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500">Select a stock to view details</div>
            )}
          </div>

          {/* News Feed */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-2xl">Relevant News</h2>
              <button className="text-sm font-medium text-blue-500 flex items-center gap-1 group">
                View all <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {news.map((item) => (
                <div key={item.id} className="glass-card p-5 rounded-2xl hover:scale-[1.01] transition-transform cursor-pointer">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 text-[10px] font-bold uppercase">
                      {item.category}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">{item.time}</span>
                  </div>
                  <h3 className="font-bold text-lg leading-tight mb-2 group-hover:text-blue-500 transition-colors">{item.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{item.summary}</p>
                  <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-bold text-slate-400">
                    <span>{item.source}</span>
                    <div className="flex items-center gap-3">
                       <MessageSquare className="w-3 h-3" />
                       <Bell className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Order Modal */}
      <AnimatePresence>
        {orderModal.isOpen && orderModal.stock && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOrderModal({ isOpen: false, type: 'buy', stock: null })}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden glass-card"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-display font-bold text-2xl uppercase tracking-tight">
                    {orderModal.type === 'buy' ? 'Buy Order' : 'Sell Order'}
                  </h3>
                  <button 
                    onClick={() => setOrderModal({ isOpen: false, type: 'buy', stock: null })}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="flex items-center gap-4 mb-8">
                  {orderModal.stock.logo ? (
                    <img src={orderModal.stock.logo} alt={orderModal.stock.symbol} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-lg">
                      {orderModal.stock.symbol.substring(0, 2)}
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-xl">{orderModal.stock.symbol}</div>
                    <div className="text-sm text-slate-500">{orderModal.stock.name}</div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="font-display font-bold text-xl">${orderModal.stock.price.toFixed(2)}</div>
                    <div className={cn(
                      "text-xs font-bold",
                      orderModal.stock.change >= 0 ? "text-emerald-500" : "text-rose-500"
                    )}>
                      {orderModal.stock.change >= 0 ? '+' : ''}{orderModal.stock.changePercent}%
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Order Type</label>
                    <div className="flex p-1 bg-slate-100 rounded-xl">
                      {(['market', 'limit'] as const).map(type => (
                        <button
                          key={type}
                          onClick={() => setOrderType(type)}
                          className={cn(
                            "flex-1 py-2 text-sm font-bold rounded-lg capitalize transition-all",
                            orderType === type ? "bg-white shadow-sm text-slate-900" : "text-slate-500 hover:text-slate-700"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Quantity</label>
                    <input 
                      type="number" 
                      min="1"
                      value={orderQuantity}
                      onChange={(e) => setOrderQuantity(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:ring-2 focus:ring-slate-400/20 rounded-xl outline-none transition-all font-mono text-lg"
                    />
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between font-bold text-lg mb-6">
                      <span className="text-slate-500">Estimated Total</span>
                      <span>${(orderModal.stock.price * Math.max(1, parseInt(orderQuantity) || 0)).toFixed(2)}</span>
                    </div>

                    <button 
                      onClick={() => {
                        // Handle order execution
                        setOrderModal({ isOpen: false, type: 'buy', stock: null });
                      }}
                      className={cn(
                        "w-full py-4 rounded-xl font-bold text-white uppercase tracking-wider transition-all",
                        orderModal.type === 'buy' ? "bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/20" : "bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/20"
                      )}
                    >
                      Confirm {orderModal.type}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lastNotification && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 p-4 glass-card rounded-2xl z-[100] flex items-center gap-3 border-blue-500/30"
          >
            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
              <Bell className="w-4 h-4 text-blue-500" />
            </div>
            <p className="font-bold text-sm">{lastNotification}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-20 border-t border-slate-200 py-12 px-6 text-center">
        <p className="text-slate-500 text-sm">© 2026 Stock Exchange. Data powered by real-time pulse of the market.</p>
      </footer>
    </div>
  );
}
