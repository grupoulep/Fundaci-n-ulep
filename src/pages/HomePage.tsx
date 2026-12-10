import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, X, Image as ImageIcon } from 'lucide-react';
import SiteLayout from '../components/SiteLayout';
import ColombiaInteractiveMap from '../components/ColombiaInteractiveMap';
import { withBase } from '../security/paths';
import { getHomeData, getMediaData } from '../security/vault';

interface NewsEvent {
  image: string;
  date: string;
  title: string;
}

function parseStatNumber(raw: string) {
  const match = raw.match(/^([^0-9]*)([0-9.,]+)(.*)$/);
  if (!match) {
    return { prefix: '', target: 0, suffix: raw, useDotSeparator: false, hasNumber: false };
  }
  const [, prefix, numPart, suffix] = match;
  const useDotSeparator = numPart.includes('.');
  const target = parseInt(numPart.replace(/[.,]/g, ''), 10) || 0;
  return { prefix, target, suffix, useDotSeparator, hasNumber: true };
}

function formatStatNumber(
  value: number,
  parsed: ReturnType<typeof parseStatNumber>
): string {
  if (!parsed.hasNumber) return parsed.suffix;
  const formatted = parsed.useDotSeparator
    ? value.toLocaleString('es-CO')
    : String(value);
  return `${parsed.prefix}${formatted}${parsed.suffix}`;
}

export default function HomePage() {
  const homeData = getHomeData();
  const media = getMediaData();
  const carouselImages = [
    {
      url: withBase('/assets/aistudio/1_44bf1e1f.png'),
      title: 'Fundación ULEP',
      subtitle: 'Educación, formación y desarrollo comunitario'
    },
    {
      url: withBase('/assets/aistudio/1796923723081_70336589.jpg'),
      title: '¡Ahora recibe tus regalías por MOVii o dale!',
      subtitle: 'Recibe el pago de tus regalías de manera rápida, fácil y directa en tu cuenta digital.'
    },
    {
      url: withBase('/assets/aistudio/3_3ccb36be.png'),
      title: 'Alegra, nuestros aliados en Contabilidad Inteligente',
      subtitle: 'Alianza Fundación ULEP y Alegra'
    }
  ];
  const newsImageOverrides = [
    '/assets/aistudio/1796353006411_d17574b7.jpg',
    '/assets/aistudio/1796352990426_648514ab.jpg'
  ];
  const eventsData: NewsEvent[] = homeData.events.map((item, index) => ({
    ...item,
    image: withBase(newsImageOverrides[index] ?? item.image)
  }));
  const welcomeTimeline = homeData.timeline;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [failedEventImages, setFailedEventImages] = useState<Record<number, boolean>>({});
  const [selectedEvent, setSelectedEvent] = useState<NewsEvent | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const timelineRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const statsSectionRef = useRef<HTMLElement | null>(null);
  const [hasAnimatedStats, setHasAnimatedStats] = useState(false);
  const [animatedStatValues, setAnimatedStatValues] = useState<number[]>(() =>
    homeData.stats.map(() => 0)
  );

  // Trigger stats count-up from 0 when #cifras enters the viewport
  useEffect(() => {
    const section = statsSectionRef.current;
    if (!section || hasAnimatedStats) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setAnimatedStatValues(homeData.stats.map((s) => parseStatNumber(s.value).target));
      setHasAnimatedStats(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasAnimatedStats(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [hasAnimatedStats, homeData.stats]);

  // Smoothly animate each stat from 0 to its target value, repeating every 5 seconds
  useEffect(() => {
    if (!hasAnimatedStats) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const targets = homeData.stats.map((s) => parseStatNumber(s.value).target);
    if (prefersReducedMotion) {
      setAnimatedStatValues(targets);
      return;
    }

    let rafId = 0;
    let restartTimerId = 0;
    const duration = 2600;
    const stagger = 160;
    const repeatDelay = 5000;

    const startCycle = () => {
      const startTime = performance.now();
      setAnimatedStatValues(targets.map(() => 0));

      const step = (now: number) => {
        let allDone = true;
        const nextValues = targets.map((target, index) => {
          const elapsed = now - startTime - index * stagger;
          if (elapsed <= 0) {
            allDone = false;
            return 0;
          }
          const progress = Math.min(elapsed / duration, 1);
          if (progress < 1) allDone = false;
          const eased = 1 - Math.pow(1 - progress, 3);
          return Math.round(eased * target);
        });

        setAnimatedStatValues(nextValues);
        if (!allDone) {
          rafId = window.requestAnimationFrame(step);
        } else {
          restartTimerId = window.setTimeout(startCycle, repeatDelay);
        }
      };

      rafId = window.requestAnimationFrame(step);
    };

    startCycle();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(restartTimerId);
    };
  }, [hasAnimatedStats, homeData.stats]);

  // Auto-advance top banner every 5 seconds unless paused by clicking the banner
  useEffect(() => {
    if (carouselImages.length <= 1 || isCarouselPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % carouselImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [carouselImages.length, isCarouselPaused, currentIndex]);

  // Smoothly progress vertical timeline as the user scrolls through milestones
  useEffect(() => {
    const elements = timelineRefs.current;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step-index'));
            if (!Number.isNaN(idx)) {
              setActiveStep(idx);
            }
          }
        });
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: 0.1 }
    );

    elements.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Allow closing news preview modal with Escape key
  useEffect(() => {
    if (!selectedEvent) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedEvent(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEvent]);

  const prevSlide = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? carouselImages.length - 1 : prevIndex - 1));
  };

  const nextSlide = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setCurrentIndex((prevIndex) => (prevIndex + 1) % carouselImages.length);
  };

  const toggleCarouselPause = () => {
    setIsCarouselPaused((prev) => !prev);
  };

  return (
    <SiteLayout>
      <main className="w-full flex-1 bg-white">
        {/* Panel 1: Main Banner Carousel */}
        <section className="w-full bg-white">
          <div className="w-full">
            <div
              onClick={toggleCarouselPause}
              role="button"
              tabIndex={0}
              aria-pressed={isCarouselPaused}
              aria-label={isCarouselPaused ? 'Reanudar presentación' : 'Pausar presentación'}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  toggleCarouselPause();
                }
              }}
              className="relative w-full aspect-[4000/1500] overflow-hidden bg-white group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {carouselImages.map((slide, index) => (
                <div
                  key={slide.url}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    index === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.url}
                    alt={slide.title}
                    width={4000}
                    height={1500}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover aspect-[4000/1500] select-none"
                  />
                </div>
              ))}

              {carouselImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Anterior"
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-blue-950/65 hover:bg-blue-950/90 text-white hover:text-sky-200 flex items-center justify-center transition-all duration-200 opacity-80 group-hover:opacity-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Siguiente"
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-blue-950/65 hover:bg-blue-950/90 text-white hover:text-sky-200 flex items-center justify-center transition-all duration-200 opacity-80 group-hover:opacity-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Panel 2: ULEP en Cifras */}
        <section
          id="cifras"
          ref={statsSectionRef}
          className="scroll-mt-20 sm:scroll-mt-24 relative overflow-hidden w-full bg-slate-50 border-y border-slate-200 py-10 sm:py-16"
        >
          <img
            src={withBase(media.patternBg)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 h-[125%] w-auto max-w-none object-contain opacity-[0.12] mix-blend-multiply"
          />
          <img
            src={withBase(media.patternBg)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 h-[125%] w-auto max-w-none object-contain -scale-x-100 opacity-[0.12] mix-blend-multiply"
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-12">
              <p className="text-xs sm:text-sm font-semibold text-sky-600 mb-1.5 sm:mb-2">
                <span aria-hidden="true" className="inline-block w-3.5 sm:w-4 h-0.5 bg-sky-400 align-middle mr-1.5 sm:mr-2" />
                Impacto institucional
                <span aria-hidden="true" className="inline-block w-3.5 sm:w-4 h-0.5 bg-sky-400 align-middle ml-1.5 sm:ml-2" />
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-blue-950 tracking-tight text-balance">
                ULEP en cifras
              </h2>
              <div
                aria-hidden="true"
                className="w-12 sm:w-14 h-1 rounded-full bg-gradient-to-r from-sky-300 to-blue-500 mx-auto mt-2.5 sm:mt-3"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-8 lg:gap-0 lg:divide-x lg:divide-sky-200">
              {homeData.stats.map((stat, statIndex) => {
                const parsed = parseStatNumber(stat.value);
                const displayText = formatStatNumber(
                  animatedStatValues[statIndex] ?? 0,
                  parsed
                );
                return (
                  <div
                    key={stat.label}
                    className="text-center rounded-xl sm:rounded-none bg-white sm:bg-transparent border border-slate-200/80 sm:border-0 px-3 py-4 sm:px-6 sm:py-3"
                  >
                    <div
                      className="cifra-float"
                      style={{ animationDelay: `${statIndex * 0.45}s` }}
                    >
                      <p className="text-[1.75rem] leading-none sm:text-5xl font-black text-blue-700 tabular-nums tracking-tight">
                        {displayText.split(/([+%])/).map((part, i) =>
                          part === '+' || part === '%' ? (
                            <span key={i} className="text-sky-400">
                              {part}
                            </span>
                          ) : (
                            <React.Fragment key={i}>{part}</React.Fragment>
                          )
                        )}
                      </p>
                      <p className="text-xs sm:text-base font-semibold text-blue-950 mt-2 leading-snug">
                        {stat.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Panel 3: Welcome Journey Timeline */}
        <section
          id="bienvenida"
          className="scroll-mt-20 sm:scroll-mt-24 relative overflow-hidden w-full bg-white py-12 sm:py-24"
        >
          <img
            src={withBase(media.patternBg)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden md:block absolute left-0 top-10 h-[480px] w-auto max-w-none object-contain opacity-[0.1] mix-blend-multiply"
          />
          <img
            src={withBase(media.patternBg)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden md:block absolute right-0 bottom-6 h-[480px] w-auto max-w-none object-contain -scale-x-100 opacity-[0.1] mix-blend-multiply"
          />

          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-14">
              <p className="text-xs sm:text-sm font-semibold text-sky-600 mb-1.5 sm:mb-2">
                <span aria-hidden="true" className="inline-block w-3.5 sm:w-4 h-0.5 bg-sky-400 align-middle mr-1.5 sm:mr-2" />
                Formación con propósito
                <span aria-hidden="true" className="inline-block w-3.5 sm:w-4 h-0.5 bg-sky-400 align-middle ml-1.5 sm:ml-2" />
              </p>
              <h1 className="text-[1.75rem] leading-tight sm:text-4xl lg:text-5xl font-extrabold text-blue-950 tracking-tight text-balance">
                Bienvenidos a la <span className="text-blue-600">Fundación</span>{' '}
                <span className="text-sky-500">ULEP</span>
              </h1>
              <div
                aria-hidden="true"
                className="w-12 sm:w-16 h-1 rounded-full bg-gradient-to-r from-sky-300 to-blue-500 mx-auto mt-3 sm:mt-4"
              />
              <p className="text-sm sm:text-lg text-slate-600 mt-3 sm:mt-4 leading-relaxed">
                Recorre el camino hacia tus metas y descubre cómo nuestros programas impulsan tu
                crecimiento académico y profesional.
              </p>
            </div>

            {/* Vertical Timeline Container */}
            <div className="relative py-1 sm:py-2">
              <div
                aria-hidden="true"
                className="absolute left-4 sm:left-5 md:left-1/2 md:-translate-x-1/2 top-5 bottom-5 sm:top-6 sm:bottom-6 w-0.5 bg-slate-200"
              />
              <div
                aria-hidden="true"
                className="absolute left-4 sm:left-5 md:left-1/2 md:-translate-x-1/2 top-5 bottom-5 sm:top-6 sm:bottom-6 w-0.5 bg-gradient-to-b from-sky-300 via-sky-500 to-blue-700 origin-top transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleY(${
                    welcomeTimeline.length > 1 ? activeStep / (welcomeTimeline.length - 1) : 1
                  })`
                }}
              />

              <div className="space-y-4 sm:space-y-8 md:space-y-10">
                {welcomeTimeline.map((item, idx) => {
                  const isActive = idx === activeStep;
                  const isCompleted = idx <= activeStep;
                  const isLeft = idx % 2 === 0;

                  return (
                    <div
                      key={item.step}
                      className="relative grid grid-cols-1 md:grid-cols-2 items-center gap-3 sm:gap-4 md:gap-12"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveStep(idx)}
                        aria-label={`Paso ${item.step}: ${item.title}`}
                        className={`absolute left-4 sm:left-5 md:left-1/2 -translate-x-1/2 z-10 w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center text-[11px] sm:text-xs font-extrabold tabular-nums transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 ${
                          isActive
                            ? 'bg-sky-400 border-sky-500 text-white scale-105 sm:scale-110 shadow-sm'
                            : isCompleted
                            ? 'bg-blue-950 border-sky-400 text-sky-200'
                            : 'bg-white border-slate-300 text-slate-500 hover:border-sky-400 hover:text-blue-950'
                        }`}
                      >
                        {item.step}
                      </button>

                      <div
                        className={`pl-11 sm:pl-14 md:pl-0 ${
                          isLeft
                            ? 'md:col-start-1 md:pr-8 md:text-right'
                            : 'md:col-start-2 md:pl-8 md:text-left'
                        }`}
                      >
                        <button
                          ref={(el) => {
                            timelineRefs.current[idx] = el;
                          }}
                          data-step-index={idx}
                          type="button"
                          onClick={() => setActiveStep(idx)}
                          className={`w-full text-left ${
                            isLeft ? 'md:text-right' : 'md:text-left'
                          } rounded-xl p-4 sm:p-6 border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
                            isActive
                              ? 'bg-white border-sky-400 shadow-sm'
                              : 'bg-slate-50/70 border-slate-200 hover:border-sky-300 hover:bg-sky-50/40'
                          }`}
                        >
                          <h3 className="text-base sm:text-xl font-bold text-blue-950 leading-snug">
                            {item.title}
                          </h3>
                          <p className="text-[13.5px] sm:text-[15px] text-slate-600 mt-1.5 sm:mt-2 leading-relaxed">
                            {item.message}
                          </p>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Panel 4: News and Announcements */}
        <section
          id="noticias"
          className="scroll-mt-20 sm:scroll-mt-24 w-full bg-slate-50 border-y border-slate-200 py-12 sm:py-24"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-blue-950 tracking-tight text-balance">
                Noticias <span className="text-sky-500">y</span> novedades
              </h2>
              <div
                aria-hidden="true"
                className="w-12 sm:w-14 h-1 rounded-full bg-gradient-to-r from-sky-300 to-blue-500 mx-auto mt-2.5 sm:mt-3"
              />
            </div>

            <div className="max-w-[340px] sm:max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
              {eventsData.map((event, idx) => (
                <article
                  key={event.title}
                  className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 overflow-hidden flex flex-col transition-colors duration-200 hover:border-sky-300"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(event)}
                    aria-label={`Ampliar imagen: ${event.title}`}
                    className="group relative w-full aspect-[3/4] overflow-hidden bg-blue-950 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                  >
                    {failedEventImages[idx] ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-blue-100">
                        <ImageIcon className="w-8 h-8 mb-2 text-sky-300 opacity-90" />
                        <span className="text-sm font-semibold">{event.title}</span>
                      </div>
                    ) : (
                      <img
                        src={event.image}
                        alt={event.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedEventImages((prev) => ({ ...prev, [idx]: true }))
                        }
                        className="w-full h-full object-cover aspect-[3/4] transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                  </button>

                  <div className="p-4 sm:p-6 flex flex-col flex-1 justify-between gap-3 sm:gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500 tabular-nums">
                        <span className="text-sky-600 font-semibold">{event.date}</span>{' '}
                        <span aria-hidden="true" className="text-sky-400 font-bold">
                          ·
                        </span>{' '}
                        Fundación ULEP
                      </p>
                      <h3 className="text-base sm:text-lg font-bold text-blue-950 mt-1 sm:mt-1.5 leading-snug">
                        {event.title}
                      </h3>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(event)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-blue-700 hover:text-sky-600 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 rounded"
                      >
                        <span>Ver publicación</span>
                        <ArrowRight className="w-4 h-4 text-sky-500" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Panel 5: Nationwide Educational Reach */}
        <section
          id="cobertura"
          className="scroll-mt-20 sm:scroll-mt-24 relative overflow-hidden w-full bg-white py-12 sm:py-24"
        >
          <img
            src={withBase(media.patternBg)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 h-[105%] w-auto max-w-none object-contain -scale-x-100 opacity-[0.12] mix-blend-multiply"
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-14 items-center">
            {/* Left Side: Interactive Map of Colombia */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <ColombiaInteractiveMap mapSrc={withBase(media.colombiaMap)} />
            </div>

            {/* Right Side: Inspirational Nationwide Message */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <h2 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-blue-950 tracking-tight leading-tight text-balance">
                La educación no conoce fronteras<span className="text-sky-500">:</span> llega a
                cada rincón de{' '}
                <span className="text-sky-600 underline decoration-sky-300 decoration-[3px] sm:decoration-4 underline-offset-4">
                  Colombia
                </span>
              </h2>
              <p className="text-sm sm:text-lg text-slate-600 mt-3.5 sm:mt-5 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                En la Fundación ULEP creemos que el talento está presente en todo el territorio y
                que las oportunidades deben llegar hasta donde están las personas. A través de
                nuestros programas virtuales, formación para el trabajo y proyectos sociales,
                acercamos conocimiento, acompañamiento y futuro a cada municipio del país.
              </p>

              <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 text-center sm:text-left">
                <div className="rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent border border-slate-200/70 sm:border-0 p-3.5 sm:p-0">
                  <div aria-hidden="true" className="w-8 sm:w-9 h-1 rounded-full bg-sky-300 mb-2 mx-auto sm:mx-0" />
                  <p className="text-sm font-bold text-blue-950">Modalidad virtual</p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Aulas digitales accesibles desde cualquier municipio.
                  </p>
                </div>
                <div className="rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent border border-slate-200/70 sm:border-0 p-3.5 sm:p-0">
                  <div aria-hidden="true" className="w-8 sm:w-9 h-1 rounded-full bg-sky-400 mb-2 mx-auto sm:mx-0" />
                  <p className="text-sm font-bold text-blue-950">Origen regional</p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Impulsando el desarrollo desde Popayán, Cauca.
                  </p>
                </div>
                <div className="rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent border border-slate-200/70 sm:border-0 p-3.5 sm:p-0">
                  <div aria-hidden="true" className="w-8 sm:w-9 h-1 rounded-full bg-blue-400 mb-2 mx-auto sm:mx-0" />
                  <p className="text-sm font-bold text-blue-950">Sin barreras</p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Formación continua pensada para transformar vidas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* News Lightbox Modal */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedEvent.title}
          onClick={() => setSelectedEvent(null)}
          className="fixed inset-0 z-50 bg-blue-950/75 flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4 border-b border-slate-200">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  {selectedEvent.date}{' '}
                  <span aria-hidden="true" className="text-sky-500 font-bold">
                    ·
                  </span>{' '}
                  Fundación ULEP
                </p>
                <h3 className="text-sm sm:text-base font-bold text-blue-950 truncate">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Cerrar publicación"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-50 p-3 sm:p-4 flex items-center justify-center">
              <img
                src={selectedEvent.image}
                alt={selectedEvent.title}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] sm:max-h-[75vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </SiteLayout>
  );
}
