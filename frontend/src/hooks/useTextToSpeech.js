import { useState, useRef, useCallback, useEffect } from "react";

const useTextToSpeech = ({ onSpeakStart, onSpeakEnd } = {}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [voicesReady, setVoicesReady] = useState(false);
  const onSpeakStartRef = useRef(onSpeakStart);
  const onSpeakEndRef = useRef(onSpeakEnd);
  const selectedVoiceRef = useRef(null);

  useEffect(() => {
    onSpeakStartRef.current = onSpeakStart;
    onSpeakEndRef.current = onSpeakEnd;
  }, [onSpeakStart, onSpeakEnd]);

  // Pick the best sounding voice available
  const selectBestVoice = useCallback(() => {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    // Priority list — most natural sounding voices first
    const preferredVoices = [
      // Google's natural voices (Chrome)
      "Google UK English Female",
      "Google UK English Male",
      "Google US English",
      // Microsoft natural voices (Edge)
      "Microsoft Aria Online (Natural)",
      "Microsoft Jenny Online (Natural)",
      "Microsoft Guy Online (Natural)",
      "Microsoft Aria",
      "Microsoft Jenny",
      // Apple voices (Safari)
      "Samantha",
      "Karen",
      "Daniel",
      "Moira",
      // Other good ones
      "Fiona",
      "Tessa",
      "Veena",
    ];

    // Try exact match first
    for (const name of preferredVoices) {
      const found = voices.find((v) => v.name === name);
      if (found) return found;
    }

    // Try partial match
    for (const name of preferredVoices) {
      const found = voices.find((v) =>
        v.name.toLowerCase().includes(name.toLowerCase())
      );
      if (found) return found;
    }

    // Fallback: any English female voice (usually sounds better)
    const englishFemale = voices.find(
      (v) =>
        v.lang.startsWith("en") &&
        (v.name.toLowerCase().includes("female") ||
          v.name.includes("Samantha") ||
          v.name.includes("Karen") ||
          v.name.includes("Fiona"))
    );
    if (englishFemale) return englishFemale;

    // Fallback: any English voice
    const anyEnglish = voices.find((v) => v.lang.startsWith("en"));
    if (anyEnglish) return anyEnglish;

    return voices[0];
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setIsSupported(false);
      return;
    }

    setIsSupported(true);

    const loadVoices = () => {
      const voice = selectBestVoice();
      if (voice) {
        selectedVoiceRef.current = voice;
        setVoicesReady(true);
        console.log("Selected TTS voice:", voice.name);
      }
    };

    // Voices may load async
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis?.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [selectBestVoice]);

  const speak = useCallback(
    (text) => {
      if (!isSupported || !text) return;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      // Natural speech settings
      utterance.rate = 0.95; // slightly slower = more natural
      utterance.pitch = 1.05; // slight pitch up = warmer
      utterance.volume = 1.0;

      if (selectedVoiceRef.current) {
        utterance.voice = selectedVoiceRef.current;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        onSpeakStartRef.current?.();
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        onSpeakEndRef.current?.();
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        onSpeakEndRef.current?.();
      };

      window.speechSynthesis.speak(utterance);
    },
    [isSupported]
  );

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isSupported]);

  return { isSpeaking, isSupported, voicesReady, speak, stop };
};

export default useTextToSpeech;