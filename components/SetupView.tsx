
import React, { useState } from 'react';

interface SetupViewProps {
  onComplete: (studentName: string, academicYear: string, regNumber: string) => void;
}

const SetupView: React.FC<SetupViewProps> = ({ onComplete }) => {
  const [studentName, setStudentName] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [regNumber, setRegNumber] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim() && academicYear && regNumber.trim()) {
      onComplete(studentName.trim(), academicYear, regNumber.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 border border-slate-100 animate-in fade-in zoom-in duration-500">
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <i className="fas fa-stethoscope text-4xl"></i>
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Welcome to Huma</h1>
            <p className="text-slate-500 text-sm font-medium">Advanced Medical Simulation & Mentorship</p>
          </div>

          <form onSubmit={handleSubmit} className="w-full space-y-6 pt-4">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Student's Full Name
              </label>
              <input
                type="text"
                autoFocus
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Jane Doe"
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 focus:border-indigo-500 focus:bg-white rounded-2xl outline-none transition-all text-slate-800 font-bold placeholder-slate-300"
              />
            </div>

            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Registration Number
              </label>
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                placeholder="e.g. 2026-MED-001"
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 focus:border-indigo-500 focus:bg-white rounded-2xl outline-none transition-all text-slate-800 font-bold placeholder-slate-300"
              />
            </div>

            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Academic Year
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 focus:border-indigo-500 focus:bg-white rounded-2xl outline-none transition-all text-slate-800 font-bold placeholder-slate-300"
              >
                <option value="">Select Year</option>
                <option value="Year 1">Year 1</option>
                <option value="Year 2">Year 2</option>
                <option value="Year 3">Year 3</option>
                <option value="Year 4">Year 4</option>
                <option value="Year 5">Year 5</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={!studentName.trim() || !academicYear || !regNumber.trim()}
              className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold shadow-xl shadow-slate-200 transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center space-x-2"
            >
              <span>Start Simulation</span>
              <i className="fas fa-arrow-right text-xs"></i>
            </button>
          </form>

          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest pt-4">
            For Educational Use Only
          </p>
        </div>
      </div>
    </div>
  );
};

export default SetupView;
