
import React, { useState } from 'react';
import { EvaluationReport } from '../types';
import ReactMarkdown from 'react-markdown';

interface EvaluationModalProps {
  report: EvaluationReport | null;
  onClose: () => void;
  studentName: string | null;
  regNumber: string | null;
}

const EvaluationModal: React.FC<EvaluationModalProps> = ({ report, onClose, studentName, regNumber }) => {
  const [view, setView] = useState<'report' | 'recommendations'>('report');
  
  if (!report) return null;

  const getRatingColor = (rating: number) => {
    if (rating >= 8) return 'text-emerald-500';
    if (rating >= 5) return 'text-amber-500';
    return 'text-rose-500';
  };

  const handleDownload = () => {
    const content = `Huma Performance Report
-----------------------
Student Name: ${studentName || 'N/A'}
Registration Number: ${regNumber || 'N/A'}
-----------------------
Communication Rating: ${report.communicationRating}/10
Medical Accuracy Rating: ${report.medicalAccuracyRating}/10

Strengths:
${report.strengths.map(s => `- ${s}`).join('\n')}

Weaknesses:
${report.weaknesses.map(w => `- ${w}`).join('\n')}

Overall Feedback:
${report.overallFeedback}

Recommendations:
${report.recommendations || 'None'}
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'huma_evaluation_summary.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col border border-slate-200">
        <div className="px-8 py-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-white">
              <i className="fas fa-award"></i>
            </div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
              {view === 'report' ? 'Huma Performance Report' : 'Clinical Recommendations'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {view === 'report' ? (
            <>
              <div className="grid grid-cols-2 gap-6">
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Communication</span>
                  <span className={`text-4xl font-black ${getRatingColor(report.communicationRating)}`}>
                    {report.communicationRating}<span className="text-slate-300 text-lg">/10</span>
                  </span>
                </div>
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Medical Accuracy</span>
                  <span className={`text-4xl font-black ${getRatingColor(report.medicalAccuracyRating)}`}>
                    {report.medicalAccuracyRating}<span className="text-slate-300 text-lg">/10</span>
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <i className="fas fa-plus-circle text-emerald-500 mr-2"></i> Key Strengths
                </h3>
                <div className="space-y-2">
                  {report.strengths.map((s, i) => (
                    <div key={i} className="flex items-start space-x-3 text-slate-700 text-sm bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                      <i className="fas fa-check-circle text-emerald-500 mt-0.5"></i>
                      <p>{s}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <i className="fas fa-minus-circle text-rose-500 mr-2"></i> Areas for Improvement
                </h3>
                <div className="space-y-2">
                  {report.weaknesses.map((w, i) => (
                    <div key={i} className="flex items-start space-x-3 text-slate-700 text-sm bg-rose-50/50 p-3 rounded-xl border border-rose-100">
                      <i className="fas fa-exclamation-triangle text-rose-500 mt-0.5"></i>
                      <p>{w}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <i className="fas fa-comment-medical text-indigo-500 mr-2"></i> Overall Mentor Feedback
                </h3>
                <p className="text-slate-700 text-sm leading-relaxed italic bg-indigo-50/30 p-4 rounded-xl border border-indigo-100">
                  "{report.overallFeedback}"
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div className="prose prose-sm max-w-none text-slate-700">
                <ReactMarkdown>
                  {report.recommendations || "No specific recommendations available for this session."}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        <div className="p-8 border-t border-slate-100 flex flex-wrap gap-4 justify-between items-center">
          <div className="flex gap-2">
            {report.recommendations && (
              <button 
                onClick={() => setView(view === 'report' ? 'recommendations' : 'report')}
                className="px-6 py-3 border border-indigo-200 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-50 transition-all flex items-center"
              >
                <i className={`fas ${view === 'report' ? 'fa-lightbulb' : 'fa-chart-bar'} mr-2`}></i>
                {view === 'report' ? 'View Recommendations' : 'Back to Report'}
              </button>
            )}
            <button 
              onClick={handleDownload}
              className="px-6 py-3 border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all flex items-center"
            >
              <i className="fas fa-download mr-2"></i> Download Summary
            </button>
          </div>
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-slate-800 text-white rounded-xl text-sm font-bold shadow-lg hover:bg-black transition-all ml-auto"
          >
            Acknowledge & Continue
          </button>
        </div>
      </div>
    </div>
  );
};

export default EvaluationModal;
