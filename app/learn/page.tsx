
'use client';

import { useState } from 'react';

const lessons = [
  {
    category: 'IPO Basics',
    title: 'What is an IPO?',
    level: 'Beginner',
    duration: '5 min',
    content:
      'An Initial Public Offering (IPO) is when a private company offers its shares to the public for the first time and becomes publicly listed. Companies may raise capital for expansion, repayment of debt or other business purposes.',
  },
  {
    category: 'IPO Basics',
    title: 'Fresh Issue vs Offer for Sale',
    level: 'Beginner',
    duration: '6 min',
    content:
      'In a fresh issue, the company issues new shares and receives the proceeds. In an Offer for Sale (OFS), existing shareholders sell their shares and receive the proceeds. The company does not receive the OFS proceeds.',
  },
  {
    category: 'IPO Basics',
    title: 'How IPO Allotment Works',
    level: 'Beginner',
    duration: '7 min',
    content:
      'IPO applications are processed according to the applicable allotment rules and investor categories. In an oversubscribed category, not every applicant is guaranteed shares. Check the final result through the official registrar.',
  },
  {
    category: 'Market Analysis',
    title: 'Understanding GMP',
    level: 'Intermediate',
    duration: '5 min',
    content:
      'Grey Market Premium (GMP) is an unofficial indication of the price at which IPO shares may trade in the grey market. It is not an exchange price, is not regulated like listed-market trading and does not guarantee listing gains.',
  },
  {
    category: 'Market Analysis',
    title: 'IPO Subscription Explained',
    level: 'Beginner',
    duration: '6 min',
    content:
      'Subscription measures demand compared with the shares available in an investor category. QIB, NII and retail subscriptions should be examined separately. High subscription does not automatically mean a company is fairly valued.',
  },
  {
    category: 'Company Research',
    title: 'Reading an IPO Prospectus',
    level: 'Intermediate',
    duration: '10 min',
    content:
      'A prospectus contains company information, financial statements, risk factors, issue details, management information and the intended use of proceeds. Pay particular attention to risk factors and related-party transactions.',
  },
  {
    category: 'Company Research',
    title: 'Understanding IPO Valuation',
    level: 'Intermediate',
    duration: '8 min',
    content:
      'Valuation helps investors assess the price being asked for a company. Compare relevant ratios such as P/E and P/B with suitable listed peers, while considering growth, profitability, debt and business risks.',
  },
];

const categories = [
  'All Lessons',
  'IPO Basics',
  'Market Analysis',
  'Company Research',
];

export default function LearnPage() {
  const [category, setCategory] = useState('All Lessons');
  const [selected, setSelected] = useState<number | null>(null);

  const filtered = lessons
    .map((lesson, index) => ({ ...lesson, index }))
    .filter(
      (lesson) => category === 'All Lessons' || lesson.category === category
    );

  const activeLesson =
    selected === null ? null : lessons[selected] ?? null;

  function openLesson(index: number) {
    setSelected(index);
  }

  function closeLesson() {
    setSelected(null);
  }

  function changeLesson(direction: -1 | 1) {
    if (selected === null) return;

    const currentPosition = filtered.findIndex(
      (lesson) => lesson.index === selected
    );

    const nextLesson = filtered[currentPosition + direction];

    if (nextLesson) {
      setSelected(nextLesson.index);
    }
  }

  const currentPosition =
    selected === null
      ? -1
      : filtered.findIndex((lesson) => lesson.index === selected);

  return (
    <main className="min-h-screen radar-interior radar-content radar-learn bg-[#f7f6f1] px-4 py-8 sm:px-6 sm:py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <section className="learn-hero mb-12">
          <div className="learn-hero-copy">
            <div className="learn-kicker"><span className="learn-kicker-dot" /> THE INVESTOR&apos;S FIELD GUIDE <span className="learn-kicker-line" /></div>
            <h1>Know the market.<br /><em>Before you enter it.</em></h1>
            <p>Real IPO concepts, explained without the jargon. Learn how issues work, read the signals, and spot the risks before making a decision.</p>
            <div className="learn-hero-bottom"><span><b>07</b> short lessons</span><i /><span><b>03</b> learning paths</span><i /><span>Beginner to intermediate</span></div>
          </div>
          <div className="learn-hero-visual" aria-hidden="true">
            <div className="learn-visual-top"><span>IPO RADAR / LEARN</span><span>FIELD NOTES 001—007</span></div>
            <div className="learn-orbit learn-orbit-one" /><div className="learn-orbit learn-orbit-two" />
            <div className="learn-visual-mark">01<span> / 03</span></div>
            <div className="learn-visual-title">Read between<br /><em>the numbers.</em></div>
            <div className="learn-visual-chart"><svg viewBox="0 0 420 130" role="presentation" preserveAspectRatio="none">
              <defs><linearGradient id="learnChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a8d5a9" stopOpacity=".34"/><stop offset="100%" stopColor="#a8d5a9" stopOpacity="0"/></linearGradient></defs>
              <path d="M0 105 C35 96 43 81 75 87 S120 104 151 72 S202 80 230 51 S277 68 306 34 S365 48 420 8 L420 130 L0 130Z" fill="url(#learnChartFill)"/>
              <path d="M0 105 C35 96 43 81 75 87 S120 104 151 72 S202 80 230 51 S277 68 306 34 S365 48 420 8" fill="none" stroke="#b5dfb5" strokeWidth="3" strokeLinecap="round"/>
              <circle cx="306" cy="34" r="5" fill="#d7efcb"/><circle cx="306" cy="34" r="11" fill="none" stroke="#d7efcb" strokeOpacity=".45"/>
            </svg></div>
            <div className="learn-visual-bottom"><span>KNOWLEDGE IS YOUR EDGE</span><span>↗</span></div>
            <div className="learn-floating-note"><b>LESSON 04</b><span>Understanding<br/>GMP</span><small>5 MIN READ</small></div>
          </div>
        </section>

        <section className="learn-stats mb-14 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">
              Learning paths
            </p>
            <p className="mt-3 text-3xl font-black">03</p>
            <p className="mt-1 text-sm text-[#686b62]">Core subjects</p>
          </div>

          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">
              Available lessons
            </p>
            <p className="mt-3 text-3xl font-black">{lessons.length}</p>
            <p className="mt-1 text-sm text-[#686b62]">
              Educational guides
            </p>
          </div>

          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">
              Learning level
            </p>
            <p className="mt-3 text-3xl font-black">Beginner+</p>
            <p className="mt-1 text-sm text-[#686b62]">
              Progress from basics to analysis
            </p>
          </div>
        </section>

        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
            YOUR CURRICULUM
          </p>
          <h2 className="mt-2 text-2xl font-bold">Pick your next breakthrough.</h2>
        </div>

        <div
          className="learn-filters mb-7 flex flex-wrap gap-2"
          aria-label="Lesson categories"
        >
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setCategory(item);
                setSelected(null);
              }}
              aria-pressed={category === item}
              className={`border px-4 py-2 text-sm font-semibold transition ${
                category === item
                  ? 'border-[#28734d] bg-[#28734d] text-white'
                  : 'border-[#deded4] bg-white text-[#686b62] hover:border-[#16a34a]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {activeLesson && selected !== null ? (
          <section className="learn-reader rounded-2xl border border-[#dce8df] bg-white p-5 shadow-[0_8px_28px_rgba(30,75,44,0.05)] sm:p-7 md:p-10">
            <button
              type="button"
              onClick={closeLesson}
              className="mb-8 text-sm font-semibold text-[#28734d] hover:underline"
            >
              ← Back to all lessons
            </button>

            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              <span>{activeLesson.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeLesson.duration}</span>
            </div>

            <h2 className="mt-4 text-3xl font-black">
              {activeLesson.title}
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="border border-[#deded4] px-3 py-1 text-xs text-[#686b62]">
                {activeLesson.level}
              </span>

              <span className="text-xs text-[#77796f]">
                Lesson {currentPosition + 1} of {filtered.length}
              </span>
            </div>

            <div className="mt-8 max-w-3xl">
              <p className="text-base leading-8 text-[#55594f]">
                {activeLesson.content}
              </p>
            </div>

            <div className="mt-10 border-t border-[#deded4] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => changeLesson(-1)}
                  disabled={currentPosition <= 0}
                  className="rounded-full border border-[#dce8df] bg-white px-5 py-3 text-sm font-semibold text-[#24583a] transition hover:border-[#16a34a] hover:bg-[#edf5ef] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous lesson
                </button>

                <button
                  type="button"
                  onClick={() => changeLesson(1)}
                  disabled={currentPosition === filtered.length - 1}
                  className="bg-[#28734d] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next lesson →
                </button>
              </div>

              <p className="mt-6 text-xs leading-6 text-[#77796f]">
                Educational material only. This lesson is not a recommendation
                to apply for or invest in any IPO.
              </p>
            </div>
          </section>
        ) : (
          <div className="learn-grid grid gap-4 md:grid-cols-2">
            {filtered.map((lesson) => (
              <button
                key={lesson.index}
                type="button"
                onClick={() => openLesson(lesson.index)}
                className="learn-card rounded-2xl border border-[#dce8df] bg-white p-5 shadow sm:p-6-[0_6px_20px_rgba(30,75,44,0.04)] text-left transition hover:border-[#16a34a]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#28734d]">
                    {lesson.category}
                  </span>

                  <span className="text-xs text-[#77796f]">
                    {lesson.duration}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-bold">
                  {lesson.title}
                </h3>

                <div className="mt-5 flex items-center justify-between border-t border-[#eeede5] pt-4">
                  <span className="text-xs text-[#686b62]">
                    {lesson.level}
                  </span>

                  <span className="text-sm font-bold text-[#28734d]">
                    Open lesson ↗
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          IPO RADAR learning materials are for general education and do not
          constitute financial advice.
        </p>
      </div>
    </main>
  );
}
