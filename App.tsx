import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken, User } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { Download, ChefHat, Check, Flame, Plus, Minus, BarChart3, List } from 'lucide-react';
import { SET_MENU, ADDONS, ALACARTE_MENU } from './constants';
import { ClayCard } from './components/ClayCard';
import { Button } from './components/Button';
import { OrderData, PivotStats, SelectedSetOption } from './types';

// --- Firebase Configuration ---
// Safeguard against missing global config in development environments
const rawConfig = typeof __firebase_config !== 'undefined' ? __firebase_config : '{}';
const firebaseConfig = JSON.parse(rawConfig);

// Determine if configuration is valid to avoid "api-key-not-valid" errors
const isValidConfig = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "dummy";

// Initialize Firebase with valid config, or dummy config to satisfy imports (but we won't use it if invalid)
const app = initializeApp(isValidConfig ? firebaseConfig : { apiKey: "dummy", projectId: "dummy" });
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'menu' | 'stats'>('menu'); 
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'success'>('idle'); 
  
  // Form State
  const [userName, setUserName] = useState('');
  const [selectedSets, setSelectedSets] = useState<Record<number, SelectedSetOption>>({}); 
  const [selectedAlaCarte, setSelectedAlaCarte] = useState<Record<string, number>>({}); 

  // Data State
  const [orders, setOrders] = useState<OrderData[]>([]);

  // Auth Initialization
  useEffect(() => {
    // If config is invalid, run in Demo Mode (mock user) to prevent crash
    if (!isValidConfig) {
      console.warn("Firebase configuration missing or invalid. Running in Demo Mode.");
      setUser({ uid: "demo-user", isAnonymous: true } as User);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth Error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Fetch Orders for Stats
  useEffect(() => {
    if (!user || !isValidConfig) return; // Skip fetch in demo mode

    try {
      const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'dandan_orders'), orderBy('timestamp', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as OrderData));
        setOrders(data);
      }, (error) => {
        console.error("Error fetching orders:", error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn("Firestore not ready or configured incorrectly.");
    }
  }, [user]);

  // --- Handlers ---

  const handleSetToggle = (setId: number) => {
    setSelectedSets(prev => {
      const newState = { ...prev };
      if (newState[setId]) {
        delete newState[setId];
      } else {
        newState[setId] = { spicy: false, addon: null, qty: 1 };
      }
      return newState;
    });
  };

  const updateSetOption = (setId: number, field: string, value: any) => {
    setSelectedSets(prev => ({
      ...prev,
      [setId]: { ...prev[setId], [field]: value }
    }));
  };

  const handleAlaCarteChange = (itemId: string, change: number) => {
    setSelectedAlaCarte(prev => {
      const currentQty = prev[itemId] || 0;
      const newQty = Math.max(0, currentQty + change);
      const newState = { ...prev };
      if (newQty === 0) {
        delete newState[itemId];
      } else {
        newState[itemId] = newQty;
      }
      return newState;
    });
  };

  const calculateTotal = useMemo(() => {
    let total = 0;
    
    // Sets
    Object.entries(selectedSets).forEach(([setId, options]: [string, SelectedSetOption]) => {
      const setInfo = SET_MENU.find(s => s.id === parseInt(setId));
      if (!setInfo) return;
      
      let setPrice = setInfo.price;
      if (options.spicy && setInfo.id === 1) setPrice += setInfo.spicyCost;
      
      if (options.addon) {
        const addonInfo = ADDONS.find(a => a.id === options.addon);
        if (addonInfo) setPrice += addonInfo.price;
      }
      
      total += setPrice * options.qty;
    });

    // Ala Carte
    Object.entries(selectedAlaCarte).forEach(([itemId, qty]: [string, number]) => {
      const item = ALACARTE_MENU.find(i => i.id === itemId);
      if (item) total += item.price * qty;
    });

    return total;
  }, [selectedSets, selectedAlaCarte]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      alert("請輸入您的大名！");
      return;
    }
    if (calculateTotal === 0) {
      alert("請至少點一樣餐點！");
      return;
    }
    if (!user) {
        alert("尚未登入，請稍候再試。");
        return;
    }

    setSubmitStatus('submitting');

    // 1. Prepare Summary Strings (Reusable for both Demo and Production)
    const setSummary = Object.entries(selectedSets).map(([id, opts]: [string, SelectedSetOption]) => {
        const set = SET_MENU.find(s => s.id === parseInt(id));
        if (!set) return '';
        let details = [];
        if (opts.spicy) details.push(set.id === 1 ? "加辣(+$6)" : "辣味");
        if (opts.addon) {
          const add = ADDONS.find(a => a.id === opts.addon);
          if (add) details.push(`加購${add.name}`);
        }
        return `${set.name} x${opts.qty} [${details.join(', ')}]`;
    }).filter(Boolean).join('; ');

    const alaCarteSummary = Object.entries(selectedAlaCarte).map(([id, qty]: [string, number]) => {
        const item = ALACARTE_MENU.find(i => i.id === id);
        if (!item) return '';
        return `${item.name} x${qty}`;
    }).filter(Boolean).join('; ');

    // 2. Prepare Base Order Object
    const baseOrderData = {
        userName,
        sets: selectedSets,
        alaCarte: selectedAlaCarte,
        totalAmount: calculateTotal,
        setSummary, 
        alaCarteSummary, 
        userId: user.uid
    };

    // 3. Handle Demo Mode (Invalid Config)
    if (!isValidConfig) {
        const mockOrder: OrderData = {
            ...baseOrderData,
            id: `local-${Date.now()}`,
            timestamp: { seconds: Date.now() / 1000 } // Mock Firestore Timestamp for local display
        };
        
        // Simulate network delay and update local state
        setTimeout(() => {
            setOrders(prev => [mockOrder, ...prev]); 
            setSubmitStatus('success');
            
            // Cleanup after success
            setTimeout(() => {
                setSubmitStatus('idle');
                setUserName('');
                setSelectedSets({});
                setSelectedAlaCarte({});
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }, 3000);
        }, 1000);
        return;
    }

    // 4. Handle Real Firestore Submission
    try {
      const orderData = {
        ...baseOrderData,
        timestamp: serverTimestamp(),
      };

      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'dandan_orders'), orderData);
      
      setSubmitStatus('success');
      setTimeout(() => {
        setSubmitStatus('idle');
        // Reset form
        setUserName('');
        setSelectedSets({});
        setSelectedAlaCarte({});
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 3000);

    } catch (error) {
      console.error("Error submitting:", error);
      setSubmitStatus('idle');
      alert("訂單送出失敗，請檢查網路連線");
    }
  };

  const exportToCSV = () => {
    // CSV 欄位，對應您的 Google 試算表需求
    // 加上 BOM \uFEFF 讓 Excel 開啟時不會亂碼
    const headers = ["姓名", "訂購套餐 (含備註/加辣)", "單點項目", "訂單總金額", "提交時間"];
    
    const rows = orders.map(order => {
      const date = order.timestamp ? new Date(order.timestamp.seconds * 1000).toLocaleString('zh-TW') : '';
      // 處理逗號，避免 CSV 格式錯誤
      const safeName = (order.userName || '').replace(/,/g, ' ');
      const safeSets = (order.setSummary || '').replace(/,/g, '，');
      const safeAlaCarte = (order.alaCarteSummary || '').replace(/,/g, '，');
      
      return [
        safeName,
        safeSets,
        safeAlaCarte,
        order.totalAmount,
        date
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `丹丹漢堡訂單_${new Date().toLocaleDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Pivot Calculation (前端即時統計) ---
  const pivotData: PivotStats = useMemo(() => {
    const stats: PivotStats = {
      totalMoney: 0,
      itemCounts: {}
    };

    orders.forEach(order => {
      stats.totalMoney += (order.totalAmount || 0);

      // 統計套餐
      if (order.sets) {
        Object.entries(order.sets).forEach(([setId, opts]: [string, SelectedSetOption]) => {
          const set = SET_MENU.find(s => s.id === parseInt(setId));
          if (set) {
            const key = set.name;
            stats.itemCounts[key] = (stats.itemCounts[key] || 0) + opts.qty;
            
            if (opts.spicy) {
              const spicyKey = set.id === 1 ? `${key} (加辣+$6)` : `${key} (辣味)`;
              stats.itemCounts[spicyKey] = (stats.itemCounts[spicyKey] || 0) + opts.qty;
            }

            if (opts.addon) {
              const addon = ADDONS.find(a => a.id === opts.addon);
              if (addon) {
                 const addonKey = `加購-${addon.name}`;
                 stats.itemCounts[addonKey] = (stats.itemCounts[addonKey] || 0) + opts.qty;
              }
            }
          }
        });
      }

      // 統計單點
      if (order.alaCarte) {
        Object.entries(order.alaCarte).forEach(([itemId, qty]: [string, number]) => {
          const item = ALACARTE_MENU.find(i => i.id === itemId);
          if (item) {
            stats.itemCounts[item.name] = (stats.itemCounts[item.name] || 0) + qty;
          }
        });
      }
    });

    return stats;
  }, [orders]);


  if (!user && isValidConfig) return <div className="min-h-screen flex items-center justify-center bg-[#FFD166] text-amber-900 font-bold text-xl">Loading...</div>;

  return (
    <div className="min-h-screen bg-[#FFD166] font-sans selection:bg-[#EF476F] selection:text-white pb-24 relative overflow-x-hidden">
        {/* 背景圖：使用 Placeholder */}
        <div 
            className="fixed inset-0 pointer-events-none opacity-25 z-0 mix-blend-overlay grayscale contrast-125"
            style={{ 
                backgroundImage: `url('https://picsum.photos/1920/1080?blur=4')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
            }}
        />
      
      {/* 導覽列 */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-lg border-b border-white/40 shadow-sm px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-[#EF476F] text-white p-2 rounded-xl shadow-inner">
            <ChefHat size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black text-amber-900 leading-tight tracking-tight">丹丹漢堡揪團</h1>
            <p className="text-xs text-amber-700 font-medium">南霸天美食 • 點餐系統</p>
          </div>
        </div>
        
        <button 
          onClick={() => setActiveTab(activeTab === 'menu' ? 'stats' : 'menu')}
          className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl shadow-sm text-gray-600 hover:text-[#EF476F] transition-colors font-bold text-sm"
        >
          {activeTab === 'menu' ? <><BarChart3 size={18}/> 統計/匯出</> : <><List size={18}/> 回菜單</>}
        </button>
      </header>

      <main className="container mx-auto max-w-2xl p-4 relative z-10">
        
        {activeTab === 'menu' ? (
          <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* 1. 姓名輸入 */}
            <ClayCard className="bg-gradient-to-br from-white to-orange-50">
              <label className="block text-sm font-bold text-gray-500 mb-1 uppercase tracking-wider">您的姓名 (必填)</label>
              <input 
                type="text" 
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="例如：業務部 - 小明"
                className="w-full text-lg font-bold text-gray-800 bg-transparent border-b-2 border-gray-200 focus:border-[#EF476F] outline-none py-2 px-1 transition-colors placeholder:font-normal"
              />
            </ClayCard>

            {/* 2. 套餐選擇區 */}
            <section>
              <h2 className="text-2xl font-black text-amber-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm shadow-inner">1</span>
                精選套餐 (1-14號)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SET_MENU.map(set => {
                  const isSelected = !!selectedSets[set.id];
                  const options = selectedSets[set.id] || { spicy: false, addon: null, qty: 1 };

                  return (
                    <ClayCard 
                      key={set.id}
                      onClick={() => !isSelected && handleSetToggle(set.id)}
                      className={`cursor-pointer group relative overflow-hidden ${isSelected ? 'ring-4 ring-[#06D6A0] ring-offset-2 ring-offset-[#FFD166]' : ''}`}
                    >
                      <div className="flex justify-between items-start mb-2 relative z-10">
                        <div className="flex-1 pr-2">
                          <h3 className="font-bold text-lg text-gray-800 leading-tight">{set.name}</h3>
                          <p className="text-sm text-gray-500 mt-1">{set.desc}</p>
                        </div>
                        <div className="text-xl font-black text-[#EF476F] whitespace-nowrap">${set.price}</div>
                      </div>

                      {/* 選中後的控制選項 */}
                      {isSelected && (
                        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 relative z-10">
                           {/* 數量調整 */}
                           <div className="flex items-center justify-between bg-gray-50 rounded-lg p-2" onClick={e => e.stopPropagation()}>
                                <span className="text-sm font-bold text-gray-600">份數</span>
                                <div className="flex items-center gap-3">
                                    <button type="button" onClick={() => updateSetOption(set.id, 'qty', Math.max(1, options.qty - 1))} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-gray-100"><Minus size={14}/></button>
                                    <span className="w-4 text-center font-bold">{options.qty}</span>
                                    <button type="button" onClick={() => updateSetOption(set.id, 'qty', options.qty + 1)} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-gray-100"><Plus size={14}/></button>
                                </div>
                           </div>

                          {/* 辣味選項 (條件顯示) */}
                          {set.canSpicy && (
                             <div 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    updateSetOption(set.id, 'spicy', !options.spicy);
                                }}
                                className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all cursor-pointer ${options.spicy ? 'border-red-500 bg-red-50' : 'border-gray-200 bg-white hover:border-red-200'}`}
                             >
                                <div className="flex items-center gap-2">
                                    <div className={`p-1 rounded-full ${options.spicy ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                                        <Flame size={16} />
                                    </div>
                                    <span className={`font-bold text-sm ${options.spicy ? 'text-red-600' : 'text-gray-500'}`}>
                                        {set.id === 1 ? "我要加辣 (+$6)" : "我要辣味"}
                                    </span>
                                </div>
                                {options.spicy && <Check size={18} className="text-red-500"/>}
                             </div>
                          )}

                          {/* 加購選項 (2選1) */}
                          <div className="space-y-2" onClick={e => e.stopPropagation()}>
                            <p className="text-xs font-bold text-gray-400 uppercase">加購優惠 (限一份)</p>
                            <div className="grid grid-cols-2 gap-2">
                                {ADDONS.map(addon => (
                                    <button
                                        key={addon.id}
                                        type="button"
                                        onClick={() => updateSetOption(set.id, 'addon', options.addon === addon.id ? null : addon.id)}
                                        className={`text-xs p-2 rounded-lg border-2 font-bold transition-all ${options.addon === addon.id ? 'border-amber-400 bg-amber-50 text-amber-800' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'}`}
                                    >
                                        {addon.name} <span className="block text-[10px] opacity-70">+${addon.price}</span>
                                    </button>
                                ))}
                            </div>
                          </div>

                          {/* 取消按鈕 */}
                          <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleSetToggle(set.id); }}
                            className="w-full py-2 text-xs font-bold text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            取消此套餐
                          </button>
                        </div>
                      )}

                      {!isSelected && (
                         <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-[#06D6A0] text-white p-1 rounded-full shadow-lg transform rotate-90">
                                <Plus size={20} />
                            </div>
                         </div>
                      )}
                    </ClayCard>
                  );
                })}
              </div>
            </section>

            {/* 3. 單點區 */}
            <section>
              <h2 className="text-2xl font-black text-amber-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm shadow-inner">2</span>
                單點區
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ALACARTE_MENU.map(item => {
                    const qty = selectedAlaCarte[item.id] || 0;
                    return (
                        <ClayCard key={item.id} className={`flex items-center justify-between p-3 ${qty > 0 ? 'ring-2 ring-amber-400 bg-amber-50' : ''}`}>
                            <div>
                                <h4 className="font-bold text-gray-800">{item.name}</h4>
                                <div className="text-sm font-bold text-[#EF476F]">${item.price}</div>
                            </div>
                            <div className="flex items-center gap-3">
                                {qty > 0 && (
                                    <>
                                        <button type="button" onClick={() => handleAlaCarteChange(item.id, -1)} className="w-8 h-8 rounded-full bg-white border border-gray-200 shadow flex items-center justify-center active:scale-95 text-gray-600"><Minus size={16}/></button>
                                        <span className="w-4 text-center font-bold text-lg">{qty}</span>
                                    </>
                                )}
                                <button type="button" onClick={() => handleAlaCarteChange(item.id, 1)} className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 shadow transition-colors ${qty > 0 ? 'bg-amber-400 text-white' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}><Plus size={16}/></button>
                            </div>
                        </ClayCard>
                    )
                })}
              </div>
            </section>
            
            <div className="h-24"></div> {/* 底部留白給固定按鈕 */}
          </form>
        ) : (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            {/* 統計與匯出畫面 */}
            <ClayCard className="bg-white/95">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-amber-900">訂單統計看板</h2>
                        <p className="text-gray-500 text-sm">即時匯總所有同事的選擇</p>
                    </div>
                    <Button variant="success" onClick={exportToCSV} className="text-sm px-4 py-2 w-full md:w-auto shadow-green-200">
                        <Download size={18} /> 匯出 Excel (CSV)
                    </Button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-2xl p-4 text-center border-2 border-blue-100">
                        <div className="text-gray-500 text-xs font-bold uppercase mb-1">總訂單數</div>
                        <div className="text-3xl font-black text-blue-600">{orders.length}</div>
                        <div className="text-xs text-blue-400 mt-1">人</div>
                    </div>
                    <div className="bg-green-50 rounded-2xl p-4 text-center border-2 border-green-100">
                        <div className="text-gray-500 text-xs font-bold uppercase mb-1">總金額</div>
                        <div className="text-3xl font-black text-green-600">${pivotData.totalMoney}</div>
                        <div className="text-xs text-green-400 mt-1">元</div>
                    </div>
                </div>

                <div className="space-y-1 bg-gray-50 rounded-xl p-4">
                    <h3 className="font-bold text-gray-800 mb-3 border-b pb-2">餐點數量排行榜</h3>
                    {Object.entries(pivotData.itemCounts).length === 0 ? (
                        <p className="text-gray-400 text-center py-4">目前還沒有人點餐喔！</p>
                    ) : (
                        Object.entries(pivotData.itemCounts)
                            .sort(([,a], [,b]) => b - a)
                            .map(([name, count]) => (
                            <div key={name} className="flex items-center justify-between p-2 hover:bg-white rounded-lg transition-colors">
                                <span className="text-gray-700 font-medium text-sm">{name}</span>
                                <span className="font-bold bg-[#FFD166] text-amber-900 px-3 py-1 rounded-full text-xs shadow-sm">{count}</span>
                            </div>
                        ))
                    )}
                </div>

                <div className="mt-8 pt-4 border-t border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-3">最新訂單紀錄</h3>
                    <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
                        {orders.map(order => (
                            <div key={order.id} className="text-xs flex justify-between items-center bg-gray-50 p-2 rounded">
                                <span className="font-bold text-gray-700">{order.userName}</span>
                                <span className="text-gray-500">${order.totalAmount}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </ClayCard>
          </div>
        )}

      </main>

      {/* 底部固定總金額與送出按鈕 (只在點餐頁面顯示) */}
      {activeTab === 'menu' && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-xl border-t border-white/50 z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            <div className="container mx-auto max-w-2xl flex items-center justify-between gap-4">
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-500 uppercase">預估總金額</span>
                    <span className="text-2xl font-black text-[#EF476F]">${calculateTotal}</span>
                </div>
                {submitStatus === 'success' ? (
                     <div className="flex-1 bg-[#06D6A0] text-white font-bold rounded-2xl py-3 flex items-center justify-center gap-2 animate-in zoom-in shadow-lg shadow-green-200">
                        <Check /> 訂購成功！
                     </div>
                ) : (
                    <Button 
                        onClick={handleSubmit} 
                        disabled={calculateTotal === 0 || submitStatus === 'submitting'}
                        className="flex-1 shadow-lg shadow-amber-200 text-lg"
                    >
                        {submitStatus === 'submitting' ? '資料傳送中...' : '送出訂單'}
                    </Button>
                )}
            </div>
        </div>
      )}

    </div>
  );
}