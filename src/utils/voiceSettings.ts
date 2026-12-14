import type { StoredVoicePreference } from '@/services/webStorage';

export interface VoicePresetOption {
  id: string;
  label: string;
  rate: number;
  pitch: number;
}

export interface AisaNeuralVoice {
  id: string;
  name: string;
  gender: 'FEMALE' | 'MALE';
  accent: 'Indian' | 'Global';
  tagline: string;
}

export const DEFAULT_NEURAL_VOICE_ID = 'ananya';

export const AISA_NEURAL_VOICES: AisaNeuralVoice[] = [
  { id: 'ananya', name: 'Ananya', gender: 'FEMALE', accent: 'Indian', tagline: 'Warm & Friendly' },
  { id: 'aarav', name: 'Aarav', gender: 'MALE', accent: 'Indian', tagline: 'Calm & Confident' },
  { id: 'kavya', name: 'Kavya', gender: 'FEMALE', accent: 'Indian', tagline: 'Bright & Energetic' },
  { id: 'arjun', name: 'Arjun', gender: 'MALE', accent: 'Indian', tagline: 'Clear & Professional' },
  { id: 'aarti', name: 'Aarti', gender: 'FEMALE', accent: 'Indian', tagline: 'Crisp & Expressive' },
  { id: 'kunal', name: 'Kunal', gender: 'MALE', accent: 'Indian', tagline: 'Deep & Steady' },
  { id: 'swara', name: 'Swara', gender: 'FEMALE', accent: 'Indian', tagline: 'Classic & Soft' },
  { id: 'rehaan', name: 'Rehaan', gender: 'MALE', accent: 'Indian', tagline: 'Smooth & Conversational' },
  { id: 'ava', name: 'Ava', gender: 'FEMALE', accent: 'Global', tagline: 'Natural International' },
  { id: 'andrew', name: 'Andrew', gender: 'MALE', accent: 'Global', tagline: 'Warm International' },
];

export function getNeuralVoiceById(id?: string | null): AisaNeuralVoice {
  const key = String(id || '').trim().toLowerCase();
  return (
    AISA_NEURAL_VOICES.find((v) => v.id === key) ||
    AISA_NEURAL_VOICES[0]
  );
}

export const DEFAULT_VOICE_PREFERENCE: StoredVoicePreference = {
  presetId: 'natural',
  voiceIdentifier: DEFAULT_NEURAL_VOICE_ID,
  rate: 1.0,
  pitch: 1.0,
  autoSpeakReplies: false,
};

export const VOICE_PRESETS: VoicePresetOption[] = [
  { id: 'natural', label: 'Natural', rate: 1.0, pitch: 1.0 },
  { id: 'calm', label: 'Calm & Clear', rate: 0.9, pitch: 0.95 },
  { id: 'crisp', label: 'Crisp & Fast', rate: 1.12, pitch: 1.06 },
];

export const VOICE_SPEED_OPTIONS = [
  { value: 0.85, label: '0.85x' },
  { value: 1.0, label: '1.0x' },
  { value: 1.15, label: '1.15x' },
  { value: 1.3, label: '1.3x' },
];

export const VOICE_PITCH_OPTIONS = [
  { value: 0.9, label: 'Low' },
  { value: 1.0, label: 'Standard' },
  { value: 1.1, label: 'Bright' },
];

export function getSamplePhraseForLanguage(languageCode: string): string {
  switch (languageCode) {
    case 'hi':
      return 'नमस्ते, मैं आइसा हूँ। आज मैं आपकी क्या मदद कर सकती हूँ?';
    case 'mr':
      return 'नमस्कार, मी आयसा आहे. आज मी तुमची कशी मदत करू शकते?';
    case 'bn':
      return 'নমস্কার, আমি আইসা। আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?';
    case 'ta':
      return 'வணக்கம், நான் ஐசா. இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?';
    case 'te':
      return 'నమస్కారం, నేను ఐసా. ఈ రోజు నేను మీకు ఎలా సహాయం చేయగలను?';
    case 'gu':
      return 'નમસ્તે, હું આઇસા છું. આજે હું તમને કેવી રીતે મદદ કરી શકું?';
    case 'pa':
      return 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਆਇਸਾ ਹਾਂ। ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦੀ ਹਾਂ?';
    case 'kn':
      return 'ನಮಸ್ಕಾರ, ನಾನು ಐಸಾ. ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?';
    case 'ml':
      return 'നമസ്കാരം, ഞാൻ ഐസ ആണ്. ഇന്ന് ഞാൻ നിങ്ങളെ എങ്ങനെ സഹായിക്കാം?';
    case 'sa':
      return 'नमस्ते, अहम् आइसा अस्मि। अद्य भवतः कथं साहाय्यं करवाणि?';
    case 'ar':
      return 'مرحبًا، أنا آيسا. كيف يمكنني مساعدتك اليوم؟';
    case 'es':
      return 'Hola, soy AISA. ¿Cómo puedo ayudarte hoy?';
    case 'fr':
      return "Bonjour, je suis AISA. Comment puis-je vous aider aujourd'hui ?";
    case 'de':
      return 'Hallo, ich bin AISA. Wie kann ich Ihnen heute helfen?';
    case 'ru':
      return 'Здравствуйте, я AISA. Чем я могу помочь вам сегодня?';
    case 'zh':
      return '您好，我是 AISA。今天我能为您提供什么帮助？';
    case 'ja':
      return 'こんにちは、AISAです。今日はどのようにお手伝いしましょうか？';
    case 'pt':
      return 'Olá, eu sou a AISA. Como posso ajudar você hoje?';
    default:
      return 'Hello, I am AISA. How can I help you today?';
  }
}
