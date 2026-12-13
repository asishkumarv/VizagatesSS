import React from 'react';
import { Gift } from 'lucide-react';

export function Header({ showSignIn = false, onSignInClick, onLogoClick }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
      <button
        type="button"
        onClick={onLogoClick}
        className="flex items-center gap-3 text-left focus:outline-none"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C81E2B] text-white shadow-sm">
          <Gift className="h-5 w-5" />
        </span>
        <span className="font-serif-display text-lg font-bold tracking-tight text-[#231915] sm:text-xl">
          Vizagates Secret Santa Game
        </span>
      </button>

      {showSignIn && (
        <button
          type="button"
          onClick={onSignInClick}
          className="rounded-full border border-[#E5DBCE] bg-[#FFFDF9] px-5 py-2 text-sm font-semibold text-[#231915] shadow-xs transition hover:bg-[#F5EFE6]"
        >
          Sign in
        </button>
      )}
    </header>
  );
}
