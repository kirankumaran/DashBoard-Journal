import React, { useState, useEffect } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Trash2, Plus, X, ChevronLeft, ChevronRight, ZoomIn, Edit2 } from 'lucide-react';

export default function TradingJournal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [trades, setTrades] = useState([]);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [showEditTrade, setShowEditTrade] = useState(false);
  const [editingTrade, setEditingTrade] = useState(null);
  const [showImagePreview, setShowImagePreview] = useState(null);
  const [filterSymbol, setFilterSymbol] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [newTrade, setNewTrade] = useState({
    date: new Date().toISOString().split('T')[0],
    symbol: '',
    type: 'long',
    entry: '',
    exit: '',
    quantity: '',
    fees: '',
    image: ''
  });

  useEffect(() => {
    loadTrades();
  }, []);

  useEffect(() => {
    localStorage.setItem('tradingJournalTrades', JSON.stringify(trades));
  }, [trades]);

  const loadTrades = () => {
    try {
      const stored = localStorage.getItem('tradingJournalTrades');
      if (stored) {
        const loadedTrades = JSON.parse(stored);
        setTrades(loadedTrades.sort((a, b) => new Date(b.date) - new Date(a.date)));
      }
    } catch (error) {
      console.log('No existing trades found');
    }
  };

  const addTrade = () => {
    if (!newTrade.symbol || !newTrade.entry || !newTrade.exit || !newTrade.quantity) {
      alert('Please fill in all required fields');
      return;
    }

    const entryPrice = parseFloat(newTrade.entry);
    const exitPrice = parseFloat(newTrade.exit);
    const qty = parseFloat(newTrade.quantity);
    const fees = parseFloat(newTrade.fees || 0);
    
    const grossPnl = ((exitPrice - entryPrice) * qty) * (newTrade.type === 'short' ? -1 : 1);
    const netPnl = grossPnl - fees;
    const percentReturn = ((exitPrice - entryPrice) / entryPrice * 100) * (newTrade.type === 'short' ? -1 : 1);
    
    const trade = {
      ...newTrade,
      id: Date.now(),
      pnl: netPnl.toFixed(2),
      percentReturn: percentReturn.toFixed(2),
      timestamp: new Date().toISOString()
    };

    setTrades([trade, ...trades]);
    setNewTrade({
      date: new Date().toISOString().split('T')[0],
      symbol: '',
      type: 'long',
      entry: '',
      exit: '',
      quantity: '',
      fees: '',
      image: ''
    });
    setShowAddTrade(false);
  };

  const updateTrade = () => {
    if (!editingTrade.symbol || !editingTrade.entry || !editingTrade.exit || !editingTrade.quantity) {
      alert('Please fill in all required fields');
      return;
    }

    const entryPrice = parseFloat(editingTrade.entry);
    const exitPrice = parseFloat(editingTrade.exit);
    const qty = parseFloat(editingTrade.quantity);
    const fees = parseFloat(editingTrade.fees || 0);
    
    const grossPnl = ((exitPrice - entryPrice) * qty) * (editingTrade.type === 'short' ? -1 : 1);
    const netPnl = grossPnl - fees;
    const percentReturn = ((exitPrice - entryPrice) / entryPrice * 100) * (editingTrade.type === 'short' ? -1 : 1);
    
    const updatedTrade = {
      ...editingTrade,
      pnl: netPnl.toFixed(2),
      percentReturn: percentReturn.toFixed(2)
    };

    setTrades(trades.map(t => t.id === updatedTrade.id ? updatedTrade : t).sort((a, b) => new Date(b.date) - new Date(a.date)));
    setShowEditTrade(false);
    setEditingTrade(null);
  };

  const deleteTrade = (tradeId, e) => {
    if (e) e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this trade?')) {
      const newTrades = trades.filter(t => t.id !== tradeId);
      setTrades(newTrades);
    }
  };

  const openEditTrade = (trade, e) => {
    if (e) e.stopPropagation();
    setEditingTrade({...trade});
    setShowEditTrade(true);
  };

  const calculateStats = () => {
    const totalTrades = trades.length;
    const winningTrades = trades.filter(t => parseFloat(t.pnl) > 0);
    const losingTrades = trades.filter(t => parseFloat(t.pnl) < 0);
    const totalPnL = trades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
    const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades * 100).toFixed(1) : '0';
    
    const totalWinAmount = winningTrades.reduce((sum, t) => sum + parseFloat(t.pnl), 0);
    const totalLossAmount = Math.abs(losingTrades.reduce((sum, t) => sum + parseFloat(t.pnl), 0));
    
    const avgWin = winningTrades.length > 0 ? (totalWinAmount / winningTrades.length).toFixed(2) : '0';
    const avgLoss = losingTrades.length > 0 ? (totalLossAmount / losingTrades.length).toFixed(2) : '0';
    
    const profitFactor = totalLossAmount > 0 ? (totalWinAmount / totalLossAmount).toFixed(2) : '0';
    const expectancy = totalTrades > 0 ? ((parseFloat(winRate) / 100 * parseFloat(avgWin)) - ((100 - parseFloat(winRate)) / 100 * parseFloat(avgLoss))).toFixed(2) : '0';

    return {
      totalTrades,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      totalPnL: totalPnL.toFixed(2),
      winRate,
      avgWin,
      avgLoss,
      profitFactor,
      expectancy
    };
  };

  const stats = calculateStats();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const handleImageUpload = (e, isEdit) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (isEdit) {
          setEditingTrade({...editingTrade, image: reader.result});
        } else {
          setNewTrade({...newTrade, image: reader.result});
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const cumulativePnLData = [...trades]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .reduce((acc, trade, idx) => {
      const prevTotal = idx > 0 ? acc[idx - 1].total : 0;
      acc.push({
        date: trade.date,
        total: prevTotal + parseFloat(trade.pnl)
      });
      return acc;
    }, []);

  const filteredTrades = trades.filter(t => {
    const matchesSymbol = !filterSymbol || t.symbol.toLowerCase().includes(filterSymbol.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSymbol && matchesType;
  });

  const getDaysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month, 1).getDay();
  };

  const getWeekNumber = (date) => {
    const d = new Date(date);
    const firstDay = new Date(d.getFullYear(), d.getMonth(), 1);
    return Math.ceil((d.getDate() + firstDay.getDay()) / 7);
  };

  const getCalendarData = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);
    const calendarData = [];
    
    for (let i = 0; i < firstDay; i++) {
      calendarData.push({ isEmpty: true });
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayTrades = trades.filter(t => t.date === dateStr);
      const dailyPnL = dayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
      const weekNum = getWeekNumber(dateStr);
      
      calendarData.push({
        day,
        date: dateStr,
        trades: dayTrades.length,
        pnl: dailyPnL,
        dayTrades,
        weekNum,
        isEmpty: false
      });
    }
    
    return calendarData;
  };

  const getWeeklyPnL = () => {
    const weeks = {};
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const weekNum = getWeekNumber(dateStr);
      
      if (!weeks[weekNum]) {
        weeks[weekNum] = { pnl: 0, trades: 0 };
      }
      
      const dayTrades = trades.filter(t => t.date === dateStr);
      const dailyPnL = dayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
      
      weeks[weekNum].pnl += dailyPnL;
      weeks[weekNum].trades += dayTrades.length;
    }
    
    return weeks;
  };

  const getFilteredReportTrades = () => {
    if (!reportStartDate || !reportEndDate) return trades;
    
    return trades.filter(t => {
      const tradeDate = new Date(t.date);
      const startDate = new Date(reportStartDate);
      const endDate = new Date(reportEndDate);
      return tradeDate >= startDate && tradeDate <= endDate;
    });
  };

  const getMonthlyStats = () => {
    const filteredTrades = getFilteredReportTrades();
    const monthlyData = {};
    
    filteredTrades.forEach(trade => {
      const date = new Date(trade.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: monthNames[date.getMonth()],
          year: date.getFullYear(),
          totalPnL: 0,
          trades: 0,
          wins: 0,
          losses: 0
        };
      }
      
      monthlyData[monthKey].totalPnL += parseFloat(trade.pnl);
      monthlyData[monthKey].trades++;
      if (parseFloat(trade.pnl) > 0) monthlyData[monthKey].wins++;
      else if (parseFloat(trade.pnl) < 0) monthlyData[monthKey].losses++;
    });

    return Object.entries(monthlyData)
      .map(([key, data]) => ({
        monthKey: key,
        ...data,
        winRate: data.trades > 0 ? ((data.wins / data.trades) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  };

  const getYearlyStats = () => {
    const filteredTrades = getFilteredReportTrades();
    const yearlyData = {};
    
    filteredTrades.forEach(trade => {
      const year = new Date(trade.date).getFullYear();
      
      if (!yearlyData[year]) {
        yearlyData[year] = { year, totalPnL: 0, trades: 0, wins: 0, losses: 0 };
      }
      
      yearlyData[year].totalPnL += parseFloat(trade.pnl);
      yearlyData[year].trades++;
      if (parseFloat(trade.pnl) > 0) yearlyData[year].wins++;
      else if (parseFloat(trade.pnl) < 0) yearlyData[year].losses++;
    });

    return Object.values(yearlyData)
      .map(data => ({
        ...data,
        winRate: data.trades > 0 ? ((data.wins / data.trades) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => b.year - a.year);
  };

  const navigateMonth = (direction) => {
    if (direction === 'prev') {
      if (selectedMonth === 0) {
        setSelectedMonth(11);
        setSelectedYear(selectedYear - 1);
      } else {
        setSelectedMonth(selectedMonth - 1);
      }
    } else {
      if (selectedMonth === 11) {
        setSelectedMonth(0);
        setSelectedYear(selectedYear + 1);
      } else {
        setSelectedMonth(selectedMonth + 1);
      }
    }
  };

  const setQuickDateRange = (type) => {
    const today = new Date();
    let start, end;
    
    if (type === 'thisMonth') {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    } else if (type === 'lastMonth') {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end = new Date(today.getFullYear(), today.getMonth(), 0);
    } else if (type === 'thisYear') {
      start = new Date(today.getFullYear(), 0, 1);
      end = new Date(today.getFullYear(), 11, 31);
    } else if (type === 'lastYear') {
      start = new Date(today.getFullYear() - 1, 0, 1);
      end = new Date(today.getFullYear() - 1, 11, 31);
    }
    
    setReportStartDate(start.toISOString().split('T')[0]);
    setReportEndDate(end.toISOString().split('T')[0]);
  };

  const calendarData = getCalendarData();
  const weeklyPnL = getWeeklyPnL();
  const monthlyStats = getMonthlyStats();
  const yearlyStats = getYearlyStats();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm">
        <div className="bg-gradient-to-r from-gray-50 to-white px-8 py-6 border-b border-gray-200">
          <div className="flex justify-between items-center max-w-7xl mx-auto">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Trading Journal</h1>
              <p className="text-gray-500 text-sm mt-1">Track your trading performance</p>
            </div>
            <button onClick={() => setShowAddTrade(true)} className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg font-semibold transition shadow-lg">
              + Add Trade
            </button>
          </div>
        </div>

        <div className="bg-white border-b border-gray-200 px-8">
          <div className="flex gap-6 max-w-7xl mx-auto">
            {['dashboard', 'calendar', 'trades', 'reports'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`py-4 px-2 font-semibold border-b-2 transition capitalize ${activeTab === tab ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="p-8 max-w-7xl mx-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-6">
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                    <p className="text-gray-500 text-sm font-medium">Net P&L</p>
                    <div className="flex items-baseline gap-2 mt-2">
                      <p className={`text-4xl font-bold ${parseFloat(stats.totalPnL) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ${parseFloat(stats.totalPnL).toLocaleString()}
                      </p>
                      <span className={`text-sm font-semibold ${parseFloat(stats.totalPnL) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {parseFloat(stats.totalPnL) >= 0 ? '↑' : '↓'} {stats.winRate}%
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                    <p className="text-gray-500 text-sm font-medium">Trade Expectancy</p>
                    <p className="text-4xl font-bold text-gray-900 mt-2">${stats.expectancy}</p>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                    <p className="text-gray-500 text-sm font-medium mb-4">Avg Win/Loss trade</p>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex-1 bg-gray-200 rounded-full h-3">
                        <div className="bg-gradient-to-r from-green-500 to-green-600 h-full rounded-full" style={{width: `${stats.winRate}%`}} />
                      </div>
                      <span className="text-sm font-semibold text-gray-600">{stats.winRate}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-lg font-bold text-green-600">+${stats.avgWin}</span>
                      <span className="text-lg font-bold text-red-600">-${stats.avgLoss}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                    <p className="text-gray-500 text-sm font-medium mb-3">Profit Factor</p>
                    <div className="flex items-center gap-6">
                      <p className="text-4xl font-bold text-gray-900">{stats.profitFactor}</p>
                      <div className="relative w-20 h-20">
                        <svg className="transform -rotate-90 w-20 h-20">
                          <circle cx="40" cy="40" r="32" stroke="#f0f0f0" strokeWidth="8" fill="none" />
                          <circle cx="40" cy="40" r="32" stroke="#10b981" strokeWidth="8" fill="none" strokeDasharray={`${stats.winRate * 2} 200`} strokeLinecap="round" />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-sm font-bold text-gray-700">{stats.winRate}%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                    <p className="text-gray-500 text-sm font-medium mb-4">Trade Statistics</p>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 text-sm">Total Trades</span>
                        <span className="text-lg font-bold text-gray-900">{stats.totalTrades}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 text-sm">Winning Trades</span>
                        <span className="text-lg font-bold text-green-600">{stats.winningTrades}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 text-sm">Losing Trades</span>
                        <span className="text-lg font-bold text-red-600">{stats.losingTrades}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Net Cumulative P&L</h3>
                {trades.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={cumulativePnLData}>
                      <defs>
                        <linearGradient id="colorPnl2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip />
                      <Area type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2} fill="url(#colorPnl2)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-400">
                    No trades yet. Click Add Trade to get started!
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'calendar' && (
            <div className="grid grid-cols-3 gap-6">
              <div className="col-span-2">
                <div className="flex items-center gap-4 mb-6">
                  <button onClick={() => navigateMonth('prev')} className="p-2 hover:bg-gray-100 rounded-lg">
                    <ChevronLeft size={20} />
                  </button>
                  <h2 className="text-2xl font-bold">{monthNames[selectedMonth]} {selectedYear}</h2>
                  <button onClick={() => navigateMonth('next')} className="p-2 hover:bg-gray-100 rounded-lg">
                    <ChevronRight size={20} />
                  </button>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <div className="grid grid-cols-7 gap-2 mb-4">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-center font-semibold text-gray-600 text-sm py-2">{day}</div>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-7 gap-2">
                    {calendarData.map((day, idx) => (
                      <div key={idx} className={`aspect-square rounded-xl p-3 ${day.isEmpty ? '' : day.trades === 0 ? 'bg-gray-50 border border-gray-200' : day.pnl > 0 ? 'bg-green-50 border-2 border-green-300' : 'bg-red-50 border-2 border-red-300'}`}>
                        {!day.isEmpty && (
                          <div className="h-full flex flex-col">
                            <div className="text-gray-700 font-semibold text-sm">{day.day}</div>
                            {day.trades > 0 && (
                              <div className="flex-1 flex flex-col justify-end">
                                <div className={`text-lg font-bold ${day.pnl >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                                  ${day.pnl.toFixed(0)}
                                </div>
                                <div className="text-xs text-gray-600">{day.trades} trade{day.trades > 1 ? 's' : ''}</div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <h3 className="text-lg font-bold mb-4">Weekly P&L</h3>
                  <div className="space-y-3">
                    {Object.entries(weeklyPnL).map(([week, data]) => (
                      <div key={week} className={`p-4 rounded-lg ${data.pnl >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                        <div className="flex justify-between">
                          <div>
                            <div className="font-semibold">Week {week}</div>
                            <div className="text-xs text-gray-600">{data.trades} trades</div>
                          </div>
                          <div className={`text-xl font-bold ${data.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            ${data.pnl.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'trades' && (
            <div className="space-y-4">
              <div className="flex gap-3">
                <input type="text" placeholder="Search symbol..." value={filterSymbol} onChange={(e) => setFilterSymbol(e.target.value)} className="flex-1 px-4 py-2 border rounded-lg" />
                <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-4 py-2 border rounded-lg">
                  <option value="all">All Types</option>
                  <option value="long">Long</option>
                  <option value="short">Short</option>
                </select>
              </div>

              <div className="bg-white border rounded-2xl overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b">
                      <th className="px-6 py-4 text-left text-sm font-semibold">Image</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Symbol</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold">Entry</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold">Exit</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold">P&L</th>
                      <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTrades.length === 0 ? (
                      <tr><td colSpan="8" className="px-6 py-12 text-center text-gray-400">No trades found</td></tr>
                    ) : filteredTrades.map((trade) => (
                      <tr key={trade.id} className="border-b hover:bg-gray-50">
                        <td className="px-6 py-4">
                          {trade.image ? (
                            <button onClick={() => setShowImagePreview(trade.image)} className="relative group">
                              <img src={trade.image} alt="Trade" className="w-16 h-16 object-cover rounded-lg" />
                              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg flex items-center justify-center">
                                <ZoomIn className="text-white opacity-0 group-hover:opacity-100" size={20} />
                              </div>
                            </button>
                          ) : (
                            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-400">No image</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm">{trade.date}</td>
                        <td className="px-6 py-4 text-sm font-semibold">{trade.symbol}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${parseFloat(trade.pnl) >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {parseFloat(trade.pnl) >= 0 ? 'WIN' : 'LOSS'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-sm">${parseFloat(trade.entry).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right text-sm">${parseFloat(trade.exit).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right">
                          <span className={`text-lg font-bold ${parseFloat(trade.pnl) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            ${trade.pnl}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={(e) => openEditTrade(trade, e)} className="text-blue-500 hover:text-blue-700 p-2 hover:bg-blue-50 rounded-lg">
                              <Edit2 size={16} />
                            </button>
                            <button onClick={(e) => deleteTrade(trade.id, e)} className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white border rounded-2xl p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Date Range Filter</h2>
                  <div className="flex gap-2">
                    <button onClick={() => setQuickDateRange('thisMonth')} className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold">This Month</button>
                    <button onClick={() => setQuickDateRange('lastMonth')} className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold">Last Month</button>
                    <button onClick={() => setQuickDateRange('thisYear')} className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg text-sm font-semibold">This Year</button>
                    <button onClick={() => setQuickDateRange('lastYear')} className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg text-sm font-semibold">Last Year</button>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">Start Date</label>
                    <input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2">End Date</label>
                    <input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
                  </div>
                </div>
              </div>

              <div className="bg-white border rounded-2xl p-6">
                <h2 className="text-2xl font-bold mb-6">Monthly Performance</h2>
                {monthlyStats.length > 0 ? (
                  <div className="space-y-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={monthlyStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="totalPnL" fill="#10b981" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-6 py-4 text-left">Period</th>
                          <th className="px-6 py-4 text-center">Trades</th>
                          <th className="px-6 py-4 text-center">Win Rate</th>
                          <th className="px-6 py-4 text-right">Total P&L</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthlyStats.map((stat, idx) => (
                          <tr key={stat.monthKey} className={`border-b ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                            <td className="px-6 py-4 font-bold">{stat.month} {stat.year}</td>
                            <td className="px-6 py-4 text-center">{stat.trades}</td>
                            <td className="px-6 py-4 text-center">{stat.winRate}%</td>
                            <td className="px-6 py-4 text-right">
                              <span className={`text-xl font-bold ${stat.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                ${stat.totalPnL.toFixed(2)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400">No data for selected range</div>
                )}
              </div>

              <div className="bg-white border rounded-2xl p-6">
                <h2 className="text-2xl font-bold mb-6">Yearly Performance</h2>
                {yearlyStats.length > 0 ? (
                  <div className="grid grid-cols-3 gap-6">
                    {yearlyStats.map((stat) => (
                      <div key={stat.year} className="border rounded-2xl p-6">
                        <div className="flex justify-between mb-4">
                          <h3 className="text-3xl font-bold">{stat.year}</h3>
                          <div className={`text-2xl font-bold ${stat.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            ${stat.totalPnL.toFixed(0)}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Trades</span>
                            <span className="font-bold">{stat.trades}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Win Rate</span>
                            <span className="font-bold">{stat.winRate}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400">No data for selected range</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showImagePreview && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50" onClick={() => setShowImagePreview(null)}>
          <button onClick={() => setShowImagePreview(null)} className="absolute top-4 right-4 text-white">
            <X size={32} />
          </button>
          <img src={showImagePreview} alt="Preview" className="max-w-4xl max-h-[90vh] rounded-2xl" />
        </div>
      )}

      {showAddTrade && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8 border-b">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Add New Trade</h2>
                <button onClick={() => setShowAddTrade(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="p-8 space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold mb-2">Date</label>
                  <input type="date" value={newTrade.date} onChange={(e) => setNewTrade({...newTrade, date: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Symbol</label>
                  <input type="text" placeholder="AAPL" value={newTrade.symbol} onChange={(e) => setNewTrade({...newTrade, symbol: e.target.value.toUpperCase()})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setNewTrade({...newTrade, type: 'long'})} className={`py-3 rounded-xl font-semibold ${newTrade.type === 'long' ? 'bg-green-600 text-white' : 'bg-gray-100'}`}>Long</button>
                  <button type="button" onClick={() => setNewTrade({...newTrade, type: 'short'})} className={`py-3 rounded-xl font-semibold ${newTrade.type === 'short' ? 'bg-red-600 text-white' : 'bg-gray-100'}`}>Short</button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">Entry</label>
                  <input type="number" step="0.01" value={newTrade.entry} onChange={(e) => setNewTrade({...newTrade, entry: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Exit</label>
                  <input type="number" step="0.01" value={newTrade.exit} onChange={(e) => setNewTrade({...newTrade, exit: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Quantity</label>
                  <input type="number" value={newTrade.quantity} onChange={(e) => setNewTrade({...newTrade, quantity: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Fees</label>
                <input type="number" step="0.01" value={newTrade.fees} onChange={(e) => setNewTrade({...newTrade, fees: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Screenshot</label>
                <div className="border-2 border-dashed rounded-xl p-6 text-center">
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, false)} className="hidden" id="imageUpload" />
                  <label htmlFor="imageUpload" className="cursor-pointer">
                    {newTrade.image ? (
                      <img src={newTrade.image} alt="Preview" className="max-h-40 mx-auto rounded-xl" />
                    ) : (
                      <div className="text-gray-400">Click to upload</div>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={addTrade} className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-xl font-semibold">Add Trade</button>
                <button onClick={() => setShowAddTrade(false)} className="px-8 bg-gray-100 py-3 rounded-xl font-semibold">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEditTrade && editingTrade && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8 border-b">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Edit Trade</h2>
                <button onClick={() => {setShowEditTrade(false); setEditingTrade(null);}} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="p-8 space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold mb-2">Date</label>
                  <input type="date" value={editingTrade.date} onChange={(e) => setEditingTrade({...editingTrade, date: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Symbol</label>
                  <input type="text" value={editingTrade.symbol} onChange={(e) => setEditingTrade({...editingTrade, symbol: e.target.value.toUpperCase()})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setEditingTrade({...editingTrade, type: 'long'})} className={`py-3 rounded-xl font-semibold ${editingTrade.type === 'long' ? 'bg-green-600 text-white' : 'bg-gray-100'}`}>Long</button>
                  <button type="button" onClick={() => setEditingTrade({...editingTrade, type: 'short'})} className={`py-3 rounded-xl font-semibold ${editingTrade.type === 'short' ? 'bg-red-600 text-white' : 'bg-gray-100'}`}>Short</button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">Entry</label>
                  <input type="number" step="0.01" value={editingTrade.entry} onChange={(e) => setEditingTrade({...editingTrade, entry: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Exit</label>
                  <input type="number" step="0.01" value={editingTrade.exit} onChange={(e) => setEditingTrade({...editingTrade, exit: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Quantity</label>
                  <input type="number" value={editingTrade.quantity} onChange={(e) => setEditingTrade({...editingTrade, quantity: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Fees</label>
                <input type="number" step="0.01" value={editingTrade.fees} onChange={(e) => setEditingTrade({...editingTrade, fees: e.target.value})} className="w-full px-4 py-3 border rounded-xl" />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Screenshot</label>
                <div className="border-2 border-dashed rounded-xl p-6 text-center">
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, true)} className="hidden" id="imageUploadEdit" />
                  <label htmlFor="imageUploadEdit" className="cursor-pointer">
                    {editingTrade.image ? (
                      <img src={editingTrade.image} alt="Preview" className="max-h-40 mx-auto rounded-xl" />
                    ) : (
                      <div className="text-gray-400">Click to upload</div>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={updateTrade} className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-xl font-semibold">Update Trade</button>
                <button onClick={() => {setShowEditTrade(false); setEditingTrade(null);}} className="px-8 bg-gray-100 py-3 rounded-xl font-semibold">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}