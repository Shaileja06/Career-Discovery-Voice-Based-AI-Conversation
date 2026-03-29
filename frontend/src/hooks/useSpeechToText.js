import { useState, useRef, useCallback, useEffect } from "react";

const useSpeechToText = ({ onFinalResult, silenceTimeout = 2500 }) => {
  const [isListening, setIsListening] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const accumulatedRef = useRef("");
  const shouldRestartRef = useRef(true);
  const isListeningRef = useRef(false);

  // Clear silence timer
  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  // Start silence timer — fires onFinalResult after pause
  const startSilenceTimer = useCallback(() => {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      const text = accumulatedRef.current.trim();
      if (text && onFinalResult) {
        onFinalResult(text);
        accumulatedRef.current = "";
        setCurrentTranscript("");
        setInterimTranscript("");
      }
    }, silenceTimeout);
  }, [clearSilenceTimer, onFinalResult, silenceTimeout]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    setIsSupported(true);

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          const finalText = result[0].transcript.trim();
          if (finalText) {
            accumulatedRef.current += " " + finalText;
            setCurrentTranscript(accumulatedRef.current.trim());
          }
        } else {
          interim += result[0].transcript;
        }
      }

      setInterimTranscript(interim);

      // Reset silence timer on any speech activity
      startSilenceTimer();
    };

    recognition.onerror = (event) => {
      console.error("Speech error:", event.error);
      // Restart on recoverable errors
      if (
        event.error === "no-speech" ||
        event.error === "audio-capture" ||
        event.error === "network"
      ) {
        // Will be restarted by onend
      }
    };

    recognition.onend = () => {
      // Auto-restart if we should still be listening
      if (shouldRestartRef.current && isListeningRef.current) {
        try {
          setTimeout(() => {
            if (shouldRestartRef.current && isListeningRef.current) {
              recognition.start();
            }
          }, 100);
        } catch (e) {
          console.error("Failed to restart recognition:", e);
        }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      shouldRestartRef.current = false;
      clearSilenceTimer();
      try {
        recognition.abort();
      } catch (e) {
        // ignore
      }
    };
  }, [startSilenceTimer, clearSilenceTimer]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;

    shouldRestartRef.current = true;
    isListeningRef.current = true;
    accumulatedRef.current = "";
    setCurrentTranscript("");
    setInterimTranscript("");

    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch (e) {
      // Already started, ignore
      console.error("Start error:", e);
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;
    isListeningRef.current = false;
    clearSilenceTimer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    setIsListening(false);
  }, [clearSilenceTimer]);

  const pauseListening = useCallback(() => {
    shouldRestartRef.current = false;
    clearSilenceTimer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    setIsListening(false);
  }, [clearSilenceTimer]);

  const resumeListening = useCallback(() => {
    if (!recognitionRef.current) return;

    shouldRestartRef.current = true;
    isListeningRef.current = true;
    accumulatedRef.current = "";
    setCurrentTranscript("");
    setInterimTranscript("");

    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch (e) {
      console.error("Resume error:", e);
    }
  }, []);

  return {
    isListening,
    currentTranscript,
    interimTranscript,
    isSupported,
    startListening,
    stopListening,
    pauseListening,
    resumeListening,
  };
};

export default useSpeechToText;