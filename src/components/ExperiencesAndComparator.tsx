import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Ship,
  SlidersHorizontal,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  EXPERIENCES_CATALOG,
  GENERATED_MEDIA,
  VERIFIED_GUEST_REVIEWS,
} from '../lib/catalog';
import { formatLocalizedCurrency, UI_TEXT } from '../lib/i18n';
import { filterComparatorExperiences } from '../lib/pricing';
import type {
  BookingInput,
  BrandMode,
  ExperienceItem,
  LocaleCode,
  SiteSettings,
} from '../lib/types';

interface ExperiencesAndComparatorProps {
  brand: BrandMode;
  locale: LocaleCode;
  settings?: SiteSettings;
  onSelectExperience: (patch: Partial<BookingInput>) => void;
  onSwitchBrand?: (nextBrand: BrandMode) => void;
}

interface FaqItem {
  id: string;
  question: Record<LocaleCode, string>;
  answer: Record<LocaleCode, string>;
}

const MARITIME_FAQS: FaqItem[] = [
  {
    id: 'weather-policy',
    question: {
      es: '¿Qué ocurre si hay mala mar o viento fuerte en la Costa Brava?',
      ca: 'Què passa si hi ha mala mar o vent fort a la Costa Brava?',
      en: 'What happens in case of rough seas or high wind on the Costa Brava?',
      fr: 'Que se passe-t-il en cas de mer agitée ou de vent fort ?',
      de: 'Was passiert bei starkem Seegang oder Wind an der Costa Brava?',
      it: 'Cosa succede in caso di mare mosso o vento forte?',
      pt: 'O que acontece em caso de mar agitado ou vento forte?',
      nl: 'Wat gebeurt er bij ruwe zee of harde wind aan de Costa Brava?',
      ru: 'Что происходит при сильной волне или ветре на Коста-Браве?',
      pl: 'Co dzieje się w przypadku silnego wiatru lub wysokiej fali na Costa Brava?',
    },
    answer: {
      es: 'La seguridad es prioritaria y la decisión corresponde siempre al capitán. Si la salida no puede realizarse por condiciones meteorológicas adversas, se propone cambio de fecha/horario o reembolso íntegro de la señal abonada.',
      ca: 'La seguretat és prioritària i la decisió correspon sempre al capità. Si la sortida no es pot fer per meteorologia adversa, oferim canvi de data o reemborsament íntegre.',
      en: 'Safety comes first and the captain holds final authority. If weather conditions prevent safe sailing, we offer free rescheduling or a full refund of your booking deposit.',
      fr: 'La sécurité prime et le capitaine décide. En cas de météo défavorable, nous proposons un report sans frais ou le remboursement intégral de l’acompte.',
      de: 'Sicherheit hat Vorrang und der Kapitän entscheidet. Bei unsicherem Wetter bieten wir eine kostenlose Umbuchung oder volle Rückerstattung der Anzahlung.',
      it: 'La sicurezza ha la priorità e decide il comandante. In caso di meteo avverso offriamo cambio data gratuito o rimborso totale.',
      pt: 'A segurança é prioridade e o capitão decide. Em caso de mau tempo, oferecemos remarcação gratuita ou reembolso integral do sinal.',
      nl: 'Veiligheid gaat voor en de kapitein beslist. Bij onveilig weer bieden wij gratis omboeken of volledige terugbetaling.',
      ru: 'Безопасность превыше всего, решение всегда принимает капитан. При неблагоприятной погоде мы предлагаем бесплатный перенос даты или полный возврат предоплаты.',
      pl: 'Bezpieczeństwo jest priorytetem i ostateczną decyzję podejmuje kapitan. W razie złej pogody oferujemy bezpłatną zmianę terminu lub pełny zwrot zaliczki.',
    },
  },
  {
    id: 'checkin-docs',
    question: {
      es: '¿Con cuánta antelación debo llegar al muelle y qué necesito llevar?',
      ca: 'Amb quanta antelació he d’arribar al moll i què cal portar?',
      en: 'How early should we arrive at the pier and what should we bring?',
      fr: 'Combien de temps avant le départ faut-il arriver au quai ?',
      de: 'Wie früh müssen wir am Anleger sein und was sollten wir mitbringen?',
      it: 'Con quanto anticipo bisogna arrivare al pontile?',
      pt: 'Com quanta antecedência devo chegar ao cais?',
      nl: 'Hoe vroeg moeten we bij de steiger zijn?',
      ru: 'За сколько минут приходить на причал и что взять с собой?',
      pl: 'Z jakim wyprzedzeniem przybyć na nabrzeże i co warto zabrać?',
    },
    answer: {
      es: 'Recomendamos estar en el punto de embarque 20 minutos antes (25 min para grupos privados o despedidas). Trae traje de baño, toalla, protector solar respetuoso con el mar y calzado cómodo antideslizante.',
      ca: 'Recomanem arribar 20 minuts abans (25 min per a grups privats). Porta banyador, tovallola, crema solar i calçat còmode antilliscant.',
      en: 'Please arrive 20 minutes prior to departure (25 minutes for private charters). Bring swimwear, towel, reef-safe sunscreen, and non-marking flat footwear.',
      fr: 'Présentez-vous 20 minutes avant le départ (25 min pour les groupes privés) avec maillot, serviette, crème solaire et chaussures plates.',
      de: 'Bitte 20 Minuten vor Abfahrt erscheinen (25 Min. bei Privatchartern). Badesachen, Handtuch, Sonnenschutz und flache Schuhe mitbringen.',
      it: 'Presentarsi 20 minuti prima della partenza (25 min per gruppi privati) con costume, telo, protezione solare e scarpe comode.',
      pt: 'Chegue 20 minutos antes do embarque (25 min para grupos privados) com roupa de banho, toalha, protetor solar e calçado confortável.',
      nl: 'Zorg dat je 20 minuten voor vertrek aanwezig bent (25 min bij privécharters) met zwemkleding, handdoek, zonnebrand en platte schoenen.',
      ru: 'Рекомендуем прибыть к причалу за 20 минут до отправления (за 25 минут для частных групп). Возьмите купальник, полотенце, солнцезащитный крем и удобную обувь.',
      pl: 'Zalecamy przybycie 20 minut przed wypłynięciem (25 min dla czarterów prywatnych). Zabierz strój kąpielowy, ręcznik, krem z filtrem i płaskie buty.',
    },
  },
  {
    id: 'fare-diff',
    question: {
      es: '¿Por qué algunas referencias muestran 48 € y el configurador calcula desde 50 €?',
      ca: 'Per què algunes referències mostren 48 € i el configurador calcula des de 50 €?',
      en: 'Why do older references mention €48 while the configurator quotes from €50?',
      fr: 'Pourquoi certaines mentions indiquent 48 € alors que le devis démarre à 50 € ?',
      de: 'Warum nennen ältere Hinweise 48 €, während der Rechner ab 50 € kalkuliert?',
      it: 'Perché alcuni riferimenti indicano 48 € mentre il preventivo parte da 50 €?',
      pt: 'Por que referências antigas mostram € 48 enquanto o simulador calcula € 50?',
      nl: 'Waarom vermelden oudere verwijzingen € 48 terwijl de calculator € 50 hanteert?',
      ru: 'Почему в старых описаниях указано 48 €, а калькулятор считает от 50 €?',
      pl: 'Dlaczego starsze materiały podają 48 €, a kalkulator liczy od 50 €?',
    },
    answer: {
      es: '48 € corresponde a la tarifa histórica de temporadas previas. La tarifa orientativa vigente para 2026 parte de 50 € adulto en excursión compartida y es editable por gerencia desde el panel de Gestión.',
      ca: '48 € correspon a la tarifa històrica de temporades anteriors. La tarifa orientativa vigent per al 2026 parteix de 50 € adult i és editable des del panell de Gestió.',
      en: '€48 reflects historical prior-season pricing. The active 2026 indicative shared adult fare starts at €50 and can be updated live by fleet management.',
      fr: '48 € correspond au tarif historique des saisons précédentes. Le tarif indicatif 2026 débute à 50 € par adulte.',
      de: '48 € entspricht dem historischen Vorjahrestarif. Der aktuelle Richtpreis 2026 liegt bei 50 € pro Erwachsenem.',
      it: '48 € si riferisce alla tariffa storica precedente. La tariffa indicativa 2026 parte da 50 € adulto.',
      pt: '€ 48 refere-se à tarifa histórica anterior. A tarifa indicativa 2026 parte de € 50 por adulto.',
      nl: '€ 48 is het historische tarief van eerdere seizoenen. Het actieve richttarief voor 2026 bedraagt € 50 per volwassene.',
      ru: '48 € — это исторический тариф прошлых сезонов. Актуальный ориентировочный тариф 2026 года составляет от 50 € для взрослого и обновляется в панели управления.',
      pl: '48 € to historyczna stawka z poprzednich sezonów. Aktualna cena orientacyjna na 2026 rok wynosi od 50 € za osobę dorosłą.',
    },
  },
  {
    id: 'boarding-bow-ladder',
    question: {
      es: '¿Cómo es el embarque en la playa de Lloret y qué incluye la fiesta de 4 h?',
      ca: 'Com és l’embarcament a la platja de Lloret i què inclou la festa de 4 h?',
      en: 'How does beach boarding work in Lloret and what is included in the 4h trip?',
      fr: 'Comment se fait l’embarquement sur la plage à Lloret et qu’inclut la sortie de 4 h ?',
      de: 'Wie läuft das Strand-Boarding in Lloret ab und was ist in den 4 Std. inklusive?',
      it: 'Come funziona l’imbarco in spiaggia a Lloret e cosa include il tour di 4 h?',
      pt: 'Como funciona o embarque na praia em Lloret e o que inclui o passeio de 4 h?',
      nl: 'Hoe werkt het instappen op het strand in Lloret en wat is inbegrepen bij de 4u-tocht?',
      ru: 'Как проходит посадка с пляжа в Льорете и что входит в 4-часовой круиз?',
      pl: 'Jak wygląda wejście z plaży w Lloret i co zawiera 4-godzinny rejs?',
    },
    answer: {
      es: 'En Platja de Lloret embarcamos directamente desde la arena por escalera de proa (sin mojarse). El barco de 23 × 8 m (123 plazas) dispone de toldo, solárium, neveras, asientos para todo el pasaje, escalera de baño, esnórquel y colchonetas gigantes. La salida de 4 h (1 h ida + 2 h cala virgen + 1 h vuelta) incluye patrón, combustible, seguro, DJ/animador, refrescos, cerveza, sangría, barbacoa y fruta de temporada.',
      ca: 'A Platja de Lloret embarquem directament des de la sorra per escala de proa. El vaixell de 23 × 8 m (123 places) disposa de tendall, solàrium, neveres, seients, esnòrquel, matalassos gegants, DJ, begudes, barbacoa i fruita.',
      en: 'At Lloret beach you step straight onto the catamaran dry via the bow ladder. The 23 × 8 m vessel (123 guests) carries shade awning, bow solarium, coolers, full seating, swim ladder, snorkel gear, and giant mats. The 4h itinerary (1h out + 2h cove + 1h return) includes skipper, fuel, insurance, DJ/host, soft drinks, beer, sangria, BBQ, and fresh fruit.',
      fr: 'À Lloret, embarquement au sec par l’échelle d’étrave. Le catamaran (23 × 8 m, 123 places) dispose de taud, solarium, glacières, assises, snorkeling et tapis géants. La sortie 4 h inclut équipage, carburant, DJ, boissons, barbecue et fruits.',
      de: 'In Lloret erfolgt der Einstieg trocken über die Bugleiter. Das Schiff (23 × 8 m, 123 Plätze) bietet Sonnensegel, Bug-Solarium, Kühlboxen, Schnorchelsets, Riesenmatten, DJ, Getränke, BBQ und Obst.',
      it: 'A Lloret l’imbarco avviene all’asciutto dalla spiaggia con scaletta di prua. Il catamarano (23 × 8 m, 123 posti) offre tendalino, solarium, frigo, snorkeling, materassini XXL, DJ, bevande, barbecue e frutta.',
      pt: 'Em Lloret o embarque é seco direto da areia pela escada de proa. O barco de 23 × 8 m (123 lugares) inclui toldo, solário, geleiras, snorkel, colchões gigantes, DJ, bebidas, churrasco e frutas.',
      nl: 'In Lloret stap je droog vanaf het strand aan boord via de boegladder. Het schip (23 × 8 m, 123 plaatsen) heeft zonneluifel, koelers, snorkelsets, reuzenmatten, DJ, drankjes, BBQ en fruit.',
      ru: 'На пляже Льорета посадка проходит прямо с песка по носовому трапу. На борту (23 × 8 м, 123 места): тент, солярий, холодильники, сиденья, снорклинг, гигантские матрасы, DJ, напитки, барбекю и фрукты.',
      pl: 'Na plaży w Lloret wchodzisz na sucho po trapie dziobowym. Jednostka 23 × 8 m (123 miejsca) ma zadaszenie, solarium, lodówki, sprzęt do snorkelingu, gigantyczne materace, DJ-a, napoje, grill BBQ i owoce.',
    },
  },
  {
    id: 'cancellation-safety',
    question: {
      es: '¿Cuáles son las condiciones de reserva, cancelación y seguridad a bordo?',
      ca: 'Quines són les condicions de reserva, cancel·lació i seguretat a bord?',
      en: 'What are the booking, cancellation, and onboard safety conditions?',
      fr: 'Quelles sont les conditions de réservation, d’annulation et de sécurité à bord ?',
      de: 'Wie lauten die Buchungs-, Storno- und Sicherheitsbedingungen an Bord?',
      it: 'Quali sono le condizioni di prenotazione, cancellazione e sicurezza a bordo?',
      pt: 'Quais são as condições de reserva, cancelamento e segurança a bordo?',
      nl: 'Wat zijn de boekings-, annulerings- en veiligheidsvoorwaarden aan boord?',
      ru: 'Каковы правила бронирования, отмены и безопасности на борту?',
      pl: 'Jakie są warunki rezerwacji, anulowania i bezpieczeństwa na pokładzie?',
    },
    answer: {
      es: 'Para salidas compartidas, los cambios o cancelaciones deben solicitarse con al menos 48 h de antelación (72 h para grupos privados) salvo causa meteorológica decidida por el capitán. Por normativa de seguridad marítima no se permite subir vidrio ni calzado de tacón, el baño solo está autorizado con el catamarán fondeado y los sábados están orientados a adultos/despedidas (10:45, 15:00, 19:00) mientras los domingos priorizan familias.',
      ca: 'En sortides compartides, els canvis o cancel·lacions s’han de sol·licitar amb 48 h d’antelació (72 h grups privats). No es permet vidre ni talons, el bany només s’autoritza fondejats i els dissabtes són per a grups/comiats mentre els diumenges es destinen a famílies.',
      en: 'Shared-ticket changes or cancellations require at least 48h notice (72h for private charters), except captain weather cancellations which are refunded in full. Glassware and heels are prohibited onboard; swimming is allowed only while anchored. Saturdays run partyboat departures (10:45, 15:00, 19:00) while Sundays prioritize families.',
      fr: 'Modifications ou annulations jusqu’à 48 h avant le départ (72 h pour les privatisations). Verre et talons interdits à bord ; baignade uniquement au mouillage. Samedis festifs (10:45, 15:00, 19:00) et dimanches dédiés aux familles.',
      de: 'Umbuchungen/Stornos für Einzeltickets bis 48 Std. vorab (72 Std. bei Privatchartern). Glas und hohe Absätze sind an Bord untersagt; Baden nur vor Anker. Samstags Party-Törns (10:45, 15:00, 19:00), sonntags familienorientiert.',
      it: 'Modifiche o cancellazioni entro 48 h dalla partenza (72 h per charter privati). Vietati vetro e tacchi alti; bagno consentito solo all’ancora. Sabati dedicati a feste (10:45, 15:00, 19:00) e domeniche alle famiglie.',
      pt: 'Alterações ou cancelamentos até 48 h antes (72 h para grupos privados). Proibido vidro e salto alto; banho apenas ancorado. Sábados com clima festa (10:45, 15:00, 19:00) e domingos voltados a famílias.',
      nl: 'Wijzigen of annuleren tot 48 uur voor vertrek (72 uur voor privécharters). Glas en hakken zijn verboden; zwemmen alleen voor anker. Zaterdagen zijn feestvaarten (10:45, 15:00, 19:00), zondagen voor gezinnen.',
      ru: 'Изменения или отмена для общих билетов возможны за 48 ч до рейса (72 ч для частных). Стекло и каблуки запрещены, купание только на якоре. По субботам — формат вечеринок (10:45, 15:00, 19:00), по воскресеньям — семейный формат.',
      pl: 'Zmiany lub anulacje dla rejsów wspólnych na 48 godz. przed rejsem (72 godz. dla prywatnych). Zakaz szkła i szpilek, kąpiel tylko na kotwicy. Soboty mają charakter imprezowy (10:45, 15:00, 19:00), a niedziele są dla rodzin.',
    },
  },
];

export const ExperiencesAndComparator: React.FC<ExperiencesAndComparatorProps> = ({
  brand,
  locale,
  settings = DEFAULT_SITE_SETTINGS,
  onSelectExperience,
  onSwitchBrand,
}) => {
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';

  const [participants, setParticipants] = useState(12);
  const [maxBudget, setMaxBudget] = useState(140);
  const [withDj, setWithDj] = useState(true);
  const [withOpenBar, setWithOpenBar] = useState(false);
  const [withWaterToys, setWithWaterToys] = useState(false);
  const [withCatering, setWithCatering] = useState(false);
  const [preferredSlot, setPreferredSlot] = useState<
    '10:45' | '15:00' | '18:00 Sunset' | '19:00 Sunset'
  >('15:00');
  const [openFaqId, setOpenFaqId] = useState<string | null>(MARITIME_FAQS[0].id);

  const brandExperiences = EXPERIENCES_CATALOG.filter((e) => e.brand === brand);
  const matchedDespedidas = filterComparatorExperiences(
    brandExperiences,
    participants,
    maxBudget
  );

  const computeQuickPerGuest = (exp: ExperienceItem): number => {
    const basePerGuest =
      exp.pricingUnit === 'person'
        ? exp.priceFrom
        : Math.ceil(exp.priceFrom / Math.max(1, participants));
    const cateringExtra = withCatering ? 24 : 0;
    const barExtra = withOpenBar ? 28 : 0;
    const djExtra = withDj && exp.pricingUnit === 'group' ? Math.ceil(320 / participants) : 0;
    const toysExtra = withWaterToys ? Math.ceil(290 / participants) : 0;
    return basePerGuest + cateringExtra + barExtra + djExtra + toysExtra;
  };

  return (
    <section
      id="experiencias"
      className={`scroll-mt-16 py-16 lg:py-24 ${isDespedidas ? 'bg-[#FFF8EE]' : 'bg-white'}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <p className={`text-xs font-medium ${isDespedidas ? 'text-[#006CFF]' : 'text-[#087D91]'}`}>
            {isDespedidas ? t.expEyebrowDesp : t.expEyebrowCat}
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-[#10232D] sm:text-4xl">
            {isDespedidas ? t.expTitleDesp : t.expTitleCat}
          </h2>
        </div>

        {isDespedidas ? (
          /* DESPEDIDAS MODE: Interactive Group Selector & Budget Comparator */
          <div className="space-y-8">
            <div className="rounded-xl border border-[#10232D]/12 bg-white p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#10232D]">
                  <SlidersHorizontal className="h-4 w-4 text-[#FF674D]" />
                  <span>{t.compAdjustLabel}</span>
                </div>

                {/* Preferred Departure Window Switcher */}
                <div className="inline-flex flex-wrap rounded-lg bg-black/5 p-1">
                  {(['10:45', '15:00', '18:00 Sunset', '19:00 Sunset'] as const).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setPreferredSlot(slot)}
                      className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        preferredSlot === slot
                          ? 'bg-[#071824] text-white'
                          : 'text-[#10232D]/70 hover:text-[#10232D]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#10232D]/80">
                    <label htmlFor="comp-pax">{t.comparatorParticipants}</label>
                    <span className="font-mono font-bold text-sm tabular-nums text-[#006CFF]">
                      {participants} {t.paxUnit}
                    </span>
                  </div>
                  <input
                    id="comp-pax"
                    type="range"
                    min={6}
                    max={115}
                    value={participants}
                    onChange={(e) => setParticipants(Number(e.target.value))}
                    className="w-full accent-[#006CFF] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#10232D]/80">
                    <label htmlFor="comp-budget">{t.comparatorBudget}</label>
                    <span className="font-mono font-bold text-sm tabular-nums text-[#FF674D]">
                      {formatLocalizedCurrency(maxBudget, locale)}
                    </span>
                  </div>
                  <input
                    id="comp-budget"
                    type="range"
                    min={45}
                    max={280}
                    step={5}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(Number(e.target.value))}
                    className="w-full accent-[#FF674D] cursor-pointer"
                  />
                </div>

                <div className="md:col-span-2 flex flex-wrap items-center gap-2.5 pt-1">
                  <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#10232D]/15 px-3 py-2 text-xs font-medium text-[#10232D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withDj}
                      onChange={(e) => setWithDj(e.target.checked)}
                      className="accent-[#006CFF]"
                    />
                    <span>{t.compDjSound}</span>
                  </label>
                  <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#10232D]/15 px-3 py-2 text-xs font-medium text-[#10232D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withOpenBar}
                      onChange={(e) => setWithOpenBar(e.target.checked)}
                      className="accent-[#006CFF]"
                    />
                    <span>{t.compOpenBar}</span>
                  </label>
                  <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#10232D]/15 px-3 py-2 text-xs font-medium text-[#10232D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withCatering}
                      onChange={(e) => setWithCatering(e.target.checked)}
                      className="accent-[#006CFF]"
                    />
                    <span>{t.compBbq}</span>
                  </label>
                  <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#10232D]/15 px-3 py-2 text-xs font-medium text-[#10232D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withWaterToys}
                      onChange={(e) => setWithWaterToys(e.target.checked)}
                      className="accent-[#006CFF]"
                    />
                    <span>{t.compWaterToys}</span>
                  </label>
                </div>
              </div>
            </div>

            {matchedDespedidas.length === 0 ? (
              <div className="rounded-xl border border-[#10232D]/12 bg-white p-8 text-center">
                <p className="text-sm text-[#10232D]/80 mb-4">
                  {t.compNoMatchPrefix}{' '}
                  <strong className="font-mono">{formatLocalizedCurrency(maxBudget, locale)}</strong>{' '}
                  {t.compNoMatchMid}{' '}
                  <strong className="font-mono">
                    {participants} {t.paxUnit}
                  </strong>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setMaxBudget(240)}
                  className="min-h-[44px] rounded-lg bg-[#006CFF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0058d6] cursor-pointer"
                >
                  {t.compResetBudget}
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-8 ${
                  matchedDespedidas.length === 1
                    ? 'lg:grid-cols-1 max-w-2xl'
                    : matchedDespedidas.length === 2
                    ? 'lg:grid-cols-2'
                    : 'lg:grid-cols-3'
                }`}
              >
                {matchedDespedidas.map((exp) => {
                  const estPerGuest = computeQuickPerGuest(exp);
                  return (
                    <article
                      key={exp.id}
                      data-gsap-card
                      className="flex flex-col overflow-hidden rounded-xl border border-[#10232D]/12 bg-white transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="relative h-52 bg-[#071824]">
                        <img
                          src={exp.img}
                          alt={exp.title[locale]}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                          <span className="text-xs text-white/85">{exp.durationLabel[locale]}</span>
                          <span className="font-mono text-base font-bold tabular-nums">
                            ~{formatLocalizedCurrency(estPerGuest, locale)} / {t.paxUnit}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <p className="text-xs font-medium text-[#006CFF]">
                            {exp.categoryLabel[locale]}
                          </p>
                          <h3 className="mt-1 font-serif text-xl font-bold text-[#10232D]">
                            {exp.title[locale]}
                          </h3>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#10232D]/80">
                            {exp.summary[locale]}
                          </p>
                          <ul className="mt-4 space-y-1 text-xs text-[#10232D]/75">
                            {exp.highlights[locale].map((hl) => (
                              <li key={hl}>· {hl}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-6 border-t border-[#10232D]/10 pt-4">
                          <p className="mb-3 font-mono text-xs tabular-nums text-[#10232D]/70">
                            {t.compGroupEst} ({participants} {t.paxUnit}):{' '}
                            <strong className="text-[#10232D]">
                              {formatLocalizedCurrency(estPerGuest * participants, locale)}
                            </strong>
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              onSelectExperience({
                                brand: 'despedidas',
                                serviceId: exp.id,
                                vesselId: exp.recommendedVesselId,
                                portId: 'lloret',
                                timeSlot: preferredSlot,
                                duration: exp.defaultDuration,
                                adults: participants,
                                minors: 0,
                                extras: {
                                  catering: withCatering,
                                  openBar: withOpenBar,
                                  djSound: withDj,
                                  waterToys: withWaterToys,
                                  transfer: false,
                                },
                              })
                            }
                            className="min-h-[44px] w-full rounded-lg bg-[#FF674D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff5235] transition-colors cursor-pointer"
                          >
                            {t.compConfigurePack} ({preferredSlot})
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* CATAMARAN MODE: Editorial Experience Cards + Dining Spotlight + Safety FAQ */
          <div className="space-y-14">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              {brandExperiences.map((exp) => (
                <article
                  key={exp.id}
                  data-gsap-card
                  className="flex flex-col overflow-hidden rounded-xl border border-[#10232D]/12 bg-[#F7F5EF]/50 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="relative h-52 bg-[#061C2B]">
                    <img
                      src={exp.img}
                      alt={exp.title[locale]}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                      <span className="text-xs text-white/85">{exp.durationLabel[locale]}</span>
                      <span className="font-mono text-base font-bold tabular-nums">
                        {formatLocalizedCurrency(exp.priceFrom, locale)}
                        {exp.pricingUnit === 'person' ? ` / ${t.paxUnit}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-medium text-[#087D91]">{exp.categoryLabel[locale]}</p>
                      <h3 className="mt-1 font-serif text-xl font-bold text-[#10232D]">
                        {exp.title[locale]}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#10232D]/80">
                        {exp.summary[locale]}
                      </p>
                      <ul className="mt-4 space-y-1 text-xs text-[#10232D]/75">
                        {exp.highlights[locale].map((hl) => (
                          <li key={hl}>· {hl}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectExperience({
                          brand: 'catamaran',
                          serviceId: exp.id,
                          vesselId: exp.recommendedVesselId,
                          duration: exp.defaultDuration,
                          adults: Math.max(exp.minGuests, 2),
                        })
                      }
                      className="mt-6 min-h-[44px] w-full rounded-lg bg-[#061C2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#087D91] transition-colors cursor-pointer"
                    >
                      {t.ctaConfigure}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Mediterranean Onboard Dining & School/MICE Compliance Spotlight */}
            <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-xl border border-[#10232D]/12 bg-[#061C2B] text-white lg:grid-cols-12">
              <div className="lg:col-span-5 h-64 lg:h-full bg-[#04121C]">
                <img
                  src={GENERATED_MEDIA.mediterraneanDining}
                  alt={t.diningTitle}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-6 sm:p-10">
                <div className="mb-2 inline-flex items-center gap-2 text-xs font-medium text-[#D8C8AB]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t.diningEyebrow}</span>
                </div>
                <h3 className="font-serif text-2xl font-bold sm:text-3xl">{t.diningTitle}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/80">{t.diningBody}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectExperience({
                        brand: 'catamaran',
                        serviceId: 'cat-corporate-schools',
                        vesselId: 'corporate-flotilla',
                        duration: 'half_day',
                        adults: 30,
                        extras: {
                          catering: true,
                          openBar: false,
                          djSound: false,
                          waterToys: false,
                          transfer: false,
                        },
                      })
                    }
                    className="min-h-[44px] rounded-lg bg-[#D8C8AB] px-5 py-2 text-xs font-semibold text-[#061C2B] hover:bg-[#e5d8c0] cursor-pointer"
                  >
                    {t.diningBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4h Shared Catamaran Inclusions, Equipment, Schedule & Sibling Formats */}
        <div className="mt-10 rounded-xl border border-[#10232D]/12 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-[#10232D]/10 pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#087D91]">
                {t.shared4hEyebrow}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-[#10232D]">
                {t.shared4hTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                onSelectExperience({
                  brand: isDespedidas ? 'despedidas' : 'catamaran',
                  serviceId: 'desp-party-shared',
                  vesselId: 'sensation-iii',
                  portId: 'lloret',
                  timeSlot: '15:00',
                  duration: 'shared_4h_party',
                  adults: isDespedidas ? Math.max(6, participants) : 4,
                  extras: {
                    catering: true,
                    openBar: true,
                    djSound: true,
                    waterToys: false,
                    transfer: false,
                  },
                })
              }
              className="min-h-[42px] shrink-0 rounded-lg bg-[#071824] px-4 py-2 text-xs font-semibold text-white hover:bg-[#087D91] transition-colors cursor-pointer"
            >
              {t.shared4hCta}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-lg border border-[#10232D]/10 bg-[#F7F5EF]/60 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#10232D]">
                <Ship className="h-4 w-4 text-[#087D91]" />
                <span>{t.shared4hCard1Title}</span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-[#10232D]/80">
                <li>· {t.shared4hCard1L1}</li>
                <li>· {t.shared4hCard1L2}</li>
                <li>· {t.shared4hCard1L3}</li>
                <li>· {t.shared4hCard1L4}</li>
              </ul>
            </div>

            <div className="rounded-lg border border-[#10232D]/10 bg-[#F7F5EF]/60 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#10232D]">
                <Utensils className="h-4 w-4 text-[#FF674D]" />
                <span>{t.shared4hCard2Title}</span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-[#10232D]/80">
                <li>· {t.shared4hCard2L1}</li>
                <li>· {t.shared4hCard2L2}</li>
                <li>· {t.shared4hCard2L3}</li>
                <li>· {t.shared4hCard2L4}</li>
              </ul>
            </div>

            <div className="rounded-lg border border-[#10232D]/10 bg-[#F7F5EF]/60 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#10232D]">
                <Calendar className="h-4 w-4 text-[#006CFF]" />
                <span>{t.shared4hCard3Title}</span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-[#10232D]/80">
                <li>· {t.shared4hCard3L1}</li>
                <li>· {t.shared4hCard3L2}</li>
                <li>· {t.shared4hCard3L3}</li>
                <li>· {t.shared4hCard3L4}</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Verified Guest Reviews & Navigation Guarantees */}
        <div
          id="opiniones"
          className="scroll-mt-20 mt-10 rounded-xl border border-[#10232D]/12 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-col gap-4 border-b border-[#10232D]/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-wider text-[#087D91]">
                {t.reviewsEyebrow}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-[#10232D] sm:text-3xl">
                {t.reviewsTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#10232D]/75">
                {t.reviewsSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#10232D]">
                <Star className="h-4 w-4 fill-[#FFB44F] text-[#FFB44F]" />
                <span>
                  {settings.googleReviewsRating || '5.0 / 5'} · {t.reviewsBadge}
                </span>
              </div>
              <a
                href={settings.googleReviewsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#10232D]/20 px-4 py-2 text-xs font-semibold text-[#10232D] hover:border-[#087D91] transition-colors whitespace-nowrap"
              >
                <span>{t.reviewsLinkLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-b border-[#10232D]/10 pb-5 text-xs font-medium text-[#10232D]/85">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#087D91]" />
              <span>{t.reviewsGuaranteeCancel}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#087D91]" />
              <span>{t.reviewsGuaranteeWeather}</span>
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {VERIFIED_GUEST_REVIEWS.map((rev) => (
              <article
                key={rev.id}
                className="flex flex-col justify-between rounded-lg border border-[#10232D]/10 bg-[#F7F5EF]/50 p-5"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[#FFB44F]" aria-label={`${rev.rating} / 5`}>
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="font-mono text-[11px] text-[#10232D]/60">
                      {rev.verifiedChannel}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#10232D]/85">
                    &ldquo;{rev.quote[locale]}&rdquo;
                  </p>
                </div>
                <p className="mt-4 border-t border-[#10232D]/10 pt-3 text-xs font-semibold text-[#087D91]">
                  {rev.tripTag[locale]}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Cross-Brand Internal Traffic Bridge */}
        {onSwitchBrand && (
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#10232D]/12 bg-[#F7F5EF] p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 text-sm font-medium text-[#10232D]">
              <ArrowRightLeft className="h-4 w-4 shrink-0 text-[#087D91]" />
              <span>{isDespedidas ? t.crossBrandCtaDesp : t.crossBrandCtaCat}</span>
            </div>
            <button
              type="button"
              onClick={() => onSwitchBrand(isDespedidas ? 'catamaran' : 'despedidas')}
              className={`min-h-[42px] shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer ${
                isDespedidas
                  ? 'bg-[#061C2B] hover:bg-[#087D91]'
                  : 'bg-[#FF674D] hover:bg-[#ff5235]'
              }`}
            >
              {isDespedidas ? t.modeCatamaran : t.modeDespedidas}
            </button>
          </div>
        )}

        {/* Maritime Safety, Weather & Fare Policy Accordion */}
        <div className="mt-10 rounded-xl border border-[#10232D]/12 bg-white p-6 sm:p-8">
          <h3 className="mb-5 font-serif text-2xl font-bold text-[#10232D]">
            {t.faqSectionTitle}
          </h3>
          <div className="divide-y divide-[#10232D]/10">
            {MARITIME_FAQS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-3.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-[#10232D] cursor-pointer"
                  >
                    <span>{faq.question[locale]}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 pr-6 text-sm leading-relaxed text-[#10232D]/75">
                      {faq.answer[locale]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
