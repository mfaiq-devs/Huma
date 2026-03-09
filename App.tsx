
import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import Header from './components/Header';
import MessageItem from './components/MessageItem';
import EvaluationModal from './components/EvaluationModal';
import ResultsModal from './components/ResultsModal';
import SetupView from './components/SetupView';
import { AppMode, Message, EvaluationReport, SavedData, SimulationResult } from './types';
import { geminiService } from './services/geminiService';
import { INITIAL_GREETINGS, COMMANDS_LIST, SYSTEM_PROMPTS, LEARN_ARTICLE_CONTENT, HISTORY_TAKING_CONTENT, CURRICULUM_HIERARCHY, CURRICULUM_DETAILS } from './constants';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

const STORAGE_PREFIX = 'huma_history_v2_';

// Audio Encoding & Decoding Helpers
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const App: React.FC = () => {
  const [studentName, setStudentName] = useState<string | null>(null);
  const [academicYear, setAcademicYear] = useState<string | null>(null);
  const [regNumber, setRegNumber] = useState<string | null>(null);
  const [mode, setMode] = useState<AppMode>(AppMode.LEARN);
  const [doctorMessages, setDoctorMessages] = useState<Message[]>([]);
  const [patientMessages, setPatientMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [evaluationReport, setEvaluationReport] = useState<EvaluationReport | null>(null);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [savedResults, setSavedResults] = useState<SimulationResult[]>([]);
  const [showCommands, setShowCommands] = useState(false);
  const [currentCaseDescription, setCurrentCaseDescription] = useState<string | null>(null);
  const [learnModeView, setLearnModeView] = useState<'initial' | 'details' | 'historyTaking' | 'curriculum' | 'chat' | 'module-options' | 'suggestions'>('initial');
  const [learnPath, setLearnPath] = useState<string[]>([]);
  
  // Voice States
  const [isLiveActive, setIsLiveActive] = useState(false);
  const audioContextsRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const liveSessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Transcription Accumulators
  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentMessages = mode === AppMode.LEARN ? doctorMessages : patientMessages;
  const storageKey = studentName && academicYear && regNumber ? `${STORAGE_PREFIX}${studentName.toLowerCase().replace(/\s/g, '_')}_${academicYear.toLowerCase().replace(/\s/g, '_')}_${regNumber.toLowerCase().replace(/\s/g, '_')}` : null;

  // Persistence logic
  useEffect(() => {
    if (storageKey) {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed: SavedData = JSON.parse(saved);
          const reviveDate = (msgs: Message[]) => msgs.map(m => ({ ...m, timestamp: new Date(m.timestamp) }));
          setDoctorMessages(reviveDate(parsed.doctorMessages));
          setPatientMessages(reviveDate(parsed.patientMessages));
        } catch (e) {
          console.error("Failed to parse history", e);
        }
      } else {
        setDoctorMessages([{ id: '1', role: 'model', content: INITIAL_GREETINGS[AppMode.LEARN], timestamp: new Date() }]);
        setPatientMessages([{ id: '1', role: 'model', content: INITIAL_GREETINGS[AppMode.PATIENT], timestamp: new Date() }]);
      }
    }
    if (regNumber) {
      const savedResults = localStorage.getItem(`huma_results_${regNumber}`);
      if (savedResults) {
        setSavedResults(JSON.parse(savedResults));
      }
    }
  }, [storageKey, regNumber]);

  useEffect(() => {
    if (storageKey && (doctorMessages.length > 0 || patientMessages.length > 0)) {
      const data: SavedData = { doctorMessages, patientMessages };
      localStorage.setItem(storageKey, JSON.stringify(data));
    }
  }, [doctorMessages, patientMessages, storageKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages, isLoading]);

  const addMessage = (role: 'user' | 'model', content: string) => {
    const msg: Message = { id: Date.now().toString(), role, content, timestamp: new Date() };
    if (mode === AppMode.LEARN) setDoctorMessages(p => [...p, msg]);
    else setPatientMessages(p => [...p, msg]);
  };

  const addSystemMessage = (text: string) => {
    const sysMsg: Message = { id: Date.now().toString(), role: 'model', content: text, timestamp: new Date(), isSystem: true };
    if (mode === AppMode.LEARN) setDoctorMessages(p => [...p, sysMsg]);
    else setPatientMessages(p => [...p, sysMsg]);
  };

  const handleSetupComplete = (name: string, year: string, reg: string) => {
    setStudentName(name);
    setAcademicYear(year);
    setRegNumber(reg);
  };

  const toggleLiveVoice = async () => {
    if (isLiveActive) {
      stopLiveVoice();
      return;
    }
    await startLiveVoice();
  };

  const startLiveVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextsRef.current = { input: inputCtx, output: outputCtx };
      nextStartTimeRef.current = 0;
      currentInputTranscription.current = '';
      currentOutputTranscription.current = '';

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      let sessionPromise: Promise<any>;

      const connectWithRetry = async (retries = 3, delay = 1000): Promise<any> => {
        try {
          return await ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: `${SYSTEM_PROMPTS[mode]} You are a ${academicYear} medical student. You are in a Live Voice session. You speak English and Urdu. SCRIPT RULE: If you provide text transcriptions in Urdu, ALWAYS use Urdu script or Roman Urdu, NEVER Hindi script. Keep spoken responses clear and relatively brief. Speak in a natural, conversational, and human-like tone. Avoid robotic or overly formal phrasing.`, 
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) int16[i] = inputData[i] * 32768;
              const pcmBlob = { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
              sessionPromise.then(s => s.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
            setIsLiveActive(true);
            addSystemMessage("Bilingual Voice Session Active. You can speak English or Urdu.");
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              const ctx = audioContextsRef.current?.output;
              if (ctx) {
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
                source.onended = () => sourcesRef.current.delete(source);
              }
            }

            if (msg.serverContent?.inputTranscription) {
              currentInputTranscription.current += msg.serverContent.inputTranscription.text;
            }
            if (msg.serverContent?.outputTranscription) {
              currentOutputTranscription.current += msg.serverContent.outputTranscription.text;
            }

            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }

            if (msg.serverContent?.turnComplete) {
              if (currentInputTranscription.current.trim()) {
                addMessage('user', currentInputTranscription.current.trim());
              }
              if (currentOutputTranscription.current.trim()) {
                addMessage('model', currentOutputTranscription.current.trim());
              }
              currentInputTranscription.current = '';
              currentOutputTranscription.current = '';
            }
          },
          onerror: () => stopLiveVoice(),
          onclose: () => stopLiveVoice()
        }
      });
    } catch (error: any) {
      const isRateLimit = error?.status === 429 || (error?.message && error.message.includes('429'));
      if (retries > 0 && isRateLimit) {
        console.warn(`Rate limit exceeded, retrying connection in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return connectWithRetry(retries - 1, delay * 2);
      }
      throw error;
    }
  };

  sessionPromise = connectWithRetry();
  liveSessionRef.current = await sessionPromise;
    } catch (e) {
      console.error("Live session failed", e);
      addSystemMessage("Microphone access denied or session failed.");
    }
  };

  const stopLiveVoice = () => {
    setIsLiveActive(false);
    if (liveSessionRef.current) {
      liveSessionRef.current.close();
      liveSessionRef.current = null;
    }
    if (audioContextsRef.current) {
      audioContextsRef.current.input.close();
      audioContextsRef.current.output.close();
      audioContextsRef.current = null;
    }
    sourcesRef.current.forEach(s => s.stop());
    sourcesRef.current.clear();
    addSystemMessage("Voice Session Closed.");
  };

  const executeSendMessage = async (text: string) => {
    const lowerInput = text.trim().toLowerCase();
    
    if (lowerInput === '/evaluate') {
      await handleEvaluate();
      return;
    }
    if (lowerInput === '/reset') {
      handleReset(true);
      return;
    }
    if (lowerInput === '/case') {
      handleCase();
      return;
    }

    let messageToSend = text;
    if (lowerInput === '/guide' || lowerInput === '/assist') {
      messageToSend = "PAUSE SIMULATION: Huma, step out of character and become my Physician Mentor. Explain the current patient situation, provide a detailed clinical hint, and advise on my next steps.";
    } else if (lowerInput === '/resume') {
      messageToSend = "RESUME SIMULATION: Stop the mentor guidance. Return to your patient persona exactly where we were. I will continue my consultation now.";
    }

    addMessage('user', text);
    setIsLoading(true);
    setShowCommands(false);
    
    if (mode === AppMode.LEARN && learnModeView !== 'chat') {
      setLearnModeView('chat');
    }

    try {
      const responseText = await geminiService.sendMessage(mode, messageToSend);
      addMessage('model', responseText);
    } catch (error) {
      addSystemMessage("Connection error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim() || isLoading || isLiveActive) return;
    executeSendMessage(inputValue);
    setInputValue('');
  };

  const handleReset = (force = false) => {
    if (force || confirm("Permanently clear history for this profile?")) {
      geminiService.resetSession(mode);
      const initial: Message = { id: Date.now().toString(), role: 'model', content: INITIAL_GREETINGS[mode], timestamp: new Date() };
      if (mode === AppMode.LEARN) setDoctorMessages([initial]);
      else setPatientMessages([initial]);
      setCurrentCaseDescription(null);
      setLearnModeView('initial'); // Reset learn mode view on reset
      setLearnPath([]);
    }
  };

  const handleCase = async () => {
    setMode(AppMode.PATIENT);
    setPatientMessages([]); // Clear previous messages immediately
    geminiService.resetSession(AppMode.PATIENT);
    setIsLoading(true);
    try {
      const resp = await geminiService.sendMessage(AppMode.PATIENT, "Huma, please present a new challenging patient case for me to diagnose.");
      setPatientMessages([{ id: Date.now().toString(), role: 'model', content: resp, timestamp: new Date() }]);
      setCurrentCaseDescription("Patient Case: Undiagnosed Abdominal Pain"); // Placeholder for now
    } catch (e) {
      addSystemMessage("Case generation failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartSimulationFromLearn = async (context: string) => {
    setMode(AppMode.PATIENT);
    setPatientMessages([]); // Clear previous messages immediately
    geminiService.resetSession(AppMode.PATIENT);
    setIsLoading(true);
    try {
      const prompt = `Huma, please present a new patient case for me to diagnose. The case should be specifically related to: ${context}. Stay in character as the patient. Start the conversation as the patient.`;
      const resp = await geminiService.sendMessage(AppMode.PATIENT, prompt);
      setPatientMessages([{ id: Date.now().toString(), role: 'model', content: resp, timestamp: new Date() }]);
      setCurrentCaseDescription(`Patient Case: ${context}`);
    } catch (e) {
      addSystemMessage("Case generation failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeak = async (text: string) => {
    const voiceName = 'Kore';
    try {
      const base64Audio = await geminiService.textToSpeech(text, voiceName);
      if (base64Audio) {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      }
      
      if (!isLiveActive) {
        await startLiveVoice();
      }
    } catch (e) {
      console.error("Speak failed", e);
    }
  };

  const handleEvaluate = async () => {
    if (currentMessages.length < 3) {
      addSystemMessage("I need more conversation context to evaluate your performance accurately.");
      return;
    }
    setIsLoading(true);
    try {
      const report = await geminiService.evaluate(currentMessages);
      setEvaluationReport(report);
      
      if (studentName && regNumber && academicYear) {
        const newResult: SimulationResult = {
          id: Date.now().toString(),
          studentName,
          regNumber,
          academicYear,
          date: new Date().toISOString(),
          report
        };
        const updatedResults = [...savedResults, newResult];
        setSavedResults(updatedResults);
        localStorage.setItem(`huma_results_${regNumber}`, JSON.stringify(updatedResults));
      }
    } catch (e) {
      addSystemMessage("Evaluation system is currently unavailable.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!studentName) return <SetupView onComplete={handleSetupComplete} />;

  return (
    <div className="flex flex-col h-screen bg-white">
      <Header 
        mode={mode} 
        studentName={studentName || ''}
        academicYear={academicYear || ''}
        onToggleMode={setMode} 
        onReset={() => handleReset()} 
        onEvaluate={handleEvaluate}
        onShowResults={() => setShowResultsModal(true)}
        onLogout={() => { if(confirm("Log out and change profile?")) { setStudentName(null); setAcademicYear(null); setRegNumber(null); setCurrentCaseDescription(null); setLearnModeView('initial'); setLearnPath([]); } }}
      />

      <main className="flex-1 overflow-y-auto bg-slate-50/20 scroll-smooth">
          {mode === AppMode.LEARN ? (
            <div className="max-w-4xl mx-auto p-4 md:p-8">
              {learnModeView === 'initial' && (
                <div className="flex flex-col items-center justify-center space-y-6 my-10">
                  <div className="text-center space-y-2">
                    <h2 className="text-2xl font-bold text-slate-900">Welcome, {studentName}</h2>
                    <p className="text-slate-500 font-medium tracking-tight">How would you like to assist your learning today?</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                    {academicYear === 'Year 3' ? (
                      <>
                        <button
                          onClick={() => {
                            setLearnModeView('curriculum');
                            setLearnPath(['Theory']);
                          }}
                          className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-indigo-400 hover:shadow-md transition-all group"
                        >
                          <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mr-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <i className="fas fa-book-open text-xl"></i>
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900">Theory</div>
                            <div className="text-xs text-slate-500">M1 - M6 Modules</div>
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setLearnModeView('curriculum');
                            setLearnPath(['Clinical']);
                          }}
                          className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-emerald-400 hover:shadow-md transition-all group"
                        >
                          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 mr-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            <i className="fas fa-user-md text-xl"></i>
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900">Clinical</div>
                            <div className="text-xs text-slate-500">Medicine, Surgery & Allied</div>
                          </div>
                        </button>
                      </>
                    ) : academicYear === 'Year 4' ? (
                      <>
                        <button
                          onClick={() => {
                            setLearnModeView('curriculum');
                            setLearnPath(['ENT']);
                          }}
                          className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-indigo-400 hover:shadow-md transition-all group"
                        >
                          <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mr-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <i className="fas fa-ear-listen text-xl"></i>
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900">ENT</div>
                            <div className="text-xs text-slate-500">4 Modules</div>
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setLearnModeView('curriculum');
                            setLearnPath(['Eye']);
                          }}
                          className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-blue-400 hover:shadow-md transition-all group"
                        >
                          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 mr-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            <i className="fas fa-eye text-xl"></i>
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900">Eye</div>
                            <div className="text-xs text-slate-500">4 Modules</div>
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setLearnModeView('curriculum');
                            setLearnPath(['Medicine Allied']);
                          }}
                          className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-emerald-400 hover:shadow-md transition-all group"
                        >
                          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 mr-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            <i className="fas fa-stethoscope text-xl"></i>
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900">Medicine Allied</div>
                            <div className="text-xs text-slate-500">4 Modules</div>
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setLearnModeView('curriculum');
                            setLearnPath(['Surgery Allied']);
                          }}
                          className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-rose-400 hover:shadow-md transition-all group"
                        >
                          <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 mr-4 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                            <i className="fas fa-scalpel text-xl"></i>
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900">Surgery Allied</div>
                            <div className="text-xs text-slate-500">4 Modules</div>
                          </div>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setLearnModeView('details')}
                        className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-indigo-400 hover:shadow-md transition-all group col-span-1 md:col-span-2"
                      >
                        <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mr-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                          <i className="fas fa-book-open text-xl"></i>
                        </div>
                        <div className="text-left">
                          <div className="font-bold text-slate-900">Details</div>
                          <div className="text-xs text-slate-500">Read about medical cases</div>
                        </div>
                      </button>
                    )}

                    <button
                      onClick={() => setLearnModeView('historyTaking')}
                      className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-amber-400 hover:shadow-md transition-all group"
                    >
                      <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 mr-4 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                        <i className="fas fa-clipboard-list text-xl"></i>
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-slate-900">History Taking</div>
                        <div className="text-xs text-slate-500">Master the art of consultation</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        const input = document.querySelector('input');
                        if (input) input.focus();
                        addSystemMessage("How can I help you with your studies today?");
                      }}
                      className="flex items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-slate-400 hover:shadow-md transition-all group"
                    >
                      <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600 mr-4 group-hover:bg-slate-600 group-hover:text-white transition-colors">
                        <i className="fas fa-comments text-xl"></i>
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-slate-900">Ask</div>
                        <div className="text-xs text-slate-500">Chat with Huma</div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {learnModeView !== 'initial' && (
                <div className="flex items-center flex-wrap gap-2 mb-6 bg-slate-50/50 p-3 rounded-2xl border border-slate-100 overflow-x-auto no-scrollbar">
                  <button 
                    onClick={() => {
                      setLearnModeView('initial');
                      setLearnPath([]);
                    }} 
                    className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"
                    title="Learn Home"
                  >
                    <i className="fas fa-home text-xs"></i>
                  </button>
                  
                  {learnPath.length > 0 && <i className="fas fa-chevron-right text-[10px] text-slate-300 mx-1"></i>}
                  
                  {learnPath.map((p, i) => (
                    <React.Fragment key={`${p}-${i}`}>
                      <button 
                        onClick={() => {
                          setLearnPath(learnPath.slice(0, i + 1));
                          setLearnModeView('curriculum');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                          i === learnPath.length - 1 && learnModeView === 'curriculum'
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 shadow-sm'
                        }`}
                      >
                        {p}
                      </button>
                      {i < learnPath.length - 1 && (
                        <i className="fas fa-chevron-right text-[10px] text-slate-300 mx-1"></i>
                      )}
                    </React.Fragment>
                  ))}

                  {learnModeView !== 'curriculum' && learnModeView !== 'historyTaking' && (
                    <>
                      <i className="fas fa-chevron-right text-[10px] text-slate-300 mx-1"></i>
                      <span className="px-3 py-1.5 rounded-lg text-xs font-black bg-indigo-100 text-indigo-700 uppercase tracking-widest whitespace-nowrap">
                        {learnModeView === 'module-options' ? 'Options' : learnModeView}
                      </span>
                    </>
                  )}
                </div>
              )}

              {learnModeView === 'curriculum' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                    <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center">
                      <i className="fas fa-graduation-cap mr-3 text-indigo-600"></i>
                      {learnPath[learnPath.length - 1] || 'Curriculum'}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(() => {
                        const yearData = (CURRICULUM_HIERARCHY as any)[academicYear || ''];
                        if (!yearData) return <p>No curriculum data for this year.</p>;

                        let currentLevel = yearData;
                        for (const step of learnPath) {
                          currentLevel = currentLevel[step];
                        }

                        if (!currentLevel) return <p>Path not found.</p>;

                        if (Array.isArray(currentLevel)) {
                          return currentLevel.map((item: string) => (
                            <div key={item} className="flex flex-col space-y-2">
                              <button
                                onClick={() => {
                                  addSystemMessage(`Opening options for ${item}...`);
                                  setLearnPath([...learnPath, item]);
                                  setLearnModeView('module-options');
                                }}
                                className="p-4 text-left bg-slate-50 border border-slate-100 rounded-2xl hover:border-indigo-400 hover:bg-white transition-all font-medium text-slate-700 flex-1"
                              >
                                {item}
                              </button>
                              <button
                                onClick={() => handleStartSimulationFromLearn([...learnPath, item].join(' > '))}
                                className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest border border-indigo-100 flex items-center justify-center"
                              >
                                <i className="fas fa-play mr-2"></i> Simulate Case
                              </button>
                            </div>
                          ));
                        } else if (typeof currentLevel === 'object') {
                          return Object.keys(currentLevel).map((key) => (
                            <button
                              key={key}
                              onClick={() => setLearnPath([...learnPath, key])}
                              className="p-4 text-left bg-slate-50 border border-slate-100 rounded-2xl hover:border-indigo-400 hover:bg-white transition-all flex items-center group"
                            >
                              <span className="font-medium text-slate-700 group-hover:text-indigo-600">{key}</span>
                              <i className="fas fa-chevron-right ml-auto text-slate-300 group-hover:text-indigo-400 transition-colors"></i>
                            </button>
                          ));
                        }
                        return <p>End of curriculum path.</p>;
                      })()}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (learnPath.length > 1) {
                        setLearnPath(learnPath.slice(0, -1));
                      } else {
                        setLearnModeView('initial');
                        setLearnPath([]);
                      }
                    }}
                    className="px-6 py-2 bg-slate-100 text-slate-600 rounded-full hover:bg-slate-200 transition-colors font-bold text-xs uppercase tracking-widest"
                  >
                    <i className="fas fa-arrow-left mr-2"></i> Back
                  </button>
                </div>
              )}

              {learnModeView === 'module-options' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm text-center">
                    <h2 className="text-2xl font-black text-slate-900 mb-8">
                      {learnPath[learnPath.length - 1]}
                    </h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <button
                        onClick={() => setLearnModeView('details')}
                        className="flex flex-col items-center p-6 bg-indigo-50 border border-indigo-100 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all group"
                      >
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-600 mb-4 group-hover:bg-indigo-500 group-hover:text-white transition-colors shadow-sm">
                          <i className="fas fa-info-circle text-xl"></i>
                        </div>
                        <span className="font-bold uppercase tracking-widest text-xs">Details</span>
                      </button>

                      <button
                        onClick={() => setLearnModeView('suggestions')}
                        className="flex flex-col items-center p-6 bg-teal-50 border border-teal-100 rounded-2xl hover:bg-teal-600 hover:text-white transition-all group"
                      >
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-teal-600 mb-4 group-hover:bg-teal-500 group-hover:text-white transition-colors shadow-sm">
                          <i className="fas fa-lightbulb text-xl"></i>
                        </div>
                        <span className="font-bold uppercase tracking-widest text-xs">Suggestions</span>
                      </button>

                      <button
                        onClick={() => setLearnModeView('chat')}
                        className="flex flex-col items-center p-6 bg-amber-50 border border-amber-100 rounded-2xl hover:bg-amber-600 hover:text-white transition-all group"
                      >
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-amber-600 mb-4 group-hover:bg-amber-500 group-hover:text-white transition-colors shadow-sm">
                          <i className="fas fa-comments text-xl"></i>
                        </div>
                        <span className="font-bold uppercase tracking-widest text-xs">Ask</span>
                      </button>

                      <button
                        onClick={() => handleStartSimulationFromLearn(learnPath.join(' > '))}
                        className="flex flex-col items-center p-6 bg-rose-50 border border-rose-100 rounded-2xl hover:bg-rose-600 hover:text-white transition-all group"
                      >
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-rose-600 mb-4 group-hover:bg-rose-500 group-hover:text-white transition-colors shadow-sm">
                          <i className="fas fa-play text-xl"></i>
                        </div>
                        <span className="font-bold uppercase tracking-widest text-xs">Simulate</span>
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setLearnPath(learnPath.slice(0, -1));
                      setLearnModeView('curriculum');
                    }}
                    className="px-6 py-2 bg-slate-100 text-slate-600 rounded-full hover:bg-slate-200 transition-colors font-bold text-xs uppercase tracking-widest"
                  >
                    <i className="fas fa-arrow-left mr-2"></i> Back to Curriculum
                  </button>
                </div>
              )}

              {learnModeView === 'suggestions' && (
                <div className="prose prose-sm max-w-none text-slate-700 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                  <ReactMarkdown>
                    {(() => {
                      const currentKey = learnPath[learnPath.length - 1];
                      return (CURRICULUM_DETAILS as any)[`${currentKey}_SUGGESTIONS`] || `# Best in Practice: ${currentKey}\n\n- Follow standard clinical protocols.\n- Ensure patient-centered communication.\n- Prioritize evidence-based interventions.\n- Document all findings accurately.`;
                    })()}
                  </ReactMarkdown>
                  <div className="mt-10 pt-6 border-t border-slate-100">
                    <button
                      onClick={() => setLearnModeView('module-options')}
                      className="px-6 py-2 bg-slate-100 text-slate-600 rounded-full hover:bg-slate-200 transition-colors font-bold text-xs uppercase tracking-widest"
                    >
                      <i className="fas fa-arrow-left mr-2"></i> Back
                    </button>
                  </div>
                </div>
              )}

              {learnModeView === 'details' && (
                <div className="prose prose-sm max-w-none text-slate-700 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                  <ReactMarkdown>
                    {(() => {
                      const currentKey = learnPath[learnPath.length - 1];
                      const parentKey = learnPath[learnPath.length - 2];
                      return CURRICULUM_DETAILS[currentKey] || CURRICULUM_DETAILS[parentKey] || LEARN_ARTICLE_CONTENT;
                    })()}
                  </ReactMarkdown>
                  <div className="mt-10 pt-6 border-t border-slate-100 flex flex-wrap gap-4 justify-between items-center">
                    <button
                      onClick={() => setLearnModeView('module-options')}
                      className="px-6 py-2 bg-slate-100 text-slate-600 rounded-full hover:bg-slate-200 transition-colors font-bold text-xs uppercase tracking-widest"
                    >
                      <i className="fas fa-arrow-left mr-2"></i> Back
                    </button>

                    <button
                      onClick={() => handleStartSimulationFromLearn(learnPath.join(' > '))}
                      className="px-6 py-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors font-bold text-xs uppercase tracking-widest shadow-md flex items-center"
                    >
                      <i className="fas fa-play mr-2"></i> Simulate This Case
                    </button>
                  </div>
                </div>
              )}

              {learnModeView === 'historyTaking' && (
                <div className="prose prose-sm max-w-none text-slate-700 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                  <ReactMarkdown>{HISTORY_TAKING_CONTENT}</ReactMarkdown>
                  <div className="mt-10 pt-6 border-t border-slate-100">
                    <button
                      onClick={() => setLearnModeView('initial')}
                      className="px-6 py-2 bg-slate-100 text-slate-600 rounded-full hover:bg-slate-200 transition-colors font-bold text-xs uppercase tracking-widest"
                    >
                      <i className="fas fa-arrow-left mr-2"></i> Back
                    </button>
                  </div>
                </div>
              )}

              {learnModeView === 'chat' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center">
                      <i className="fas fa-comments mr-2 text-indigo-600"></i>
                      Chat with Huma
                    </h3>
                    <button
                      onClick={() => setLearnModeView('module-options')}
                      className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors"
                    >
                      Back to Options
                    </button>
                  </div>
                  
                  {doctorMessages.map((msg) => (
                    <div key={msg.id}>
                      {msg.isSystem ? (
                        <div className="flex justify-center my-6">
                          <div className="bg-amber-50 text-amber-800 px-5 py-2.5 rounded-2xl text-[11px] font-bold border border-amber-100 flex items-center shadow-sm uppercase tracking-widest">
                            <i className="fas fa-microchip mr-2 opacity-50"></i> {msg.content}
                          </div>
                        </div>
                      ) : (
                        <MessageItem message={msg} mode={mode} onSpeak={handleSpeak} />
                      )}
                    </div>
                  ))}
                  
                  {isLoading && (
                    <div className="flex justify-start mb-10">
                      <div className="flex items-center space-x-3 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex space-x-1">
                          <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                          <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                          <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Huma is thinking</span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-4xl mx-auto p-4 md:p-8">
              {mode === AppMode.PATIENT && currentCaseDescription && (
                <div className="flex justify-center my-6">
                  <div className="bg-indigo-50 text-indigo-800 px-5 py-2.5 rounded-2xl text-[11px] font-bold border border-indigo-100 flex items-center shadow-sm uppercase tracking-widest">
                    <i className="fas fa-notes-medical mr-2 opacity-50"></i> {currentCaseDescription}
                  </div>
                </div>
              )}
              {currentMessages.map((msg) => (
                <div key={msg.id}>
                  {msg.isSystem ? (
                    <div className="flex justify-center my-6">
                      <div className="bg-amber-50 text-amber-800 px-5 py-2.5 rounded-2xl text-[11px] font-bold border border-amber-100 flex items-center shadow-sm uppercase tracking-widest">
                        <i className="fas fa-microchip mr-2 opacity-50"></i> {msg.content}
                      </div>
                    </div>
                  ) : (
                    <MessageItem message={msg} mode={mode} onSpeak={handleSpeak} />
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start mb-10">
                  <div className="flex items-center space-x-3 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex space-x-1">
                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Huma is thinking</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
      </main>

      <footer className="bg-white border-t border-slate-100 p-4 relative">
        <div className="max-w-4xl mx-auto relative flex flex-col items-center">
          {showCommands && (
            <div className="absolute bottom-full left-0 mb-4 w-full md:w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-20">
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Huma Commands</span>
              </div>
              {COMMANDS_LIST.map((c) => (
                <button 
                  key={c.cmd} 
                  onClick={() => { setInputValue(c.cmd); setShowCommands(false); }} 
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 flex items-center group transition-colors"
                >
                  <span className="font-mono text-indigo-600 font-bold">{c.cmd}</span>
                  <span className="ml-auto text-xs text-slate-400 font-medium">{c.desc}</span>
                </button>
              ))}
            </div>
          )}

          <div className="w-full flex items-center space-x-3">
            <form onSubmit={handleSendMessage} className="relative flex-1 group">
              <input
                type="text"
                value={inputValue}
                onFocus={() => { if(inputValue === '/') setShowCommands(true); }}
                onChange={(e) => { setInputValue(e.target.value); setShowCommands(e.target.value === '/'); }}
                placeholder={isLiveActive ? "Voice session active..." : "Ask Huma... (type / for commands)"}
                className="w-full pl-6 pr-12 py-4 bg-slate-50 border border-slate-100 focus:border-indigo-400 rounded-3xl transition-all outline-none text-slate-800 text-sm shadow-sm font-medium"
                disabled={isLiveActive}
              />
              <button 
                type="submit" 
                disabled={!inputValue.trim() || isLoading || isLiveActive} 
                className="absolute right-2 top-1/2 -translate-y-1/2 p-3 text-indigo-600 disabled:text-slate-200 transition-colors"
              >
                <i className="fas fa-arrow-up"></i>
              </button>
            </form>

            <button
              onClick={toggleLiveVoice}
              className={`p-4 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center ${
                isLiveActive 
                  ? 'bg-rose-500 text-white animate-pulse' 
                  : 'bg-slate-900 text-white hover:bg-black'
              }`}
              title={isLiveActive ? "End Voice Session" : "Start Voice Conversation"}
            >
              <i className={`fas ${isLiveActive ? 'fa-microphone-slash' : 'fa-microphone'} text-xl`}></i>
            </button>
          </div>
          
          <div className="flex items-center justify-center space-x-8 mt-4 px-2">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center">
              <i className="fas fa-language text-indigo-500 mr-2"></i> English & Urdu
            </span>
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center">
              <i className="fas fa-wave-square text-teal-500 mr-2"></i> Live Mentorship
            </span>
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center">
              <i className="fas fa-shield-halved text-amber-500 mr-2"></i> Educational Only
            </span>
          </div>
        </div>
      </footer>

      <EvaluationModal 
        report={evaluationReport} 
        onClose={() => setEvaluationReport(null)} 
        studentName={studentName}
        regNumber={regNumber}
      />
      {showResultsModal && (
        <ResultsModal 
          results={savedResults} 
          onClose={() => setShowResultsModal(false)} 
        />
      )}
    </div>
  );
};

export default App;
