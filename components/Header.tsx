
import React from 'react';
import { AppMode } from '../types';

interface HeaderProps {
  mode: AppMode;
  studentName: string;
  academicYear: string;
  onToggleMode: (mode: AppMode) => void;
  onReset: () => void;
  onEvaluate: () => void;
  onShowResults: () => void;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ mode, studentName, academicYear, onToggleMode, onReset, onEvaluate, onShowResults, onLogout }) => {
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between sticky top-0 z-10 shadow-sm gap-4">
      <div className="flex items-center space-x-3">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white transition-all duration-300 shadow-md ${
          mode === AppMode.LEARN ? 'bg-indigo-600 rotate-0' : 'bg-teal-600 rotate-6'
        }`}>
          <i className={`fas ${mode === AppMode.LEARN ? 'fa-book-medical' : 'fa-brain'} text-xl`}></i>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight leading-none flex items-center">
            HUMA
            <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-500 font-bold border border-slate-200">{studentName} ({academicYear})</span>
          </h1>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
            {mode === AppMode.LEARN ? 'Learning Mode' : 'Patient Simulator'}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2 md:space-x-4">
        <div className="bg-slate-100 p-1 rounded-xl flex space-x-1 shadow-inner">
          <button
            onClick={() => onToggleMode(AppMode.LEARN)}
            className={`px-3 md:px-5 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${
              mode === AppMode.LEARN 
                ? 'bg-white text-indigo-600 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <i className="fas fa-book-medical mr-2"></i> Learn
          </button>
          <button
            onClick={() => onToggleMode(AppMode.PATIENT)}
            className={`px-3 md:px-5 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${
              mode === AppMode.PATIENT 
                ? 'bg-white text-teal-600 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <i className="fas fa-bed-pulse mr-2"></i> Patient
          </button>
        </div>
        
        <div className="h-8 w-[1px] bg-slate-200"></div>

        <button 
          onClick={onEvaluate}
          className="flex items-center px-4 py-2 bg-slate-800 hover:bg-black text-white rounded-lg text-sm font-bold transition-all shadow-md group"
          title="Analyze Performance"
        >
          <i className="fas fa-chart-line mr-2 text-indigo-400 group-hover:scale-110 transition-transform"></i>
          <span className="hidden sm:inline">Evaluate</span>
        </button>

        <button 
          onClick={onShowResults}
          className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
          title="View Results"
        >
          <i className="fas fa-table"></i>
        </button>

        <button 
          onClick={onReset}
          className="p-2 text-slate-400 hover:text-red-500 transition-colors"
          title="Clear History"
        >
          <i className="fas fa-trash-alt"></i>
        </button>

        <button 
          onClick={onLogout}
          className="p-2 text-slate-400 hover:text-slate-800 transition-colors"
          title="Switch Student"
        >
          <i className="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </header>
  );
};

export default Header;
