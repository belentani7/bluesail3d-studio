import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCheck,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { LOCALE_OPTIONS, UI_TEXT } from '../lib/i18n';
import type {
  AgentAction,
  AgentBehaviorPhase,
  AgentStreamEvent,
  BookingInput,
  BrandMode,
  ChatMessage,
  LocaleCode,
} from '../lib/types';

interface AiConciergeDrawerProps {
  open: boolean;
  brand: BrandMode;
  locale: LocaleCode;
  currentBooking: BookingInput;
  cookieBannerVisible?: boolean;
  onOpenChange: (open: boolean) => void;
  onExecuteActions: (actions: AgentAction[]) => void;
}

const INITIAL_GREETING: Record<LocaleCode, string> = {
  es: 'Hola, soy Núria de coordinación en Costa Brava. Cuéntame cuántas personas sois, qué puerto preferís (Lloret, Blanes, Fenals o Tossa) y si buscáis travesía tranquila o ambiente de despedida; puedo configurarte el presupuesto en vivo al instante.',
  ca: 'Hola, soc la Núria de coordinació a la Costa Brava. Explica’m quantes persones sou, quin port preferiu (Lloret, Blanes, Fenals o Tossa) i quin ambient busqueu; et puc configurar el pressupost al moment.',
  en: 'Hi, I am Núria from our Costa Brava coordination desk. Tell me your group size, preferred pier (Lloret, Blanes, Fenals, or Tossa), and vibe—I can configure your quote and highlight routes right on the page.',
  fr: 'Bonjour, je suis Núria de la coordination Costa Brava. Indiquez-moi votre effectif, votre port (Lloret, Blanes, Fenals ou Tossa) et l’ambiance souhaitée pour configurer votre devis en direct.',
  de: 'Hallo, ich bin Núria von der Costa-Brava-Koordination. Nenne mir Personenanzahl, Hafen (Lloret, Blanes, Fenals oder Tossa) und Wunschformat – ich konfiguriere dein Angebot live.',
  it: 'Ciao, sono Núria del coordinamento Costa Brava. Dimmi quanti siete, il porto preferito (Lloret, Blanes, Fenals o Tossa) e lo stile di uscita per preparare subito il preventivo.',
  pt: 'Olá, sou a Núria da coordenação Costa Brava. Diga-me quantas pessoas são, o porto preferido (Lloret, Blanes, Fenals ou Tossa) e o estilo do passeio para montar seu orçamento ao vivo.',
  nl: 'Hoi, ik ben Núria van de Costa Brava-coördinatie. Vertel met hoeveel personen jullie zijn, welke haven (Lloret, Blanes, Fenals of Tossa) en welke sfeer jullie zoeken.',
  ru: 'Здравствуйте! Я Нурия из службы координации на Коста-Браве. Напишите, сколько вас человек, какой порт удобнее (Льорет, Бланес, Феналс или Тосса) и какой формат отдыха вам ближе — я сразу настрою расчёт и покажу маршруты.',
  pl: 'Cześć, jestem Núria z koordynacji rejsów na Costa Brava. Napisz, ile osób płynie, który port preferujecie (Lloret, Blanes, Fenals czy Tossa) i jaki charakter rejsu Was interesuje — od razu przygotuję kalkulację.',
};

const QUICK_STARTERS_BY_LOCALE: Record<LocaleCode, { cat: string[]; desp: string[] }> = {
  es: {
    cat: [
      'Somos 4 adultos y 2 niños desde Blanes este sábado',
      'Enséñame el Sailing 46 Flybridge en Sunset en el 3D',
      '¿Qué diferencia hay entre la tarifa de 48 € y 50 €?',
    ],
    desp: [
      'Somos 14 amigos para una despedida en Lloret con DJ y barra libre',
      '¿Tenéis disponibilidad este sábado a las 19:00 en Lloret?',
      'Ver fotos del party boat y calas en la galería',
    ],
  },
  ca: {
    cat: [
      'Som 4 adults i 2 nens des de Blanes aquest dissabte',
      'Mostra’m el Sailing 46 Flybridge al capvespre en 3D',
      'Quina diferència hi ha entre la tarifa de 48 € i 50 €?',
    ],
    desp: [
      'Som 14 amics per a un comiat a Lloret amb DJ i barra lliure',
      'Teniu disponibilitat aquest dissabte a les 19:00 a Lloret?',
      'Veure fotos del party boat i cales a la galeria',
    ],
  },
  en: {
    cat: [
      'Family cruise from Blanes (4 adults, 2 kids)',
      'Show the Sailing 46 Flybridge at Sunset in 3D',
      'Why do older notes mention €48 vs €50?',
    ],
    desp: [
      '14 friends for a party cruise in Lloret with DJ & open bar',
      'Check Saturday 19:00 Sunset slot availability from Lloret',
      'Open the sunset deck & cove gallery',
    ],
  },
  fr: {
    cat: [
      'Sortie famille depuis Blanes (4 adultes, 2 enfants)',
      'Voir la route Lloret → Cala Canyelles → Tossa sur la carte',
      'Quelle différence entre le tarif de 48 € et 50 € ?',
    ],
    desp: [
      '14 amis pour un EVG à Lloret avec DJ et open bar',
      'Recommandez le meilleur pack pour 16 personnes',
      'Voir les photos du pont et des criques dans la galerie',
    ],
  },
  de: {
    cat: [
      'Familienfahrt ab Blanes (4 Erwachsene, 2 Kinder)',
      'Route Lloret → Cala Canyelles → Tossa auf der Karte zeigen',
      'Was ist der Unterschied zwischen 48 € und 50 €?',
    ],
    desp: [
      '14 Freunde für einen JGA ab Lloret mit DJ und Open Bar',
      'Empfehle das beste Gruppenpaket für 16 Personen',
      'Fotos vom Party-Katamaran und den Buchten zeigen',
    ],
  },
  it: {
    cat: [
      'Uscita in famiglia da Blanes (4 adulti, 2 bambini)',
      'Mostra la rotta Lloret → Cala Canyelles → Tossa sulla mappa',
      'Che differenza c’è tra la tariffa da 48 € e 50 €?',
    ],
    desp: [
      '14 amici per un addio a Lloret con DJ e open bar',
      'Consiglia il miglior pacchetto per 16 persone',
      'Vedi foto della barca e delle calette in galleria',
    ],
  },
  pt: {
    cat: [
      'Passeio em família desde Blanes (4 adultos, 2 crianças)',
      'Ver a rota Lloret → Cala Canyelles → Tossa no mapa',
      'Qual é a diferença entre a tarifa de 48 € e 50 €?',
    ],
    desp: [
      '14 amigos para despedida em Lloret com DJ e open bar',
      'Recomende o melhor pacote para 16 pessoas',
      'Ver fotos do convés e enseadas na galeria',
    ],
  },
  nl: {
    cat: [
      'Gezinstocht vanuit Blanes (4 volwassenen, 2 kinderen)',
      'Toon route Lloret → Cala Canyelles → Tossa op de kaart',
      'Wat is het verschil tussen € 48 en € 50?',
    ],
    desp: [
      '14 vrienden voor een feestvaart in Lloret met DJ & open bar',
      'Adviseer het beste pakket voor 16 personen',
      'Open de foto’s van het partydek en de baaien',
    ],
  },
  ru: {
    cat: [
      'Семейная прогулка из Бланеса (4 взрослых, 2 детей)',
      'Покажи маршрут Льорет → Тосса на морской карте',
      'В чём разница между тарифом 48 € и 50 €?',
    ],
    desp: [
      'Нас 14 друзей в Льорете с диджеем и открытым баром',
      'Посоветуй лучший пакет для мальчишника на 16 человек',
      'Покажи фото палубы и бухт в галерее',
    ],
  },
  pl: {
    cat: [
      'Rodzinny rejs z Blanes (4 dorosłych, 2 dzieci)',
      'Pokaż trasę Lloret → Tossa na mapie morskiej',
      'Skąd różnica między stawką 48 € a 50 €?',
    ],
    desp: [
      '14 znajomych z Lloret z DJ-em i open barem',
      'Poleć najlepszy pakiet na wieczór panieński dla 15 osób',
      'Pokaż zdjęcia pokładu i zatok w galerii',
    ],
  },
};

function getQuickStarters(locale: LocaleCode, brand: BrandMode): string[] {
  const bucket = QUICK_STARTERS_BY_LOCALE[locale] || QUICK_STARTERS_BY_LOCALE.es;
  return brand === 'despedidas' ? bucket.desp : bucket.cat;
}

function createInitialGreeting(locale: LocaleCode, brand: BrandMode): ChatMessage {
  return {
    id: 'init-greeting',
    role: 'assistant',
    text: INITIAL_GREETING[locale],
    timestamp: new Date().toISOString(),
    proactiveSuggestions: getQuickStarters(locale, brand),
  };
}

function formatMessageTime(iso: string, locale: LocaleCode): string {
  const intlLocale = LOCALE_OPTIONS.find((o) => o.code === locale)?.intl || 'es-ES';
  try {
    return new Date(iso).toLocaleTimeString(intlLocale, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function renderFormattedText(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((segment, i) => {
    if (segment.startsWith('**') && segment.endsWith('**')) {
      return <strong key={i}>{segment.slice(2, -2)}</strong>;
    }
    if (segment.startsWith('*') && segment.endsWith('*')) {
      return <em key={i}>{segment.slice(1, -1)}</em>;
    }
    return segment;
  });
}

export const AiConciergeDrawer: React.FC<AiConciergeDrawerProps> = ({
  open,
  brand,
  locale,
  currentBooking,
  cookieBannerVisible = false,
  onOpenChange,
  onExecuteActions,
}) => {
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createInitialGreeting(locale, brand),
  ]);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState<'idle' | AgentBehaviorPhase>('idle');
  const [streamingReply, setStreamingReply] = useState('');
  const [liveActions, setLiveActions] = useState<AgentAction[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const charQueueRef = useRef<string>('');
  const shownReplyRef = useRef<string>('');
  const liveActionsRef = useRef<AgentAction[]>([]);
  const streamDoneRef = useRef<boolean>(false);
  const pendingDoneRef = useRef<{
    reply: string;
    actions: AgentAction[];
    proactiveSuggestions: string[];
  } | null>(null);
  const stoppedManuallyRef = useRef<boolean>(false);
  const onExecuteActionsRef = useRef(onExecuteActions);
  onExecuteActionsRef.current = onExecuteActions;

  const isBusy = phase !== 'idle';

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  const resetStreamBuffers = useCallback(() => {
    clearTypingTimer();
    charQueueRef.current = '';
    shownReplyRef.current = '';
    liveActionsRef.current = [];
    streamDoneRef.current = false;
    pendingDoneRef.current = null;
    stoppedManuallyRef.current = false;
  }, [clearTypingTimer]);

  const commitFinalAssistantBubble = useCallback(
    (interrupted: boolean) => {
      const doneMeta = pendingDoneRef.current;
      const finalText =
        shownReplyRef.current.trim() || doneMeta?.reply?.trim() || '';
      const actions =
        liveActionsRef.current.length > 0
          ? liveActionsRef.current
          : doneMeta?.actions || [];

      if (finalText || actions.length > 0) {
        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: finalText,
          timestamp: new Date().toISOString(),
          actions: actions.length > 0 ? actions : undefined,
          proactiveSuggestions: interrupted
            ? undefined
            : doneMeta?.proactiveSuggestions,
          interrupted: interrupted || undefined,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }

      resetStreamBuffers();
      setStreamingReply('');
      setLiveActions([]);
      setPhase('idle');
    },
    [resetStreamBuffers]
  );

  const pumpTypingQueue = useCallback(() => {
    if (typingTimerRef.current !== null || stoppedManuallyRef.current) return;

    const queue = charQueueRef.current;
    if (queue.length === 0) {
      if (streamDoneRef.current) {
        commitFinalAssistantBubble(false);
      }
      return;
    }

    // Pop 1-3 characters up to a punctuation/newline boundary so natural micro-pauses land cleanly
    let sliceLen = 1;
    while (
      sliceLen < 3 &&
      sliceLen < queue.length &&
      !/[.,!?;:\n]/.test(queue[sliceLen - 1])
    ) {
      sliceLen += 1;
    }

    const chunk = queue.slice(0, sliceLen);
    charQueueRef.current = queue.slice(sliceLen);
    shownReplyRef.current += chunk;
    setStreamingReply(shownReplyRef.current);

    const lastChar = chunk[chunk.length - 1];
    const hasMoreQueued = charQueueRef.current.length > 0 || !streamDoneRef.current;

    let delayMs = 15 + Math.floor(Math.random() * 14);
    if (lastChar === '\n' && hasMoreQueued) {
      setPhase('pausing');
      delayMs = 200 + Math.floor(Math.random() * 80);
    } else if ((lastChar === '.' || lastChar === '!' || lastChar === '?') && hasMoreQueued) {
      setPhase('pausing');
      delayMs = 260 + Math.floor(Math.random() * 110);
    } else if ((lastChar === ',' || lastChar === ';' || lastChar === ':') && hasMoreQueued) {
      setPhase('writing');
      delayMs = 125 + Math.floor(Math.random() * 55);
    } else {
      setPhase('writing');
    }

    typingTimerRef.current = window.setTimeout(() => {
      typingTimerRef.current = null;
      pumpTypingQueue();
    }, delayMs);
  }, [commitFinalAssistantBubble]);

  const handleStop = useCallback(() => {
    stoppedManuallyRef.current = true;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    clearTypingTimer();
    commitFinalAssistantBubble(true);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  }, [clearTypingTimer, commitFinalAssistantBubble]);

  const handleResetConversation = useCallback(() => {
    stoppedManuallyRef.current = true;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    resetStreamBuffers();
    setStreamingReply('');
    setLiveActions([]);
    setPhase('idle');
    setErrorMsg(null);
    setMessages([createInitialGreeting(locale, brand)]);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  }, [brand, locale, resetStreamBuffers]);

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'init-greeting') {
        return [
          {
            ...prev[0],
            text: INITIAL_GREETING[locale],
            proactiveSuggestions: getQuickStarters(locale, brand),
          },
        ];
      }
      return prev;
    });
  }, [brand, locale]);

  useEffect(() => {
    if (!open || !scrollContainerRef.current) return;
    scrollContainerRef.current.scrollTo({
      top: scrollContainerRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, streamingReply, phase, liveActions, open]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      clearTypingTimer();
    };
  }, [clearTypingTimer]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isBusy) return;

    setErrorMsg(null);
    resetStreamBuffers();
    setStreamingReply('');
    setLiveActions([]);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');
    setPhase('reading');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/agent/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: clean,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          locale,
          brand,
          currentBooking,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        let serverError = t.aiUnavailable;
        try {
          const errJson = await res.json();
          if (errJson && typeof errJson.error === 'string') {
            serverError = errJson.error;
          }
        } catch {
          // Use fallback unavailable string
        }
        setErrorMsg(serverError);
        resetStreamBuffers();
        setPhase('idle');
        return;
      }

      if (!res.body || contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data.actions) && data.actions.length > 0) {
          liveActionsRef.current = data.actions;
          setLiveActions(data.actions);
          onExecuteActionsRef.current(data.actions);
        }
        charQueueRef.current += String(data.reply || '');
        pendingDoneRef.current = {
          reply: String(data.reply || ''),
          actions: Array.isArray(data.actions) ? data.actions : [],
          proactiveSuggestions: Array.isArray(data.proactiveSuggestions)
            ? data.proactiveSuggestions
            : [],
        };
        streamDoneRef.current = true;
        pumpTypingQueue();
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done || stoppedManuallyRef.current) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const rawEvents = sseBuffer.split('\n\n');
        sseBuffer = rawEvents.pop() || '';

        for (const block of rawEvents) {
          const dataLines = block
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim())
            .filter(Boolean);

          for (const jsonStr of dataLines) {
            let ev: AgentStreamEvent;
            try {
              ev = JSON.parse(jsonStr) as AgentStreamEvent;
            } catch {
              continue;
            }

            if (stoppedManuallyRef.current) break;

            if (ev.type === 'status') {
              if (charQueueRef.current.length === 0) {
                setPhase(ev.phase);
              }
            } else if (ev.type === 'actions' && Array.isArray(ev.actions)) {
              liveActionsRef.current = [...liveActionsRef.current, ...ev.actions];
              setLiveActions(liveActionsRef.current);
              onExecuteActionsRef.current(ev.actions);
            } else if (ev.type === 'chunk' && ev.text) {
              charQueueRef.current += ev.text;
              pumpTypingQueue();
            } else if (ev.type === 'done') {
              pendingDoneRef.current = {
                reply: ev.reply,
                actions: ev.actions,
                proactiveSuggestions: ev.proactiveSuggestions,
              };
              streamDoneRef.current = true;
              if (charQueueRef.current.length === 0 && typingTimerRef.current === null) {
                commitFinalAssistantBubble(false);
              }
            } else if (ev.type === 'error') {
              setErrorMsg(ev.error || t.aiUnavailable);
              resetStreamBuffers();
              setStreamingReply('');
              setLiveActions([]);
              setPhase('idle');
              return;
            }
          }
        }
      }

      if (!stoppedManuallyRef.current && !streamDoneRef.current) {
        streamDoneRef.current = true;
        if (charQueueRef.current.length === 0 && typingTimerRef.current === null) {
          commitFinalAssistantBubble(false);
        } else {
          pumpTypingQueue();
        }
      }
    } catch (err) {
      if (stoppedManuallyRef.current) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMsg(t.aiNetworkErr);
      resetStreamBuffers();
      setStreamingReply('');
      setLiveActions([]);
      setPhase('idle');
    } finally {
      abortControllerRef.current = null;
    }
  };

  const phaseLabel =
    phase === 'reading'
      ? t.aiReading
      : phase === 'checking_tools'
      ? t.aiChecking
      : phase === 'pausing'
      ? t.aiPausing
      : t.aiTyping;

  return (
    <>
      {/* Floating Launcher (Shown after scrolling past Hero so Hero stays clean and unobstructed) */}
      {!open && !cookieBannerVisible && scrolledPastHero && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label={t.aiLauncher}
          className={`no-print fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-xl transition-all hover:-translate-y-0.5 sm:bottom-6 sm:right-6 cursor-pointer min-h-[44px] ${
            isDespedidas
              ? 'bg-[#FF674D] text-white hover:bg-[#ff5235]'
              : 'bg-[#061C2B] text-white border border-[#49C9C4]/50 hover:bg-[#087D91]'
          }`}
        >
          <MessageSquare className="h-4 w-4 text-[#49C9C4]" />
          <span>{t.aiLauncher}</span>
        </button>
      )}

      {/* Slide-over Assistant Drawer + Dismissible Backdrop */}
      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => onOpenChange(false)}
            className="no-print fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-drawer-title"
            className="no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[#10232D]/15 bg-white text-[#10232D] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#10232D]/10 bg-[#061C2B] px-5 py-4 text-white">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-mono text-[#49C9C4]">
                  <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#49C9C4]" aria-hidden="true" />
                  <span className="truncate">{t.aiSubtitle}</span>
                </p>
                <h2 id="ai-drawer-title" className="font-serif text-xl font-bold truncate">
                  {t.aiLauncher}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="ai-reset-btn"
                  title={t.aiReset}
                  aria-label={t.aiReset}
                  onClick={handleResetConversation}
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/15 text-white/85 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={t.aiCloseAria}
                  onClick={() => onOpenChange(false)}
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/15 text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

          {/* Conversation Stream */}
          <div
            ref={scrollContainerRef}
            className="flex-1 space-y-4 overflow-y-auto bg-[#F7F5EF]/60 p-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#061C2B] text-white'
                      : 'border border-[#10232D]/10 bg-white text-[#10232D] shadow-xs'
                  }`}
                >
                  {msg.text && (
                    <p className="whitespace-pre-line">{renderFormattedText(msg.text)}</p>
                  )}

                  {msg.actions && msg.actions.length > 0 && (
                    <div
                      className={`${msg.text ? 'mt-3 border-t border-[#10232D]/10 pt-2.5' : ''} space-y-1.5`}
                    >
                      {msg.actions.map((act, idx) => (
                        <div
                          key={`${act.type}-${idx}`}
                          className="flex items-center gap-1.5 text-xs font-medium text-[#087D91]"
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>{act.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    className={`mt-2 flex items-center justify-end gap-1.5 text-[11px] font-mono ${
                      msg.role === 'user' ? 'text-white/65' : 'text-[#10232D]/45'
                    }`}
                  >
                    {msg.interrupted && (
                      <span className="mr-1 rounded bg-[#FF674D]/12 px-1.5 py-0.5 text-[10px] font-sans font-medium text-[#c7422c]">
                        {t.aiStoppedNote}
                      </span>
                    )}
                    <span>{formatMessageTime(msg.timestamp, locale)}</span>
                    {msg.role === 'user' && (
                      <CheckCheck
                        className="h-3.5 w-3.5 text-[#49C9C4]"
                        aria-label={t.aiReadLabel}
                      />
                    )}
                  </div>
                </div>

                {msg.role === 'assistant' &&
                  msg.proactiveSuggestions &&
                  msg.proactiveSuggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.proactiveSuggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          disabled={isBusy}
                          onClick={() => sendMessage(sug)}
                          className="rounded-lg border border-[#10232D]/15 bg-white px-2.5 py-1.5 text-left text-xs text-[#10232D]/85 hover:border-[#087D91] disabled:opacity-50 cursor-pointer"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {/* Live Streaming Assistant Bubble with Human Punctuation Pauses & Tool Badges */}
            {isBusy && (streamingReply || liveActions.length > 0) && (
              <div className="flex flex-col items-start">
                <div
                  data-testid="ai-streaming-bubble"
                  className="max-w-[88%] rounded-xl border border-[#087D91]/25 bg-white px-4 py-3 text-sm leading-relaxed text-[#10232D] shadow-sm"
                >
                  {streamingReply && (
                    <p className="whitespace-pre-line">
                      {renderFormattedText(streamingReply)}
                      <span
                        aria-hidden="true"
                        className="ml-0.5 inline-block h-4 w-0.5 align-middle bg-[#087D91] animate-pulse"
                      />
                    </p>
                  )}
                  {liveActions.length > 0 && (
                    <div
                      className={`${streamingReply ? 'mt-3 border-t border-[#10232D]/10 pt-2.5' : ''} space-y-1.5`}
                    >
                      {liveActions.map((act, idx) => (
                        <div
                          key={`live-${act.type}-${idx}`}
                          className="flex items-center gap-1.5 text-xs font-medium text-[#087D91]"
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>{act.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Human Phase Indicator (Reading -> Checking Fleet -> Writing -> Brief Pause) */}
            {isBusy && (
              <div
                data-testid="ai-phase-status"
                data-phase={phase}
                aria-live="polite"
                className="inline-flex items-center gap-2 rounded-xl border border-[#10232D]/10 bg-white px-3.5 py-2 text-xs text-[#10232D]/75 shadow-xs"
              >
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#087D91] animate-bounce [animation-delay:-0.25s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#087D91] animate-bounce [animation-delay:-0.12s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#087D91] animate-bounce" />
                </span>
                <span>{phaseLabel}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#FF674D]/50 bg-[#FF674D]/10 p-3 text-xs text-[#10232D]"
              >
                {errorMsg}
              </div>
            )}
          </div>

          {/* Input Bar with Live Stop Control */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!isBusy) {
                sendMessage(draft);
              }
            }}
            className="flex items-center gap-2 border-t border-[#10232D]/10 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.aiPlaceholder}
              className="min-h-[44px] flex-1 rounded-lg border border-[#10232D]/20 px-3 text-sm focus:border-[#087D91] focus:outline-none"
            />
            {isBusy ? (
              <button
                type="button"
                data-testid="ai-stop-btn"
                onClick={handleStop}
                aria-label={t.aiStop}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#FF674D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e5533a] cursor-pointer shrink-0"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>{t.aiStop}</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={t.aiSend}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#061C2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#087D91] disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="h-4 w-4" />
                <span>{t.aiSend}</span>
              </button>
            )}
          </form>
        </aside>
        </>
      )}
    </>
  );
};
