'use client';

import { useEffect, useRef, useState } from 'react';

type DictationField = 'title' | 'description';

interface Recognition {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function recognitionConstructor() {
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function useReportDictation() {
  const session = useRef<Recognition | null>(null);
  const [field, setField] = useState<DictationField | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => () => {
    const current = session.current;
    session.current = null;
    current?.abort();
  }, []);

  function dictate(target: DictationField, onText: (text: string) => void) {
    if (session.current) {
      session.current.stop();
      return;
    }

    const SpeechRecognition = recognitionConstructor();
    if (!SpeechRecognition) {
      setMessage('Voice input is unavailable in this browser. You can type or use your device keyboard’s microphone.');
      return;
    }

    let recognition: Recognition | undefined;
    try {
      const current = new SpeechRecognition();
      recognition = current;
      current.lang = navigator.language;
      current.onresult = (event) => {
        if (session.current !== current) return;
        const text = Array.from(event.results, result => result[0]?.transcript ?? '').join(' ').trim();
        if (text) {
          onText(text);
          setMessage('Voice text added. Review it before submitting.');
        }
      };
      current.onerror = ({ error }) => {
        if (session.current !== current) return;
        setMessage(
          error === 'not-allowed' ? 'Microphone permission was denied. You can still type your report.'
            : error === 'language-not-supported' ? 'This browser cannot recognise that language. You can type your report instead.'
              : 'Voice input could not finish. Try again or type your report.'
        );
      };
      current.onend = () => {
        if (session.current !== current) return;
        session.current = null;
        setField(null);
        setMessage(previous => previous === 'Listening…' ? 'No speech was captured. Try again or type your report.' : previous);
      };
      session.current = current;
      current.start();
      setField(target);
      setMessage('Listening…');
    } catch {
      if (session.current === recognition) session.current = null;
      setField(null);
      setMessage('Could not start the microphone. Try again or type your report.');
    }
  }

  return { dictate, field, message };
}
