import React, { useState, useRef, useEffect } from 'react';
import { useGameState } from '../hooks/useGameState';
import { chatWithEcho, validateHypothesis } from '../lib/gemini';
import { signIn, auth } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Dialog } from './ui/dialog';
import { Search, UserCircle, FileText, Send, Terminal, AlertTriangle, LogIn, LogOut, Loader2, BrainCircuit, KeySquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

export default function InvestigationDashboard() {
  const { 
    gameState, 
    addMessage, 
    discoverEvidence, 
    updateSuspectStatus, 
    addHypothesis,
    updateHypothesis,
    submitCode,
    user, 
    loading, 
    setGameState 
  } = useGameState();

  const [activeTab, setActiveTab] = useState<'status' | 'rational' | 'terminal'>('status');
  const [rationalInput, setRationalInput] = useState('');
  const [terminalInput, setTerminalInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [input, setInput] = useState('');

  const handleRationalSubmit = async () => {
    if (!rationalInput.trim() || isValidating) return;
    setIsValidating(true);
    const hypothesis = addHypothesis(rationalInput);
    setRationalInput('');
    
    try {
      const validation = await validateHypothesis(hypothesis.content, gameState);
      updateHypothesis(hypothesis.id, {
        validated: validation.validated,
        score: validation.score,
        feedback: validation.feedback
      });
      
      if (validation.unlockCode) {
        toast.info(`CÓDIGO INTERCEPTADO: ${validation.unlockCode}`, { duration: 6000 });
      }
    } catch (error) {
      console.error(error);
      toast.error("Falha na análise neural.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleTerminalSubmit = () => {
    if (!terminalInput.trim()) return;
    const result = submitCode(terminalInput);
    if (result.success) {
      toast.success(result.message);
      setTerminalInput('');
    } else {
      toast.error(result.message);
    }
  };
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [selectedSuspect, setSelectedSuspect] = useState<string | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [gameState.history, isTyping]);

  const handleSend = async (overrideMsg?: string) => {
    const msgToSend = overrideMsg || input;
    if (!msgToSend.trim() || isTyping) return;
    
    setInput('');
    addMessage('user', msgToSend);
    setIsTyping(true);

    try {
      const currentHistory = [...gameState.history, { role: 'user', content: msgToSend, timestamp: new Date().toISOString() }];
      const tempState = { ...gameState, history: currentHistory as any };
      
      let responseContent = await chatWithEcho(msgToSend, tempState);
      
      const discoveryMatches = responseContent.matchAll(/\[DISCOVER:([^\]]+)\]/g);
      for (const match of discoveryMatches) {
        discoverEvidence(match[1]);
      }

      const statusMatches = responseContent.matchAll(/\[SUSPECT_STATUS:([^:]+):([^\]]+)\]/g);
      for (const match of statusMatches) {
        updateSuspectStatus(match[1], match[2] as any);
      }

      const tensionMatch = responseContent.match(/\[TENSION:(\d+)\]/);
      if (tensionMatch) {
         setGameState(prev => ({
           ...prev,
           caseStatus: { ...prev.caseStatus, tension: Math.min(100, prev.caseStatus.tension + parseInt(tensionMatch[1])) }
         }));
      }

      if (responseContent.includes('[NEXT_CHAPTER]')) {
        setGameState(prev => ({
          ...prev,
          caseStatus: { ...prev.caseStatus, chapter: Math.min(3, prev.caseStatus.chapter + 1) }
        }));
      }

      const cleanResponse = responseContent.replace(/\[[^\]]+\]/g, '').trim();
      addMessage('assistant', cleanResponse);
    } catch (error) {
      console.error(error);
      toast.error("Erro de transmissão. Verifique sua conexão.");
      addMessage('assistant', "Interferência de sinal... Repita a última transmissão, Detetive.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleLogin = async () => {
    const u = await signIn();
    if (u) toast.success(`Bem-vindo de volta, Investigador ${u.displayName?.split(' ')[0]}`);
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'unknown': 'desconhecido',
      'suspected': 'sob suspeita',
      'interrogated': 'interrogado',
      'cleared': 'inocentado'
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'object': 'objeto',
      'document': 'documento',
      'forensic': 'perícia',
      'digital': 'digital'
    };
    return labels[type] || type;
  };

  return (
    <div className="h-screen w-full bg-[#050608] text-gray-400 font-sans overflow-hidden flex flex-col border-8 border-[#0d1117] relative selection:bg-red-900 select-none">
      {/* TOP HUD BAR */}
      <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-black/40 backdrop-blur-sm z-20">
        <div className="flex items-center gap-4">
          <div className="w-3 h-3 bg-red-600 animate-pulse rounded-full shadow-[0_0_8px_rgba(220,38,38,0.8)]"></div>
          <span className="text-[10px] font-mono tracking-widest text-white/50 uppercase">Ref. do Caso: 992-MF/CP_{gameState.caseStatus.chapter}</span>
        </div>
        <h1 className="text-2xl font-black italic tracking-tighter text-white">MYSTIC FALLS <span className="text-red-600 tracking-normal">HUD_CRIME</span></h1>
        <div className="flex items-center gap-8 text-[11px] font-mono">
          <div className="flex flex-col items-end">
            <span className="text-white/40 uppercase text-[9px]">ID_Terminal</span>
            <span className="text-cyan-400 font-bold">{user ? user.displayName?.split(' ')[0].toUpperCase() : 'USER_ANON'}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-white/40 uppercase text-[9px]">Hora_Caso</span>
            <span className="text-white">{new Date().toLocaleTimeString('pt-BR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/:/g, 'h').substring(0, 5)}</span>
          </div>
        </div>
      </header>

      {/* MAIN INTERFACE */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* LEFT PANEL: EVIDENCE & SUSPECTS */}
        <section className="w-[320px] border-r border-white/10 flex flex-col bg-[#080a0d] z-10">
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-red-600">Pessoas de Interesse</h2>
              {user ? (
                <Button variant="ghost" size="icon" className="h-4 w-4 text-white/20 hover:text-white" onClick={() => auth.signOut()}>
                  <LogOut className="w-3 h-3" />
                </Button>
              ) : (
                <Button variant="ghost" size="icon" className="h-4 w-4 text-white/20 hover:text-white" onClick={handleLogin}>
                  <LogIn className="w-3 h-3" />
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {gameState.suspects.slice(0, 4).map(suspect => (
                <div 
                  key={suspect.id}
                  onClick={() => setSelectedSuspect(suspect.id)}
                  className="aspect-square bg-gray-900 border border-white/10 p-1 grayscale hover:grayscale-0 transition-all cursor-pointer group relative overflow-hidden"
                >
                  <img src={suspect.portraitUrl} className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-0 border border-white/5 bg-gradient-to-tr from-black/80 to-transparent flex flex-col justify-end p-2">
                    <span className="text-[9px] font-bold text-white group-hover:text-red-500 uppercase truncate">{suspect.name}</span>
                    <span className="text-[8px] opacity-50 uppercase">{getStatusLabel(suspect.status)}</span>
                  </div>
                </div>
              ))}
              {gameState.suspects.length < 4 && (
                <div className="aspect-square border border-dashed border-white/20 flex items-center justify-center">
                  <span className="text-[10px] text-white/20 uppercase">Espaço Aberto</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-4 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">Evidências Coletadas</h2>
              <Badge variant="outline" className="text-[8px] h-4 border-white/10 text-white/30">{gameState.evidence.filter(e => e.discovered).length}</Badge>
            </div>
            <ScrollArea className="flex-1 px-4 pb-4">
              <div className="space-y-2">
                {gameState.evidence.map((item, idx) => {
                  if (item.discovered) {
                    return (
                      <div 
                        key={item.id}
                        onClick={() => setSelectedEvidence(item.id)}
                        className={`p-2 bg-white/5 border-l-2 flex flex-col gap-1 cursor-pointer transition-colors hover:bg-white/10 ${
                          item.type === 'forensic' ? 'border-red-600' : 'border-cyan-500'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-white uppercase">{String(idx + 1).padStart(2, '0')}. {item.title}</span>
                        <p className="text-[9px] leading-tight text-white/60 line-clamp-2">{item.description}</p>
                      </div>
                    );
                  }
                  
                  if (item.requiredCode && !gameState.discoveredCodes.includes(item.requiredCode)) {
                    return (
                      <div 
                        key={item.id}
                        className="p-2 border border-dashed border-white/10 bg-black/40 flex items-center gap-3 opacity-40 group"
                      >
                        <div className="w-8 h-8 flex items-center justify-center bg-white/5">
                           <KeySquare className="w-3 h-3 text-white/40" />
                        </div>
                        <div className="flex-1">
                           <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">Arquivo_Bloqueado</span>
                           <div className="h-1 w-full bg-white/5 mt-1"></div>
                        </div>
                      </div>
                    );
                  }

                  return null;
                })}
                {gameState.evidence.filter(e => e.discovered).length === 0 && (
                  <div className="py-8 text-center border border-dashed border-white/5 opacity-20">
                    <span className="text-[10px] uppercase font-mono italic">Nenhuma evidência descoberta</span>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </section>

        {/* CENTER PANEL: INTERACTIVE HUD */}
        <section className="flex-1 flex flex-col relative bg-black">
          <div className="absolute inset-0 z-0 opacity-10 bg-[radial-gradient(circle_at_center,_#1a1f2b_0%,_transparent_70%)]"></div>
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] pointer-events-none" />
          
          {/* TAB NAVIGATION */}
          <div className="h-10 border-b border-white/10 flex px-6 items-center gap-1 bg-black/40 relative z-20">
            <button 
              onClick={() => setActiveTab('status')}
              className={`px-4 h-full text-[9px] uppercase font-black flex items-center gap-2 border-b-2 transition-all ${activeTab === 'status' ? 'border-red-600 text-white bg-white/5' : 'border-transparent text-white/40 hover:text-white'}`}
            >
              <Terminal className="w-3 h-3" />
              Status_Caso
            </button>
            <button 
              onClick={() => setActiveTab('rational')}
              className={`px-4 h-full text-[9px] uppercase font-black flex items-center gap-2 border-b-2 transition-all ${activeTab === 'rational' ? 'border-red-600 text-white bg-white/5' : 'border-transparent text-white/40 hover:text-white'}`}
            >
              <BrainCircuit className="w-3 h-3" />
              Racional_Investigativo
            </button>
            <button 
              onClick={() => setActiveTab('terminal')}
              className={`px-4 h-full text-[9px] uppercase font-black flex items-center gap-2 border-b-2 transition-all ${activeTab === 'terminal' ? 'border-red-600 text-white bg-white/5' : 'border-transparent text-white/40 hover:text-white'}`}
            >
              <KeySquare className="w-3 h-3" />
              Terminal_Acesso
            </button>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden relative z-10">
            <ScrollArea className="flex-1">
              <div className="p-10">
                <AnimatePresence mode="wait">
                  {activeTab === 'status' && (
                    <motion.div
                      key="status"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <div className="flex justify-between items-start mb-12">
                        <motion.div
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                        >
                           <div className="text-[10px] text-red-500 font-mono mb-1 tracking-widest uppercase flex items-center gap-2">
                             <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping" />
                             alerta_sistema: nivel_suspeita_elevado
                           </div>
                           <h3 className="text-7xl font-black text-white italic tracking-tighter leading-none uppercase">
                             Capítulo<br/>
                             <span className="text-red-600">00.{gameState.caseStatus.chapter}A</span>
                           </h3>
                        </motion.div>
                        <div className="text-right">
                          <div className="text-[64px] font-black text-white/10 font-mono leading-none">{gameState.caseStatus.tension}%</div>
                          <div className="text-[9px] uppercase tracking-widest text-cyan-500 font-bold">Sincl_Psicológica</div>
                        </div>
                      </div>

                      <div className="w-full aspect-[16/9] relative border border-white/10 bg-black/40 overflow-hidden flex items-center justify-center group">
                         <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
                         <div className="relative z-10 flex flex-col items-center">
                            <div className="w-32 h-32 border-4 border-red-900/30 rounded-full flex items-center justify-center relative">
                              <div 
                                className="absolute inset-0 border-4 border-red-600 rounded-full transition-all duration-1000"
                                style={{ clipPath: `inset(${100 - gameState.caseStatus.tension}% 0 0 0)` }}
                              />
                              <Terminal className="w-12 h-12 text-white/20 group-hover:text-red-500/50 transition-colors" />
                            </div>
                            <div className="mt-6 text-center">
                              <p className="text-[10px] font-mono text-white/40 uppercase tracking-[0.3em]">Foco_da_Investigação</p>
                              <h4 className="text-xl font-bold text-white uppercase italic tracking-widest mt-1">Operação Mystic</h4>
                            </div>
                         </div>
                         <div className="absolute top-4 left-4 text-[9px] font-mono text-white/20">43.76N / -71.22W</div>
                         <div className="absolute bottom-4 right-4 text-[9px] font-mono text-red-900/40 uppercase">Link_Seguro_Estabelecido</div>
                      </div>
                      
                      <div className="mt-8 grid grid-cols-3 gap-6">
                         <div className="p-4 border border-white/5 bg-white/5">
                           <p className="text-[9px] uppercase font-black text-white/30 mb-2 tracking-widest">Dia do Caso</p>
                           <p className="text-2xl font-black text-white italic">0{gameState.caseStatus.currentDay}</p>
                         </div>
                         <div className="p-4 border border-white/5 bg-white/5">
                           <p className="text-[9px] uppercase font-black text-white/30 mb-2 tracking-widest">Evidência</p>
                           <p className="text-2xl font-black text-white italic">{gameState.evidence.filter(e => e.discovered).length}</p>
                         </div>
                         <div className="p-4 border border-white/5 bg-white/5">
                           <p className="text-[9px] uppercase font-black text-white/30 mb-2 tracking-widest">Link_Echo</p>
                           <p className="text-2xl font-black text-green-500 italic uppercase">Ativo</p>
                         </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'rational' && (
                    <motion.div
                      key="rational"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <Card className="bg-transparent border-white/10 rounded-none overflow-hidden shadow-none border-0">
                        <CardHeader className="p-0 mb-8">
                          <CardTitle className="text-xs uppercase font-black tracking-widest text-white/80">Quadro de Hipóteses</CardTitle>
                          <CardDescription className="text-[10px] text-white/40 italic uppercase">As deduções são validadas pelo processador neural do Echo.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                           <div className="flex gap-2 mb-8 bg-white/5 p-4 border border-white/10">
                              <Input 
                                placeholder="Registre sua linha de raciocínio..."
                                className="bg-black/40 border-white/20 rounded-none h-12 text-xs font-mono placeholder:text-white/10"
                                value={rationalInput}
                                onChange={(e) => setRationalInput(e.target.value)}
                                disabled={isValidating}
                                onKeyDown={(e) => e.key === 'Enter' && handleRationalSubmit()}
                              />
                              <Button 
                                onClick={handleRationalSubmit} 
                                disabled={isValidating || !rationalInput.trim()}
                                className="bg-red-600 hover:bg-red-500 rounded-none h-12 px-6 font-black tracking-widest text-[10px]"
                              >
                                {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'PROCESSAR'}
                              </Button>
                           </div>

                           <div className="space-y-4">
                              {gameState.rational.length === 0 && (
                                <div className="p-12 text-center border border-dashed border-white/10 opacity-30 italic text-[10px] uppercase tracking-[0.2em]">
                                  Nenhuma hipótese registrada no racional_neural.
                                </div>
                              )}
                              {gameState.rational.map((hyp) => (
                                <div key={hyp.id} className="p-5 bg-white/5 border border-white/10 relative group hover:bg-white/[0.07] transition-colors">
                                  <div className="flex items-center justify-between mb-3">
                                    <span className="text-[9px] font-mono text-white/20">LOG_{hyp.timestamp.substring(11, 19).replace(/:/g, 'h')}</span>
                                    <Badge className={hyp.validated ? "bg-green-900/20 text-green-500 border-green-500/30 text-[8px]" : "bg-white/5 text-white/40 border-white/10 text-[8px]"}>
                                      {hyp.validated ? 'VALIDADO' : 'PENDENTE'}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-white/90 italic font-medium mb-4 leading-relaxed">&quot;{hyp.content}&quot;</p>
                                  <div className="flex items-center gap-4">
                                     <div className="flex-1 h-1 bg-white/5 overflow-hidden rounded-full">
                                        <div className="h-full bg-red-600 transition-all duration-1000" style={{ width: `${hyp.score}%` }} />
                                     </div>
                                     <span className="text-[10px] font-mono text-red-500 font-black">{hyp.score}%</span>
                                  </div>
                                  {hyp.feedback && (
                                    <div className="mt-4 p-3 bg-black/60 border-l-2 border-cyan-500 text-[10px] font-mono text-cyan-400/90 leading-normal">
                                      <span className="opacity-50 text-[8px] block mb-1">ECHO_FIELD_ANALYST &gt;</span> {hyp.feedback}
                                    </div>
                                  )}
                                </div>
                              ))}
                           </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}

                  {activeTab === 'terminal' && (
                    <motion.div
                      key="terminal"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex flex-col items-center justify-center py-12"
                    >
                       <div className="w-full max-w-[450px] bg-black border border-white/10 p-10 shadow-2xl relative">
                          <div className="absolute top-0 right-0 p-2 opacity-10">
                             <KeySquare className="w-20 h-20 text-white" />
                          </div>
                          
                          <div className="relative z-10">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.5em] text-center mb-10 text-white/40">Terminal_Acesso_Restrito</h2>
                            
                            <div className="space-y-8">
                               <div className="space-y-3">
                                  <label className="text-[9px] uppercase font-black tracking-widest text-red-600/60 block text-center">Chave de Desbloqueio de Arquivo</label>
                                  <Input 
                                    value={terminalInput}
                                    onChange={(e) => setTerminalInput(e.target.value)}
                                    placeholder="---- ---- ----"
                                    className="h-16 bg-white/5 border-white/20 text-2xl font-mono text-center tracking-[0.4em] focus:ring-red-600 uppercase rounded-none border-x-0 border-t-0 border-b-2"
                                    onKeyDown={(e) => e.key === 'Enter' && handleTerminalSubmit()}
                                  />
                               </div>
                               <Button 
                                  onClick={handleTerminalSubmit}
                                  className="w-full h-14 bg-red-600 text-white font-black uppercase tracking-[0.3em] hover:bg-red-500 transition-all rounded-none shadow-[0_0_20px_rgba(220,38,38,0.2)]"
                                >
                                  EXECUTAR_VARREDURA
                               </Button>
                            </div>

                            <div className="mt-12 pt-8 border-t border-white/5 space-y-6">
                               <p className="text-[9px] uppercase font-black text-white/20 tracking-widest text-center">Permissões de Diretório Ativas</p>
                               <div className="flex flex-wrap gap-2 justify-center">
                                  {gameState.discoveredCodes.length === 0 && <span className="text-[10px] text-white/10 italic font-mono">Nenhum privilégio de acesso detectado.</span>}
                                  {gameState.discoveredCodes.map(code => (
                                    <Badge key={code} variant="secondary" className="bg-green-900/10 text-green-500 border-green-500/20 font-mono text-[9px] tracking-widest py-1 px-3">
                                      {code}
                                    </Badge>
                                  ))}
                               </div>
                            </div>
                          </div>
                       </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollArea>
          </div>

          <div className="h-32 border-t border-white/10 p-6 z-10 flex gap-4 bg-gradient-to-t from-black to-transparent">
            <button 
              onClick={() => setActiveTab('terminal')}
              className={`flex-1 transition-colors flex flex-col items-center justify-center group border ${activeTab === 'terminal' ? 'bg-white/10 border-white/40' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
            >
               <span className="text-[9px] uppercase font-black text-white/50 group-hover:text-white transition-colors tracking-widest">Analisar Arquivos Mestres</span>
               <span className="text-xs text-white font-mono uppercase mt-1">SCAN_SYS_9.0</span>
            </button>
            <button 
              className="flex-1 bg-red-900/20 border border-red-500/40 hover:bg-red-900/40 transition-colors flex flex-col items-center justify-center group"
              onClick={() => handleSend("Echo, estou pronto para enviar minha dedução final. A evidência é suficiente?")}
            >
               <span className="text-[9px] uppercase font-black text-red-400 group-hover:text-red-300 transition-colors tracking-widest">Enviar Dedução</span>
               <span className="text-xs text-white font-mono uppercase mt-1 tracking-wider">FECHAR_ARQUIVO</span>
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: IA PARTNER CHAT */}
        <section className="w-[400px] bg-[#0c0e12] border-l border-white/10 flex flex-col z-20">
          <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/60">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-red-900/20 flex items-center justify-center overflow-hidden border border-red-400/50">
                 <Avatar className="w-full h-full">
                    <AvatarImage src="https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Echo&backgroundColor=0a0a0a" />
                 </Avatar>
              </div>
              <div>
                <h4 className="text-[11px] font-black text-white leading-none mb-1 uppercase tracking-widest">Echo_Analista_Campo</h4>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse"></span>
                  <span className="text-[9px] font-mono text-white/40 uppercase">Varredura Profunda Ativa</span>
                </div>
              </div>
            </div>
            {isTyping && <Loader2 className="w-4 h-4 text-red-600 animate-spin" />}
          </div>
          
          <ScrollArea ref={scrollRef} className="flex-1 p-4 bg-black/20">
            <div className="space-y-6">
              <AnimatePresence initial={false}>
                {gameState.history.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col"
                  >
                    <div className="flex items-center gap-2 mb-1">
                       <span className={`text-[9px] font-mono uppercase font-bold ${msg.role === 'assistant' ? 'text-cyan-400' : 'text-zinc-500'}`}>
                         [{msg.role === 'assistant' ? 'IA_LOG' : 'DET_CMD'}_{new Date(msg.timestamp).toLocaleTimeString('pt-BR', { hour12: false, hour: '2-digit', minute: '2-digit' }).replace(/:/g, 'h')}]
                       </span>
                    </div>
                    <div className={`p-3 text-[11px] leading-relaxed border ${
                      msg.role === 'assistant' 
                        ? 'bg-white/5 border-white/10 text-white/80' 
                        : 'bg-red-900/10 border-red-900/30 text-red-100'
                    }`}>
                      {msg.content}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {isTyping && (
                <div className="p-3 bg-white/5 border border-white/10 italic text-white/40 text-[10px] animate-pulse">
                  Descriptografando dados de campo...
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-4 bg-black border-t border-white/10 shadow-2xl">
            <div className="flex gap-2 items-center text-[10px] mb-3 font-mono">
              <span className="text-white/20 font-bold tracking-tighter uppercase">Prompt_Comando &gt;</span>
              <span className="text-red-600 animate-bounce truncate max-w-[200px]">{input || '_'}</span>
            </div>
            <div className="relative group">
              <Input 
                placeholder="Questionar Echo..."
                className="h-10 bg-white/5 border-white/20 px-3 rounded-none focus:ring-0 focus:border-red-600 text-xs font-mono placeholder:text-white/20 transition-all"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              />
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute right-1 top-1 h-8 w-8 text-white/20 hover:text-red-500"
                onClick={() => handleSend()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER: STATUS BAR */}
      <footer className="h-10 border-t border-white/10 bg-[#080a0d] flex items-center justify-between px-6 font-mono text-[9px]">
        <div className="flex gap-6">
           <div className="flex items-center gap-2">
              <span className="text-white/30 uppercase italic">Criptografia:</span>
              <span className="text-green-500 uppercase">RSA_4096_VALID</span>
           </div>
           <div className="flex items-center gap-2">
              <span className="text-white/30 uppercase italic">Sinc_Sanidade:</span>
              <span className="text-white">{(100 - gameState.caseStatus.tension).toFixed(1)}%</span>
           </div>
        </div>
        <div className="flex items-center gap-4">
           <span className="text-white/30 uppercase">Mistic Falls Dept. de Pesquisa // NOIR_HUD_v2.0.1</span>
        </div>
      </footer>

      {/* DECORATIVE UI ELEMENTS */}
      <div className="absolute top-1/2 left-0 w-px h-24 bg-white/10 -translate-y-1/2 z-30" />
      <div className="absolute top-1/2 right-0 w-px h-24 bg-white/10 -translate-y-1/2 z-30" />
      <div className="absolute top-0 left-1/4 w-12 h-px bg-white/10 z-30" />
      <div className="absolute top-0 right-1/4 w-12 h-px bg-white/10 z-30" />
    


      {/* Dialogs */}
      <Dialog open={!!selectedSuspect} onOpenChange={() => setSelectedSuspect(null)}>
        {gameState.suspects.find(s => s.id === selectedSuspect) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl">
            <Card className="w-full max-w-lg bg-[#0f0f0f] border border-white/10 text-zinc-100 overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)] border-t-red-600 border-t-4">
              <div className="relative h-72">
                 <img 
                   src={gameState.suspects.find(s => s.id === selectedSuspect)?.portraitUrl} 
                   className="w-full h-full object-cover grayscale brightness-75 hover:grayscale-0 transition-all duration-700"
                   referrerPolicy="no-referrer"
                 />
                 <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] via-transparent to-transparent" />
                 <Button 
                   variant="ghost" 
                   size="icon"
                   className="absolute top-4 right-4 text-white hover:bg-white/10 rounded-none border border-white/10"
                   onClick={() => setSelectedSuspect(null)}
                 >
                   <Terminal className="w-4 h-4" />
                 </Button>
                 <div className="absolute bottom-4 left-6">
                    <p className="text-[10px] uppercase font-black tracking-widest text-red-600 mb-1">Sujeito #00{gameState.suspects.findIndex(s => s.id === selectedSuspect) + 1}</p>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white">{gameState.suspects.find(s => s.id === selectedSuspect)?.name}</h2>
                 </div>
              </div>
              <CardContent className="p-8 space-y-6 bg-black">
                <div className="flex justify-between items-center bg-white/5 p-4 border border-white/10">
                  <div className="space-y-1">
                    <p className="text-[9px] text-white/30 uppercase font-black tracking-widest">Cargo Oficial</p>
                    <p className="text-sm font-bold text-white uppercase italic">{gameState.suspects.find(s => s.id === selectedSuspect)?.role}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[9px] text-white/30 uppercase font-black tracking-widest">Nível de Risco</p>
                    <Badge className="bg-red-900/20 text-red-500 border-red-500/50 font-mono text-[10px]">
                      {gameState.suspects.find(s => s.id === selectedSuspect)?.suspicionLevel}% AMEAÇA
                    </Badge>
                  </div>
                </div>
                <p className="text-white/60 text-sm leading-relaxed font-medium italic">
                  "{gameState.suspects.find(s => s.id === selectedSuspect)?.description}"
                </p>
                <Separator className="bg-white/10" />
                <div className="flex gap-4">
                  <Button 
                    className="flex-1 bg-white text-black hover:bg-gray-200 font-black uppercase text-xs tracking-widest h-12 rounded-none"
                    onClick={() => {
                        handleSend(`Iniciar protocolo de interrogatório para ${gameState.suspects.find(s => s.id === selectedSuspect)?.name}. Echo, o que temos sobre eles?`);
                        setSelectedSuspect(null);
                    }}
                  >
                    Interrogar
                  </Button>
                  <Button variant="outline" className="flex-1 border-white/10 bg-white/5 text-white/50 hover:bg-white/10 uppercase text-[10px] font-black h-12 rounded-none tracking-widest">
                    Arquivar Dados
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </Dialog>

      <Dialog open={!!selectedEvidence} onOpenChange={() => setSelectedEvidence(null)}>
        {gameState.evidence.find(e => e.id === selectedEvidence) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl">
            <Card className="w-full max-w-md bg-[#0f0f0f] border border-white/10 text-zinc-100 shadow-2xl border-t-cyan-500 border-t-4 overflow-hidden">
              <CardHeader className="border-b border-white/5 p-6 bg-black">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-cyan-500" />
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-white/80">
                      Arq_REF_{selectedEvidence?.toUpperCase()}
                    </CardTitle>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedEvidence(null)} className="text-white/20 hover:text-white">
                    <AlertTriangle className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-8 bg-black">
                <div className="aspect-[4/3] bg-gray-900 border border-white/10 flex flex-col items-center justify-center relative overflow-hidden group">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1),transparent)]" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center opacity-40 group-hover:opacity-100 transition-opacity">
                     <Terminal className="w-16 h-16 text-cyan-900 mb-2" />
                     <p className="text-[8px] font-black tracking-[0.4em] uppercase text-cyan-500">Asset_Seguro_V2</p>
                  </div>
                </div>

                <div className="space-y-3 px-2">
                  <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">{gameState.evidence.find(e => e.id === selectedEvidence)?.title}</h3>
                  <p className="text-sm text-white/40 leading-relaxed font-medium">
                    {gameState.evidence.find(e => e.id === selectedEvidence)?.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-white/5 border border-white/5">
                    <p className="text-[8px] text-white/20 uppercase font-black mb-1 tracking-widest">Registrado em</p>
                    <p className="text-xs font-bold font-mono text-cyan-400">{gameState.evidence.find(e => e.id === selectedEvidence)?.timestamp}</p>
                  </div>
                  <div className="p-4 bg-white/5 border border-white/5 text-right">
                    <p className="text-[8px] text-white/20 uppercase font-black mb-1 tracking-widest">Tipo</p>
                    <span className="text-[10px] font-mono text-white/80 uppercase">
                      {getTypeLabel(gameState.evidence.find(e => e.id === selectedEvidence)?.type || '')}
                    </span>
                  </div>
                </div>

                <Button 
                   className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-black italic uppercase tracking-widest h-14 rounded-none shadow-xl shadow-cyan-900/20"
                   onClick={() => {
                      handleSend(`Analise esta evidência: ${gameState.evidence.find(e => e.id === selectedEvidence)?.title}. Echo, o que você acha?`);
                      setSelectedEvidence(null);
                   }}
                >
                  Iniciar Varredura
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </Dialog>

    </div>
  );
}
