import React from 'react';
import { UserPlus, Shuffle, HeartHandshake } from 'lucide-react';
import { Header } from '../components/Header';
import { CircleDiagram } from '../components/CircleDiagram';

const STEPS = [
  {
    step: 'Step 1',
    title: 'Seven friends register',
    description:
      'Each friend creates an account with a name, email, phone, delivery details and a 4-digit PIN.',
    Icon: UserPlus,
  },
  {
    step: 'Step 2',
    title: 'The draw runs by itself',
    description:
      'The moment the seventh friend joins, everyone gets one unique friend to gift.',
    Icon: Shuffle,
  },
  {
    step: 'Step 3',
    title: 'Only you know yours',
    description:
      'You see who you are gifting and where to deliver. Nobody sees their Santa.',
    Icon: HeartHandshake,
  },
];

export function LandingPage({ joinedCount, totalNeeded, onJoinClick, onSignInClick }) {
  const isFull = joinedCount >= totalNeeded;

  return (
    <div className="min-h-screen pb-16">
      <Header showSignIn onSignInClick={onSignInClick} onLogoClick={() => {}} />

      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:pt-12">
        {/* Hero */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-full bg-[#F6E8BA] px-4 py-1.5 text-xs font-semibold text-[#6E5620] sm:text-sm">
              A friendship Secret Santa
            </span>

            <h1 className="mt-5 font-serif-display text-4xl font-bold leading-[1.08] tracking-tight text-[#231915] sm:text-5xl lg:text-6xl">
              Seven friends.
              <br />
              One secret each.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5C524B] sm:text-lg">
              Join the circle, and when all seven are in you will find out which friend you are
              gifting. Keep it quiet until the gift arrives.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              {!isFull ? (
                <button
                  type="button"
                  onClick={onJoinClick}
                  className="santa-gradient-btn rounded-full px-8 py-3.5 text-base font-semibold text-white shadow-md transition active:scale-[0.99]"
                >
                  Join the circle
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignInClick}
                  className="santa-gradient-btn rounded-full px-8 py-3.5 text-base font-semibold text-white shadow-md transition active:scale-[0.99]"
                >
                  Sign in to see your match
                </button>
              )}
            </div>

            <p className="mt-4 text-sm font-medium text-[#5C524B]">
              {joinedCount} of {totalNeeded} friends have joined
            </p>
          </div>

          <div className="lg:col-span-5">
            <CircleDiagram joinedCount={joinedCount} />
          </div>
        </div>

        {/* 3 Steps */}
        <section className="mt-14 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ step, title, description, Icon }) => (
            <article key={step} className="santa-card rounded-3xl p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E3F2E8] text-[#1D6B3C]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium text-[#5C524B]">{step}</span>
              </div>

              <h2 className="mt-5 font-serif-display text-xl font-bold text-[#231915] sm:text-2xl">
                {title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5C524B] sm:text-base">
                {description}
              </p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
