/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home as HomeIcon, 
  PlusCircle, 
  Camera, 
  User, 
  Utensils, 
  Search, 
  ChevronRight, 
  X, 
  Check, 
  AlertCircle,
  ArrowLeft,
  Flame,
  Scale,
  History,
  Trash2,
  Plus,
  Minus,
  Dumbbell,
  Play,
  Pause,
  Settings,
  Clock,
  BarChart,
  Activity
} from 'lucide-react';
import { cn } from './lib/utils';
import { 
  BarChart as RechartsBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { UserProfile, LogEntry, Recipe, FoodItem, Goal, FoodAnalysisResult, Exercise, WorkoutSession, WorkoutLogEntry, CustomWorkout } from './types';
import { RECIPES, FOOD_ITEMS, EXERCISES, calculateDailyCalories } from './constants';
import { analyzeFoodImage } from './services/geminiService';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { signInAnonymously, onAuthStateChanged, User as FirebaseUser, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, orderBy, addDoc, deleteDoc } from 'firebase/firestore';

// --- Components ---

const Onboarding = ({ onComplete }: { onComplete: (profile: UserProfile) => void }) => {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState<string>('');
  const [age, setAge] = useState<number>(25);
  const [height, setHeight] = useState<number>(175);
  const [weight, setWeight] = useState<number>(70);
  const [targetWeight, setTargetWeight] = useState<number>(65);
  const [targetWeeks, setTargetWeeks] = useState<number>(8);
  const [workoutMinutes, setWorkoutMinutes] = useState<number>(30);
  const [goal, setGoal] = useState<Goal>('lose');

  const handleNext = () => {
    if (step < 8) setStep(step + 1);
    else {
      const safeWeeks = Math.max(1, targetWeeks);
      const dailyCalorieTarget = calculateDailyCalories(age, height, weight, targetWeight, safeWeeks, goal);
      onComplete({ 
        fullName, age, height, weight, targetWeight, targetWeeks: safeWeeks, goal, 
        dailyCalorieTarget, 
        dailyWorkoutMinutes: workoutMinutes,
        excludedExercises: [],
        workoutCategory: 'all',
        workoutDifficulty: 'beginner',
        completedDays: []
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050505] z-50 flex flex-col p-8 overflow-y-auto">
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          key={step}
          className="space-y-12"
        >
          <div className="space-y-4">
            <h1 className="text-4xl font-serif font-black tracking-tight text-white leading-tight">
              {step === 1 && "Adın ve soyadın nedir?"}
              {step === 2 && "Kaç yaşındasın?"}
              {step === 3 && "Boyun kaç cm?"}
              {step === 4 && "Kilon kaç kg?"}
              {step === 5 && "Hedef kilon kaç?"}
              {step === 6 && "Kaç haftada ulaşmak istersin?"}
              {step === 7 && "Günde kaç dakika spor yapabilirsin?"}
              {step === 8 && "Genel hedefin nedir?"}
            </h1>
            <div className="h-1 w-12 bg-amber-500 rounded-full" />
            <p className="text-gray-400 text-sm font-medium tracking-wide uppercase">Kişiselleştirilmiş Planınız Hazırlanıyor</p>
          </div>

          <div className="flex flex-col items-center">
            {step === 1 && (
              <div className="w-full">
                <input 
                  type="text" 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ad Soyad"
                  className="text-4xl font-black text-white bg-transparent border-b-2 border-amber-500 outline-none w-full text-center py-4"
                  autoFocus
                />
              </div>
            )}
            {step === 2 && (
              <div className="flex items-center gap-8">
                <button onClick={() => setAge(Math.max(1, age - 1))} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Minus size={32} /></button>
                <div className="text-center">
                  <input 
                    type="number" 
                    value={age} 
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="text-8xl font-black text-white bg-transparent outline-none w-40 text-center"
                  />
                  <p className="text-amber-500 font-bold uppercase tracking-widest text-xs mt-2">Yaş</p>
                </div>
                <button onClick={() => setAge(age + 1)} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Plus size={32} /></button>
              </div>
            )}
            {step === 3 && (
              <div className="flex items-center gap-8">
                <button onClick={() => setHeight(Math.max(50, height - 1))} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Minus size={32} /></button>
                <div className="text-center">
                  <input 
                    type="number" 
                    value={height} 
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="text-8xl font-black text-white bg-transparent outline-none w-56 text-center"
                  />
                  <p className="text-amber-500 font-bold uppercase tracking-widest text-xs mt-2">Santimetre</p>
                </div>
                <button onClick={() => setHeight(height + 1)} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Plus size={32} /></button>
              </div>
            )}
            {step === 4 && (
              <div className="flex items-center gap-8">
                <button onClick={() => setWeight(Math.max(10, weight - 1))} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Minus size={32} /></button>
                <div className="text-center">
                  <input 
                    type="number" 
                    value={weight} 
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="text-8xl font-black text-white bg-transparent outline-none w-56 text-center"
                  />
                  <p className="text-amber-500 font-bold uppercase tracking-widest text-xs mt-2">Kilogram</p>
                </div>
                <button onClick={() => setWeight(weight + 1)} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Plus size={32} /></button>
              </div>
            )}
            {step === 5 && (
              <div className="flex flex-col items-center gap-8">
                {height > 0 && (
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-amber-500 font-bold text-sm bg-amber-500/10 py-3 px-6 rounded-full border border-amber-500/20"
                  >
                    Fit olmak için ideal kilonuz yaklaşık: <span className="text-white">{Math.round((height - 100) * 0.9)} kg</span> olmalıdır.
                  </motion.p>
                )}
                <div className="flex items-center gap-8">
                  <button onClick={() => setTargetWeight(Math.max(10, targetWeight - 1))} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Minus size={32} /></button>
                  <div className="text-center">
                    <input 
                      type="number" 
                      value={targetWeight} 
                      onChange={(e) => setTargetWeight(Number(e.target.value))}
                      className="text-8xl font-black text-white bg-transparent outline-none w-56 text-center"
                    />
                    <p className="text-amber-500 font-bold uppercase tracking-widest text-xs mt-2">Hedef Kilo</p>
                  </div>
                  <button onClick={() => setTargetWeight(targetWeight + 1)} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Plus size={32} /></button>
                </div>
              </div>
            )}
            {step === 6 && (
              <div className="flex items-center gap-8">
                <button onClick={() => setTargetWeeks(Math.max(1, targetWeeks - 1))} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Minus size={32} /></button>
                <div className="text-center">
                  <input 
                    type="number" 
                    value={targetWeeks} 
                    onChange={(e) => setTargetWeeks(Number(e.target.value))}
                    className="text-8xl font-black text-white bg-transparent outline-none w-56 text-center"
                  />
                  <p className="text-amber-500 font-bold uppercase tracking-widest text-xs mt-2">Hafta</p>
                </div>
                <button onClick={() => setTargetWeeks(targetWeeks + 1)} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Plus size={32} /></button>
              </div>
            )}
            {step === 7 && (
              <div className="flex items-center gap-8">
                <button onClick={() => setWorkoutMinutes(Math.max(5, workoutMinutes - 5))} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Minus size={32} /></button>
                <div className="text-center">
                  <input 
                    type="number" 
                    value={workoutMinutes} 
                    onChange={(e) => setWorkoutMinutes(Number(e.target.value))}
                    className="text-8xl font-black text-white bg-transparent outline-none w-56 text-center"
                  />
                  <p className="text-amber-500 font-bold uppercase tracking-widest text-xs mt-2">Dakika</p>
                </div>
                <button onClick={() => setWorkoutMinutes(workoutMinutes + 5)} className="p-4 glass rounded-full text-amber-500 hover:bg-white/10 transition-colors"><Plus size={32} /></button>
              </div>
            )}
            {step === 8 && (
              <div className="grid grid-cols-1 gap-4 w-full">
                {(['lose', 'maintain', 'gain'] as Goal[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGoal(g)}
                    className={cn(
                      "p-6 rounded-3xl border transition-all text-left flex items-center justify-between group",
                      goal === g ? "bg-amber-500 border-amber-500" : "glass border-white/10 hover:border-amber-500/50"
                    )}
                  >
                    <span className={cn(
                      "font-bold text-xl",
                      goal === g ? "text-black" : "text-white"
                    )}>
                      {g === 'lose' ? 'Kilo Vermek' : g === 'maintain' ? 'Kilomu Korumak' : 'Kas Kütlesi Artırmak'}
                    </span>
                    {goal === g ? <Check className="text-black" /> : <ChevronRight className="text-white/20 group-hover:text-amber-500 transition-colors" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <div className="mt-auto pt-12 max-w-md mx-auto w-full">
        <button
          onClick={handleNext}
          className="w-full bg-white text-black py-5 rounded-[24px] font-black text-lg shadow-2xl shadow-white/5 active:scale-95 transition-transform uppercase tracking-widest"
        >
          {step === 7 ? "Başlayalım" : "Devam Et"}
        </button>
      </div>
    </div>
  );
};

const RecipeCard = ({ recipe, onClick }: { recipe: Recipe; onClick: () => void }) => (
  <motion.div 
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="glass-dark rounded-[32px] overflow-hidden group cursor-pointer relative"
  >
    <div className="relative h-64 overflow-hidden">
      <img 
        src={recipe.image} 
        alt={recipe.name} 
        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
        referrerPolicy="no-referrer" 
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
      
      <div className="absolute top-4 right-4">
        <div className="glass px-3 py-1.5 rounded-full text-xs font-black text-white border border-white/10">
          {recipe.calories} <span className="text-[8px] opacity-60 uppercase">kcal</span>
        </div>
      </div>

      <div className="absolute bottom-6 left-6 right-6 space-y-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-500 mb-2">{recipe.category}</p>
          <h3 className="font-serif font-black text-white text-2xl italic tracking-tighter leading-tight">{recipe.name}</h3>
        </div>
        
        <div className="flex items-center gap-2 text-white/40 text-[10px] font-black uppercase tracking-widest group-hover:text-amber-500 transition-colors">
          <span>Tarif Detayını Gör</span>
          <ChevronRight size={14} />
        </div>
      </div>
    </div>
  </motion.div>
);

const RecipeModal = ({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) => (
  <div className="fixed inset-0 bg-black/90 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm">
    <motion.div 
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      className="bg-[#0a0a0a] w-full max-w-2xl rounded-t-[40px] sm:rounded-[40px] overflow-hidden max-h-[95vh] flex flex-col border-t border-white/10"
    >
      <div className="relative h-80 shrink-0">
        <img src={recipe.image} alt={recipe.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent" />
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 glass p-3 rounded-full text-white hover:bg-white/20 transition-colors"
        >
          <X size={24} />
        </button>
      </div>
      <div className="p-8 overflow-y-auto space-y-8">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <h2 className="text-4xl font-serif font-black text-white leading-tight">{recipe.name}</h2>
            <div className="flex items-center gap-4">
              <span className="text-amber-500 font-black text-xl">{recipe.calories} <span className="text-xs uppercase opacity-60">kcal</span></span>
              <div className="w-1 h-1 rounded-full bg-white/20" />
              <span className="text-white/40 text-xs font-black uppercase tracking-widest">{recipe.category}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <section className="space-y-4">
            <h4 className="font-black text-white text-xs uppercase tracking-[0.3em] flex items-center gap-3">
              <div className="w-8 h-[1px] bg-amber-500" /> Malzemeler
            </h4>
            <ul className="space-y-3">
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className="flex items-center gap-4 text-gray-400 text-sm group">
                  <div className="w-1 h-1 rounded-full bg-amber-500/40 group-hover:bg-amber-500 transition-colors" />
                  {ing}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-4">
            <h4 className="font-black text-white text-xs uppercase tracking-[0.3em] flex items-center gap-3">
              <div className="w-8 h-[1px] bg-amber-500" /> Hazırlanışı
            </h4>
            <p className="text-gray-400 text-sm leading-relaxed font-light">
              {recipe.instructions}
            </p>
          </section>
        </div>
      </div>
    </motion.div>
  </div>
);

const FoodSearchModal = ({ 
  onClose, 
  onAdd, 
  mealType,
  currentCalories,
  limit
}: { 
  onClose: () => void; 
  onAdd: (item: FoodItem) => void;
  mealType: string;
  currentCalories: number;
  limit: number;
}) => {
  const [search, setSearch] = useState("");
  const filtered = FOOD_ITEMS.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));

  const isLimitReached = currentCalories >= limit;

  return (
    <div className="fixed inset-0 bg-[#050505] z-50 flex flex-col">
      <div className="p-6 glass border-b border-white/5 flex items-center gap-6">
        <button onClick={onClose} className="text-white/60 hover:text-white transition-colors"><ArrowLeft /></button>
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={20} />
          <input 
            autoFocus
            placeholder="Binlerce gıda arasından ara..."
            className="w-full pl-12 pr-4 py-4 bg-white/5 rounded-2xl outline-none focus:ring-2 ring-amber-500/20 text-white placeholder:text-white/20 font-medium"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
        {isLimitReached && (
          <div className="bg-red-500/10 p-6 rounded-[24px] border border-red-500/20 flex items-start gap-4 mb-6">
            <AlertCircle className="text-red-500 shrink-0" size={24} />
            <div>
              <p className="text-red-500 font-black text-sm uppercase tracking-widest">Limit Doldu</p>
              <p className="text-red-500/60 text-xs mt-1">Maksimum seviyeye ulaştın, bir sonraki öğüne kadar başka bir şey yememelisin.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {filtered.map(item => (
            <button
              key={item.id}
              disabled={isLimitReached}
              onClick={() => onAdd(item)}
              className={cn(
                "w-full flex items-center justify-between p-5 rounded-[24px] border transition-all group",
                isLimitReached ? "opacity-20 grayscale" : "glass border-white/5 hover:border-amber-500/30 hover:bg-white/10"
              )}
            >
              <div className="text-left">
                <p className="font-bold text-white text-lg">{item.name}</p>
                <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-1">{item.unit}</p>
              </div>
              <div className="text-right">
                <p className="font-black text-amber-500 text-xl">{item.calories}</p>
                <p className="text-[8px] text-white/20 font-black uppercase tracking-widest">kcal</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const CameraModal = ({ 
  onClose, 
  onProcessed,
  snackLimit,
  currentSnackCalories
}: { 
  onClose: () => void; 
  onProcessed: (entry: LogEntry) => void;
  snackLimit: number;
  currentSnackCalories: number;
}) => {
  const [image, setImage] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<FoodAnalysisResult | null>(null);

  const isLimitReached = currentSnackCalories >= snackLimit;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    try {
      const base64 = image.split(',')[1];
      const result = await analyzeFoodImage(base64, "image/jpeg", description);
      
      if (result) {
        setAnalysisResult(result);
      } else {
        // Custom error handling instead of alert
        console.error("Analiz başarısız oldu.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirm = () => {
    if (analysisResult) {
      onProcessed({
        id: Math.random().toString(36).substr(2, 9),
        name: analysisResult.foodName,
        calories: analysisResult.estimatedCalories,
        mealType: 'snack',
        timestamp: Date.now()
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050505] z-50 flex flex-col">
      <div className="p-8 glass border-b border-white/5 flex justify-between items-center">
        <button onClick={onClose} className="p-3 bg-zinc-900 rounded-2xl text-white/40 hover:text-white transition-colors"><X size={20} /></button>
        <div className="text-center">
          <p className="text-amber-500 font-black uppercase tracking-[0.4em] text-[10px] mb-1">AI Vision</p>
          <h2 className="font-serif font-black text-white italic tracking-tighter text-xl">VİZYON ANALİZİ</h2>
        </div>
        <div className="w-12" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-10 overflow-y-auto no-scrollbar">
        {isLimitReached && !analysisResult && (
          <div className="w-full max-w-sm bg-red-500/10 p-6 rounded-[35px] border border-red-500/20 flex items-start gap-4">
            <AlertCircle className="text-red-500 shrink-0" size={24} />
            <div>
              <p className="text-red-500 font-black text-[10px] uppercase tracking-widest">Limit Uyarısı</p>
              <p className="text-red-500/60 text-[11px] mt-1 leading-relaxed">Atıştırmalık limitine ulaştınız. Analiz yapabilirsiniz ancak ekleme yapamazsınız.</p>
            </div>
          </div>
        )}

        {!image ? (
          <label className="w-full aspect-square max-w-sm bg-zinc-900 rounded-[70px] border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:border-amber-500/30 transition-all group relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-28 h-28 bg-amber-500/10 rounded-full flex items-center justify-center mb-8 group-hover:scale-110 transition-transform relative z-10">
              <Camera size={56} className="text-amber-500" />
            </div>
            <span className="text-white font-serif font-black text-3xl italic tracking-tighter relative z-10">FOTOĞRAF ÇEK</span>
            <span className="text-white/20 text-[10px] mt-3 font-black uppercase tracking-[0.3em] relative z-10">YAPAY ZEKA İLE ANALİZ ET</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </label>
        ) : (
          <div className="w-full max-w-sm space-y-8">
            <div className="relative aspect-square rounded-[70px] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/10 group">
              <img src={image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              {isAnalyzing && (
                <div className="absolute inset-0 z-20 pointer-events-none">
                  {/* Scanning Grid */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#f59e0b10_1px,transparent_1px),linear-gradient(to_bottom,#f59e0b10_1px,transparent_1px)] bg-[size:20px_20px]" />
                  
                  {/* Target Frame */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-64 h-64 border-2 border-amber-500/30 rounded-[40px] relative">
                      <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-amber-500 rounded-tl-2xl" />
                      <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-amber-500 rounded-tr-2xl" />
                      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-amber-500 rounded-bl-2xl" />
                      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-amber-500 rounded-br-2xl" />
                      
                      {/* Scanning Line */}
                      <motion.div 
                        initial={{ top: "0%" }}
                        animate={{ top: "100%" }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                        className="absolute left-0 right-0 h-0.5 bg-amber-500 shadow-[0_0_20px_#f59e0b]"
                      />
                    </div>
                  </div>

                  {/* 3D Scan Particles/Dots */}
                  <div className="absolute inset-0 overflow-hidden">
                    {[...Array(10)].map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ 
                          opacity: [0, 1, 0], 
                          scale: [0, 1.5, 0],
                          x: Math.random() * 300 - 150,
                          y: Math.random() * 300 - 150
                        }}
                        transition={{ 
                          duration: 2, 
                          repeat: Infinity, 
                          delay: i * 0.2 
                        }}
                        className="absolute left-1/2 top-1/2 w-1 h-1 bg-amber-500 rounded-full"
                      />
                    ))}
                  </div>
                </div>
              )}
              {isAnalyzing && (
                <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px] flex items-center justify-center z-30">
                  <div className="flex flex-col items-center gap-4 bg-black/60 p-6 rounded-[30px] border border-amber-500/20">
                    <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
                    <div className="text-center">
                      <p className="text-amber-500 font-black uppercase tracking-[0.2em] text-[10px]">3D Tarama Yapılıyor</p>
                      <p className="text-white/40 text-[9px] uppercase tracking-widest mt-1">Hacim ve Kalori Hesaplanıyor...</p>
                    </div>
                  </div>
                </div>
              )}
              {!analysisResult && !isAnalyzing && (
                <button 
                  onClick={() => setImage(null)}
                  className="absolute top-8 right-8 p-4 bg-black/60 backdrop-blur-md rounded-full text-white shadow-2xl hover:bg-black/80 transition-colors"
                >
                  <X size={24} />
                </button>
              )}
            </div>

            {analysisResult ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass p-8 rounded-[40px] border-amber-500/30 space-y-6"
              >
                <div className="text-center space-y-2">
                  <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[10px]">Analiz Sonucu</p>
                  <h3 className="text-3xl font-serif font-black text-white leading-tight">{analysisResult.foodName}</h3>
                </div>
                
                <div className="flex justify-center">
                  <div className="text-center glass px-8 py-6 rounded-[32px] border-amber-500/20">
                    <p className="text-5xl font-black text-white">{analysisResult.estimatedCalories}</p>
                    <p className="text-[10px] text-amber-500 font-black uppercase tracking-widest mt-2">Kalori (kcal)</p>
                  </div>
                </div>

                <p className="text-white/40 text-sm text-center leading-relaxed font-light italic">
                  "{analysisResult.description}"
                </p>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setAnalysisResult(null)}
                    className="flex-1 glass py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-white/60 hover:text-white transition-colors"
                  >
                    Yeniden Dene
                  </button>
                  <button 
                    onClick={handleConfirm}
                    disabled={isLimitReached}
                    className="flex-[2] bg-white text-black py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-white/5 active:scale-95 transition-transform disabled:opacity-20"
                  >
                    Günlüğe Ekle
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="glass p-6 rounded-[40px] border-white/5">
                <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] mb-3">Ek Detaylar</p>
                <textarea
                  placeholder="Örn: 2 bardak tam yağlı sütle yaptım..."
                  className="w-full p-0 bg-transparent text-white outline-none h-24 resize-none text-sm font-medium placeholder:text-white/10"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {!analysisResult && (
        <div className="p-8 glass border-t border-white/5">
          <button
            disabled={!image || isAnalyzing || isLimitReached}
            onClick={handleAnalyze}
            className="w-full bg-white text-black py-5 rounded-[24px] font-black text-lg shadow-2xl shadow-white/5 disabled:opacity-20 flex items-center justify-center gap-3 active:scale-95 transition-transform uppercase tracking-widest"
          >
            {isAnalyzing ? (
              <>
                <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                Analiz Ediliyor...
              </>
            ) : "Analizi Başlat"}
          </button>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

const WorkoutStats = ({ logs }: { logs: WorkoutLogEntry[] }) => {
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split('T')[0];
  }).reverse();

  const data = last7Days.map(date => {
    const dayLogs = logs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === date);
    const totalCalories = dayLogs.reduce((sum, l) => sum + l.caloriesBurned, 0);
    return {
      name: date.split('-').slice(1).join('/'),
      calories: Math.round(totalCalories)
    };
  });

  return (
    <div className="glass p-8 rounded-[40px] border-white/5 space-y-6">
      <div className="flex justify-between items-end">
        <div className="space-y-1">
          <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[10px]">İlerleme Analizi</p>
          <h3 className="text-2xl font-serif font-black text-white">Yakılan Kalori</h3>
        </div>
        <div className="text-right">
          <p className="text-white font-black text-xl">{data[data.length-1].calories}</p>
          <p className="text-[8px] text-white/20 font-black uppercase tracking-widest">Bugün (kcal)</p>
        </div>
      </div>
      
      <div className="h-40 w-full mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsBarChart data={data}>
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10, fontWeight: 900 }} 
              dy={10}
            />
            <Tooltip 
              cursor={{ fill: 'rgba(255,255,255,0.05)', radius: 10 }}
              contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontSize: '12px' }}
              itemStyle={{ color: '#f59e0b', fontWeight: 'bold' }}
            />
            <Bar dataKey="calories" radius={[6, 6, 6, 6]}>
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={index === data.length - 1 ? '#f59e0b' : 'rgba(245, 158, 11, 0.2)'} 
                />
              ))}
            </Bar>
          </RechartsBarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const WorkoutPlayer = ({ session, exercises, onClose, onFinish }: { 
  session: WorkoutSession; 
  exercises: Exercise[]; 
  onClose: () => void;
  onFinish: (calories: number, duration: number) => void;
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentExercise = session.exercises[currentIndex];
  const [isResting, setIsResting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(currentExercise?.duration || 30);
  const [isActive, setIsActive] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [videoError, setVideoError] = useState(false);

  // Sync timeLeft when exercise or rest state changes
  useEffect(() => {
    if (currentExercise) {
      const duration = isResting ? REST_DURATION : currentExercise.duration;
      setTimeLeft(duration);
      setVideoError(false); // Reset error on exercise change
    }
  }, [currentIndex, isResting]);

  // Video playback control
  useEffect(() => {
    const playVideo = async () => {
      if (videoRef.current && !isResting) {
        try {
          if (isActive) {
            await videoRef.current.play();
          } else {
            videoRef.current.pause();
          }
        } catch (e) {
          console.log("Video play error:", e);
        }
      }
    };
    playVideo();
  }, [isActive, currentIndex, isResting]);
  const [showInstructions, setShowInstructions] = useState(false);
  const [totalCaloriesBurned, setTotalCaloriesBurned] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const exerciseData = exercises.find(e => e.id === currentExercise?.exerciseId);
  const nextExercise = session.exercises[currentIndex + 1];
  const nextExerciseData = nextExercise ? exercises.find(e => e.id === nextExercise.exerciseId) : null;

  const REST_DURATION = 10; // "Home Workout - No Equipment" app typically uses 10s rest

  useEffect(() => {
    let timer: any;
    if (isActive && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      if (!isResting) {
        // Finished exercise, go to rest
        if (exerciseData) {
          const burned = (exerciseData.caloriesPerMinute / 60) * currentExercise.duration;
          setTotalCaloriesBurned(prev => prev + burned);
        }
        setIsResting(true);
      } else {
        // Finished rest, go to next exercise
        setIsResting(false);
        if (currentIndex < session.exercises.length - 1) {
          setCurrentIndex(prev => prev + 1);
        } else {
          setIsActive(false);
          setIsFinished(true);
        }
      }
    }
    return () => clearInterval(timer);
  }, [isActive, timeLeft, isResting, currentIndex, session.exercises.length, exerciseData, currentExercise]);

  if (!currentExercise || !exerciseData) return null;

  const totalDuration = isResting ? REST_DURATION : (currentExercise?.duration || 30);
  const progress = totalDuration > 0 ? (timeLeft / totalDuration) * 100 : 0;

  if (isFinished) {
    return (
      <div className="fixed inset-0 bg-[#050505] z-[60] flex flex-col items-center justify-center p-8 text-center space-y-8">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="space-y-4"
        >
          <div className="w-32 h-32 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-8">
            <Check size={64} className="text-amber-500" />
          </div>
          <h1 className="text-5xl font-serif font-black text-white">Harika İş!</h1>
          <p className="text-white/40 font-medium uppercase tracking-widest text-xs">Bugünkü Antrenmanını Tamamladın</p>
        </motion.div>

        <div className="grid grid-cols-2 gap-4 w-full max-w-md">
          <div className="glass p-8 rounded-[32px] border-white/5">
            <p className="text-amber-500 font-black text-3xl">{Math.round(totalCaloriesBurned)}</p>
            <p className="text-white/20 font-black uppercase tracking-widest text-[10px] mt-1">Kalori Yakıldı</p>
          </div>
          <div className="glass p-8 rounded-[32px] border-white/5">
            <p className="text-white font-black text-3xl">{session.exercises.length}</p>
            <p className="text-white/20 font-black uppercase tracking-widest text-[10px] mt-1">Hareket Yapıldı</p>
          </div>
        </div>

        <button 
          onClick={() => {
            onFinish(totalCaloriesBurned, session.exercises.reduce((acc, ex) => acc + ex.duration, 0));
            onClose();
          }}
          className="w-full max-w-md bg-white text-black font-black py-6 rounded-[32px] hover:scale-[1.02] transition-transform active:scale-95"
        >
          Antrenmanı Kaydet ve Bitir
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-[#050505] z-[60] flex flex-col overflow-hidden">
      {/* Immersive Background Video/Image */}
      <div className="absolute inset-0 z-0">
        {exerciseData?.videoUrl && !isResting ? (
          <video 
            src={exerciseData.videoUrl} 
            autoPlay 
            loop 
            muted 
            playsInline 
            className="w-full h-full object-cover opacity-30"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-amber-500/10 to-transparent" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/40 to-transparent" />
      </div>

      {/* Header */}
      <div className="relative z-10 p-6 flex justify-between items-center">
        <button onClick={onClose} className="glass p-3 rounded-full text-white/60 hover:text-white transition-colors"><X size={20} /></button>
        <div className="text-center">
          <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.4em] mb-1">Antrenman</p>
          <h2 className="text-white font-serif font-black text-lg tracking-tight">Gün {session.day}</h2>
        </div>
        <button onClick={() => setShowInstructions(!showInstructions)} className="glass p-3 rounded-full text-amber-500 hover:bg-amber-500/10 transition-colors">
          <AlertCircle size={20} />
        </button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-between p-6 pb-12">
        <div className="w-full text-center space-y-2">
          <motion.div 
            key={currentIndex + (isResting ? '-rest' : '-work')}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-amber-500 font-black uppercase tracking-[0.5em] text-[12px]">
              {isResting ? "Dinlenme" : "Spor Saniyesi"}
            </p>
            <h1 className="text-5xl font-serif font-black text-white leading-tight">
              {isResting ? "Nefes Al" : exerciseData?.name}
            </h1>
            {!isResting && (currentExercise as any).reps && (
              <p className="text-white/40 font-black uppercase tracking-widest text-[10px] mt-2">
                {(currentExercise as any).reps} Tekrar
              </p>
            )}
          </motion.div>
        </div>

        {/* Video/GIF Container (Focused) */}
        {!isResting && (exerciseData.videoUrl || exerciseData.imageUrl) && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm aspect-square glass rounded-[40px] overflow-hidden border border-white/20 shadow-2xl relative mb-4 bg-black/20"
          >
            {exerciseData.videoUrl && !videoError ? (
              <video 
                ref={videoRef}
                key={exerciseData.videoUrl}
                src={exerciseData.videoUrl} 
                autoPlay 
                loop 
                muted 
                playsInline 
                preload="auto"
                onError={() => setVideoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <img 
                src={exerciseData.imageUrl || `https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=400&h=400&q=80`}
                alt={exerciseData.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            
            {/* Overlay HUD */}
            <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none">
              <div className="flex justify-between items-start">
                <div className="glass px-3 py-1.5 rounded-full border border-white/20 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-[10px] font-black text-white uppercase tracking-widest">Eğitmen</span>
                </div>
                <div className="glass px-3 py-1.5 rounded-full border border-white/20">
                  <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">GIF</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Big Central Timer (Always shown) */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
            <motion.circle
              cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent"
              strokeDasharray="753.9"
              animate={{ strokeDashoffset: 753.9 * (1 - progress / 100) }}
              className="text-amber-500"
              strokeLinecap="round"
            />
          </svg>
          <div className="text-center">
            <span className="text-8xl font-black text-white tabular-nums tracking-tighter drop-shadow-2xl">
              {timeLeft}
            </span>
            <p className="text-white/40 font-black uppercase tracking-widest text-[12px] mt-1">
              {isResting ? "Nefes Al" : "Spor Saniyesi"}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="w-full flex flex-col items-center gap-8">
          <div className="flex items-center gap-10">
            <button 
              onClick={() => {
                if (currentIndex > 0) {
                  setCurrentIndex(prev => prev - 1);
                  setIsResting(false);
                }
              }}
              className="glass p-5 rounded-full text-white/40 hover:text-white transition-all active:scale-90"
            >
              <ArrowLeft size={20} />
            </button>
            
            <button 
              onClick={() => setIsActive(!isActive)}
              className={cn(
                "w-24 h-24 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-2xl",
                isActive ? "bg-white/10 text-white border border-white/20" : "bg-white text-black shadow-white/20"
              )}
            >
              {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
            </button>

            <button 
              onClick={() => {
                if (isResting) {
                  setTimeLeft(0);
                } else if (currentIndex < session.exercises.length - 1) {
                  setCurrentIndex(prev => prev + 1);
                  setIsResting(false);
                } else {
                  setIsFinished(true);
                }
              }}
              className="glass p-5 rounded-full text-white/40 hover:text-white transition-all active:scale-90"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {isResting && (
            <button 
              onClick={() => setTimeLeft(0)}
              className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-8 py-3 rounded-full font-black uppercase tracking-widest text-[10px] hover:bg-amber-500/20 transition-colors"
            >
              Dinlenmeyi Atla
            </button>
          )}
        </div>
      </div>

      {/* Footer / Next Up */}
      <div className="relative z-10 p-8 pt-0 space-y-8">
        <AnimatePresence mode="wait">
          {isResting && nextExerciseData && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass p-6 rounded-[32px] border-white/10 flex items-center gap-6"
            >
              <div className="w-16 h-16 bg-amber-500/20 rounded-2xl flex items-center justify-center text-amber-500">
                <Dumbbell size={32} />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Sıradaki</p>
                <h4 className="text-white font-bold text-lg">{nextExerciseData.name}</h4>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-widest mb-1">Süre</p>
                <p className="text-white font-black">{nextExercise.duration}s</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-4">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
            <span>Hareket {currentIndex + 1} / {session.exercises.length}</span>
            <span>{Math.round(((currentIndex + 1) / session.exercises.length) * 100)}% Tamamlandı</span>
          </div>
          <div className="flex gap-1.5">
            {session.exercises.map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-all duration-500", 
                  i < currentIndex ? "bg-amber-500" : i === currentIndex ? "bg-white" : "bg-white/10"
                )} 
              />
            ))}
          </div>
        </div>
      </div>

      {/* Instructions Overlay */}
      <AnimatePresence>
        {showInstructions && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            className="absolute inset-0 z-50 glass-dark backdrop-blur-2xl p-12 flex flex-col justify-center text-center space-y-8"
          >
            <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center text-amber-500 mx-auto">
              <AlertCircle size={40} />
            </div>
            <div className="space-y-4">
              <h3 className="text-3xl font-serif font-black text-white">{exerciseData?.name}</h3>
              <p className="text-white/60 text-lg leading-relaxed max-w-xs mx-auto">
                {exerciseData?.description}
              </p>
            </div>
            <button 
              onClick={() => setShowInstructions(false)}
              className="bg-white text-black py-5 px-12 rounded-full font-black uppercase tracking-widest active:scale-95 transition-transform"
            >
              Anladım
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CustomPlanCreator = ({ exercises, onSave, onClose }: { exercises: Exercise[]; onSave: (plan: CustomWorkout) => void; onClose: () => void }) => {
  const [name, setName] = useState("Özel Antrenmanım");
  const [selectedExercises, setSelectedExercises] = useState<{ exerciseId: string; duration: number; reps: number }[]>([]);

  const addExercise = (ex: Exercise) => {
    setSelectedExercises([...selectedExercises, { exerciseId: ex.id, duration: 30, reps: 15 }]);
  };

  const removeExercise = (index: number) => {
    setSelectedExercises(selectedExercises.filter((_, i) => i !== index));
  };

  const updateExercise = (index: number, field: 'duration' | 'reps', value: number) => {
    const newExs = [...selectedExercises];
    newExs[index] = { ...newExs[index], [field]: value || 0 };
    setSelectedExercises(newExs);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className="fixed inset-0 bg-[#050505] z-[70] flex flex-col p-8 overflow-y-auto"
    >
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-serif font-black text-white">Planını Oluştur</h2>
        <button onClick={onClose} className="glass p-3 rounded-full text-white/60"><X /></button>
      </div>

      <div className="space-y-8 max-w-md mx-auto w-full">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Plan Adı</p>
          <input 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full glass p-4 rounded-2xl outline-none focus:ring-2 ring-amber-500/20 text-white font-bold"
          />
        </div>

        <div className="space-y-4">
          <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Hareket Ekle</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {exercises.map(ex => (
              <button 
                key={ex.id}
                onClick={() => addExercise(ex)}
                className="glass px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap hover:bg-amber-500/10 transition-colors"
              >
                + {ex.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Senin Listen ({selectedExercises.length})</p>
          <div className="space-y-3">
            {selectedExercises.map((item, i) => {
              const ex = exercises.find(e => e.id === item.exerciseId);
              return (
                <div key={i} className="glass p-6 rounded-3xl border-white/5 space-y-4">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-white">{ex?.name}</p>
                    <button onClick={() => removeExercise(i)} className="text-red-500/60 hover:text-red-500"><Trash2 size={16} /></button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <p className="text-[8px] font-black text-white/20 uppercase tracking-widest">Süre (Saniye)</p>
                      <input 
                        type="number"
                        value={item.duration}
                        onChange={(e) => updateExercise(i, 'duration', parseInt(e.target.value))}
                        className="w-full glass p-3 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[8px] font-black text-white/20 uppercase tracking-widest">Tekrar</p>
                      <input 
                        type="number"
                        value={item.reps}
                        onChange={(e) => updateExercise(i, 'reps', parseInt(e.target.value))}
                        className="w-full glass p-3 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button 
          onClick={() => onSave({ id: Math.random().toString(36).substr(2, 9), name, exercises: selectedExercises })}
          disabled={selectedExercises.length === 0}
          className="w-full bg-amber-500 text-black py-5 rounded-[32px] font-black uppercase tracking-widest disabled:opacity-50 shadow-xl shadow-amber-500/20 active:scale-95 transition-all"
        >
          Planı Kaydet
        </button>
      </div>
    </motion.div>
  );
};

const ExerciseManager = ({ excluded = [], onToggle }: { excluded: string[]; onToggle: (id: string) => void }) => {
  return (
    <div className="fixed inset-0 bg-[#050505] z-[60] flex flex-col p-8 overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-serif font-black text-white">Hareketleri Yönet</h2>
        <button onClick={() => (window as any).closeExerciseManager()} className="glass p-3 rounded-full text-white/60"><X /></button>
      </div>
      <div className="space-y-4">
        {EXERCISES.map(ex => (
          <div key={ex.id} className="glass p-6 rounded-3xl flex justify-between items-center border-white/5">
            <div>
              <p className="font-bold text-white">{ex.name}</p>
              <p className="text-[10px] text-white/40 uppercase tracking-widest">{ex.category}</p>
            </div>
            <button 
              onClick={() => onToggle(ex.id)}
              className={cn(
                "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                excluded?.includes(ex.id) ? "bg-red-500/20 text-red-500" : "bg-green-500/20 text-green-500"
              )}
            >
              {excluded?.includes(ex.id) ? "Ekle" : "Çıkar"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const EXERCISE_ANALYZER_PROMPT = `Sen bir spor ve beslenme uzmanısın. Kullanıcının girdiği fiziksel aktiviteyi analiz et.

GÖREVİN:
Kullanıcının cümlesinden AKTİVİTE TİPİNİ ve VARSA DETAYLARI (km, dakika, adet) ayıkla.
Cümle ne kadar karmaşık olursa olsun (örn: "arkadaşımla orta yavaşlıkta 1 km yürüdüm"), sen anahtar kelimeyi ("Yürüyüş") ve niceliği ("1 km") bulmalısın.

KURALLAR:
1. İSİMLENDİRME: Aktivite adını "Kategori (Detay)" formatında yap. Örn: "Yürüyüş (1 km)", "Koşu (30 dk)", "Şınav (50 adet)".
2. KALORİ HESABI: 
   - Yürüyüş: 1 km = 60 kcal, 10 dk = 40 kcal.
   - Koşu: 1 km = 100 kcal, 10 dk = 120 kcal.
   - Yüzme: 10 dk = 100 kcal.
   - Fitness/Ağırlık: 10 dk = 50 kcal.
   - Eğer detay yoksa, o aktivite için mantıklı bir başlangıç değeri (örn: 150 kcal) ver.
3. DİL: Yanıt her zaman Türkçe olsun.
4. FORMAT: Sadece JSON döndür.

Örnekler:
- "dün akşam 3 km koştum" -> {"activityName": "Koşu (3 km)", "calories": 300}
- "biraz yürüdüm" -> {"activityName": "Yürüyüş", "calories": 100}
- "45 dakika yüzdüm" -> {"activityName": "Yüzme (45 dk)", "calories": 450}

JSON yapısı:
{
  "activityName": string,
  "calories": number
}`;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLogEntry[]>([]);
  const [manualActivities, setManualActivities] = useState<(any & { firestoreId: string })[]>([]);
  const [isAnalyzingActivity, setIsAnalyzingActivity] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'log' | 'camera' | 'spor' | 'profile'>('home');
  const [recipeSearch, setRecipeSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isExerciseManagerOpen, setIsExerciseManagerOpen] = useState(false);
  const [isCustomPlanCreatorOpen, setIsCustomPlanCreatorOpen] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [activeWorkout, setActiveWorkout] = useState<WorkoutSession | CustomWorkout | null>(null);
  const [gymLevel, setGymLevel] = useState('Başlangıç');
  const [gymCategory, setGymCategory] = useState('Kardiyo');
  const [gymActiveWorkout, setGymActiveWorkout] = useState<any>(null);
  const [mealWarning, setMealWarning] = useState<string | null>(null);
  const [workoutReminder, setWorkoutReminder] = useState(false);

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Profile Listener
  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    if (user.uid === 'local-user-id') {
      const localProfile = localStorage.getItem('fitai_profile');
      if (localProfile) setProfile(JSON.parse(localProfile));
      return;
    }

    const profileRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(profileRef, (snapshot) => {
      if (snapshot.exists()) {
        setProfile(snapshot.data() as UserProfile);
      } else {
        setProfile(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    return () => unsubscribe();
  }, [user]);

  // Real-time Food Logs Listener
  useEffect(() => {
    if (!user) {
      setLogs([]);
      return;
    }

    if (user.uid === 'local-user-id') {
      const localLogs = localStorage.getItem('fitai_food_logs');
      if (localLogs) setLogs(JSON.parse(localLogs));
      return;
    }

    const logsRef = collection(db, 'users', user.uid, 'foodLogs');
    const q = query(logsRef, orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newLogs = snapshot.docs.map(doc => ({ ...doc.data(), firestoreId: doc.id } as LogEntry & { firestoreId: string }));
      setLogs(newLogs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/foodLogs`);
    });

    return () => unsubscribe();
  }, [user]);

  // Real-time Workout Logs Listener
  useEffect(() => {
    if (!user) {
      setWorkoutLogs([]);
      return;
    }

    if (user.uid === 'local-user-id') {
      const localWorkouts = localStorage.getItem('fitai_workout_logs');
      if (localWorkouts) setWorkoutLogs(JSON.parse(localWorkouts));
      return;
    }

    const logsRef = collection(db, 'users', user.uid, 'workoutLogs');
    const q = query(logsRef, orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newLogs = snapshot.docs.map(doc => ({ ...doc.data(), firestoreId: doc.id } as WorkoutLogEntry & { firestoreId: string }));
      setWorkoutLogs(newLogs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/workoutLogs`);
    });

    return () => unsubscribe();
  }, [user]);

  // Real-time Manual Activities Listener
  useEffect(() => {
    if (!user) {
      setManualActivities([]);
      return;
    }

    if (user.uid === 'local-user-id') {
      const localActivities = localStorage.getItem('fitai_manual_activities');
      if (localActivities) setManualActivities(JSON.parse(localActivities));
      return;
    }

    const activitiesRef = collection(db, 'users', user.uid, 'manualActivities');
    const q = query(activitiesRef, orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newActivities = snapshot.docs.map(doc => ({ ...doc.data(), firestoreId: doc.id } as any));
      setManualActivities(newActivities);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/manualActivities`);
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    setLoginLoading(true);
    try {
      await signInAnonymously(auth);
    } catch (error: any) {
      console.error("Anonymous login failed, falling back to Local Mode:", error);
      // Fallback to Local Mode if Firebase Auth is not configured
      setUser({ uid: 'local-user-id', email: 'guest@local', displayName: 'Misafir' } as any);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const saveProfile = async (newProfile: UserProfile) => {
    if (!user) return;
    if (user.uid === 'local-user-id') {
      setProfile(newProfile);
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid), newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const addWorkoutLog = async (entry: Omit<WorkoutLogEntry, 'id'>) => {
    if (!user) return;
    if (user.uid === 'local-user-id') {
      const newEntry = { ...entry, id: Math.random().toString(36).substr(2, 9), firestoreId: Math.random().toString(36).substr(2, 9) };
      setWorkoutLogs(prev => [newEntry as any, ...prev]);
      return;
    }
    try {
      await addDoc(collection(db, 'users', user.uid, 'workoutLogs'), entry);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/workoutLogs`);
    }
  };

  const addManualActivity = async (activity: { name: string, calories: number, timestamp: number }) => {
    if (!user) return;
    if (user.uid === 'local-user-id') {
      const newEntry = { ...activity, id: Math.random().toString(36).substr(2, 9), firestoreId: Math.random().toString(36).substr(2, 9) };
      setManualActivities(prev => [newEntry as any, ...prev]);
      return;
    }
    try {
      await addDoc(collection(db, 'users', user.uid, 'manualActivities'), activity);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/manualActivities`);
    }
  };

  const deleteManualActivity = async (firestoreId: string) => {
    if (!user) return;
    if (user.uid === 'local-user-id') {
      setManualActivities(prev => prev.filter(a => a.firestoreId !== firestoreId));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'manualActivities', firestoreId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/manualActivities/${firestoreId}`);
    }
  };

  // Gym Workout Timer Logic
  useEffect(() => {
    let timer: any;
    if (gymActiveWorkout && !gymActiveWorkout.isPaused && gymActiveWorkout.timeLeft > 0) {
      timer = setInterval(() => {
        setGymActiveWorkout((prev: any) => prev ? { ...prev, timeLeft: prev.timeLeft - 1 } : null);
      }, 1000);
    } else if (gymActiveWorkout && !gymActiveWorkout.isPaused && gymActiveWorkout.timeLeft === 0) {
      const currentExercises = gymActiveWorkout.exercises || EXERCISES;
      if (!gymActiveWorkout.isResting) {
        setGymActiveWorkout((prev: any) => ({ 
          ...prev, 
          isResting: true, 
          timeLeft: 15 
        }));
      } else {
        if (gymActiveWorkout.step < currentExercises.length - 1) {
          setGymActiveWorkout((prev: any) => ({ 
            ...prev, 
            step: prev.step + 1, 
            isResting: false, 
            timeLeft: 60 
          }));
        } else {
          // Finish workout
          if (profile) {
            const completedDays = profile.completedDays || [];
            if (!completedDays.includes(gymActiveWorkout.day)) {
              setProfile({ ...profile, completedDays: [...completedDays, gymActiveWorkout.day] });
            }
          }
          setGymActiveWorkout(null);
        }
      }
    }
    return () => clearInterval(timer);
  }, [gymActiveWorkout, profile]);

  (window as any).closeExerciseManager = () => setIsExerciseManagerOpen(false);

  const filteredRecipes = RECIPES.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(recipeSearch.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isSearching, setIsSearching] = useState<{ type: string; limit: number } | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Load data
  useEffect(() => {
    const savedProfile = localStorage.getItem('fitai_profile');
    const savedLogs = localStorage.getItem('fitai_logs');
    const savedWorkoutLogs = localStorage.getItem('fitai_workout_logs');
    const savedManualActivities = localStorage.getItem('fitai_manual_activities');
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile);
        if (parsed && typeof parsed === 'object') {
          // Migration: Ensure excludedExercises exists
          if (!parsed.excludedExercises) {
            parsed.excludedExercises = [];
          }
          if (!parsed.customWorkouts) {
            parsed.customWorkouts = [];
          }
          setProfile(parsed);
        }
      } catch (e) {
        console.error("Error parsing profile:", e);
        localStorage.removeItem('fitai_profile');
      }
    }
    if (savedLogs) {
      try {
        const parsedLogs = JSON.parse(savedLogs);
        if (Array.isArray(parsedLogs)) {
          setLogs(parsedLogs);
        }
      } catch (e) {
        console.error("Error parsing logs:", e);
        setLogs([]);
      }
    }
    if (savedWorkoutLogs) {
      try {
        const parsedWorkoutLogs = JSON.parse(savedWorkoutLogs);
        if (Array.isArray(parsedWorkoutLogs)) {
          setWorkoutLogs(parsedWorkoutLogs);
        }
      } catch (e) {
        console.error("Error parsing workout logs:", e);
        setWorkoutLogs([]);
      }
    }
    if (savedManualActivities) {
      try {
        const parsed = JSON.parse(savedManualActivities);
        if (Array.isArray(parsed)) setManualActivities(parsed);
      } catch (e) {
        console.error("Error parsing manual activities:", e);
      }
    }
  }, []);

  // Save data
  useEffect(() => {
    if (profile) localStorage.setItem('fitai_profile', JSON.stringify(profile));
    localStorage.setItem('fitai_logs', JSON.stringify(logs));
    localStorage.setItem('fitai_workout_logs', JSON.stringify(workoutLogs));
    localStorage.setItem('fitai_manual_activities', JSON.stringify(manualActivities));
  }, [profile, logs, workoutLogs, manualActivities]);

  const addLog = async (entry: Omit<LogEntry, 'id'>) => {
    if (!user || !profile) return;
    
    if (user.uid === 'local-user-id') {
      const newEntry = { ...entry, id: Math.random().toString(36).substr(2, 9), firestoreId: Math.random().toString(36).substr(2, 9) };
      setLogs(prev => [newEntry as any, ...prev]);
      setIsSearching(null);
      setWorkoutReminder(true);
      
      // Check if meal is finished (reached limit)
      const mealLogs = logs.filter(l => l.mealType === entry.mealType);
      const mealTotal = mealLogs.reduce((sum, l) => sum + l.calories, 0) + entry.calories;
      const mealLimit = entry.mealType === 'breakfast' ? profile.dailyCalorieTarget * 0.25 :
                        entry.mealType === 'lunch' ? profile.dailyCalorieTarget * 0.35 :
                        entry.mealType === 'dinner' ? profile.dailyCalorieTarget * 0.30 :
                        profile.dailyCalorieTarget * 0.10;

      if (mealTotal >= mealLimit && entry.mealType !== 'snack') {
        setMealWarning(`Bir sonraki öğüne kadar bir şey yeme! (${entry.mealType === 'breakfast' ? 'Öğle' : entry.mealType === 'lunch' ? 'Akşam' : 'Yarın sabah'} yemeğine kadar)`);
      }
      return;
    }

    try {
      await addDoc(collection(db, 'users', user.uid, 'foodLogs'), entry);
      
      setIsSearching(null);
      setWorkoutReminder(true);
      
      // Check if meal is finished (reached limit)
      const mealLogs = logs.filter(l => l.mealType === entry.mealType);
      const mealTotal = mealLogs.reduce((sum, l) => sum + l.calories, 0) + entry.calories;
      const mealLimit = entry.mealType === 'breakfast' ? profile.dailyCalorieTarget * 0.25 :
                        entry.mealType === 'lunch' ? profile.dailyCalorieTarget * 0.35 :
                        entry.mealType === 'dinner' ? profile.dailyCalorieTarget * 0.30 :
                        profile.dailyCalorieTarget * 0.10;

      if (mealTotal >= mealLimit && entry.mealType !== 'snack') {
        setMealWarning(`Bir sonraki öğüne kadar bir şey yeme! (${entry.mealType === 'breakfast' ? 'Öğle' : entry.mealType === 'lunch' ? 'Akşam' : 'Yarın sabah'} yemeğine kadar)`);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/foodLogs`);
    }
  };

  const removeLog = async (firestoreId: string) => {
    if (!user) return;
    if (user.uid === 'local-user-id') {
      setLogs(prev => prev.filter(log => (log as any).firestoreId !== firestoreId));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'foodLogs', firestoreId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/foodLogs/${firestoreId}`);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="fixed inset-0 bg-[#050505] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="fixed inset-0 bg-[#050505] flex flex-col items-center justify-center p-8 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8 max-w-md w-full"
        >
          <div className="w-24 h-24 bg-amber-500 rounded-3xl flex items-center justify-center mx-auto shadow-2xl shadow-amber-500/20">
            <Flame size={48} className="text-black" />
          </div>
          <div className="space-y-4">
            <h1 className="text-5xl font-serif font-black text-white tracking-tight">FitAI Elite</h1>
            <p className="text-gray-400 font-medium leading-relaxed">Kişiselleştirilmiş fitness asistanınız hazır.</p>
          </div>
          
          <button 
            onClick={handleLogin}
            disabled={loginLoading}
            className="w-full bg-white text-black py-5 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-amber-500 transition-all active:scale-95 disabled:opacity-50"
          >
            {loginLoading ? (
              <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
            ) : (
              <Activity size={20} />
            )}
            {loginLoading ? "Hazırlanıyor..." : "Hemen Başla"}
          </button>

          <p className="text-[10px] text-white/20 font-medium leading-relaxed">
            Not: Giriş yapmanıza gerek yoktur. Verileriniz bu cihaz için otomatik olarak saklanır.
          </p>
        </motion.div>
      </div>
    );
  }

  if (!profile) {
    return <Onboarding onComplete={saveProfile} />;
  }

  const totalCalories = logs.reduce((sum, log) => sum + log.calories, 0);
  const totalBurned = [...workoutLogs, ...manualActivities.map(a => ({ caloriesBurned: a.calories }))].reduce((sum, log) => sum + (log as any).caloriesBurned, 0);
  const netCalories = totalCalories - totalBurned;
  const calorieProgress = profile ? (netCalories / profile.dailyCalorieTarget) * 100 : 0;

  const mealTypes = [
    { id: 'breakfast', name: 'Gündoğumu', limit: profile.dailyCalorieTarget * 0.25 },
    { id: 'lunch', name: 'Günortası', limit: profile.dailyCalorieTarget * 0.35 },
    { id: 'dinner', name: 'Günbatımı', limit: profile.dailyCalorieTarget * 0.30 },
    { id: 'snack', name: 'Ara Öğün', limit: profile.dailyCalorieTarget * 0.10 },
  ];

  return (
    <div className="min-h-screen bg-[#050505] pb-32 font-sans text-white selection:bg-amber-500/30 overflow-x-hidden relative">
      {/* Decorative Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-amber-500/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/5 blur-[150px] rounded-full" />
        <div className="absolute top-[30%] right-[-5%] w-[30%] h-[30%] bg-amber-500/3 blur-[100px] rounded-full" />
        <div className="absolute bottom-[20%] left-[-5%] w-[25%] h-[25%] bg-amber-500/2 blur-[80px] rounded-full" />
        <div className="absolute top-[60%] left-[40%] w-[20%] h-[20%] bg-amber-500/2 blur-[100px] rounded-full" />
      </div>

      <main className="max-w-md mx-auto p-8 space-y-12 relative z-10">
        {activeTab === 'home' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
            <div className="space-y-2">
              <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[10px]">FitAI Premium</p>
              <h2 className="text-5xl font-serif font-black text-white leading-tight">Mutfak Sanatı</h2>
            </div>

            {/* Search and Filter */}
            <div className="space-y-6">
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" size={20} />
                <input 
                  placeholder="Binlerce gurme tarif arasından ara..."
                  className="w-full pl-14 pr-6 py-5 glass rounded-[24px] outline-none focus:ring-2 ring-amber-500/20 text-white placeholder:text-white/20 font-medium"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                />
              </div>
              
              <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
                {['all', 'breakfast', 'lunch', 'dinner', 'snack', 'dessert'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      "px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all",
                      selectedCategory === cat 
                        ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20" 
                        : "glass text-white/40 hover:text-white"
                    )}
                  >
                    {cat === 'all' ? 'Tümü' : 
                     cat === 'breakfast' ? 'Kahvaltı' : 
                     cat === 'lunch' ? 'Öğle' : 
                     cat === 'dinner' ? 'Akşam' : 
                     cat === 'snack' ? 'Atıştırmalık' : 'Tatlılar'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {filteredRecipes.map(recipe => (
                <RecipeCard key={recipe.id} recipe={recipe} onClick={() => setSelectedRecipe(recipe)} />
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'log' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
            <div className="space-y-2">
              <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[10px]">Günlük Rapor</p>
              <h2 className="text-5xl font-serif font-black text-white leading-tight">Bugün Ne Yaptım?</h2>
            </div>

            <div className="glass p-10 rounded-[48px] border-white/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-[100px] rounded-full -mr-32 -mt-32" />
              <div className="relative z-10 space-y-8">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Net Kalori Dengesi</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-6xl font-black text-white">{netCalories}</span>
                      <span className="text-white/20 font-black text-sm uppercase tracking-widest">kcal</span>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Hedef Kilo</p>
                    <p className="text-xl font-black text-white/60">{profile?.targetWeight} kg</p>
                    <p className="text-[8px] font-black text-amber-500/40 uppercase tracking-widest">Hedef: {profile?.dailyCalorieTarget} kcal</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                    <p className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">Alınan</p>
                    <p className="text-xl font-black text-white">{totalCalories} <span className="text-[10px] text-white/40">kcal</span></p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                    <p className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">Yakılan</p>
                    <p className="text-xl font-black text-white">{totalBurned} <span className="text-[10px] text-white/40">kcal</span></p>
                  </div>
                </div>

                <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(calorieProgress, 100)}%` }}
                    className={cn(
                      "h-full transition-all duration-1000",
                      calorieProgress > 100 ? "bg-red-500" : "gold-gradient"
                    )}
                  />
                </div>

                <AnimatePresence>
                  {profile.goal === 'lose' && netCalories < 0 && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-green-500/20 border border-green-500/30 p-6 rounded-[32px] flex items-center gap-4"
                    >
                      <div className="w-12 h-12 bg-green-500 rounded-2xl flex items-center justify-center text-black">
                        <Check size={24} strokeWidth={3} />
                      </div>
                      <div>
                        <p className="text-green-500 font-black text-sm uppercase tracking-widest">Harika Gidiyorsun!</p>
                        <p className="text-green-500/60 text-[10px] font-bold uppercase tracking-widest">Tebrikler! Hedefine bir adım daha yaklaştın.</p>
                      </div>
                    </motion.div>
                  )}
                  {profile.goal === 'gain' && netCalories > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-green-500/20 border border-green-500/30 p-6 rounded-[32px] flex items-center gap-4"
                    >
                      <div className="w-12 h-12 bg-green-500 rounded-2xl flex items-center justify-center text-black">
                        <Flame size={24} strokeWidth={3} />
                      </div>
                      <div>
                        <p className="text-green-500 font-black text-sm uppercase tracking-widest">Kas Gelişimi Aktif!</p>
                        <p className="text-green-500/60 text-[10px] font-bold uppercase tracking-widest">Harika! Kas gelişimi için gerekli enerjiyi sağlıyorsun.</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                  <p className="text-[10px] text-white/40 font-medium leading-relaxed">
                    {profile.goal === 'lose' ? (
                      <>
                        Hedefine ulaşmak için yakılan kalorilerin alınanlardan fazla olması gerekir. 
                        Şu anki dengen: <span className="text-amber-500 font-bold">{netCalories} kcal</span>.
                        {netCalories >= 0 && (
                          <span className="text-amber-500/60 ml-1 italic">Daha fazla hareket etmeye veya daha az kalori almaya çalış.</span>
                        )}
                      </>
                    ) : profile.goal === 'gain' ? (
                      <>
                        Kas kütlesi artırmak için alınan kalorilerin yakılanlardan fazla olması gerekir.
                        Şu anki dengen: <span className="text-amber-500 font-bold">{netCalories} kcal</span>.
                        {netCalories <= 0 && (
                          <span className="text-amber-500/60 ml-1 italic">Biraz daha beslenmeye odaklanmalısın.</span>
                        )}
                      </>
                    ) : (
                      <>
                        Kilonu korumak için dengeyi yakın tutmalısın.
                        Şu anki dengen: <span className="text-amber-500 font-bold">{netCalories} kcal</span>.
                        {Math.abs(netCalories) < 200 ? (
                          <span className="text-green-500 font-bold ml-1">Mükemmel denge!</span>
                        ) : (
                          <span className="text-amber-500/60 ml-1 italic">Dengeyi korumaya çalış.</span>
                        )}
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* AKTİVİTE EKLEME */}
            <div className="glass p-8 rounded-[40px] border-white/5 space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-amber-500">
                    <Activity size={20} />
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-white text-xl">Aktivite Ekle</h4>
                    <p className="text-[10px] text-white/20 font-black uppercase tracking-widest">Bugün ne kadar hareket ettin?</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="flex-1 relative">
                    <input 
                      id="activity-input"
                      placeholder="Örn: 3km koştum veya 1 saat futbol oynadım"
                      disabled={isAnalyzingActivity}
                      className={cn(
                        "w-full glass p-4 rounded-2xl outline-none focus:ring-2 ring-amber-500/20 text-white text-sm transition-all",
                        isAnalyzingActivity && "opacity-50 cursor-not-allowed"
                      )}
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          const val = (e.target as HTMLInputElement).value;
                          if (!val || isAnalyzingActivity) return;
                          
                          setIsAnalyzingActivity(true);
                          try {
                            const response = await ai.models.generateContent({
                              model: "gemini-3-flash-preview",
                              contents: val,
                              config: {
                                systemInstruction: EXERCISE_ANALYZER_PROMPT,
                                responseMimeType: "application/json",
                                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                                responseSchema: {
                                  type: Type.OBJECT,
                                  properties: {
                                    activityName: { type: Type.STRING },
                                    calories: { type: Type.NUMBER }
                                  },
                                  required: ["activityName", "calories"]
                                }
                              }
                            });

                            const result = JSON.parse(response.text);
                            
                            await addManualActivity({
                              name: result.activityName || val,
                              calories: result.calories || 200,
                              timestamp: Date.now()
                            });
                            (e.target as HTMLInputElement).value = '';
                          } catch (error) {
                            console.error("Activity analysis failed:", error);
                            // Fallback to simple logic if AI fails
                            let calories = 200;
                            await addManualActivity({
                              name: val,
                              calories: calories,
                              timestamp: Date.now()
                            });
                            (e.target as HTMLInputElement).value = '';
                          } finally {
                            setIsAnalyzingActivity(false);
                          }
                        }
                      }}
                    />
                    {isAnalyzingActivity && (
                      <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        <div className="w-5 h-5 border-2 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => {
                      const input = document.getElementById('activity-input') as HTMLInputElement;
                      const val = input.value;
                      if (!val || isAnalyzingActivity) return;
                      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
                    }}
                    disabled={isAnalyzingActivity}
                    className={cn(
                      "bg-amber-500 text-black px-6 rounded-2xl font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all",
                      isAnalyzingActivity && "opacity-50"
                    )}
                  >
                    {isAnalyzingActivity ? 'Analiz...' : 'Ekle'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <p className="w-full text-[10px] text-white/20 font-black uppercase tracking-widest mb-1">Hızlı Ekle:</p>
                  {['1 km Yürüyüş', '3 km Koşu', '30 dk Fitness', '1 saat Futbol'].map(quick => (
                    <button
                      key={quick}
                      onClick={async () => {
                        if (isAnalyzingActivity) return;
                        setIsAnalyzingActivity(true);
                        try {
                          const calories = quick.includes('Yürüyüş') ? 60 : 
                                          quick.includes('Koşu') ? 300 : 
                                          quick.includes('Fitness') ? 150 : 350;
                          await addManualActivity({
                            name: quick,
                            calories: calories,
                            timestamp: Date.now()
                          });
                        } finally {
                          setIsAnalyzingActivity(false);
                        }
                      }}
                      className="px-3 py-1.5 glass rounded-full text-[10px] text-white/40 font-black uppercase tracking-widest hover:bg-amber-500/10 hover:text-amber-500 transition-all active:scale-95"
                    >
                      + {quick}
                    </button>
                  ))}
                </div>
              </div>

              {manualActivities.length > 0 && (
                <div className="space-y-3 pt-2">
                  {manualActivities.map(act => (
                    <div key={act.firestoreId} className="flex justify-between items-center group">
                      <span className="text-white/60 text-sm font-medium">{act.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="font-black text-green-500 text-xs">-{act.calories} kcal</span>
                        <button 
                          onClick={() => deleteManualActivity(act.firestoreId)}
                          className="p-2 text-white/10 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              {workoutReminder && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-amber-500 p-6 rounded-[32px] flex items-center justify-between shadow-xl shadow-amber-500/20"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center text-amber-500">
                      <Dumbbell size={24} />
                    </div>
                    <div>
                      <p className="text-black font-black text-sm uppercase tracking-widest">Spor Vakti!</p>
                      <p className="text-black/60 text-[10px] font-bold">Yemeğini yedin, şimdi yakma zamanı.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setWorkoutReminder(false);
                      setActiveTab('spor');
                    }}
                    className="bg-black text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all"
                  >
                    Hadi
                  </button>
                </motion.div>
              )}

              {mealWarning && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-red-500/10 border border-red-500/20 p-6 rounded-[32px] flex items-start gap-4"
                >
                  <AlertCircle className="text-red-500 shrink-0" size={24} />
                  <div className="flex-1">
                    <p className="text-red-500 font-black text-sm uppercase tracking-widest">Dikkat</p>
                    <p className="text-red-500/60 text-xs mt-1 leading-relaxed font-medium">{mealWarning}</p>
                  </div>
                  <button onClick={() => setMealWarning(null)} className="text-red-500/40 hover:text-red-500 transition-colors">
                    <X size={20} />
                  </button>
                </motion.div>
              )}

              {mealTypes.map(meal => {
                const mealLogs = logs.filter(l => l.mealType === meal.id);
                const mealTotal = mealLogs.reduce((sum, l) => sum + l.calories, 0);
                const progress = (mealTotal / meal.limit) * 100;

                return (
                  <div key={meal.id} className="glass p-8 rounded-[40px] border-white/5 space-y-6">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-amber-500">
                          {meal.id === 'breakfast' && <Utensils size={20} />}
                          {meal.id === 'lunch' && <Flame size={20} />}
                          {meal.id === 'dinner' && <Scale size={20} />}
                          {meal.id === 'snack' && <PlusCircle size={20} />}
                        </div>
                        <div>
                          <h4 className="font-serif font-bold text-white text-xl">{meal.name}</h4>
                          <p className="text-[10px] text-white/20 font-black uppercase tracking-widest">{Math.round(meal.limit)} kcal limit</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setIsSearching({ type: meal.id, limit: meal.limit })}
                        className="glass p-3 rounded-full text-amber-500 hover:bg-amber-500 hover:text-black transition-all active:scale-90"
                      >
                        <Plus size={20} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            "h-full transition-all duration-500",
                            progress > 100 ? "bg-red-500" : "bg-amber-500/40"
                          )}
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>

                      {mealLogs.length > 0 && (
                        <div className="space-y-3 pt-2">
                          {mealLogs.map(log => (
                            <div key={log.firestoreId} className="flex justify-between items-center group">
                              <span className="text-white/60 text-sm font-medium">{log.name}</span>
                              <div className="flex items-center gap-4">
                                <span className="font-black text-white/40 text-xs">{log.calories} kcal</span>
                                <button 
                                  onClick={() => removeLog(log.firestoreId)}
                                  className="p-2 text-white/10 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeTab === 'spor' && profile && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
            {/* BAŞLIK VE AYARLAR */}
            <header className="flex justify-between items-center">
              <div className="space-y-2">
                <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[10px]">Antrenman Planı • {(profile.completedDays || []).length}/30 Tamamlandı</p>
                <h2 className="text-5xl font-serif font-black text-white leading-tight italic tracking-tighter">SPOR SALONU</h2>
              </div>
              <button 
                onClick={() => setIsExerciseManagerOpen(true)}
                className="p-4 bg-zinc-900 rounded-2xl text-amber-500 hover:bg-amber-500/10 transition-colors"
              >
                <Settings size={24} />
              </button>
            </header>

            {/* ÜST MENÜ (Kardiyo, Karın vb.) */}
            <div className="flex gap-4 overflow-x-auto no-scrollbar">
              {['Kardiyo', 'Karın', 'Tüm Vücut', 'Alt Vücut', 'Üst Vücut'].map(cat => (
                <button 
                  key={cat} 
                  onClick={() => setGymCategory(cat)}
                  className={cn(
                    "px-8 py-3 rounded-full font-bold text-xs whitespace-nowrap transition-all",
                    gymCategory === cat ? "bg-amber-500 text-black" : "bg-zinc-900 text-zinc-500"
                  )}
                >
                  {cat.toUpperCase()}
                </button>
              ))}
            </div>

            {/* SEVİYE BUTONLARI VE ÖZEL ANTRENMAN */}
            <div className="flex gap-4">
              <div className="flex-1 flex bg-zinc-900 p-1.5 rounded-full">
                {['Başlangıç', 'Orta', 'İleri'].map(l => (
                  <button 
                    key={l} 
                    onClick={() => setGymLevel(l)}
                    className={cn(
                      "flex-1 py-3 rounded-full font-bold text-[10px] uppercase tracking-widest transition-all",
                      gymLevel === l ? "bg-zinc-800 text-amber-500" : "text-zinc-600"
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <button 
                onClick={() => setIsCustomPlanCreatorOpen(true)}
                className="px-6 bg-amber-500/10 border border-amber-500/20 rounded-full text-amber-500 font-black text-[10px] uppercase tracking-widest hover:bg-amber-500/20 transition-all"
              >
                Özel Oluştur
              </button>
            </div>

            {/* ANALİZ TABLOSU */}
            <div className="bg-zinc-900/50 p-8 rounded-[40px] border border-white/5 space-y-6">
              <div className="flex justify-between items-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                  <BarChart size={14} className="text-amber-500" /> İlerleme Analizi
                </p>
                <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Son 7 Gün</span>
              </div>
              
              <div className="overflow-hidden rounded-2xl border border-white/5">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-white/5">
                      <th className="px-4 py-3 text-[8px] font-black text-white/40 uppercase tracking-widest">Gün</th>
                      <th className="px-4 py-3 text-[8px] font-black text-white/40 uppercase tracking-widest">Süre</th>
                      <th className="px-4 py-3 text-[8px] font-black text-white/40 uppercase tracking-widest">Kalori</th>
                      <th className="px-4 py-3 text-[8px] font-black text-white/40 uppercase tracking-widest">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {[...workoutLogs].slice(0, 5).map((log, i) => {
                      const prevLog = workoutLogs[i + 1];
                      const isIncrease = prevLog ? log.caloriesBurned > prevLog.caloriesBurned : true;
                      return (
                        <tr key={log.firestoreId} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 py-4 text-xs font-bold text-white">Gün {log.day}</td>
                          <td className="px-4 py-4 text-xs font-black text-white/60">{Math.round(log.duration / 60)} dk</td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-white">{log.caloriesBurned}</span>
                              {isIncrease ? (
                                <span className="text-[8px] text-green-500 font-black">▲</span>
                              ) : (
                                <span className="text-[8px] text-red-500 font-black">▼</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                          </td>
                        </tr>
                      );
                    })}
                    {workoutLogs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-white/20 text-[10px] font-black uppercase tracking-widest">Henüz veri yok</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ÖZEL ANTRENMANLARIM */}
            {profile.customWorkouts && profile.customWorkouts.length > 0 && (
              <div className="space-y-4">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-500">Özel Antrenmanlarım</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profile.customWorkouts.map((plan) => (
                    <button
                      key={plan.id}
                      onClick={() => setGymActiveWorkout({
                        day: 0, // Custom workout
                        step: 0,
                        isResting: false,
                        timeLeft: plan.exercises[0]?.duration || 60,
                        isPaused: false,
                        exercises: plan.exercises.map(ce => {
                          const ex = EXERCISES.find(e => e.id === ce.exerciseId);
                          return { ...ex!, duration: ce.duration, reps: ce.reps };
                        })
                      })}
                      className="glass p-6 rounded-[32px] border-white/5 flex justify-between items-center group hover:border-amber-500/30 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500">
                          <Dumbbell size={20} />
                        </div>
                        <div className="text-left">
                          <p className="font-bold text-white">{plan.name}</p>
                          <p className="text-[10px] text-white/40 uppercase tracking-widest">{plan.exercises.length} Hareket</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (profile) {
                              const updated = (profile.customWorkouts || []).filter(w => w.id !== plan.id);
                              setProfile({ ...profile, customWorkouts: updated });
                            }
                          }}
                          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/20 hover:bg-red-500/20 hover:text-red-500 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-amber-500 group-hover:text-black transition-all">
                          <Play size={16} fill="currentColor" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* GÜNLER */}
            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: 30 }).map((_, i) => {
                const day = i + 1;
                const isRestDay = [4, 8, 12, 16, 20, 24, 28].includes(day);
                const isCompleted = (profile.completedDays || []).includes(day);
                
                // Deterministic randomization based on day
                const getDailyExercises = () => {
                  const catMap: Record<string, string> = {
                    'Kardiyo': 'cardio',
                    'Karın': 'core',
                    'Tüm Vücut': 'all',
                    'Alt Vücut': 'lower',
                    'Üst Vücut': 'upper'
                  };
                  const targetCat = catMap[gymCategory] || 'all';
                  
                  let filtered = EXERCISES.filter(ex => 
                    !(profile.excludedExercises || []).includes(ex.id)
                  );
                  
                  if (targetCat !== 'all') {
                    filtered = filtered.filter(ex => ex.category === targetCat);
                  }

                  // Shuffle based on day seed for variety
                  const seed = day * 123;
                  const shuffled = [...filtered];
                  for (let i = shuffled.length - 1; i > 0; i--) {
                    // Use a deterministic but varied pseudo-random index
                    const j = Math.floor(Math.abs(Math.sin(seed + i)) * (i + 1)) % (i + 1);
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                  }
                  
                  return shuffled.slice(0, 12);
                };

                return (
                  <button 
                    key={i} 
                    disabled={isRestDay}
                    onClick={() => setGymActiveWorkout({ 
                      day, 
                      step: 0, 
                      isResting: false, 
                      timeLeft: 60, 
                      isPaused: false,
                      exercises: getDailyExercises()
                    })}
                    className={cn(
                      "aspect-square rounded-[25px] flex flex-col items-center justify-center border transition-all relative group",
                      isRestDay 
                        ? "bg-zinc-900/30 border-white/5 opacity-40 cursor-not-allowed" 
                        : "bg-zinc-900 border-white/5 hover:border-amber-500/30 active:scale-95",
                      isCompleted && !isRestDay && "border-green-500/50 bg-green-500/5"
                    )}
                  >
                    {isCompleted && !isRestDay && (
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/20 z-10">
                        <Check size={14} className="text-black font-black" />
                      </div>
                    )}
                    <span className={cn(
                      "font-black text-xl",
                      isRestDay ? "text-zinc-700" : isCompleted ? "text-green-500" : "text-amber-500"
                    )}>{day}</span>
                    <span className="text-[8px] font-bold opacity-30 uppercase">
                      {isRestDay ? 'DİNLEN' : 'GÜN'}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeTab === 'profile' && profile && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
            <div className="space-y-2">
              <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[10px]">Kişisel Profil</p>
              <h2 className="text-5xl font-serif font-black text-white leading-tight">Hesabım</h2>
            </div>

            <div className="glass p-10 rounded-[48px] border-white/5 flex flex-col items-center text-center space-y-6 relative overflow-hidden">
              <div className="relative group">
                <div className="w-32 h-32 glass rounded-full flex items-center justify-center border-2 border-amber-500/20 overflow-hidden">
                  {profile.profileImage ? (
                    <img src={profile.profileImage} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User size={64} className="text-amber-500" />
                  )}
                </div>
                <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-full">
                  <Camera size={24} className="text-white" />
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setProfile({ ...profile, profileImage: reader.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </div>
              <div className="space-y-1">
                <h3 className="text-3xl font-serif font-black text-white">{profile.fullName}</h3>
                <p className="text-white/40 text-xs font-black uppercase tracking-widest">Elite Üye • Premium Kalori Takibi</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Yaş', value: profile.age, unit: 'Yıl' },
                { label: 'Boy', value: profile.height, unit: 'cm' },
                { label: 'Kilo', value: profile.weight, unit: 'kg' },
                { label: 'Hedef Kilo', value: profile.targetWeight, unit: 'kg' }
              ].map((stat, i) => (
                <div key={i} className="glass p-8 rounded-[40px] border-white/5 space-y-1 hover:border-amber-500/20 transition-colors cursor-default">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">{stat.label}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">{stat.value}</span>
                    <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">{stat.unit}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-8">
              <button 
                onClick={handleLogout}
                className="w-full bg-red-500/10 hover:bg-red-500/20 py-6 rounded-[32px] border border-red-500/20 text-red-500 font-black text-xs uppercase tracking-[0.3em] transition-all active:scale-95"
              >
                Çıkış Yap
              </button>
            </div>
          </motion.div>
        )}
      </main>

      {/* Navigation */}
      <nav className="glass-dark border-t border-white/5 px-8 py-6 pb-10 fixed bottom-0 left-0 right-0 z-40 flex justify-between items-center">
        {[
          { id: 'home', icon: HomeIcon, label: 'Gurme' },
          { id: 'log', icon: Utensils, label: 'Bugün' },
          { id: 'camera', icon: Camera, label: 'Vizyon' },
          { id: 'spor', icon: Dumbbell, label: 'Spor' },
          { id: 'profile', icon: User, label: 'Profil' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => tab.id === 'camera' ? setIsCameraOpen(true) : setActiveTab(tab.id as any)}
            className={cn(
              "flex flex-col items-center gap-2 transition-all",
              activeTab === tab.id && tab.id !== 'camera' ? "text-amber-500" : "text-white/20 hover:text-white/40"
            )}
          >
            <div className={cn(
              "p-3 rounded-2xl transition-all",
              activeTab === tab.id && tab.id !== 'camera' ? "glass bg-amber-500/10" : ""
            )}>
              <tab.icon size={24} />
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Modals */}
      <AnimatePresence>
        {isCustomPlanCreatorOpen && (
          <CustomPlanCreator 
            exercises={EXERCISES}
            onClose={() => setIsCustomPlanCreatorOpen(false)}
            onSave={(plan) => {
              const currentWorkouts = profile.customWorkouts || [];
              setProfile({ ...profile, customWorkouts: [...currentWorkouts, plan] });
              setIsCustomPlanCreatorOpen(false);
            }}
          />
        )}
        {activeWorkout && (
          <WorkoutPlayer 
            session={activeWorkout as any} 
            exercises={EXERCISES} 
            onClose={() => setActiveWorkout(null)} 
            onFinish={(calories, duration) => {
              addWorkoutLog({
                caloriesBurned: calories,
                duration: duration,
                timestamp: Date.now(),
                day: (activeWorkout as any).day || 0
              });
              setActiveWorkout(null);
            }}
          />
        )}
        {isExerciseManagerOpen && (
          <ExerciseManager 
            excluded={profile.excludedExercises || []} 
            onToggle={(id) => {
              const currentExcluded = profile.excludedExercises || [];
              const newExcluded = currentExcluded.includes(id)
                ? currentExcluded.filter(i => i !== id)
                : [...currentExcluded, id];
              setProfile({ ...profile, excludedExercises: newExcluded });
            }} 
          />
        )}
        {selectedRecipe && (
          <RecipeModal recipe={selectedRecipe} onClose={() => setSelectedRecipe(null)} />
        )}
        {isSearching && (
          <FoodSearchModal 
            mealType={isSearching.type}
            limit={isSearching.limit}
            currentCalories={logs.filter(l => l.mealType === isSearching.type).reduce((sum, l) => sum + l.calories, 0)}
            onClose={() => setIsSearching(null)} 
            onAdd={(item) => addLog({
              name: item.name,
              calories: item.calories,
              mealType: isSearching.type as any,
              timestamp: Date.now()
            })}
          />
        )}
        {isCameraOpen && (
          <CameraModal 
            onClose={() => setIsCameraOpen(false)}
            onProcessed={(entry) => addLog(entry)}
            snackLimit={mealTypes.find(m => m.id === 'snack')?.limit || 0}
            currentSnackCalories={logs.filter(l => l.mealType === 'snack').reduce((sum, l) => sum + l.calories, 0)}
          />
        )}
        {/* GYM WORKOUT MODAL */}
        {gymActiveWorkout && (
          <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="fixed inset-0 bg-[#050505] z-[100] flex flex-col p-4 sm:p-8 overflow-y-auto no-scrollbar">
            <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full">
              <div className="flex justify-between items-center mb-6 sm:mb-8">
                <button onClick={() => setGymActiveWorkout(null)} className="p-3 sm:p-4 bg-zinc-900 rounded-2xl text-white/40 hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <p className="text-amber-500 font-black uppercase tracking-[0.3em] text-[8px] sm:text-[10px]">HAREKET {gymActiveWorkout.step + 1} / {gymActiveWorkout.exercises?.length || EXERCISES.length}</p>
                  <h2 className="text-xl sm:text-2xl font-serif font-black text-white italic tracking-tighter">
                    {gymActiveWorkout.isResting ? "DİNLENME" : (gymActiveWorkout.exercises?.[gymActiveWorkout.step]?.name || EXERCISES[gymActiveWorkout.step]?.name)}
                  </h2>
                </div>
                <div className="w-10 sm:w-12" /> {/* Spacer */}
              </div>

              <div className="w-full aspect-square sm:aspect-video max-h-[50vh] rounded-[30px] sm:rounded-[60px] overflow-hidden bg-zinc-900/50 border border-white/5 relative shadow-[0_0_100px_rgba(0,0,0,0.5)] group shrink-0 flex items-center justify-center">
                {!gymActiveWorkout.isResting && (
                  <img 
                    src={gymActiveWorkout.exercises?.[gymActiveWorkout.step]?.imageUrl || EXERCISES[gymActiveWorkout.step]?.imageUrl} 
                    className="max-w-full max-h-full object-contain transition-transform duration-700 group-hover:scale-105" 
                    referrerPolicy="no-referrer"
                  />
                )}
                {gymActiveWorkout.isResting && (
                  <div className="w-full h-full flex flex-col items-center justify-center space-y-4 sm:space-y-6 bg-zinc-900/90 backdrop-blur-md p-6">
                    <div className="flex flex-col items-center gap-2">
                      <Flame className="w-10 h-10 sm:w-12 sm:h-12 text-amber-500 animate-pulse" />
                      <p className="text-white font-serif font-black italic text-lg sm:text-2xl tracking-tighter">SIRADAKİNE HAZIRLANILIYOR</p>
                    </div>
                    
                    {gymActiveWorkout.step < (gymActiveWorkout.exercises?.length || EXERCISES.length) - 1 && (
                      <div className="flex flex-col items-center gap-2 sm:gap-3">
                        <div className="w-32 h-32 sm:w-48 sm:h-48 rounded-2xl sm:rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-black flex items-center justify-center">
                          <img 
                            src={gymActiveWorkout.exercises?.[gymActiveWorkout.step + 1]?.imageUrl || EXERCISES[gymActiveWorkout.step + 1]?.imageUrl} 
                            className="max-w-full max-h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="text-center">
                          <p className="text-white font-bold text-xs sm:text-sm">{gymActiveWorkout.exercises?.[gymActiveWorkout.step + 1]?.name || EXERCISES[gymActiveWorkout.step + 1]?.name}</p>
                          <p className="text-amber-500 font-black uppercase tracking-widest text-[8px] sm:text-[10px] mt-1">SONRAKİ HAREKET</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
              </div>

              {/* CONTROLS & TIMER AT BOTTOM */}
              <div className="mt-8 sm:mt-10 space-y-6 sm:space-y-8 pb-8">
                <div className="flex flex-col items-center space-y-1 sm:space-y-2">
                  <span className="text-6xl sm:text-8xl font-black text-white tabular-nums tracking-tighter drop-shadow-2xl">
                    {gymActiveWorkout.timeLeft}
                  </span>
                  <p className="text-amber-500 font-black uppercase tracking-[0.4em] text-[8px] sm:text-[10px]">SANİYE KALDI</p>
                </div>

                <div className="flex items-center justify-center gap-6 sm:gap-8">
                  <button 
                    onClick={() => {
                      if (gymActiveWorkout.step > 0) {
                        setGymActiveWorkout((prev: any) => ({ ...prev, step: prev.step - 1, isResting: false, timeLeft: 60 }));
                      }
                    }}
                    className="p-4 sm:p-6 bg-zinc-900 rounded-full text-white/40 hover:text-white transition-all active:scale-90"
                  >
                    <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  <button 
                    onClick={() => setGymActiveWorkout((prev: any) => ({ ...prev, isPaused: !prev.isPaused }))}
                    className="w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-full flex items-center justify-center shadow-2xl shadow-white/10 active:scale-95 transition-all"
                  >
                    {gymActiveWorkout.isPaused ? (
                      <Play className="w-8 h-8 sm:w-10 sm:h-10 text-black ml-1" fill="currentColor" />
                    ) : (
                      <Pause className="w-8 h-8 sm:w-10 sm:h-10 text-black" fill="currentColor" />
                    )}
                  </button>

                  <button 
                    onClick={() => {
                      const currentExs = gymActiveWorkout.exercises || EXERCISES;
                      if (gymActiveWorkout.step < currentExs.length - 1) {
                        setGymActiveWorkout((prev: any) => ({ ...prev, step: prev.step + 1, isResting: false, timeLeft: 60 }));
                      } else {
                        setGymActiveWorkout(null);
                      }
                    }}
                    className="p-4 sm:p-6 bg-zinc-900 rounded-full text-white/40 hover:text-white transition-all active:scale-90"
                  >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
