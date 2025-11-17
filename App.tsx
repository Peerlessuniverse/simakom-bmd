
import React, { useState, useEffect } from 'react';
import type { Item, Regulation } from './types';
import { initialItems, initialRegulations } from './constants';
import Dashboard from './pages/Dashboard';
import Regulations from './pages/Regulations';

type View = 'dashboard' | 'regulations';

const App: React.FC = () => {
  const [view, setView] = useState<View>('dashboard');
  const [items, setItems] = useState<Item[]>(() => {
      try {
        const savedItems = localStorage.getItem('simakomItems');
        return savedItems ? JSON.parse(savedItems) : initialItems;
      } catch (error) {
        console.error("Could not parse items from localStorage", error);
        return initialItems;
      }
  });
  const [regulations, setRegulations] = useState<Regulation[]>(initialRegulations);
  
  useEffect(() => {
    try {
      localStorage.setItem('simakomItems', JSON.stringify(items));
    } catch (error) {
      console.error("Could not save items to localStorage", error);
    }
  }, [items]);

  const addItem = (item: Omit<Item, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: Item = {
      ...item,
      id: Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setItems(prevItems => [newItem, ...prevItems]);
  };

  const updateItem = (updatedItem: Item) => {
    setItems(prevItems =>
      prevItems.map(item => (item.id === updatedItem.id ? updatedItem : item))
    );
  };

  const addRegulation = (regulation: Omit<Regulation, 'id' | 'created_at' | 'updated_at'>) => {
    const newRegulation: Regulation = {
      ...regulation,
      id: Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setRegulations(prevRegulations => [newRegulation, ...prevRegulations]);
  };

  const deleteRegulation = (id: number) => {
    setRegulations(prevRegulations => prevRegulations.filter(reg => reg.id !== id));
  };
  
  const findItemByQrPayload = (payload: string): Item | undefined => {
    const nibar = payload.split('|')[0];
    if (!nibar) return undefined;
    return items.find(item => item.nibar === nibar);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white shadow-md sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 sm:gap-2">
             <div className="flex items-center space-x-3 self-start sm:self-center">
                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Coat_of_arms_of_West_Java.svg/800px-Coat_of_arms_of_West_Java.svg.png" alt="Logo Jawa Barat" className="h-full w-full object-contain" />
                </div>
                <div>
                    <h1 className="text-xl md:text-2xl font-bold text-slate-900">SIMAKOM</h1>
                    <p className="text-sm text-slate-600 hidden sm:block">Smart Asset Scanner BMD Diskominfo Jabar</p>
                </div>
            </div>
            <nav className="flex w-full sm:w-auto space-x-2 sm:space-x-4 bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setView('dashboard')}
                className={`flex-1 sm:flex-initial text-center px-3 py-1.5 text-sm font-semibold rounded-md transition-colors duration-200 ${
                  view === 'dashboard' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setView('regulations')}
                className={`flex-1 sm:flex-initial text-center px-3 py-1.5 text-sm font-semibold rounded-md transition-colors duration-200 ${
                  view === 'regulations' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                Basis Regulasi
              </button>
            </nav>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'dashboard' && <Dashboard items={items} regulations={regulations} onAddItem={addItem} onUpdateItem={updateItem} onFindItemByQr={findItemByQrPayload} />}
        {view === 'regulations' && <Regulations regulations={regulations} onAddRegulation={addRegulation} onDeleteRegulation={deleteRegulation} />}
      </main>

      <footer className="text-center py-4 text-sm text-slate-500">
        © {new Date().getFullYear()} Diskominfo Provinsi Jawa Barat. All rights reserved.
      </footer>
    </div>
  );
};

export default App;
