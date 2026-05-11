import { useState, useEffect, useCallback } from 'react';
import { GameState, Suspect, Evidence, Hypothesis } from '../types';
import { INITIAL_SUSPECTS, ALL_EVIDENCE } from '../constants';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';

const CASE_ID = 'mystic_falls_primary';

export function useGameState() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('mystic_falls_state');
    if (saved) return JSON.parse(saved);
    return {
      caseStatus: {
        chapter: 1,
        currentDay: 1,
        tension: 20,
        solved: false,
      },
      suspects: INITIAL_SUSPECTS,
      evidence: ALL_EVIDENCE,
      rational: [],
      discoveredCodes: [],
      history: [
        {
          role: 'assistant',
          content: "Echo online. Detetive, protegi o perímetro e carreguei os dados iniciais do local. Está um caos lá fora. Por onde deseja começar?",
          timestamp: new Date().toISOString(),
        }
      ],
    }
  });

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Sync with Firestore
  useEffect(() => {
    if (!user) return;

    const docRef = doc(db, 'users', user.uid, 'investigations', CASE_ID);
    
    // Initial fetch and subscription
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setGameState(data as GameState);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, docRef.path);
    });

    return unsubscribe;
  }, [user]);

  // Persistence to LocalStorage
  useEffect(() => {
    localStorage.setItem('mystic_falls_state', JSON.stringify(gameState));
    
    // Debounced sync to Firebase if signed in
    if (user) {
      const syncToFirebase = async () => {
        const docRef = doc(db, 'users', user.uid, 'investigations', CASE_ID);
        try {
          await setDoc(docRef, {
            ...gameState,
            updatedAt: serverTimestamp()
          }, { merge: true });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, docRef.path);
        }
      };
      
      const timer = setTimeout(syncToFirebase, 2000);
      return () => clearTimeout(timer);
    }
  }, [gameState, user]);

  const addMessage = useCallback((role: 'user' | 'assistant', content: string) => {
    setGameState(prev => ({
      ...prev,
      history: [...prev.history, { role, content, timestamp: new Date().toISOString() }]
    }));
  }, []);

  const discoverEvidence = useCallback((id: string) => {
    setGameState(prev => ({
      ...prev,
      evidence: prev.evidence.map(e => e.id === id ? { ...e, discovered: true } : e),
      caseStatus: { ...prev.caseStatus, tension: Math.min(100, prev.caseStatus.tension + 5) }
    }));
  }, []);

  const updateSuspectStatus = useCallback((id: string, status: Suspect['status']) => {
     setGameState(prev => ({
      ...prev,
      suspects: prev.suspects.map(s => s.id === id ? { ...s, status } : s),
    }));
  }, []);

  const addHypothesis = useCallback((content: string) => {
    const newHypothesis = {
      id: Math.random().toString(36).substr(2, 9),
      content,
      validated: false,
      score: 0,
      timestamp: new Date().toISOString()
    };
    setGameState(prev => ({
      ...prev,
      rational: [newHypothesis, ...prev.rational]
    }));
    return newHypothesis;
  }, []);

  const updateHypothesis = useCallback((id: string, updates: Partial<Hypothesis>) => {
    setGameState(prev => ({
      ...prev,
      rational: prev.rational.map(h => h.id === id ? { ...h, ...updates } : h)
    }));
  }, []);

  const submitCode = useCallback((code: string) => {
    const cleanCode = code.trim().toUpperCase();
    
    // Hardcoded codes for demonstration, usually these would be dynamic or story-driven
    const validCodes = ['GUARDIÕES', 'ESPELHO', 'BLACKWOOD', 'ECLIPSE', 'ARQUIVO-13', '1864'];
    
    if (validCodes.includes(cleanCode) && !gameState.discoveredCodes.includes(cleanCode)) {
      setGameState(prev => ({
        ...prev,
        discoveredCodes: [...prev.discoveredCodes, cleanCode],
        evidence: prev.evidence.map(e => e.requiredCode === cleanCode ? { ...e, discovered: true } : e),
        caseStatus: { ...prev.caseStatus, tension: Math.min(100, prev.caseStatus.tension + 15) }
      }));
      return { success: true, message: `ACESSO CONCEDIDO: ${cleanCode}` };
    }
    return { success: false, message: "CÓDIGO INVÁLIDO OU JÁ UTILIZADO." };
  }, [gameState.discoveredCodes]);

  return {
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
  };
}
