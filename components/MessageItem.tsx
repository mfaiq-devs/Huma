
import React from 'react';
import { Message, AppMode } from '../types';

interface MessageItemProps {
  message: Message;
  mode: AppMode;
  onSpeak?: (text: string) => void;
}

const MessageItem: React.FC<MessageItemProps> = ({ message, mode, onSpeak }) => {
  const isUser = message.role === 'user';
  
  const formatContent = (text: string) => {
    // Detect if this is mentor guidance output
    const isMentorGuidance = text.toUpperCase().includes('MENTOR GUIDANCE') || text.includes('[Hint:');

    return text.split('\n').map((line, i) => {
      if (line.startsWith('### ')) return <h3 key={i} className="text-sm font-black uppercase tracking-widest mt-4 mb-2 text-slate-500">{line.replace('### ', '')}</h3>;
      if (line.startsWith('## ')) return <h2 key={i} className="text-lg font-black mt-4 mb-2 text-slate-800">{line.replace('## ', '')}</h2>;
      if (line.startsWith('# ')) return <h1 key={i} className="text-xl font-black mt-5 mb-3 text-slate-900">{line.replace('# ', '')}</h1>;
      
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        return <li key={i} className="ml-4 list-disc mb-1 text-slate-700">{line.trim().substring(2)}</li>;
      }

      // Special styling for mentor hints/guidance
      if (line.trim().startsWith('[Hint:') || line.toUpperCase().includes('MENTOR GUIDANCE')) {
        return (
          <div key={i} className="my-3 p-4 bg-indigo-50 border-l-4 border-indigo-500 rounded-r-2xl text-indigo-900 text-[12px] font-bold shadow-sm">
            <div className="flex items-center mb-1 text-[10px] uppercase tracking-widest text-indigo-400">
              <i className="fas fa-user-md mr-2"></i> Mentor Insight
            </div>
            {line.trim()}
          </div>
        );
      }
      
      const bolded = line.split(/(\*\*.*?\*\*)/).map((part, j) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={j} className="text-slate-900 font-bold">{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      return <p key={i} className={`mb-2 leading-relaxed text-slate-700 ${isMentorGuidance ? 'italic' : ''}`}>{bolded}</p>;
    });
  };

  return (
    <div className={`flex w-full mb-8 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[90%] md:max-w-[80%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className={`flex-shrink-0 w-9 h-9 rounded-2xl flex items-center justify-center text-xs shadow-sm transition-all ${
          isUser 
            ? 'bg-white border border-slate-200 text-slate-400 ml-4' 
            : (mode === AppMode.LEARN ? 'bg-indigo-600 text-white mr-4' : 'bg-teal-600 text-white mr-4')
        }`}>
          <i className={`fas ${isUser ? 'fa-user' : (mode === AppMode.LEARN ? 'fa-stethoscope' : 'fa-brain')}`}></i>
        </div>
        
        <div className={`p-5 rounded-3xl relative ${
          isUser 
            ? 'bg-white border border-slate-100 text-slate-800 rounded-tr-none shadow-sm' 
            : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-md'
        }`}>
          {!isUser && (
            <div className="absolute -top-6 left-1 flex space-x-2">
              <span className={`text-[9px] font-black uppercase tracking-widest ${mode === AppMode.LEARN ? 'text-indigo-400' : 'text-teal-400'}`}>
                HUMA {mode === AppMode.LEARN ? 'MENTOR' : 'PATIENT'}
              </span>
            </div>
          )}
          <div className="text-[13px] md:text-[14px] font-medium selection:bg-indigo-100 selection:text-indigo-900">
            {formatContent(message.content)}
          </div>
          <div className={`flex items-center justify-between mt-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`text-[9px] font-black uppercase tracking-widest opacity-30`}>
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            {!isUser && onSpeak && (
              <button 
                onClick={() => onSpeak(message.content)}
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                  mode === AppMode.LEARN 
                    ? 'bg-indigo-50 text-indigo-400 hover:bg-indigo-100' 
                    : 'bg-teal-50 text-teal-400 hover:bg-teal-100'
                }`}
                title="Hear message and start voice chat"
              >
                <i className="fas fa-microphone text-[10px]"></i>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
