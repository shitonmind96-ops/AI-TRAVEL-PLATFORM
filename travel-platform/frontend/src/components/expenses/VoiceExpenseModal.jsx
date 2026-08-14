import React, { useState, useRef, useEffect } from 'react';
import { expensesAPI } from '../../services/api';
import { X, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './VoiceExpenseModal.module.css';

const EXAMPLE_PHRASES = [
  "Spent 45 dollars on dinner",
  "Paid 120 for hotel tonight",
  "Transport 12 dollars taxi",
  "Bought souvenirs for 35",
  "Coffee and breakfast 18 dollars"
];

export default function VoiceExpenseModal({ tripId, onClose, onCreated }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [parsed, setParsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [supported, setSupported] = useState(true);
  const [pulseSize, setPulseSize] = useState(1);
  const recognitionRef = useRef(null);
  const animFrameRef = useRef(null);
  const pulseDir = useRef(1);

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      setSupported(false);
    }
    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  useEffect(() => {
    if (isListening) {
      const animate = () => {
        setPulseSize(prev => {
          const next = prev + 0.015 * pulseDir.current;
          if (next >= 1.3) pulseDir.current = -1;
          if (next <= 1) pulseDir.current = 1;
          return next;
        });
        animFrameRef.current = requestAnimationFrame(animate);
      };
      animFrameRef.current = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(animFrameRef.current);
      setPulseSize(1);
    }
  }, [isListening]);

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const t = Array.from(event.results).map(r => r[0].transcript).join('');
      setTranscript(t);
    };
    recognition.onend = () => { setIsListening(false); };
    recognition.onerror = (e) => {
      console.error('Speech error:', e);
      setIsListening(false);
      toast.error('Voice recognition error. Try again or type manually.');
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setTranscript('');
  };

  const stopListening = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsListening(false);
  };

  const handleSubmit = async (inputText) => {
    const text = inputText || transcript || manualInput;
    if (!text.trim()) return toast.error('Please provide voice input or type a description');
    setLoading(true);
    try {
      const res = await expensesAPI.voiceEntry({ transcript: text, tripId });
      setParsed(res.data.parsed);
      onCreated(res.data.data);
      toast.success(`Expense logged: $${res.data.data.amount} for ${res.data.data.title}`);
      setTimeout(onClose, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process voice expense');
    } finally {
      setLoading(false);
    }
  };

  const useExample = (phrase) => {
    setManualInput(phrase);
    setTranscript('');
  };

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}><Mic size={18} /></div>
            <div>
              <h2 className={styles.title}>Voice Expense</h2>
              <p className={styles.subtitle}>Speak or type to log an expense instantly</p>
            </div>
          </div>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.body}>
          {/* Mic button */}
          {supported && (
            <div className={styles.micSection}>
              <div
                className={styles.micRing}
                style={{ transform: `scale(${pulseSize})`, opacity: isListening ? 0.4 : 0 }}
              />
              <button
                className={`${styles.micBtn} ${isListening ? styles.micActive : ''}`}
                onClick={isListening ? stopListening : startListening}
              >
                {isListening ? <MicOff size={28} /> : <Mic size={28} />}
              </button>
              <p className={styles.micHint}>
                {isListening ? '🎤 Listening… speak now' : 'Tap to speak'}
              </p>
            </div>
          )}

          {!supported && (
            <div className={styles.notSupported}>
              <Volume2 size={20} />
              <p>Voice recognition not supported in this browser. Use text input below.</p>
            </div>
          )}

          {/* Transcript display */}
          {transcript && (
            <div className={styles.transcript}>
              <div className={styles.transcriptLabel}>Heard:</div>
              <div className={styles.transcriptText}>"{transcript}"</div>
              <button className="btn btn-primary" style={{ marginTop: 8, width: '100%' }}
                onClick={() => handleSubmit(transcript)} disabled={loading}>
                {loading ? 'Processing…' : 'Log This Expense'}
              </button>
            </div>
          )}

          {/* Divider */}
          <div className={styles.dividerRow}>
            <div className={styles.dividerLine} />
            <span className={styles.dividerText}>or type</span>
            <div className={styles.dividerLine} />
          </div>

          {/* Manual input */}
          <div className={styles.manualSection}>
            <input
              placeholder='e.g., "Spent 45 on dinner" or "Taxi 12 dollars"'
              value={manualInput}
              onChange={e => setManualInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit(manualInput)}
            />
            <button className="btn btn-primary" onClick={() => handleSubmit(manualInput)} disabled={loading || !manualInput}>
              <Send size={15} />
              {loading ? 'Processing…' : 'Log'}
            </button>
          </div>

          {/* Examples */}
          <div className={styles.examples}>
            <div className={styles.examplesLabel}>Try these examples:</div>
            <div className={styles.exampleChips}>
              {EXAMPLE_PHRASES.map(p => (
                <button key={p} className={styles.chip} onClick={() => useExample(p)}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Parsed result preview */}
          {parsed && (
            <div className={styles.parsedResult}>
              <div className={styles.parsedLabel}>✅ Parsed successfully</div>
              <div className={styles.parsedDetails}>
                <span>Amount: <strong>${parsed.amount}</strong></span>
                {parsed.title && <span>Description: <strong>{parsed.title}</strong></span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
