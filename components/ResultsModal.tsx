import React from 'react';
import { SimulationResult } from '../types';

interface ResultsModalProps {
  results: SimulationResult[];
  onClose: () => void;
}

const ResultsModal: React.FC<ResultsModalProps> = ({ results, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col border border-slate-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl font-black text-slate-800">Simulation History</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          {results.length === 0 ? (
            <p className="text-center text-slate-500 py-10">No simulation results found.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Comm. Rating</th>
                  <th className="px-6 py-3">Med. Accuracy</th>
                  <th className="px-6 py-3">Feedback</th>
                </tr>
              </thead>
              <tbody>
                {results.map((res) => (
                  <tr key={res.id} className="bg-white border-b hover:bg-slate-50">
                    <td className="px-6 py-4 font-bold">{new Date(res.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4">{res.report.communicationRating}/10</td>
                    <td className="px-6 py-4">{res.report.medicalAccuracyRating}/10</td>
                    <td className="px-6 py-4 truncate max-w-xs">{res.report.overallFeedback}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsModal;
